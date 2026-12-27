import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
import { EC_MIC_SVG } from './primitives.js'

export function ecVoiceEncodeWave(samples) {
  const bytes = new Uint8Array(44 + samples.length * 2)
  const view = new DataView(bytes.buffer)
  const text = function (at, value) { for (let i = 0; i < value.length; i++) bytes[at + i] = value.charCodeAt(i) }
  text(0, 'RIFF'); view.setUint32(4, bytes.length - 8, true); text(8, 'WAVE'); text(12, 'fmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, 16000, true); view.setUint32(28, 32000, true)
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const value = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(44 + i * 2, Math.round(value * (value < 0 ? 32768 : 32767)), true)
  }
  return bytes
}
export function ecVoiceAudioBase64(bytes) {
  let text = ''
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192))
  return btoa(text)
}
export function createEcVoiceCapture() {
  let stream = null
  let recorder = null
  let context = null
  let levelSource = null
  let analyser = null
  let levelData = null
  const chunks = []
  let disposed = false
  let disposal = null
  const release = function () {
    if (disposal) return disposal
    disposal = (async function () {
      if (recorder && recorder.state === 'recording') { try { recorder.stop() } catch (e) { /* ignore */ } }
      if (stream) { try { stream.getTracks().forEach(function (tr) { tr.stop() }) } catch (e) { /* ignore */ } stream = null }
      try { if (levelSource) levelSource.disconnect() } catch (e) { /* ignore */ }
      levelSource = null
      analyser = null
      levelData = null
      const ctx = context
      context = null
      try { if (ctx && ctx.state !== 'closed') await ctx.close() } catch (e) { /* ignore */ }
    })()
    return disposal
  }
  return {
    start: async function (onInterrupted) {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') throw new Error('麦克风不可用')
      if (typeof MediaRecorder === 'undefined') throw new Error('当前环境不支持录音')
      let s
      try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false }) } catch (e) {
        const name = e && e.name ? e.name : ''
        throw new Error(name === 'NotAllowedError' ? '麦克风权限被拒绝' : (name === 'NotFoundError' || name === 'OverconstrainedError' ? '未找到可用的麦克风' : '无法打开麦克风'))
      }
      if (disposed) { try { s.getTracks().forEach(function (tr) { tr.stop() }) } catch (e) { /* ignore */ } throw new Error('已取消录音') }
      stream = s
      const AC = (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) || null
      if (AC) { try { context = new AC() } catch (e) { context = null } }
      if (context) {
        try {
          if (context.state === 'suspended' && typeof context.resume === 'function') {
            try { await context.resume() } catch (e) { /* ignore autoplay resume */ }
          }
          levelSource = context.createMediaStreamSource(stream)
          analyser = context.createAnalyser()
          analyser.fftSize = 512
          analyser.smoothingTimeConstant = 0.65
          levelData = new Uint8Array(analyser.fftSize)
          levelSource.connect(analyser)
        } catch (e) { levelSource = null; analyser = null; levelData = null }
      }
      try {
        const tracks = typeof stream.getTracks === 'function' ? stream.getTracks() : []
        tracks.forEach(function (tr) {
          if (tr && typeof tr.addEventListener === 'function') {
            tr.addEventListener('ended', function () {
              if (!disposed && typeof onInterrupted === 'function') onInterrupted()
            })
          }
        })
        recorder = new MediaRecorder(stream)
        recorder.ondataavailable = function (event) { if (!disposed && event && event.data && event.data.size > 0) chunks.push(event.data) }
        recorder.onerror = function () { if (!disposed && typeof onInterrupted === 'function') onInterrupted() }
        recorder.start()
      } catch (e) { await release(); throw new Error('无法开始录音') }
    },
    amplitude: function () {
      if (!analyser || !levelData) return 0
      try {
        analyser.getByteTimeDomainData(levelData)
        let sum = 0
        for (let i = 0; i < levelData.length; i++) { const v = (levelData[i] - 128) / 128; sum += v * v }
        const rms = Math.sqrt(sum / levelData.length)
        return Math.max(0, Math.min(1, rms * 4.5))
      } catch (e) { return 0 }
    },
    stop: async function (maxDurationSeconds) {
      if (!recorder || !context || recorder.state !== 'recording') { await release(); throw new Error('没有正在进行的录音') }
      try {
        await new Promise(function (resolve, reject) {
          recorder.onstop = function () { resolve() }
          recorder.onerror = function () { reject(new Error('录音失败')) }
          recorder.stop()
        })
        if (stream) { stream.getTracks().forEach(function (tr) { tr.stop() }) }
        const blob = new Blob(chunks, { type: recorder.mimeType })
        if (blob.size === 0) throw new Error('没有录到声音')
        const decoded = await context.decodeAudioData(await blob.arrayBuffer())
        const OfflineCtx = (typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext)) || null
        if (!OfflineCtx) throw new Error('音频重采样不可用')
        const off = new OfflineCtx(1, Math.max(1, Math.floor(Math.min(decoded.duration, maxDurationSeconds) * 16000)), 16000)
        const source = off.createBufferSource()
        source.buffer = decoded
        source.connect(off.destination)
        source.start()
        const rendered = await off.startRendering()
        return ecVoiceEncodeWave(rendered.getChannelData(0))
      } finally { disposed = true; await release() }
    },
    dispose: async function () { disposed = true; await release() },
  }
}
export function EcVoiceWaveform(props) {
  const svgRef = useRef(null)
  const capRef = props.capRef
  useEffect(function () {
    if (typeof requestAnimationFrame !== 'function' || !svgRef.current) return undefined
    const nodes = svgRef.current.querySelectorAll ? Array.from(svgRef.current.querySelectorAll('line')).reverse() : []
    if (!nodes.length) return undefined
    const bars = nodes.map(function (el) { return { el: el, level: 0 } })
    let frameId = 0
    let prev = -Infinity
    const draw = function (now) {
      if (now - prev >= 50) {
        prev = now
        const c = capRef && capRef.current ? capRef.current : null
        let next = 0
        if (c && typeof c.amplitude === 'function') { try { next = c.amplitude() } catch (e) { next = 0 } }
        for (let i = 0; i < bars.length; i++) {
          const bar = bars[i]
          const prevLevel = bar.level
          bar.level = next
          next = prevLevel
          const half = 1 + Math.min(1, bar.level * 1.4) * 17
          bar.el.setAttribute('y1', String(20 - half))
          bar.el.setAttribute('y2', String(20 + half))
        }
      }
      frameId = requestAnimationFrame(draw)
    }
    frameId = requestAnimationFrame(draw)
    return function () { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frameId) }
  }, [capRef])
  return h('span', { className: 'ec-voice-wave', role: 'img', 'aria-label': props.label, title: props.label },
    h('svg', { ref: svgRef, className: 'ec-voice-wave-svg', viewBox: '0 0 640 40', preserveAspectRatio: 'none', 'aria-hidden': true },
      Array.from({ length: 80 }, function (_, idx) {
        const x = idx * 8 + 4
        return h('line', {
          key: idx, x1: x, x2: x, y1: 19, y2: 21,
          stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round',
          opacity: 0.25 + idx / 120,
        })
      })))
}

