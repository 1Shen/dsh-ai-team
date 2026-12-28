// Provider-specific counters. Never add Codex cached input to input again.
export function codexUsageFields(raw, count) {
  const pick = (...keys) => {
    for (const key of keys) {
      if (raw[key] !== undefined && raw[key] !== null) {
        const n = count(raw[key])
        if (n !== null) return n
      }
    }
    return null
  }
  const input = pick('input_tokens', 'inputTokens')
  const cached = pick('cached_input_tokens', 'cachedInputTokens')
  const output = pick('output_tokens', 'outputTokens')
  const reasoning = pick('reasoning_output_tokens', 'reasoningOutputTokens')
  const cacheWrite = pick('cache_write_input_tokens', 'cacheWriteInputTokens')
  return { input, cached, cacheWrite, output, reasoning }
}

export function geminiUsageFields(raw) {
  const count = v => Number.isFinite(v) ? Math.max(0, v) : null
  return {
    input_tokens: count(raw.input_tokens ?? raw.prompt_tokens ?? raw.inputTokens),
    cache_read_tokens: count(raw.cache_read_tokens ?? raw.cached_tokens ?? raw.cacheReadTokens),
    cache_write_tokens: count(raw.cache_write_tokens ?? raw.cacheWriteTokens),
    output_tokens: count(raw.output_tokens ?? raw.completion_tokens ?? raw.outputTokens),
    total_tokens: count(raw.total_tokens ?? raw.totalTokens),
  }
}
