# -*- coding: utf-8 -*-
"""Contract tests for relay.py (employee center v1, stage 1).

Run:  python test/test_relay_contract.py

No real agy call and no quota use: DSH_AGY_CLI points to a fake agy (.cmd
wrapper + Python script) in a temp dir, and DSH_HOME / DSH_AGY_BRIDGE_DIR point
to temp dirs.  The two legacy files next to relay.py (agy-conversation.json and
last-agy.json) are backed up before the run and restored byte-for-byte in
tearDownClass, because the legacy path intentionally writes to its real
compatibility location.
"""
import ctypes
import importlib.util
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
RELAY = os.path.abspath(os.path.join(HERE, '..', 'bridge', 'relay.py'))
MCP_DIR = os.path.dirname(RELAY)
DEFAULT_MODEL = 'gemini-4-neon-high'
TOO_LONG_ERROR = '消息过长，请拆段发送或放到文件里'
LEGACY_FILES = [
    os.path.join(MCP_DIR, 'agy-conversation.json'),
    os.path.join(MCP_DIR, 'last-agy.json'),
]

FAKE_AGY = r'''
import json, os, sys, time

def main():
    plan_path = os.environ.get('FAKE_AGY_PLAN')
    plan = {}
    if plan_path:
        try:
            with open(plan_path, 'r', encoding='utf-8') as f:
                plan = json.load(f)
        except Exception:
            plan = {}
    argv = sys.argv[1:]
    prompt = ''
    for a in argv:
        if a.startswith('--print='):
            prompt = a[len('--print='):]
    rec = plan.get('record')
    if rec:
        with open(rec, 'a', encoding='utf-8') as f:
            f.write(json.dumps({'argv': argv, 'prompt': prompt}, ensure_ascii=False) + '\n')
    conv = None
    if '--conversation' in argv:
        i = argv.index('--conversation')
        if i + 1 < len(argv):
            conv = argv[i + 1]
    if plan.get('use_existing', True) and conv:
        cid = conv
    else:
        cid = plan.get('cid') or 'conv-new'
    out = sys.stdout

    def emit(obj):
        out.write(json.dumps(obj, ensure_ascii=False) + '\n')
        out.flush()

    if plan.get('init_delay'):
        time.sleep(float(plan['init_delay']))
    if plan.get('emit_init', True):
        emit({'event': 'init', 'conversation_id': cid,
              'init': {'cwd': os.getcwd(), 'permission_mode': 'accept-edits', 'tools': []}})
    for i in range(int(plan.get('steps', 2))):
        emit({'event': 'step_update', 'conversation_id': cid, 'step_index': i,
              'state': 'ACTIVE', 'step_type': 'agent_response', 'text_delta': 'part%i' % i})
        emit({'event': 'step_update', 'conversation_id': cid, 'step_index': i,
              'state': 'DONE', 'step_type': 'agent_response'})
    if plan.get('sleep'):
        time.sleep(float(plan['sleep']))
    if plan.get('error'):
        emit({'event': 'result', 'result': {'conversation_id': cid, 'status': 'ERROR', 'error': plan['error']}})
        return 0
    emit({'event': 'result', 'result': {
        'conversation_id': cid, 'status': 'SUCCESS',
        'response': plan.get('response', 'reply:' + prompt[:80]),
        'duration_seconds': 0.01, 'num_turns': 1,
        'usage': {'input_tokens': 1, 'output_tokens': 1}}})
    return 0

if __name__ == '__main__':
    sys.exit(main())
'''

FAKE_LAUNCHER_CS = r'''
using System;
using System.Diagnostics;
using System.Text;
class FakeAgyLauncher {
    static string Quote(string a) {
        if (a.Length == 0) return "\"\"";
        bool need = false;
        foreach (char c in a) {
            if (c == ' ' || c == '\t' || c == '"' || c == '\n' || c == '\r') { need = true; break; }
        }
        if (!need) return a;
        StringBuilder sb = new StringBuilder();
        sb.Append('"');
        int bs = 0;
        foreach (char c in a) {
            if (c == '\\') { bs++; continue; }
            if (c == '"') { sb.Append('\\', bs * 2 + 1); sb.Append('"'); bs = 0; continue; }
            sb.Append('\\', bs); bs = 0; sb.Append(c);
        }
        sb.Append('\\', bs * 2);
        sb.Append('"');
        return sb.ToString();
    }
    static int Main(string[] args) {
        ProcessStartInfo psi = new ProcessStartInfo();
        psi.FileName = @__PYTHON__;
        StringBuilder sb = new StringBuilder();
        sb.Append(Quote(@__SCRIPT__));
        foreach (string a in args) { sb.Append(' '); sb.Append(Quote(a)); }
        psi.Arguments = sb.ToString();
        psi.UseShellExecute = false;
        Process p = Process.Start(psi);
        p.WaitForExit();
        return p.ExitCode;
    }
}
'''