export function EcVoiceButton(props) {
  const t = props.t
  const availableNow = function () {
    try { return typeof props.available === 'function' ? props.available() : props.available } catch (e) { return undefined }
  }
  const availableAtRender = availableNow()
  const [phase, setPhase] = useState('idle')
  const [message, setMessage] = useState('')
  const phaseRef = useRef('idle')
  phaseRef.current = phase
  const capRef = useRef(null)
  const genRef = useRef(0)
  const abortRef = useRef(null)
  const timerRef = useRef(null)
  const onTextRef = useRef(props.onText)
  onTextRef.current = props.onText
  const onActiveChangeRef = useRef(props.onActiveChange)
  onActiveChangeRef.current = props.onActiveChange
  const expanded = phase !== 'idle'
  useEffect(function () {
    if (typeof onActiveChangeRef.current === 'function') {
      try { onActiveChangeRef.current(expanded) } catch (e) { /* ignore */ }
    }
  }, [expanded])
  useEffect(function () {
    return function () {
      if (typeof onActiveChangeRef.current === 'function') {
        try { onActiveChangeRef.current(false) } catch (e) { /* ignore */ }
      }
    }
  }, [])
  const clearTimer = function () {
    if (timerRef.current) { try { clearTimeout(timerRef.current) } catch (e) { /* ignore */ } timerRef.current = null }
  }
  const reset = function () {
    genRef.current += 1
    clearTimer()
    const cap = capRef.current
    capRef.current = null
    if (cap) { try { cap.dispose() } catch (e) { /* ignore */ } }
    if (abortRef.current) { try { abortRef.current.abort() } catch (e) { /* ignore */ } abortRef.current = null }
    setMessage('')
    setPhase('idle')
  }
  useEffect(function () { return function () {
    genRef.current += 1
    if (timerRef.current) { try { clearTimeout(timerRef.current) } catch (e) { /* ignore */ } timerRef.current = null }
    const cap = capRef.current
    capRef.current = null
    if (cap) { try { cap.dispose() } catch (e) { /* ignore */ } }
    if (abortRef.current) { try { abortRef.current.abort() } catch (e) { /* ignore */ } }
  } }, [])
  useEffect(function () { reset() }, [props.sessionId])
  useEffect(function () {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined
    const onVisibility = function () {
      if (document.hidden && phaseRef.current === 'recording') reset()
    }
    const onBlur = function () {
      if (phaseRef.current === 'recording') reset()
    }
    const onEscape = function (e) {
      if (e && e.key === 'Escape' && phaseRef.current !== 'idle') {
        if (typeof e.preventDefault === 'function') e.preventDefault()
        reset()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('keydown', onEscape)
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('blur', onBlur)
    return function () {
      try { document.removeEventListener('visibilitychange', onVisibility) } catch (e) { /* ignore */ }
      try { document.removeEventListener('keydown', onEscape) } catch (e) { /* ignore */ }
      try { if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('blur', onBlur) } catch (e) { /* ignore */ }
    }
  }, [])
  const start = async function () {
    if (props.disabled || phase === 'requesting' || phase === 'recording' || phase === 'transcribing') return
    if (availableNow() === false) { setMessage(t('voiceUnavailable')); setPhase('error'); return }
    if (typeof props.transcribe !== 'function') { setMessage(t('voiceUnavailable')); setPhase('error'); return }
    const gen = ++genRef.current
    const cap = createEcVoiceCapture()
    capRef.current = cap
    setMessage(''); setPhase('requesting')
    try {
      await cap.start(function () {
        if (gen !== genRef.current || phaseRef.current !== 'recording') return
        clearTimer()
        capRef.current = null
        try { cap.dispose() } catch (e2) { /* ignore */ }
        setMessage(t('voiceFailed'))
        setPhase('error')
      })
      if (gen !== genRef.current) { try { cap.dispose() } catch (e) { /* ignore */ } return }
      setPhase('recording')
      phaseRef.current = 'recording'
      // Native voice-input stops recording at maxDurationSeconds (120s);
      // keep the same bound for the custom composer mic.
      timerRef.current = setTimeout(function () { void stop() }, 120000)
    } catch (e) {
      if (gen !== genRef.current) return
      capRef.current = null
      try { cap.dispose() } catch (e2) { /* ignore */ }
      const msg = e && e.message ? String(e.message) : ''
      setMessage(msg && msg.length <= 120 ? msg : t('voiceStartFailed'))
      setPhase('error')
    }
  }
  const stop = async function () {
    const cap = capRef.current
    if (!cap || phaseRef.current !== 'recording') return
    clearTimer()
    const gen = genRef.current
    setPhase('transcribing')
    phaseRef.current = 'transcribing'
    let result = null
    try {
      const bytes = await cap.stop(120)
      capRef.current = null
      if (gen !== genRef.current) return
      if (bytes.byteLength > 4 * 1024 * 1024) { setMessage(t('voiceTooLarge')); setPhase('error'); return }
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
      abortRef.current = ctrl
      result = await props.transcribe({ audioBase64: ecVoiceAudioBase64(bytes) }, ctrl ? ctrl.signal : undefined)
    } catch (e) {
      if (gen !== genRef.current) return
      capRef.current = null
      clearTimer()
      const msg = e && e.message ? String(e.message) : ''
      setMessage(msg && msg.length <= 120 ? msg : t('voiceFailed'))
      setPhase('error')
      return
    }
    if (gen !== genRef.current) return
    abortRef.current = null
    if (!result || result.ok !== true) {
      const msg = result && result.error && typeof result.error.message === 'string' ? result.error.message : ''
      setMessage(msg ? msg.slice(0, 160) : t('voiceFailed'))
      setPhase('error')
      return
    }
    const text = result.value && typeof result.value.text === 'string' ? result.value.text.trim() : ''
    if (!text) { setMessage(t('voiceEmpty')); setPhase('error'); return }
    if (typeof onTextRef.current === 'function') onTextRef.current(text)
    setMessage(''); setPhase('idle')
  }
  if (phase === 'idle') {
    return h('button', {
      type: 'button', className: 'ec-composer-mic', title: availableAtRender === false ? t('voiceUnavailable') : t('voiceInputTitle'), 'aria-label': t('voiceInput'),
      disabled: !!props.disabled, onClick: start,
    }, EC_MIC_SVG)
  }
  const status = phase === 'requesting' ? t('voiceRequesting') : phase === 'recording' ? t('voiceRecording') : phase === 'transcribing' ? t('voiceTranscribing') : message
  const wave = phase === 'recording'
    ? h(EcVoiceWaveform, { capRef: capRef, label: t('voiceRecording') })
    : h('span', { className: 'ec-voice-status', title: status }, status)
  return h('span', { className: 'ec-voice-bar', role: 'status', 'aria-live': 'polite', 'data-voice-phase': phase },
    h('button', { type: 'button', className: 'ec-voice-round', title: t('cancel'), 'aria-label': t('cancel'), onClick: reset }, '✕'),
    wave,
    phase === 'recording' ? h('button', { type: 'button', className: 'ec-voice-round ec-voice-stop', title: t('voiceStop'), 'aria-label': t('voiceStop'), onClick: stop }, h('span', { className: 'ec-voice-square', 'aria-hidden': true })) : null,
    phase === 'error' ? h('button', { type: 'button', className: 'ec-voice-retry', onClick: start }, t('retry')) : null)
}

// ---- v10 unified custom composer for the DeepSeek private workspace --------
