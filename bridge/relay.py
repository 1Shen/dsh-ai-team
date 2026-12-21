# -*- coding: utf-8 -*-
"""Forward a message verbatim to Antigravity CLI (agy) and print its reply.

The text read from the message source is passed as the `--print=<text>` value
unchanged (only an all-whitespace message is rejected). agy runs with
`--output-format stream-json`; every JSON event is appended to
`<bridge>/turns/<turn_id>/events.jsonl` while the child is still running, and
the final `result.response` is printed to stdout exactly as before.

State lives under `%USERPROFILE%\\.dsh\\agy-bridge` (overridable with
`DSH_HOME` or `DSH_AGY_BRIDGE_DIR`), independent of where this script is kept.

Session binding (employee center v1):
  * `--caller-session <S>` (alias `--dsh-session`) binds every local DSH session
    to its own agy conversation in `state.bindings[S]`.  Such turns never touch
    the legacy global `state.conversation_id`, `agy-conversation.json` or
    `last-agy.json`.
  * Calls without a caller keep the old global-conversation behaviour and never
    write `bindings`.

Usage:
    python relay.py <utf8-message-file|-> [--new] [--model <id>] [--timeout 1800|0]
                  [--caller-session <S>] [--source <command|employee-center|skill|unspecified>]
  python relay.py --reset-session <S>
  python relay.py --finalize-cancel <turn_id>
"""
import argparse
import ctypes
import io
import json
import os
import queue
import re
import secrets
import subprocess
import sys
import threading
import time
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
AGY = (os.environ.get('DSH_AGY_CLI') or os.environ.get('DSH_AGY_BIN')
       or os.path.join(os.environ.get('LOCALAPPDATA', ''), 'agy', 'bin', 'agy.exe'))
TURN_ID_RE = re.compile(r'^[A-Za-z0-9._-]{1,100}$')
# 默认 Gemini 4 Neon (High)；用户指定模型/档位时用 --model <agy 模型 id> 覆盖本轮。
DEFAULT_MODEL = 'gemini-4-neon-high'
DSH_HOME = os.environ.get('DSH_HOME') or os.path.join(os.path.expanduser('~'), '.dsh')
BRIDGE_DIR = os.environ.get('DSH_AGY_BRIDGE_DIR') or os.path.join(DSH_HOME, 'agy-bridge')
TURNS_DIR = os.path.join(BRIDGE_DIR, 'turns')
STATE = os.path.join(BRIDGE_DIR, 'relay-state.json')
LOCK = os.path.join(BRIDGE_DIR, 'relay.lock')
LEGACY_STATE = os.path.join(HERE, 'agy-conversation.json')
LAST = os.path.join(HERE, 'last-agy.json')
MAX_TURNS = 50
MAX_BINDING_TURNS = 1000
MAX_MESSAGE_CHARS = 30000
TERMINAL = ('completed', 'failed', 'cancelled')
SOURCES = ('command', 'employee-center', 'skill', 'unspecified')
TOO_LONG_ERROR = '消息过长，请拆段发送或放到文件里'
CANCEL_ERROR = 'cancelled by caller'
CALLER_MAX_UTF16 = 200
POLL_SECONDS = 0.3  # cancel.flag is checked roughly every 0.3s (contract: 0.25-0.5s)


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')


def emit_json(obj):
    """Write one UTF-8 JSON line to stdout regardless of the Windows locale."""
    data = (json.dumps(obj, ensure_ascii=False) + '\n').encode('utf-8')
    sys.stdout.buffer.write(data)
    sys.stdout.buffer.flush()


def pid_alive(pid):
    """True when a process with this pid currently exists (Windows-safe)."""
    if not isinstance(pid, int) or pid <= 0:
        return False
    if os.name == 'nt':
        from ctypes import wintypes
        PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
        STILL_ACTIVE = 259
        kernel32 = ctypes.WinDLL('kernel32', use_last_error=True)
        kernel32.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
        kernel32.OpenProcess.restype = wintypes.HANDLE
        kernel32.GetExitCodeProcess.argtypes = [wintypes.HANDLE, ctypes.POINTER(wintypes.DWORD)]
        kernel32.GetExitCodeProcess.restype = wintypes.BOOL
        kernel32.CloseHandle.argtypes = [wintypes.HANDLE]
        kernel32.CloseHandle.restype = wintypes.BOOL
        handle = kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
        if not handle:
            return ctypes.get_last_error() == 5  # access denied still means it exists
        try:
            code = wintypes.DWORD()
            if kernel32.GetExitCodeProcess(handle, ctypes.byref(code)):
                return code.value == STILL_ACTIVE
            return False
        finally:
            kernel32.CloseHandle(handle)
    try:
        os.kill(pid, 0)
        return True
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    except OSError:
        return False


