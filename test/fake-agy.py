# -*- coding: utf-8 -*-
"""Stand-in for agy.exe used by employee-center integration tests.

Reads the same CLI arguments relay.py passes to the real CLI and prints agy
stream-json events. Never touches the network or the real bridge directory.
Message markers: SLOW -> long running tool turn; FAIL -> result error.
Env: FAKE_AGY_DELAY seconds before a normal reply (default 0.25).
"""
import json
import os
import sys
import time
import uuid


def main():
    args = sys.argv[1:]
    conv = None
    message = ''
    for i, a in enumerate(args):
        if a == '--conversation' and i + 1 < len(args):
            conv = args[i + 1]
        elif a.startswith('--print='):
            message = a[len('--print='):]
    conv = conv or ('agy-fake-' + str(uuid.uuid4()))

    def emit(obj):
        sys.stdout.write(json.dumps(obj, ensure_ascii=False) + '\n')
        sys.stdout.flush()

    emit({'event': 'init', 'conversation_id': conv, 'init': {'conversation_id': conv, 'cwd': os.getcwd()}})
    emit({'event': 'step_update', 'step_update': {'conversation_id': conv, 'step_index': 0, 'state': 'DONE', 'step_type': 'user_input'}})

    try:
        delay = float(os.environ.get('FAKE_AGY_DELAY') or '0.25')
    except ValueError:
        delay = 0.25

    if 'SLOW' in message:
        emit({'event': 'step_update', 'step_update': {
            'conversation_id': conv, 'step_index': 1, 'state': 'ACTIVE', 'step_type': 'tool', 'tool_name': 'call_mcp_tool',
            'tool_info': {'name': 'call_mcp_tool', 'parameters': {'ServerName': 'agy-dsh', 'ToolName': 'dsh_run', 'Arguments': {'task': 'fake'}}},
        }})
        for i in range(120):
            time.sleep(0.25)
            if i == 8:
                emit({'event': 'step_update', 'step_update': {
                    'conversation_id': conv, 'step_index': 1, 'state': 'DONE', 'step_type': 'tool', 'tool_name': 'call_mcp_tool', 'duration_seconds': 0.6,
                    'tool_info': {'name': 'call_mcp_tool', 'parameters': {'ServerName': 'agy-dsh', 'ToolName': 'dsh_run', 'Arguments': {'task': 'fake'}}, 'output': json.dumps({'job_id': 'job-fake-000001', 'status': 'completed'})},
                }})
            if i == 9:
                emit({'event': 'step_update', 'step_update': {'conversation_id': conv, 'step_index': 2, 'state': 'ACTIVE', 'step_type': 'agent_response', 'text_delta': '慢任务处理中'}})
        reply = '慢任务完成：' + message[:30]
    else:
        time.sleep(max(0.0, delay))
        reply = 'FAKE[' + conv[:10] + '] ' + message[:60]
        half = len(reply) // 2
        emit({'event': 'step_update', 'step_update': {'conversation_id': conv, 'step_index': 1, 'state': 'ACTIVE', 'step_type': 'agent_response', 'text_delta': reply[:half]}})
        emit({'event': 'step_update', 'step_update': {'conversation_id': conv, 'step_index': 1, 'state': 'DONE', 'step_type': 'agent_response', 'text_delta': reply[half:], 'duration_seconds': delay, 'usage': {'input_tokens': 5, 'output_tokens': 7, 'total_tokens': 12}}})

    if 'FAIL' in message:
        emit({'event': 'result', 'result': {'conversation_id': conv, 'status': 'ERROR', 'error': 'C:\\secret\\agy-stderr token=abc fake failure'}})
        return 1
    emit({'event': 'result', 'result': {'conversation_id': conv, 'status': 'SUCCESS', 'response': reply, 'duration_seconds': delay, 'num_turns': 1, 'usage': {'input_tokens': 10, 'output_tokens': 8, 'total_tokens': 18}}})
    return 0


if __name__ == '__main__':
    sys.exit(main())