def read_json(path):
    try:
        with io.open(path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return None


def read_bytes(path):
    try:
        with open(path, 'rb') as f:
            return f.read()
    except OSError:
        return None


def _wait_alive(pid):
    if not isinstance(pid, int) or pid <= 0:
        return False
    if os.name != 'nt':
        try:
            os.kill(pid, 0)
            return True
        except OSError:
            return False
    PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
    STILL_ACTIVE = 259
    kernel32 = ctypes.windll.kernel32
    handle = kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
    if not handle:
        return False
    try:
        code = ctypes.c_ulong()
        if kernel32.GetExitCodeProcess(handle, ctypes.byref(code)):
            return code.value == STILL_ACTIVE
        return False
    finally:
        kernel32.CloseHandle(handle)


class RelayContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root = tempfile.mkdtemp(prefix='relay-contract-')
        cls.backup = {p: read_bytes(p) for p in LEGACY_FILES}
        cls.fake_py = os.path.join(cls.root, 'fake_agy.py')
        with io.open(cls.fake_py, 'w', encoding='utf-8', newline='\n') as f:
            f.write(FAKE_AGY)
        cls.fake_cmd = os.path.join(cls.root, 'fake_agy.cmd')
        with io.open(cls.fake_cmd, 'w', encoding='ascii', newline='\r\n') as f:
            f.write('@echo off\n"%s" "%s" %%*\n' % (sys.executable, cls.fake_py))
        # Prefer a tiny real .exe launcher (compiled with the built-in .NET
        # Framework csc) so 30,000-char command lines and multiline arguments
        # are not mangled by cmd.exe's 8191-char limit.  Fall back to the .cmd
        # wrapper when csc is unavailable.
        cls.fake_exe = None
        csc = None
        for candidate in (
                r'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe',
                r'C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe'):
            if os.path.exists(candidate):
                csc = candidate
                break
        if csc:
            cs_path = os.path.join(cls.root, 'fake_launcher.cs')
            exe_path = os.path.join(cls.root, 'fake_agy.exe')
            source = FAKE_LAUNCHER_CS.replace('__PYTHON__', sys.executable.replace('"', '""'))
            source = source.replace('__SCRIPT__', cls.fake_py.replace('"', '""'))
            with io.open(cs_path, 'w', encoding='utf-8') as f:
                f.write(source)
            try:
                subprocess.run([csc, '/nologo', '/out:' + exe_path, cs_path],
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=60)
                if os.path.exists(exe_path):
                    cls.fake_exe = exe_path
            except Exception:
                cls.fake_exe = None
        cls.fake_agy = cls.fake_exe or cls.fake_cmd
        cls._plan_n = 0
        # Read-only snapshot of the real bridge state so the test can prove it
        # was not touched.
        cls.real_state_path = os.path.join(os.path.expanduser('~'), '.dsh', 'agy-bridge', 'relay-state.json')
        cls.real_state_before = read_bytes(cls.real_state_path)

    @classmethod
    def tearDownClass(cls):
        for path, data in cls.backup.items():
            try:
                if data is None:
                    if os.path.exists(path):
                        os.remove(path)
                else:
                    with open(path, 'wb') as f:
                        f.write(data)
            except OSError:
                pass
        after = read_bytes(cls.real_state_path)
        if after != cls.real_state_before:
            print('NOTE: real relay-state.json changed during the test run (another process?)', file=sys.stderr)
        shutil.rmtree(cls.root, ignore_errors=True)

    def setUp(self):
        tag = self._testMethodName
        self.bridge = os.path.join(self.root, 'bridge-' + tag)
        self.home = os.path.join(self.root, 'home-' + tag)
        self.rec_dir = os.path.join(self.root, 'rec-' + tag)
        os.makedirs(self.rec_dir, exist_ok=True)
        if not tag.startswith('test_07'):
            # Seed an empty bridge state so load_state() does not migrate the
            # real legacy agy-conversation.json into the temp bridge.
            self.seed_state({'version': 1, 'conversation_id': None, 'active_turn': None, 'turns': []})
        self.addCleanup(self._kill_leftovers)

    def seed_state(self, state):
        os.makedirs(self.bridge, exist_ok=True)
        with io.open(os.path.join(self.bridge, 'relay-state.json'), 'w', encoding='utf-8') as f:
            json.dump(state, f, ensure_ascii=False)

    def _kill_leftovers(self):
        # Safety net: never leave a fake relay/agy process running.
        lock = read_json(os.path.join(self.bridge, 'relay.lock'))
        if isinstance(lock, dict) and _wait_alive(lock.get('pid')):
            try:
                subprocess.run(['taskkill', '/PID', str(lock['pid']), '/T', '/F'],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
            except Exception:
                pass

    # ---- helpers ---------------------------------------------------------
    def plan(self, **kw):
        type(self)._plan_n += 1
        path = os.path.join(self.root, 'plan-%d.json' % type(self)._plan_n)
        with io.open(path, 'w', encoding='utf-8') as f:
            json.dump(kw, f, ensure_ascii=False)
        return path

    def rec(self, name):
        return os.path.join(self.rec_dir, name + '.jsonl')

    def records(self, path):
        if not os.path.exists(path):
            return []
        out = []
        with io.open(path, 'r', encoding='utf-8') as f:
            for line in f:
                if line.strip():
                    out.append(json.loads(line))
        return out

    def env(self, plan_path=None):
        env = os.environ.copy()
        env['DSH_HOME'] = self.home
        env['DSH_AGY_BRIDGE_DIR'] = self.bridge
        env['DSH_AGY_CLI'] = type(self).fake_agy
        env['PYTHONUTF8'] = '1'
        env['PYTHONIOENCODING'] = 'utf-8'
        if plan_path:
            env['FAKE_AGY_PLAN'] = plan_path
        return env

    def run_relay(self, args, message=None, plan=None, timeout=60, cwd=None):
        proc = subprocess.run(
            [sys.executable, RELAY] + list(args),
            input=(message.encode('utf-8') if message is not None else b''),
            stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            env=self.env(plan), cwd=cwd or self.root, timeout=timeout)
        return (proc.returncode, proc.stdout.decode('utf-8', errors='replace'),
                proc.stderr.decode('utf-8', errors='replace'))

    def run_json(self, args, message=None, plan=None, timeout=60):
        rc, out, err = self.run_relay(args, message=message, plan=plan, timeout=timeout)
        try:
            payload = json.loads(out.strip().splitlines()[-1]) if out.strip() else None
        except Exception:
            payload = None
        return rc, payload, out, err

    def spawn_bg(self, args, message, plan):
        proc = subprocess.Popen(
            [sys.executable, RELAY] + list(args),
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            env=self.env(plan), cwd=self.root)
        proc.stdin.write(message.encode('utf-8'))
        proc.stdin.close()
        return proc

    def state(self):
        return read_json(os.path.join(self.bridge, 'relay-state.json'))

    def meta(self, turn_id):
        return read_json(os.path.join(self.bridge, 'turns', turn_id, 'meta.json'))

    def lock_exists(self):
        return os.path.exists(os.path.join(self.bridge, 'relay.lock'))

    def wait_until(self, predicate, timeout=20, what='condition'):
        deadline = time.time() + timeout
        while time.time() < deadline:
            try:
                if predicate():
                    return
            except Exception:
                pass
            time.sleep(0.05)
        self.fail('timed out waiting for ' + what)

    def wait_running(self, timeout=25):
        found = {}

        def check():
            st = self.state() or {}
            active = st.get('active_turn') or {}
            tid = active.get('turn_id')
            if active.get('status') == 'running' and tid:
                meta = self.meta(tid)
                if isinstance(meta, dict) and meta.get('agy_pid'):
                    found['tid'] = tid
                    return True
            return False

        self.wait_until(check, timeout=timeout, what='a running relay turn')
        return found['tid']

    def cancel_running(self, proc, turn_id, timeout=20):
        flag = os.path.join(self.bridge, 'turns', turn_id, 'cancel.flag')
        with io.open(flag, 'w', encoding='utf-8') as f:
            json.dump({'requested_at': 'test', 'by': 'test'}, f)
        out, err = proc.communicate(timeout=timeout)
        return proc.returncode, out.decode('utf-8', errors='replace'), err.decode('utf-8', errors='replace')

    # ---- ① caller binding / continue / --new -----------------------------
    def test_01_caller_binding_continue_and_new(self):
        s = 'session-A'
        rec = self.rec('caller')

        rc, out, err = self.run_relay(['-', '--caller-session', s, '--source', 'command'],
                                      message='hello one', plan=self.plan(record=rec, cid='conv-A1', steps=1))
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(out.strip(), 'reply:hello one')
        st = self.state()
        b = st['bindings'][s]
        self.assertEqual(b['conversation_id'], 'conv-A1')
        self.assertEqual(len(b['turn_ids']), 1)
        self.assertEqual(b['last_turn_id'], b['turn_ids'][0])
        self.assertEqual(b['model'], DEFAULT_MODEL)
        self.assertIsNone(b['reset_at'])
        self.assertEqual(b['previous_conversation_ids'], [])
        self.assertIsNone(st.get('conversation_id'))
        self.assertEqual(st['active_turn']['turn_id'], b['last_turn_id'])
        self.assertEqual(st['turns'][0]['turn_id'], b['last_turn_id'])
        meta = self.meta(b['last_turn_id'])
        self.assertEqual(meta['dsh_session_id'], s)
        self.assertEqual(meta['source'], 'command')
        self.assertEqual(meta['conversation_id'], 'conv-A1')
        self.assertEqual(meta['model'], DEFAULT_MODEL)
        self.assertIsInstance(meta['relay_pid'], int)
        self.assertEqual(st['turns'][0]['dsh_session_id'], s)
        self.assertEqual(st['turns'][0]['source'], 'command')
        self.assertFalse(self.lock_exists())

        # Round two reuses conv-A1: the fake agy must receive --conversation conv-A1.
        rc, out, err = self.run_relay(['-', '--caller-session', s], message='hello two',
                                      plan=self.plan(record=rec, steps=1))
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(out.strip(), 'reply:hello two')
        argv2 = self.records(rec)[-1]['argv']
        self.assertIn('--conversation', argv2)
        self.assertEqual(argv2[argv2.index('--conversation') + 1], 'conv-A1')
        st = self.state()
        b = st['bindings'][s]
        self.assertEqual(b['conversation_id'], 'conv-A1')
        self.assertEqual(len(b['turn_ids']), 2)
        self.assertEqual(b['last_turn_id'], b['turn_ids'][1])
        self.assertEqual(b['previous_conversation_ids'], [])
        self.assertEqual(st['turns'][0]['turn_id'], b['turn_ids'][1])
        self.assertEqual(st['turns'][0]['conversation_id'], 'conv-A1')
        self.assertEqual(self.meta(b['turn_ids'][1])['conversation_id'], 'conv-A1')

        # Round three with --new: no --conversation, new cid, old cid in previous.
        rc, out, err = self.run_relay(['-', '--caller-session', s, '--new'], message='fresh start',
                                      plan=self.plan(record=rec, cid='conv-A2', use_existing=False, steps=1))
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(out.strip(), 'reply:fresh start')
        argv3 = self.records(rec)[-1]['argv']
        self.assertNotIn('--conversation', argv3)
        st = self.state()
        b = st['bindings'][s]
        self.assertEqual(b['conversation_id'], 'conv-A2')
        self.assertEqual(b['previous_conversation_ids'], ['conv-A1'])
        self.assertEqual(len(b['turn_ids']), 3)
        self.assertEqual(b['last_turn_id'], b['turn_ids'][2])
        self.assertEqual(self.meta(b['turn_ids'][2])['conversation_id'], 'conv-A2')
        self.assertIsNone(st.get('conversation_id'))

        # --dsh-session alias maps to the same binding mechanism.
        rc, out, err = self.run_relay(['-', '--dsh-session', 'session-alias', '--source', 'skill'],
                                      message='alias hi', plan=self.plan(cid='conv-alias', steps=1))
        self.assertEqual(rc, 0, (out, err))
        st = self.state()
        self.assertEqual(st['bindings']['session-alias']['conversation_id'], 'conv-alias')
        tid = st['bindings']['session-alias']['last_turn_id']
        self.assertEqual(self.meta(tid)['dsh_session_id'], 'session-alias')
        self.assertEqual(self.meta(tid)['source'], 'skill')

    # ---- ② legacy zero pollution -----------------------------------------
    def test_02_legacy_zero_pollution(self):
        rec = self.rec('legacy')
        rc, out, err = self.run_relay(['-'], message='legacy msg',
                                      plan=self.plan(record=rec, cid='conv-legacy-1', steps=1))
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(out.strip(), 'reply:legacy msg')
        st1 = self.state()
        self.assertEqual(st1['conversation_id'], 'conv-legacy-1')
        self.assertNotIn('bindings', st1)
        legacy_file = os.path.join(MCP_DIR, 'agy-conversation.json')
        last_file = os.path.join(MCP_DIR, 'last-agy.json')
        self.assertEqual(read_json(legacy_file), {'conversation_id': 'conv-legacy-1'})
        self.assertIsInstance(read_json(last_file), dict)
        before_legacy = read_bytes(legacy_file)
        before_last = read_bytes(last_file)
        before_conv = st1['conversation_id']

        # Several caller turns, including --new, on two sessions.
        rc, out, err = self.run_relay(['-', '--caller-session', 'S1'], message='c1',
                                      plan=self.plan(record=rec, cid='conv-B1', steps=0, response='r1'))
        self.assertEqual(rc, 0, (out, err))
        rc, out, err = self.run_relay(['-', '--caller-session', 'S1'], message='c2',
                                      plan=self.plan(record=rec, steps=0, response='r2'))
        self.assertEqual(rc, 0, (out, err))
        rc, out, err = self.run_relay(['-', '--caller-session', 'S1', '--new'], message='c3',
                                      plan=self.plan(record=rec, cid='conv-B2', use_existing=False, steps=0, response='r3'))
        self.assertEqual(rc, 0, (out, err))
        rc, out, err = self.run_relay(['-', '--caller-session', 'S2', '--source', 'employee-center'], message='c4',
                                      plan=self.plan(record=rec, cid='conv-C1', steps=0, response='r4'))
        self.assertEqual(rc, 0, (out, err))

        st2 = self.state()
        self.assertEqual(st2['conversation_id'], before_conv)
        self.assertEqual(read_bytes(legacy_file), before_legacy)
        self.assertEqual(read_bytes(last_file), before_last)
        self.assertEqual(set(st2['bindings'].keys()), {'S1', 'S2'})
        self.assertEqual(st2['bindings']['S1']['conversation_id'], 'conv-B2')
        self.assertEqual(st2['bindings']['S1']['previous_conversation_ids'], ['conv-B1'])
        self.assertEqual(st2['bindings']['S2']['conversation_id'], 'conv-C1')

        # A later legacy turn still continues the untouched legacy conversation.
        rc, out, err = self.run_relay(['-'], message='legacy two', plan=self.plan(record=rec, steps=0, response='r5'))
        self.assertEqual(rc, 0, (out, err))
        argv = self.records(rec)[-1]['argv']
        self.assertEqual(argv[argv.index('--conversation') + 1], 'conv-legacy-1')
        st3 = self.state()
        self.assertEqual(st3['bindings']['S1']['conversation_id'], 'conv-B2')
        self.assertEqual(st3['bindings']['S2']['conversation_id'], 'conv-C1')

    # ---- ③ >50 turns on one binding --------------------------------------
    def test_03_binding_keeps_more_than_50_turns(self):
        s = 'session-many'
        rec = self.rec('many')
        for i in range(55):
            kwargs = {'record': rec, 'steps': 0, 'response': 'r%d' % i}
            if i == 0:
                kwargs['cid'] = 'conv-many'
                kwargs['use_existing'] = False
            rc, out, err = self.run_relay(['-', '--caller-session', s], message='m%d' % i,
                                          plan=self.plan(**kwargs), timeout=30)
            self.assertEqual(rc, 0, (i, out, err))
            self.assertEqual(out.strip(), 'r%d' % i)
        st = self.state()
        b = st['bindings'][s]
        self.assertEqual(len(b['turn_ids']), 55)
        self.assertEqual(len(set(b['turn_ids'])), 55)
        self.assertEqual(len(st['turns']), 50)
        self.assertLessEqual(len(st['turns']), 50)
        self.assertEqual(st['turns'][0]['turn_id'], b['turn_ids'][-1])
        self.assertEqual(st['turns'][-1]['turn_id'], b['turn_ids'][-50])
        self.assertEqual(st['turns'][0]['conversation_id'], 'conv-many')
        self.assertFalse(self.lock_exists())
        # Every bind turn has its meta on disk.
        for tid in b['turn_ids']:
            self.assertEqual(self.meta(tid)['dsh_session_id'], s)

    # ---- ④ cooperative cancel --------------------------------------------
    def test_04_cancel_flag_cancels_and_releases_lock(self):
        s = 'session-cancel'
        proc = self.spawn_bg(['-', '--caller-session', s, '--source', 'employee-center'], 'long task',
                             self.plan(cid='conv-cancel', steps=1, sleep=60))
        turn_id = self.wait_running()
        self.wait_until(lambda: (self.meta(turn_id) or {}).get('conversation_id') == 'conv-cancel',
                        what='init event write-back')
        self.assertTrue(self.lock_exists())
        started = time.time()
        rc, out, err = self.cancel_running(proc, turn_id)
        elapsed = time.time() - started
        self.assertEqual(rc, 130, (rc, out, err))
        self.assertLess(elapsed, 10, 'cancel.flag should wake the relay quickly')
        payload = json.loads(out.strip().splitlines()[-1])
        self.assertEqual(payload['status'], 'CANCELLED')
        self.assertEqual(payload['code'], 'cancelled')
        self.assertEqual(payload['error'], 'cancelled by caller')
        self.assertNotIn('agy_status', payload)
        meta = self.meta(turn_id)
        self.assertEqual(meta['status'], 'cancelled')
        self.assertEqual(meta['error'], 'cancelled by caller')
        self.assertIsNotNone(meta['finished_at'])
        self.assertIn('exit_code', meta)
        self.assertTrue(meta['cancel_requested'])
        self.assertFalse(_wait_alive(meta['agy_pid']), 'agy child should be dead after cancel')
        st = self.state()
        self.assertEqual(st['turns'][0]['turn_id'], turn_id)
        self.assertEqual(st['turns'][0]['status'], 'cancelled')
        self.assertEqual(st['active_turn']['status'], 'cancelled')
        b = st['bindings'][s]
        self.assertEqual(b['conversation_id'], 'conv-cancel')
        self.assertEqual(b['turn_ids'], [turn_id])
        self.assertFalse(self.lock_exists(), 'relay.lock must be removed on cancel')

        # Next turn works immediately and continues the same conversation.
        rec = self.rec('after-cancel')
        rc, out, err = self.run_relay(['-', '--caller-session', s], message='again',
                                      plan=self.plan(record=rec, steps=1, response='ok-after-cancel'), timeout=30)
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(out.strip(), 'ok-after-cancel')
        argv = self.records(rec)[-1]['argv']
        self.assertEqual(argv[argv.index('--conversation') + 1], 'conv-cancel')
        st = self.state()
        b = st['bindings'][s]
        self.assertEqual(len(b['turn_ids']), 2)
        self.assertEqual(b['turn_ids'][0], turn_id)
        self.assertEqual(b['last_turn_id'], b['turn_ids'][1])
        self.assertFalse(self.lock_exists())

    # ---- ⑤ --reset-session ------------------------------------------------
    def test_05_reset_session_busy_and_reset_semantics(self):
        # A legacy turn first, so we can check reset never touches the legacy conversation.
        rc, out, err = self.run_relay(['-'], message='legacy seed',
                                      plan=self.plan(cid='conv-legacy-seed', steps=0, response='seed'))
        self.assertEqual(rc, 0, (out, err))

        s = 'session-reset'
        rc, out, err = self.run_relay(['-', '--caller-session', s], message='first',
                                      plan=self.plan(cid='conv-reset-1', steps=0, response='one'))
        self.assertEqual(rc, 0, (out, err))
        rc, out, err = self.run_relay(['-', '--caller-session', s], message='second',
                                      plan=self.plan(steps=0, response='two'))
        self.assertEqual(rc, 0, (out, err))
        st = self.state()
        old_turn_ids = list(st['bindings'][s]['turn_ids'])
        self.assertEqual(len(old_turn_ids), 2)
        self.assertEqual(st['bindings'][s]['conversation_id'], 'conv-reset-1')

        # (a) busy while a long turn holds the lock, even for another session.
        proc = self.spawn_bg(['-', '--caller-session', 'S-busy'], 'long task',
                             self.plan(cid='conv-busy', steps=0, sleep=60))
        long_turn = self.wait_running()
        self.wait_until(lambda: (self.meta(long_turn) or {}).get('conversation_id') == 'conv-busy',
                        what='busy turn init')
        state_path = os.path.join(self.bridge, 'relay-state.json')
        before = read_bytes(state_path)
        rc, payload, out, err = self.run_json(['--reset-session', s])
        self.assertEqual(rc, 2, (out, err))
        self.assertEqual(payload['status'], 'ERROR')
        self.assertEqual(payload['code'], 'busy')
        self.assertEqual(read_bytes(state_path), before, 'busy reset must not write any file')
        rc, payload, out, err = self.run_json(['--reset-session', 'S-other'])
        self.assertEqual(rc, 2, (out, err))
        self.assertEqual(payload['code'], 'busy')
        self.assertEqual(read_bytes(state_path), before)
        self.assertNotIn('S-other', self.state().get('bindings', {}))
        rc, out, err = self.cancel_running(proc, long_turn)
        self.assertEqual(rc, 130, (rc, out, err))

        # (b) free lock: reset moves old conversation to previous, clears thread.
        rc, payload, out, err = self.run_json(['--reset-session', s])
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(payload, {'status': 'OK', 'reset': True, 'dsh_session_id': s,
                                   'previous_conversation_id': 'conv-reset-1'})
        self.assertFalse(self.lock_exists())
        st = self.state()
        b = st['bindings'][s]
        self.assertIsNone(b['conversation_id'])
        self.assertIsNotNone(b['reset_at'])
        self.assertIsNotNone(b['updated_at'])
        self.assertIsNone(b['last_turn_id'])
        self.assertEqual(b['turn_ids'], [])
        self.assertEqual(b['previous_conversation_ids'], ['conv-reset-1'])
        self.assertEqual(st['conversation_id'], 'conv-legacy-seed')
        self.assertEqual(read_json(os.path.join(MCP_DIR, 'agy-conversation.json')),
                         {'conversation_id': 'conv-legacy-seed'})
        # Old turns stay on disk / in the global index.
        self.assertTrue(os.path.isdir(os.path.join(self.bridge, 'turns', old_turn_ids[0])))
        self.assertEqual(len(st['turns']), 4)  # legacy seed + 2 session turns + busy long turn
        self.assertEqual(st['turns'][0]['turn_id'], long_turn)

        # (c) after reset the next turn opens a brand new agy conversation and
        # the binding thread starts empty (the old turn's finally does not exist
        # in this single-process sequential flow: it already exited and was
        # reset under the lock).
        rec = self.rec('after-reset')
        rc, out, err = self.run_relay(['-', '--caller-session', s], message='fresh',
                                      plan=self.plan(record=rec, cid='conv-reset-2', use_existing=False,
                                                     steps=0, response='fresh-ok'))
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(out.strip(), 'fresh-ok')
        argv = self.records(rec)[-1]['argv']
        self.assertNotIn('--conversation', argv)
        st = self.state()
        b = st['bindings'][s]
        self.assertEqual(b['conversation_id'], 'conv-reset-2')
        self.assertEqual(len(b['turn_ids']), 1)
        new_turn = b['turn_ids'][0]
        self.assertNotIn(new_turn, old_turn_ids)
        self.assertEqual(b['last_turn_id'], new_turn)
        self.assertEqual(b['previous_conversation_ids'], ['conv-reset-1'])
        self.assertIsNotNone(b['reset_at'])
        self.assertEqual(st['conversation_id'], 'conv-legacy-seed')

        # (d) reset of a session without any binding creates it, previous = null.
        rc, payload, out, err = self.run_json(['--reset-session', 'S-brand-new'])
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(payload['previous_conversation_id'], None)
        st = self.state()
        b = st['bindings']['S-brand-new']
        self.assertIsNone(b['conversation_id'])
        self.assertEqual(b['turn_ids'], [])
        self.assertIsNotNone(b['reset_at'])

        # (e) invalid reset argument.
        rc, payload, out, err = self.run_json(['--reset-session', ''])
        self.assertEqual(rc, 2)
        self.assertEqual(payload['code'], 'invalid')

    # ---- ⑥ --finalize-cancel ----------------------------------------------
    def test_06_finalize_cancel_dead_pid(self):
        s = 'session-finalize'
        proc = self.spawn_bg(['-', '--caller-session', s], 'long task',
                             self.plan(cid='conv-finalize', steps=1, sleep=60))
        turn_id = self.wait_running()
        self.wait_until(lambda: (self.meta(turn_id) or {}).get('conversation_id') == 'conv-finalize',
                        what='init event write-back')
        meta = self.meta(turn_id)
        relay_pid = meta['relay_pid']
        self.assertTrue(self.lock_exists())

        # While the relay is alive, finalize must refuse (lock is held -> busy).
        rc, payload, out, err = self.run_json(['--finalize-cancel', turn_id])
        self.assertEqual(rc, 2, (out, err))
        self.assertEqual(payload['code'], 'busy')

        # Hard-kill the relay tree (simulates Host fallback / crash): lock and
        # meta are left behind with a dead relay pid.
        subprocess.run(['taskkill', '/PID', str(relay_pid), '/T', '/F'],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
        try:
            proc.wait(timeout=10)
        except Exception:
            pass
        for pipe in (proc.stdin, proc.stdout, proc.stderr):
            try:
                if pipe:
                    pipe.close()
            except Exception:
                pass
        self.wait_until(lambda: not _wait_alive(relay_pid), what='relay process death')
        self.assertTrue(self.lock_exists())
        self.assertEqual(self.meta(turn_id)['status'], 'running')

        rc, payload, out, err = self.run_json(['--finalize-cancel', turn_id])
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(payload, {'status': 'OK', 'cancelled': True, 'turn_id': turn_id})
        self.assertFalse(self.lock_exists())
        meta = self.meta(turn_id)
        self.assertEqual(meta['status'], 'cancelled')
        self.assertEqual(meta['error'], 'cancelled by caller')
        self.assertIsNotNone(meta['finished_at'])
        st = self.state()
        self.assertEqual(st['turns'][0]['status'], 'cancelled')
        self.assertEqual(st['active_turn']['status'], 'cancelled')
        self.assertEqual(st['active_turn']['error'], 'cancelled by caller')
        self.assertEqual(st['bindings'][s]['conversation_id'], 'conv-finalize')
        self.assertEqual(st['bindings'][s]['turn_ids'], [turn_id])

        # Terminal now: a second call reports already_final.
        rc, payload, out, err = self.run_json(['--finalize-cancel', turn_id])
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(payload, {'status': 'OK', 'already_final': True, 'turn_status': 'cancelled'})

        # Immediately usable afterwards.
        rc, out, err = self.run_relay(['-', '--caller-session', s], message='after finalize',
                                      plan=self.plan(steps=0, response='after-finalize-ok'), timeout=30)
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(out.strip(), 'after-finalize-ok')

        # Unknown turn id is a controlled error.
        rc, payload, out, err = self.run_json(['--finalize-cancel', 'turn-does-not-exist'])
        self.assertEqual(rc, 1)
        self.assertEqual(payload['code'], 'invalid')

    # ---- ⑦ too-long --------------------------------------------------------
    def test_07_too_long_rejected_before_lock_and_agy(self):
        rec = self.rec('too-long')
        msg = 'a' * 35000
        rc, payload, out, err = self.run_json(['-', '--caller-session', 'S-long'], message=msg,
                                              plan=self.plan(record=rec))
        self.assertEqual(rc, 2, (out, err))
        self.assertEqual(payload, {'status': 'ERROR', 'code': 'too-long', 'error': TOO_LONG_ERROR})
        self.assertFalse(self.lock_exists())
        turns_dir = os.path.join(self.bridge, 'turns')
        self.assertTrue((not os.path.exists(turns_dir)) or os.listdir(turns_dir) == [])
        self.assertFalse(os.path.exists(rec), 'agy must not be started for too-long messages')
        self.assertFalse(os.path.exists(os.path.join(self.bridge, 'relay-state.json')))

        # Legacy too-long is rejected the same way.
        rc, payload, out, err = self.run_json(['-'], message=msg, plan=self.plan(record=rec))
        self.assertEqual(rc, 2, (out, err))
        self.assertEqual(payload['code'], 'too-long')
        self.assertFalse(os.path.exists(rec))

        # UTF-16 code units are counted: 15001 emoji = 30002 units.
        rc, payload, out, err = self.run_json(['-'], message=u'\U0001F600' * 15001,
                                              plan=self.plan(record=rec))
        self.assertEqual(rc, 2, (out, err))
        self.assertEqual(payload['code'], 'too-long')

        # Boundary: exactly 30000 units is accepted.  Only the .exe launcher
        # can carry a 30,000-char argument (cmd.exe caps at 8191).
        if type(self).fake_exe:
            rc, out, err = self.run_relay(['-', '--caller-session', 'S-big'], message='b' * 30000,
                                          plan=self.plan(record=rec, steps=0, response='big-ok', cid='conv-big'),
                                          timeout=60)
            self.assertEqual(rc, 0, (out, err))
            self.assertEqual(out.strip(), 'big-ok')
        else:
            rc, payload, out, err = self.run_json(['-', '--caller-session', 'S-big'], message='b' * 30000,
                                                  plan=self.plan(record=rec, steps=0, response='big-ok', cid='conv-big'),
                                                  timeout=60)
            self.assertNotEqual(payload.get('code') if payload else None, 'too-long')

        # Unit-check the WinError 206 classification helper.
        spec = importlib.util.spec_from_file_location('relay_contract_module', RELAY)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        self.assertTrue(mod.is_too_long_error(OSError(206, 'filename or extension is too long')))
        self.assertTrue(mod.is_too_long_error(OSError('[WinError 206] The filename or extension is too long')))
        self.assertFalse(mod.is_too_long_error(OSError(2, 'cannot find the file specified')))
        self.assertFalse(mod.is_too_long_error(ValueError('embedded null byte')))

    # ---- ⑧ concurrent second caller -> busy -------------------------------
    def test_08_second_caller_gets_busy_code(self):
        proc = self.spawn_bg(['-', '--caller-session', 'S-first'], 'first long',
                             self.plan(cid='conv-lock', steps=0, sleep=60))
        first_turn = self.wait_running()
        self.wait_until(lambda: (self.meta(first_turn) or {}).get('conversation_id') == 'conv-lock',
                        what='first turn init')
        rec2 = self.rec('second')
        rc, payload, out, err = self.run_json(['-', '--caller-session', 'S-second', '--source', 'employee-center'],
                                              message='second', plan=self.plan(record=rec2), timeout=30)
        self.assertEqual(rc, 2, (out, err))
        self.assertEqual(payload['status'], 'ERROR')
        self.assertEqual(payload['code'], 'busy')
        self.assertIn('another agy turn is running', payload['error'])
        self.assertFalse(os.path.exists(rec2), 'second agy must not start while busy')
        st = self.state()
        self.assertNotIn('S-second', st.get('bindings', {}))
        self.assertEqual(st['bindings']['S-first']['turn_ids'], [first_turn])
        self.assertEqual(st['active_turn']['turn_id'], first_turn)

        # Legacy call while busy also gets the controlled busy code.
        rc, payload, out, err = self.run_json(['-'], message='legacy while busy', plan=self.plan(record=rec2))
        self.assertEqual(rc, 2)
        self.assertEqual(payload['code'], 'busy')
        self.assertFalse(os.path.exists(rec2))

        rc, out, err = self.cancel_running(proc, first_turn)
        self.assertEqual(rc, 130, (rc, out, err))
        self.assertFalse(self.lock_exists())

    # ---- ⑨ legacy still works ---------------------------------------------
    def test_09_legacy_without_caller_succeeds_and_writes_files(self):
        rec = self.rec('legacy-only')
        rc, out, err = self.run_relay(['-'], message='legacy only',
                                      plan=self.plan(record=rec, cid='conv-legacy-only', steps=2,
                                                     response='legacy answer\nline2'))
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(out, 'legacy answer\nline2\n')
        st = self.state()
        self.assertEqual(st['conversation_id'], 'conv-legacy-only')
        self.assertNotIn('bindings', st)
        self.assertEqual(st['active_turn']['dsh_session_id'], None)
        self.assertEqual(st['active_turn']['source'], 'unspecified')
        self.assertEqual(st['turns'][0]['dsh_session_id'], None)
        self.assertEqual(st['turns'][0]['source'], 'unspecified')
        meta = self.meta(st['turns'][0]['turn_id'])
        self.assertEqual(meta['status'], 'completed')
        self.assertIsNone(meta['dsh_session_id'])
        self.assertEqual(meta['source'], 'unspecified')
        self.assertEqual(read_json(os.path.join(MCP_DIR, 'agy-conversation.json')),
                         {'conversation_id': 'conv-legacy-only'})
        last = read_json(os.path.join(MCP_DIR, 'last-agy.json'))
        self.assertEqual(last['status'], 'SUCCESS')
        self.assertEqual(last['response'], 'legacy answer\nline2')
        self.assertFalse(self.lock_exists())

        # Second legacy turn continues the same global conversation.
        rc, out, err = self.run_relay(['-'], message='legacy again',
                                      plan=self.plan(record=rec, steps=0, response='again'))
        self.assertEqual(rc, 0, (out, err))
        argv = self.records(rec)[-1]['argv']
        self.assertEqual(argv[argv.index('--conversation') + 1], 'conv-legacy-only')
        st = self.state()
        self.assertEqual(st['conversation_id'], 'conv-legacy-only')
        self.assertEqual(len(st['turns']), 2)
        self.assertNotIn('bindings', st)

    # ---- extra: validation / empty / timeout / source / stdin ---------------
    def test_10_validation_empty_timeout_and_source(self):
        rec = self.rec('misc')
        for bad in ['', '   ', 'a\tb', 'a\x7fb', 's' * 201]:
            rc, payload, out, err = self.run_json(['-', '--caller-session', bad], message='hi',
                                                  plan=self.plan(record=rec))
            self.assertEqual(rc, 2, (repr(bad), out, err))
            self.assertEqual(payload['status'], 'ERROR')
            self.assertEqual(payload['code'], 'invalid')
            self.assertFalse(self.lock_exists())
        self.assertFalse(os.path.exists(rec))

        # 200 UTF-16 code units is valid.
        rc, out, err = self.run_relay(['-', '--caller-session', 's' * 200], message='hi',
                                      plan=self.plan(record=rec, steps=0, response='ok200'))
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(out.strip(), 'ok200')

        # Empty / whitespace-only message.
        rc, payload, out, err = self.run_json(['-', '--caller-session', 'S-empty'], message='  \n\t ',
                                              plan=self.plan(record=rec))
        self.assertEqual(rc, 2, (out, err))
        self.assertEqual(payload['code'], 'empty-message')
        self.assertIn('empty message', payload['error'])

        # Timeout: exit 3, status ERROR + code timeout, meta failed.
        started = time.time()
        rc, payload, out, err = self.run_json(['-', '--caller-session', 'S-timeout', '--timeout', '1'],
                                              message='slow', plan=self.plan(cid='conv-timeout', steps=0, sleep=5),
                                              timeout=30)
        elapsed = time.time() - started
        self.assertEqual(rc, 3, (out, err))
        self.assertEqual(payload['status'], 'ERROR')
        self.assertEqual(payload['code'], 'timeout')
        self.assertIn('timed out', payload['error'])
        self.assertLess(elapsed, 15)
        st = self.state()
        tid = st['bindings']['S-timeout']['last_turn_id']
        meta = self.meta(tid)
        self.assertEqual(meta['status'], 'failed')
        self.assertIn('timed out', meta['error'])
        self.assertEqual(st['turns'][0]['status'], 'failed')
        self.assertEqual(st['bindings']['S-timeout']['conversation_id'], 'conv-timeout')
        self.assertEqual(st['bindings']['S-timeout']['turn_ids'], [tid])
        self.assertFalse(self.lock_exists())

        # Unlimited local timeout: --timeout 0 means NO deadline (the old
        # max(1, args.timeout) implementation would kill this 2s turn at 1s).
        rc, out, err = self.run_relay(['-', '--caller-session', 'S-unlimited', '--timeout', '0'],
                                      message='slow but fine',
                                      plan=self.plan(cid='conv-unlimited', steps=0, sleep=2, response='ok-unlimited'),
                                      timeout=30)
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(out.strip(), 'ok-unlimited')
        st = self.state()
        tid = st['bindings']['S-unlimited']['last_turn_id']
        self.assertEqual(self.meta(tid)['status'], 'completed')
        self.assertFalse(self.lock_exists())

        # Negative timeout is rejected as an invalid argument.
        rc, payload, out, err = self.run_json(['-', '--caller-session', 'S-timeout-neg', '--timeout', '-1'],
                                              message='hi', plan=self.plan(cid='conv-neg', steps=0, response='never'))
        self.assertEqual(rc, 2, (out, err))
        self.assertEqual(payload['status'], 'ERROR')
        self.assertEqual(payload['code'], 'invalid')
        self.assertFalse(self.lock_exists())

        # --source only lands in meta / state (unknown values fall back to unspecified).
        rc, out, err = self.run_relay(['-', '--caller-session', 'S-src', '--source', 'skill'],
                                      message='src test',
                                      plan=self.plan(record=rec, steps=0, response='src', cid='conv-src', use_existing=False))
        self.assertEqual(rc, 0, (out, err))
        st = self.state()
        tid = st['bindings']['S-src']['last_turn_id']
        self.assertEqual(self.meta(tid)['source'], 'skill')
        self.assertEqual(st['turns'][0]['source'], 'skill')
        rc, out, err = self.run_relay(['-', '--caller-session', 'S-src', '--source', 'bogus'],
                                      message='src test 2', plan=self.plan(record=rec, steps=0, response='src2'))
        self.assertEqual(rc, 0, (out, err))
        st = self.state()
        tid = st['bindings']['S-src']['last_turn_id']
        self.assertEqual(self.meta(tid)['source'], 'unspecified')

        # stdin path ('-') carries the message verbatim (multiline args survive
        # only through the .exe launcher, not through cmd.exe).
        verbatim = 'line one\n  two spaces  \n```md\n# not ${expanded}\n```'
        if type(self).fake_exe:
            rc, out, err = self.run_relay(['-'], message=verbatim,
                                          plan=self.plan(record=rec, steps=0, response='verbatim-ok'))
            self.assertEqual(rc, 0, (out, err))
            self.assertEqual(self.records(rec)[-1]['prompt'], verbatim)
        else:
            rc, out, err = self.run_relay(['-'], message='verbatim single line',
                                          plan=self.plan(record=rec, steps=0, response='verbatim-ok'))
            self.assertEqual(rc, 0, (out, err))
            self.assertEqual(self.records(rec)[-1]['prompt'], 'verbatim single line')

    # ---- step 0 regression: --reset-session only blocks a *running* turn ----
    def test_11_reset_session_ignores_terminal_active_turn_with_live_pid(self):
        """active_turn keeps the last finished turn; PID reuse (pid == a live
        process, here os.getpid()) must not make --reset-session report busy.
        A genuinely running turn with a live pid must still be refused even
        when relay.lock was bypassed / is stale (missing here)."""
        live_pid = os.getpid()
        self.assertTrue(_wait_alive(live_pid))

        def state_with_active(sid, status, turn_id):
            return {
                'version': 1,
                'conversation_id': None,
                'turns': [],
                'active_turn': {
                    'turn_id': turn_id, 'conversation_id': 'conv-old', 'status': status,
                    'pid': live_pid, 'started_at': 't0', 'finished_at': 't1', 'error': None,
                    'dsh_session_id': sid, 'source': 'command', 'model': DEFAULT_MODEL,
                },
                'bindings': {
                    sid: {
                        'conversation_id': 'conv-old', 'created_at': 'c', 'updated_at': 'u',
                        'reset_at': None, 'model': DEFAULT_MODEL, 'last_turn_id': turn_id,
                        'turn_ids': [turn_id], 'previous_conversation_ids': [],
                    },
                },
            }

        # Terminal active_turn + live pid (reused PID): reset must succeed.
        for status in ('completed', 'cancelled', 'failed'):
            with self.subTest(active_status=status):
                sid = 'S-term-' + status
                turn_id = 'turn-old-' + status
                self.seed_state(state_with_active(sid, status, turn_id))
                rc, payload, out, err = self.run_json(['--reset-session', sid])
                self.assertEqual(rc, 0, (status, out, err))
                self.assertEqual(payload, {'status': 'OK', 'reset': True, 'dsh_session_id': sid,
                                           'previous_conversation_id': 'conv-old'})
                st = self.state()
                b = st['bindings'][sid]
                self.assertIsNone(b['conversation_id'])
                self.assertEqual(b['turn_ids'], [])
                self.assertIsNone(b['last_turn_id'])
                self.assertEqual(b['previous_conversation_ids'], ['conv-old'])
                self.assertIsNotNone(b['reset_at'])
                # The stale terminal active_turn itself is left untouched.
                self.assertEqual(st['active_turn']['status'], status)
                self.assertEqual(st['active_turn']['pid'], live_pid)
                self.assertFalse(self.lock_exists())

        # Running active_turn + live pid + no lock (bypassed/stale lock):
        # reset must still refuse with busy and not write any state.
        sid = 'S-running'
        self.seed_state(state_with_active(sid, 'running', 'turn-running'))
        state_path = os.path.join(self.bridge, 'relay-state.json')
        before = read_bytes(state_path)
        self.assertFalse(self.lock_exists())
        rc, payload, out, err = self.run_json(['--reset-session', sid])
        self.assertEqual(rc, 2, (out, err))
        self.assertEqual(payload['status'], 'ERROR')
        self.assertEqual(payload['code'], 'busy')
        self.assertEqual(read_bytes(state_path), before, 'busy reset must not write state')
        self.assertFalse(self.lock_exists(), 'relay.lock must be released on busy')
        st = self.state()
        self.assertEqual(st['bindings'][sid]['conversation_id'], 'conv-old')
        self.assertEqual(st['bindings'][sid]['turn_ids'], ['turn-running'])

        # A different session can still be reset while that running turn
        # belongs to another session.
        other = 'S-other'
        state = state_with_active(other, 'completed', 'turn-other')
        state['active_turn'] = {
            'turn_id': 'turn-running', 'conversation_id': 'conv-old', 'status': 'running',
            'pid': live_pid, 'started_at': 't0', 'finished_at': None, 'error': None,
            'dsh_session_id': sid, 'source': 'command', 'model': DEFAULT_MODEL,
        }
        self.seed_state(state)
        rc, payload, out, err = self.run_json(['--reset-session', other])
        self.assertEqual(rc, 0, (out, err))
        self.assertEqual(payload['status'], 'OK')
        self.assertEqual(payload['previous_conversation_id'], 'conv-old')
        st = self.state()
        self.assertIsNone(st['bindings'][other]['conversation_id'])
        self.assertEqual(st['bindings'][other]['turn_ids'], [])
        self.assertEqual(st['active_turn']['status'], 'running')
        self.assertEqual(st['active_turn']['dsh_session_id'], sid)
        self.assertFalse(self.lock_exists())


if __name__ == '__main__':
    unittest.main(verbosity=2)