def retry_replace(tmp, path, attempts=30):
    last = None
    for _ in range(attempts):
        try:
            os.replace(tmp, path)
            return
        except PermissionError as e:  # a reader holds the target briefly on Windows
            last = e
            time.sleep(0.05)
    raise last


def atomic_write_bytes(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + '.tmp-' + str(os.getpid())
    with open(tmp, 'wb') as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    retry_replace(tmp, path)


def atomic_write_json(path, obj):
    atomic_write_bytes(path, json.dumps(obj, ensure_ascii=False, indent=2).encode('utf-8'))


def read_json(path, default=None):
    try:
        with io.open(path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return default


def read_tail(path, max_bytes=2000):
    try:
        with open(path, 'rb') as f:
            data = f.read()
        return data[-max_bytes:].decode('utf-8', errors='replace')
    except Exception:
        return ''


def default_state():
    return {'version': 1, 'conversation_id': None, 'active_turn': None, 'turns': []}


def load_state():
    state = read_json(STATE)
    if isinstance(state, dict):
        if not isinstance(state.get('turns'), list):
            state['turns'] = []
        state.setdefault('version', 1)
        state.setdefault('conversation_id', None)
        state.setdefault('active_turn', None)
        return state
    state = default_state()
    legacy = read_json(LEGACY_STATE, {}) or {}
    conv = legacy.get('conversation_id') if isinstance(legacy, dict) else None
    if isinstance(conv, str) and conv.strip():
        state['conversation_id'] = conv.strip()
    return state


def save_state(state):
    atomic_write_json(STATE, state)


def ensure_binding(state, sid, now=None):
    """Return state.bindings[sid], creating it with the contract defaults."""
    now = now or now_iso()
    bindings = state.get('bindings')
    if not isinstance(bindings, dict):
        bindings = {}
        state['bindings'] = bindings
    binding = bindings.get(sid)
    if not isinstance(binding, dict):
        binding = {
            'conversation_id': None,
            'created_at': now,
            'updated_at': now,
            'reset_at': None,
            'model': None,
            'last_turn_id': None,
            'turn_ids': [],
            'previous_conversation_ids': [],
        }
        bindings[sid] = binding
        return binding
    if not isinstance(binding.get('turn_ids'), list):
        binding['turn_ids'] = []
    if not isinstance(binding.get('previous_conversation_ids'), list):
        binding['previous_conversation_ids'] = []
    binding.setdefault('conversation_id', None)
    binding.setdefault('created_at', now)
    binding.setdefault('updated_at', binding.get('created_at') or now)
    binding.setdefault('reset_at', None)
    binding.setdefault('model', None)
    binding.setdefault('last_turn_id', None)
    return binding


def validate_caller_session(value, flag='--caller-session'):
    """Return (value, None) when valid, otherwise (None, error_text)."""
    if not isinstance(value, str) or not value.strip():
        return None, '%s must be a non-empty string' % flag
    if any(ord(ch) < 32 or ord(ch) == 127 for ch in value):
        return None, '%s must not contain control characters or newlines' % flag
    if len(value.encode('utf-16-le')) // 2 > CALLER_MAX_UTF16:
        return None, '%s must be at most %d UTF-16 code units' % (flag, CALLER_MAX_UTF16)
    return value, None


def utf16_length(text):
    return len(text.encode('utf-16-le')) // 2


def normalize_source(value):
    text = value.strip() if isinstance(value, str) else ''
    return text if text in SOURCES else 'unspecified'


def is_too_long_error(exc):
    """Classify an OSError/ValueError raised by Popen as the Windows 32K limit."""
    try:
        if getattr(exc, 'winerror', None) == 206:
            return True
    except Exception:
        pass
    text = str(exc)
    lowered = text.lower()
    return ('206' in text) or ('filename or extension is too long' in lowered)


def acquire_lock(turn_id):
    """Exclusive-create the bridge lock; take over a stale lock whose pid is gone."""
    os.makedirs(BRIDGE_DIR, exist_ok=True)
    for _ in range(3):
        try:
            fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            payload = json.dumps({'pid': os.getpid(), 'turn_id': turn_id, 'started_at': now_iso()}).encode('utf-8')
            os.write(fd, payload)
            os.close(fd)
            return True, None
        except FileExistsError:
            holder = read_json(LOCK)
            holder_pid = holder.get('pid') if isinstance(holder, dict) else None
            if isinstance(holder_pid, int) and pid_alive(holder_pid):
                return False, holder
            try:
                age = time.time() - os.path.getmtime(LOCK)
            except OSError:
                age = 99
            # An unreadable lock newer than 5s is probably being written by its owner.
            if not isinstance(holder_pid, int) and age < 5:
                return False, holder if isinstance(holder, dict) else None
            try:
                os.remove(LOCK)
            except FileNotFoundError:
                pass
            except OSError:
                return False, holder if isinstance(holder, dict) else None
        except OSError as e:
            return False, {'error': str(e)}
    return False, None


def release_lock(turn_id):
    holder = read_json(LOCK)
    if isinstance(holder, dict) and holder.get('turn_id') != turn_id:
        return
    try:
        os.remove(LOCK)
    except OSError:
        pass


def update_turn(state, turn_id, patch):
    for item in state.get('turns', []):
        if isinstance(item, dict) and item.get('turn_id') == turn_id:
            item.update(patch)
    active = state.get('active_turn')
    if isinstance(active, dict) and active.get('turn_id') == turn_id:
        active.update(patch)


def write_back(state, meta, turn_id, cid, caller):
    """The only place that records an agy conversation id (init/result/finally).

    With a caller S only ``state.bindings[S]`` (and the turn index) is updated:
    ``state.conversation_id``, ``agy-conversation.json`` and ``last-agy.json``
    are never touched.  Without a caller the legacy global behaviour is kept and
    ``bindings`` is not written.

    Returns True when ``cid`` was a usable string and written back.
    """
    if not isinstance(cid, str) or not cid.strip():
        return False
    cid = cid.strip()
    meta['conversation_id'] = cid
    now = now_iso()
    if caller:
        binding = ensure_binding(state, caller, now)
        old = binding.get('conversation_id')
        if isinstance(old, str) and old.strip() and old != cid:
            prev = binding.get('previous_conversation_ids')
            if not isinstance(prev, list):
                prev = []
                binding['previous_conversation_ids'] = prev
            if old not in prev:
                prev.append(old)
        binding['conversation_id'] = cid
        binding['updated_at'] = now
        if meta.get('model'):
            binding['model'] = meta.get('model')
        update_turn(state, turn_id, {'conversation_id': cid})
        return True
    state['conversation_id'] = cid
    update_turn(state, turn_id, {'conversation_id': cid})
    try:
        atomic_write_json(LEGACY_STATE, {'conversation_id': cid})
    except Exception:
        pass
    return True


def result_is_success(payload):
    return isinstance(payload, dict) and payload.get('status') == 'SUCCESS' and isinstance(payload.get('response'), str)


def error_from_result(payload, stderr_tail):
    err = payload.get('error') if isinstance(payload, dict) else None
    if isinstance(err, str) and err.strip():
        return err.strip()
    text = (stderr_tail or '').strip()
    if text:
        return text[-2000:]
    if isinstance(payload, dict):
        return 'agy finished with status %s' % (payload.get('status'),)
    return 'agy finished without a result event'


def kill_tree(proc):
    if proc is None:
        return
    if proc.poll() is not None:
        return
    pid = proc.pid
    if os.name == 'nt':
        try:
            subprocess.run(['taskkill', '/PID', str(pid), '/T', '/F'], stdout=subprocess.DEVNULL,
                           stderr=subprocess.DEVNULL, timeout=15)
        except Exception:
            pass
    else:
        try:
            proc.terminate()
            proc.wait(timeout=5)
        except Exception:
            pass
    if proc.poll() is None:
        try:
            proc.kill()
        except Exception:
            pass


def reader_thread(stream, out_queue):
    try:
        for raw in iter(stream.readline, b''):
            out_queue.put(raw)
    except Exception:
        pass
    finally:
        try:
            out_queue.put(None)
        except Exception:
            pass
        try:
            stream.close()
        except Exception:
            pass


def busy_payload(holder):
    who = holder.get('turn_id') if isinstance(holder, dict) else None
    out = {
        'status': 'ERROR',
        'code': 'busy',
        'error': 'another agy turn is running' + (' (' + str(who) + ')' if who else ''),
    }
    if isinstance(holder, dict):
        out['active_turn'] = holder
    return out


def do_reset_session(raw_sid):
    """`--reset-session S`: clear the binding of S under the bridge lock."""
    sid, err = validate_caller_session(raw_sid, '--reset-session')
    if err:
        emit_json({'status': 'ERROR', 'code': 'invalid', 'error': err})
        return 2
    maint_id = 'reset-' + secrets.token_hex(6)
    ok, holder = acquire_lock(maint_id)
    if not ok:
        emit_json(busy_payload(holder))
        return 2
    try:
        state = load_state()
        active = state.get('active_turn')
        if (isinstance(active, dict) and active.get('status') == 'running'
                and active.get('dsh_session_id') == sid and pid_alive(active.get('pid'))):
            emit_json({'status': 'ERROR', 'code': 'busy',
                       'error': 'this session still has a running Gemini turn; stop it before resetting'})
            return 2
        now = now_iso()
        binding = ensure_binding(state, sid, now)
        old = binding.get('conversation_id')
        previous_id = old if isinstance(old, str) and old.strip() else None
        if previous_id:
            prev = binding.get('previous_conversation_ids')
            if not isinstance(prev, list):
                prev = []
                binding['previous_conversation_ids'] = prev
            if previous_id not in prev:
                prev.append(previous_id)
        binding['conversation_id'] = None
        binding['reset_at'] = now
        binding['updated_at'] = now
        binding['last_turn_id'] = None
        binding['turn_ids'] = []
        save_state(state)
        emit_json({'status': 'OK', 'reset': True, 'dsh_session_id': sid,
                   'previous_conversation_id': previous_id})
        return 0
    finally:
        release_lock(maint_id)


def do_finalize_cancel(turn_id):
    """`--finalize-cancel T`: mark a running turn cancelled when its relay pid is dead."""
    if (not isinstance(turn_id, str) or not TURN_ID_RE.match(turn_id) or '..' in turn_id):
        emit_json({'status': 'ERROR', 'code': 'invalid', 'error': 'invalid turn id'})
        return 2
    turns_root = os.path.abspath(TURNS_DIR)
    turn_dir = os.path.abspath(os.path.join(turns_root, turn_id))
    try:
        if os.path.commonpath([turns_root, turn_dir]) != turns_root or turn_dir == turns_root:
            emit_json({'status': 'ERROR', 'code': 'invalid', 'error': 'invalid turn id'})
            return 2
    except ValueError:
        emit_json({'status': 'ERROR', 'code': 'invalid', 'error': 'invalid turn id'})
        return 2
    maint_id = 'finalize-' + secrets.token_hex(6)
    ok, holder = acquire_lock(maint_id)
    if not ok:
        emit_json(busy_payload(holder))
        return 2
    try:
        meta_path = os.path.join(turn_dir, 'meta.json')
        meta = read_json(meta_path)
        if not isinstance(meta, dict):
            emit_json({'status': 'ERROR', 'code': 'invalid', 'error': 'turn not found'})
            return 1
        status = meta.get('status')
        if status != 'running':
            emit_json({'status': 'OK', 'already_final': True, 'turn_status': status})
            return 0
        if pid_alive(meta.get('relay_pid')):
            emit_json({'status': 'ERROR', 'code': 'busy',
                       'error': 'relay process for this turn is still alive'})
            return 2
        now = now_iso()
        meta['status'] = 'cancelled'
        meta['error'] = CANCEL_ERROR
        meta['finished_at'] = now
        atomic_write_json(meta_path, meta)
        state = load_state()
        update_turn(state, turn_id, {'status': 'cancelled', 'error': CANCEL_ERROR, 'finished_at': now})
        save_state(state)
        emit_json({'status': 'OK', 'cancelled': True, 'turn_id': turn_id})
        return 0
    finally:
        release_lock(maint_id)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('message_file', nargs='?', help='UTF-8 file containing the exact message, or - for stdin')
    ap.add_argument('--new', action='store_true', help='start a new agy conversation')
    ap.add_argument('--model', default=DEFAULT_MODEL, help='agy model id for this turn (default: %(default)s)')
    ap.add_argument('--timeout', type=int, default=1800,
                    help='seconds before the local deadline kills the turn; 0 means unlimited (default: %(default)s)')
    ap.add_argument('--caller-session', '--dsh-session', dest='caller_session', default=None,
                    help='local DSH session id that owns the agy conversation binding')
    ap.add_argument('--source', default='unspecified', help='command|employee-center|skill|unspecified')
    ap.add_argument('--reset-session', dest='reset_session', default=None,
                    help='clear the agy conversation binding of this local DSH session and exit')
    ap.add_argument('--finalize-cancel', dest='finalize_cancel', default=None,
                    help='mark a running turn cancelled when its relay process is already dead')
    args = ap.parse_args()
    if args.timeout < 0:
        emit_json({'status': 'ERROR', 'code': 'invalid', 'error': 'timeout must be >= 0 (0 = unlimited)'})
        return 2

    if args.reset_session is not None:
        return do_reset_session(args.reset_session)
    if args.finalize_cancel is not None:
        return do_finalize_cancel(args.finalize_cancel)

    model = str(args.model or DEFAULT_MODEL).strip() or DEFAULT_MODEL
    source = normalize_source(args.source)

    caller = None
    if args.caller_session is not None:
        caller, err = validate_caller_session(args.caller_session)
        if err:
            emit_json({'status': 'ERROR', 'code': 'invalid', 'error': err})
            return 2

    if not args.message_file:
        emit_json({'status': 'ERROR', 'code': 'invalid', 'error': 'message file or - is required'})
        return 2

    if args.message_file == '-':
        message = sys.stdin.buffer.read().decode('utf-8', errors='replace')
    else:
        try:
            with open(args.message_file, 'rb') as f:
                message = f.read().decode('utf-8', errors='replace')
        except OSError as e:
            emit_json({'status': 'ERROR', 'code': 'invalid', 'error': 'cannot read message file: %s' % type(e).__name__})
            return 2
    if not message.strip():
        emit_json({'status': 'ERROR', 'code': 'empty-message', 'error': 'empty message'})
        return 2
    if utf16_length(message) > MAX_MESSAGE_CHARS:
        emit_json({'status': 'ERROR', 'code': 'too-long', 'error': TOO_LONG_ERROR})
        return 2

    os.makedirs(TURNS_DIR, exist_ok=True)
    turn_id = 'turn-' + time.strftime('%Y%m%d-%H%M%S') + '-' + secrets.token_hex(2)
    ok, holder = acquire_lock(turn_id)
    if not ok:
        emit_json(busy_payload(holder))
        return 2

    started_at = now_iso()
    turn_dir = os.path.join(TURNS_DIR, turn_id)
    events_path = os.path.join(turn_dir, 'events.jsonl')
    stderr_path = os.path.join(turn_dir, 'stderr.log')
    prompt_path = os.path.join(turn_dir, 'prompt.txt')
    meta_path = os.path.join(turn_dir, 'meta.json')
    raw_path = os.path.join(turn_dir, 'raw-stdout.log')
    cancel_flag = os.path.join(turn_dir, 'cancel.flag')
    state = load_state()

    if caller:
        # Open-turn registration: the binding and turn_ids are persisted while
        # holding the lock, before agy runs, so running/failed/cancelled turns
        # stay in the session thread.
        binding = ensure_binding(state, caller, started_at)
        conv = None if args.new else binding.get('conversation_id')
        if not isinstance(conv, str) or not conv.strip():
            conv = None
        turn_ids = binding.get('turn_ids')
        if not isinstance(turn_ids, list):
            turn_ids = []
            binding['turn_ids'] = turn_ids
        if turn_id in turn_ids:
            turn_ids.remove(turn_id)
        turn_ids.append(turn_id)
        if len(turn_ids) > MAX_BINDING_TURNS:
            del turn_ids[:len(turn_ids) - MAX_BINDING_TURNS]
        binding['last_turn_id'] = turn_id
        binding['updated_at'] = started_at
        binding['model'] = model
    else:
        # Legacy: global conversation, never writes bindings.
        binding = None
        conv = None if args.new else state.get('conversation_id')
        if not isinstance(conv, str) or not conv.strip():
            conv = None

    meta = {
        'turn_id': turn_id,
        'conversation_id': conv,
        'user_text': message,
        'status': 'running',
        'cwd': os.getcwd(),
        'model': model,
        'agy_pid': None,
        'relay_pid': os.getpid(),
        'exit_code': None,
        'started_at': started_at,
        'finished_at': None,
        'usage': None,
        'response': '',
        'duration_seconds': None,
        'num_turns': None,
        'error': None,
        'dsh_session_id': caller,
        'source': source,
        'cancel_requested': False,
    }
    turn_index = {
        'turn_id': turn_id,
        'conversation_id': conv,
        'status': 'running',
        'pid': os.getpid(),
        'started_at': started_at,
        'finished_at': None,
        'cwd': os.getcwd(),
        'error': None,
        'model': model,
        'dsh_session_id': caller,
        'source': source,
    }
    state['active_turn'] = turn_index
    state.setdefault('turns', []).insert(0, dict(turn_index))
    state['turns'] = state['turns'][:MAX_TURNS]

    proc = None
    status = 'failed'
    error = None
    error_code = 'failed'
    exit_code = None
    payload = None
    result_seen = False
    interrupted = False
    timed_out = False
    cancelled = False
    stderr_tail = ''
    try:
        os.makedirs(turn_dir, exist_ok=True)
        atomic_write_bytes(prompt_path, message.encode('utf-8'))
        open(events_path, 'a', encoding='utf-8').close()
        atomic_write_json(meta_path, meta)
        save_state(state)

        cmd = [AGY, '--output-format', 'stream-json', '--model', model]
        if conv:
            cmd += ['--conversation', conv]
        cmd += ['--print=' + message]

        spawn_exc = None
        try:
            with open(stderr_path, 'wb') as err_file:
                proc = subprocess.Popen(cmd, cwd=os.getcwd(), stdin=subprocess.DEVNULL,
                                        stdout=subprocess.PIPE, stderr=err_file)
        except (OSError, ValueError) as exc:
            spawn_exc = exc

        if spawn_exc is not None:
            proc = None
            status = 'failed'
            if is_too_long_error(spawn_exc):
                error_code = 'too-long'
                error = TOO_LONG_ERROR
            else:
                error_code = 'failed'
                error = 'relay error: %s: %s' % (type(spawn_exc).__name__, spawn_exc)
        else:
            meta['agy_pid'] = proc.pid
            atomic_write_json(meta_path, meta)

            lines = queue.Queue()
            reader = threading.Thread(target=reader_thread, args=(proc.stdout, lines), daemon=True)
            reader.start()
            # --timeout 0 = UNLIMITED: no local deadline; cooperative
            # cancel.flag / KeyboardInterrupt / child exit still end the loop.
            deadline = None if args.timeout == 0 else time.monotonic() + max(1, args.timeout)
            with open(events_path, 'a', encoding='utf-8', newline='\n') as evf, \
                    open(raw_path, 'ab') as rawf:
                while True:
                    # Cooperative cancel: Host writes turns/<turn_id>/cancel.flag.
                    try:
                        if os.path.exists(cancel_flag):
                            cancelled = True
                            break
                    except OSError:
                        pass
                    remaining = None if deadline is None else deadline - time.monotonic()
                    if remaining is not None and remaining <= 0:
                        timed_out = True
                        break
                    try:
                        raw = lines.get(timeout=POLL_SECONDS if remaining is None else min(remaining, POLL_SECONDS))
                    except queue.Empty:
                        continue
                    if raw is None:
                        break
                    rawf.write(raw)
                    rawf.flush()
                    text_line = raw.decode('utf-8', errors='replace').rstrip('\r\n')
                    if not text_line.strip():
                        continue
                    try:
                        obj = json.loads(text_line)
                    except Exception:
                        continue
                    if not isinstance(obj, dict):
                        continue
                    evf.write(text_line + '\n')
                    evf.flush()
                    ev = obj.get('event')
                    if ev == 'init':
                        init = obj.get('init') if isinstance(obj.get('init'), dict) else {}
                        cid = obj.get('conversation_id') or init.get('conversation_id')
                        if isinstance(cid, str) and cid.strip():
                            conv = cid.strip()
                            if write_back(state, meta, turn_id, cid, caller):
                                atomic_write_json(meta_path, meta)
                                save_state(state)
                    elif ev == 'result':
                        res = obj.get('result')
                        if isinstance(res, dict):
                            payload = res
                            result_seen = True
                            cid = res.get('conversation_id')
                            wrote = False
                            if isinstance(cid, str) and cid.strip():
                                conv = cid.strip()
                                wrote = write_back(state, meta, turn_id, cid, caller)
                            if not caller:
                                # last-agy.json belongs to the legacy global path only.
                                try:
                                    atomic_write_json(LAST, res)
                                except Exception:
                                    pass
                            if wrote:
                                atomic_write_json(meta_path, meta)
                                save_state(state)

            if timed_out or cancelled:
                kill_tree(proc)
            try:
                exit_code = proc.wait(timeout=15)
            except Exception:
                kill_tree(proc)
                try:
                    exit_code = proc.wait(timeout=5)
                except Exception:
                    exit_code = None
            stderr_tail = read_tail(stderr_path, 3000)

            if cancelled:
                status = 'cancelled'
                error = CANCEL_ERROR
                error_code = 'cancelled'
            elif timed_out:
                status = 'failed'
                error = 'agy timed out after %ss' % args.timeout
                error_code = 'timeout'
            elif result_seen and result_is_success(payload):
                status = 'completed'
                response = payload.get('response', '')
                meta['response'] = response
                meta['usage'] = payload.get('usage')
                meta['duration_seconds'] = payload.get('duration_seconds')
                meta['num_turns'] = payload.get('num_turns')
                meta['exit_code'] = exit_code
                meta['finished_at'] = now_iso()
                meta['status'] = status
                update_turn(state, turn_id, {'status': status, 'finished_at': meta['finished_at'], 'error': None})
                state['active_turn'] = dict(next((t for t in state['turns'] if t.get('turn_id') == turn_id), turn_index))
                atomic_write_json(meta_path, meta)
                save_state(state)
                try:
                    sys.stdout.buffer.write(response.encode('utf-8'))
                    sys.stdout.buffer.write(b'\n')
                    sys.stdout.buffer.flush()
                except BrokenPipeError:
                    pass
                return 0
            elif result_seen:
                status = 'failed'
                error_code = 'failed'
                error = error_from_result(payload, stderr_tail)
            else:
                status = 'failed'
                error_code = 'failed'
                if exit_code is None:
                    error = 'agy did not produce a result event'
                else:
                    error = 'agy exited without a result event (exit code %s)' % exit_code
                    if stderr_tail.strip():
                        error += ': ' + stderr_tail.strip()[-1500:]

    except KeyboardInterrupt:
        interrupted = True
        cancelled = True
        kill_tree(proc)
        try:
            exit_code = proc.wait(timeout=10) if proc else None
        except Exception:
            exit_code = None
        status = 'cancelled'
        error = 'cancelled by KeyboardInterrupt'
        error_code = 'cancelled'
    except Exception as e:
        kill_tree(proc)
        status = 'failed'
        error_code = 'failed'
        error = 'relay error: %s: %s' % (type(e).__name__, e)
    finally:
        try:
            finished_at = now_iso()
            # Closing-phase write-back: covers the rare case where meta already
            # knows a conversation id although no init/result event arrived.
            if meta.get('conversation_id'):
                write_back(state, meta, turn_id, meta['conversation_id'], caller)
            meta['status'] = status
            meta['finished_at'] = finished_at
            meta['exit_code'] = exit_code
            meta['error'] = error
            meta['cancel_requested'] = bool(cancelled)
            update_turn(state, turn_id, {'status': status, 'finished_at': finished_at, 'error': error})
            for t in state.get('turns', []):
                if isinstance(t, dict) and t.get('turn_id') == turn_id:
                    state['active_turn'] = dict(t)
                    break
            try:
                if os.path.isdir(turn_dir):
                    atomic_write_json(meta_path, meta)
            except Exception:
                pass
            save_state(state)
        except Exception:
            pass
        release_lock(turn_id)

    # Failure path keeps the old relay contract: an error JSON on stdout, non-zero exit.
    if interrupted or cancelled:
        out = {'status': 'CANCELLED', 'code': 'cancelled', 'error': error}
        if payload is not None:
            out['agy_status'] = payload.get('status')
        if conv:
            out['conversation_id'] = conv
        emit_json(out)
        return 130

    out = {'status': 'ERROR', 'code': error_code, 'error': error}
    if payload is not None:
        out['agy_status'] = payload.get('status')
    if conv:
        out['conversation_id'] = conv
    emit_json(out)
    return 3 if timed_out else 1


if __name__ == '__main__':
    sys.exit(main())
