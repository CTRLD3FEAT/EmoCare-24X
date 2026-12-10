'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { ArrowLeft, Phone, Mic, MicOff, Send, Shield, Headphones, RotateCcw } from 'lucide-react'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import CrisisToolbar from '@/components/crisis/CrisisToolbar'
import ImmediateSupportCard from '@/components/crisis/ImmediateSupportCard'
import { Language, RiskTier, VoiceProsodyCue } from '@/types'
import { cn } from '@/lib/utils'

type CallState = 'idle' | 'ringing' | 'connected' | 'ended'
type TurnPhase = 'listening' | 'thinking' | 'speaking'

const LANG_META: Record<Language, { label: string; recLang: string; greeting: string }> = {
  en: {
    label: 'English',
    recLang: 'en-US',
    greeting:
      'Hello, this is 24X crisis support. I am here to listen without judgment. How are you feeling right now?',
  },
  si: {
    label: 'සිංහල',
    recLang: 'si-LK',
    greeting:
      'ආයුබෝවන්, මම 24X මානසික සහය සේවාව. මම ඔබට සවන් දීමට සූදානම්. ඔබට මේ මොහොතේ කෙසේ දැනෙනවාද?',
  },
  ta: {
    label: 'தமிழ்',
    recLang: 'ta-IN',
    greeting:
      'வணக்கம், இது 24X மனநல ஆதரவுச் சேவை. நான் கவனமாகக் கேட்கிறேன். இந்த நேரத்தில் நீங்கள் எப்படி உணர்கிறீர்கள்?',
  },
}

const DEFAULT_MIC_LEVELS = [16, 22, 18, 24, 16]

// ─── Voice detection & auto-transcribe ────────────────────────────────
// Tracks silence duration; after 5s of no speech, auto-processes the recording.

const SILENCE_TIMEOUT_MS = 3000 // 3 seconds of silence triggers auto-process
let silenceTimer: ReturnType<typeof setTimeout> | null = null
let silenceStartTime: number | null = null
let lastSpeechTime: number | null = null
let audioLevelsHistory: number[] = []
const AUDIO_LEVEL_HISTORY_SIZE = 10

const isLoudEnough = (level: number) => level > 15 // threshold for "speaking"

// ─── Client-side audio re-encode to 16 kHz mono WAV ─────────────────────
// The recorder emits webm/opus (Chrome) or m4a (Safari). Azure's single-file
// STT only ingests wav/mp3/m4a/ogg, so we decode the clip via AudioContext and
// re-emit it as 16 kHz mono 16-bit PCM WAV. Gemini accepts WAV too, so the
// fallback path is unaffected. Returns null if decoding is unavailable, in
// which the caller posts the native format (still handled by Gemini).
function downmixToMono(buf: AudioBuffer): Float32Array {
  const ch0 = buf.getChannelData(0)
  if (buf.numberOfChannels === 1) return ch0
  const ch1 = buf.getChannelData(1)
  const out = new Float32Array(ch0.length)
  for (let i = 0; i < out.length; i += 1) out[i] = (ch0[i] + ch1[i]) * 0.5
  return out
}

function float32ToWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const numChannels = 1
  const bytesPerSample = 2
  const dataLen = samples.length * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataLen)
  const view = new DataView(buffer)
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i += 1) view.setUint8(off + i, s.charCodeAt(i))
  }
  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + dataLen, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true) // fmt chunk size
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true) // byte rate
  view.setUint16(32, numChannels * bytesPerSample, true) // block align
  view.setUint16(34, 16, true) // bits per sample
  writeStr(36, 'data')
  view.setUint32(40, dataLen, true)
  let off = 44
  for (let i = 0; i < samples.length; i += 1) {
    let s = Math.max(-1, Math.min(1, samples[i]))
    s = s < 0 ? s * 0x8000 : s * 0x7fff
    view.setInt16(off, s, true)
    off += 2
  }
  return buffer
}

function bufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    let s = ''
    const end = Math.min(i + chunk, bytes.length)
    for (let j = i; j < end; j += 1) s += String.fromCharCode(bytes[j])
    binary += s
  }
  return btoa(binary)
}

async function encodeWav16kMono(blob: Blob): Promise<{ base64: string; mimeType: string } | null> {
  try {
    const arrayBuffer = await blob.arrayBuffer()
    // Matches the (window as any) idiom used by lib/gemini.ts for browser API access
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext
    if (!AC) return null
    const ctx: AudioContext = new AC()
    let decoded: AudioBuffer
    try {
      decoded = await ctx.decodeAudioData(arrayBuffer)
    } finally {
      void ctx.close()
    }

    const mono = downmixToMono(decoded)
    const targetRate = 16000
    const ratio = decoded.sampleRate / targetRate
    const outLen = Math.max(1, Math.round(mono.length / ratio))
    const out = new Float32Array(outLen)
    for (let i = 0; i < outLen; i += 1) {
      const pos = i * ratio
      const a = Math.floor(pos)
      const b = Math.min(a + 1, mono.length - 1)
      const frac = pos - a
      out[i] = mono[a] * (1 - frac) + mono[b] * frac
    }

    const wav = float32ToWav(out, targetRate)
    return { base64: bufferToBase64(wav), mimeType: 'audio/wav' }
  } catch {
    return null
  }
}

export default function VoiceCallPage() {
  const { language, t } = useLanguage()
  const lang: Language = language === 'si' || language === 'ta' || language === 'en' ? language : 'en'
  const meta = LANG_META[lang]

  const [callState, setCallState] = useState<CallState>('idle')
  const [phase, setPhase] = useState<TurnPhase>('listening')
  const [transcript, setTranscript] = useState<{ role: 'user' | 'assistant'; text: string }[]>([])
  const [interimText, setInterimText] = useState('')
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState('')
  const [ttsMode, setTtsMode] = useState<'cloud' | 'browser'>('cloud')
  const [cloudKeyMissing, setCloudKeyMissing] = useState(false)
  const [typedText, setTypedText] = useState('')
  const [recording, setRecording] = useState(false)
  const [sttSupported, setSttSupported] = useState(false)
  const [sttMode, setSttMode] = useState<'browser' | 'media-recorder' | 'text'>('browser')
  const [riskTier, setRiskTier] = useState<RiskTier>('low')
  const [emergencyRequired, setEmergencyRequired] = useState(false)
  const [suggestedActions, setSuggestedActions] = useState<string[]>([])
  const [calmOpen, setCalmOpen] = useState(false)
  const [prosodyCue, setProsodyCue] = useState<VoiceProsodyCue>('steady')
  const [micLevels, setMicLevels] = useState<number[]>(DEFAULT_MIC_LEVELS)
  const [liveMode, setLiveMode] = useState(false)
  const [liveActive, setLiveActive] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  // "Show the words" — reveal the live transcript beneath the listening orb
  const [showWords, setShowWords] = useState(false)

  // Runtime refs to avoid stale closures across async speech/audio callbacks
  const recRef = useRef<any>(null)
  const startingRecRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const mediaRecRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const audioElRef = useRef<HTMLAudioElement | null>(null)
  const shouldListenRef = useRef(false)
  const isSpeakingRef = useRef(false)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const meterStreamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRafRef = useRef<number | null>(null)
  const isRecordingRef = useRef(false)
  const callStateRef = useRef<CallState>('idle')
  const phaseRef = useRef<TurnPhase>('listening')
  const callSessionIdRef = useRef(0)
  const transcriptEndRef = useRef<HTMLDivElement>(null)
  const listenStartedAtRef = useRef<number>(0)
  const speechStartedAtRef = useRef<number>(0)
  const isMutedRef = useRef(false)
  // Remembers the MediaRecorder's real output mime type. stopRecording() nulls
  // mediaRecRef before the async onstop → transcribeRecording() fires, so the
  // blob's mime would otherwise be lost and default to webm even for mp4.
  const recordMimeRef = useRef<string>('audio/webm')
  // Latest partial utterance from browser SpeechRecognition, readable from
  // event handlers without stale-closure issues (used to flush on mute).
  const interimTextRef = useRef<string>('')

  // Clears the pending auto-transcribe-on-silence timer (module-level state).
  const stopSilenceTimer = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer)
      silenceTimer = null
    }
    silenceStartTime = null
    audioLevelsHistory = []
  }

  // Resets the silence-tracking state when a recording starts. The auto-transcribe
  // polling loop was removed (it relied on an undeclared ref); recording still works
  // via the manual Hold-to-Talk → stop → transcribe flow.
  const startSilenceTimer = () => {
    stopSilenceTimer()
    lastSpeechTime = Date.now()
  }

  useEffect(() => {
    callStateRef.current = callState
  }, [callState])

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    isMutedRef.current = isMuted
    // Muting must stop any in-flight recognition immediately (both STT modes).
    if (isMuted) {
      stopRecognition()
      stopRecording()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMuted])

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [transcript, interimText])

  useEffect(() => {
    // Check if browser SpeechRecognition is available
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    setSttSupported(Boolean(SR))

    // Detect if we're in Chrome (which has realtime SpeechRecognition) vs other browsers
    const ua = navigator.userAgent || ''
    const isChrome = /Chrome/.test(ua) && !/Edge/.test(ua)

    // Set initial STT mode based on browser capabilities
    if (Boolean(SR) && isChrome) {
      // Chrome has realtime SR - use browser mode
      setSttMode('browser')
    } else if (Boolean(SR) && !isChrome) {
      // Non-Chrome browsers (Firefox/Safari) - start with browser SR but plan for MediaRecorder
      setSttMode('media-recorder')
    } else {
      // No browser SR - use text input / MediaRecorder
      setSttMode('text')
    }
  }, [])

  // ─── Test browser STT support on initial load ────────────────────────
  useEffect(() => {
    // Test if browser SpeechRecognition actually works for a short duration
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return

    let testCompleted = false
    const testRec = new SR()
    testRec.lang = 'en-US'
    testRec.continuous = false
    testRec.interimResults = false
    testRec.maxAlternatives = 1

    testRec.onspeechstart = () => {}
    testRec.onresult = (e: any) => {
      const transcript = e.results[0]?.[0]?.transcript || ''
      testCompleted = true
      // If we get a result, browser SR works
      if (sttMode === 'media-recorder') {
        setSttMode('browser')
      }
    }
    testRec.onerror = (e: any) => {
      testCompleted = true
      // Browser SR failed, stay in media-recorder mode
      if (sttMode === 'media-recorder' || sttMode === 'browser') {
        setSttMode('media-recorder')
      }
    }
    testRec.onend = () => {
      testCompleted = true
      if (!testCompleted && sttMode !== 'text' && sttMode !== 'media-recorder') {
        setSttMode('media-recorder')
      }
    }

    // Timeout after 5 seconds if no speech detected
    const timeoutId = setTimeout(() => {
      testCompleted = true
      if (sttMode !== 'text' && sttMode !== 'media-recorder') {
        setSttMode('media-recorder')
      }
    }, 5000)

    try {
      testRec.start()
    } catch {
      clearTimeout(timeoutId)
      if (sttMode !== 'text' && sttMode !== 'media-recorder') {
        setSttMode('media-recorder')
      }
    }

    return () => {
      clearTimeout(timeoutId)
      testRec.stop()
      testRec.onresult = null
      testRec.onerror = null
      testRec.onend = null
    }
  }, [sttMode])

  // Live Web Audio API AnalyserNode mic meter while listening (stops when muted)
  useEffect(() => {
    if (callState !== 'connected' || phase !== 'listening' || isMuted) {
      stopMicMeter()
      return
    }

    let cancelled = false
    const startMicMeter = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        })
        if (cancelled || callStateRef.current !== 'connected' || phaseRef.current !== 'listening') {
          stream.getTracks().forEach((tr) => tr.stop())
          return
        }

        meterStreamRef.current = stream
        const AudioCtx =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        if (!AudioCtx) return

        const ctx = new AudioCtx()
        audioCtxRef.current = ctx
        const source = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 64
        analyser.smoothingTimeConstant = 0.75
        source.connect(analyser)

        const data = new Uint8Array(analyser.frequencyBinCount)
        const tick = () => {
          if (cancelled || callStateRef.current !== 'connected' || phaseRef.current !== 'listening') {
            return
          }
          analyser.getByteFrequencyData(data)
          const bars = [2, 4, 6, 8, 10].map((bin) => {
            const val = data[bin] || 0
            return Math.min(100, Math.max(15, Math.round((val / 180) * 100)))
          })
          setMicLevels(bars)
          analyserRafRef.current = window.requestAnimationFrame(tick)
        }
        analyserRafRef.current = window.requestAnimationFrame(tick)
      } catch {
        // Mic permission or unavailable; text/SpeechRecognition fallback handles messaging
      }
    }

    void startMicMeter()

    return () => {
      cancelled = true
      stopMicMeter()
    }
  }, [callState, phase, isMuted])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      callSessionIdRef.current += 1
      cleanupCallMedia()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const stopMicMeter = () => {
    if (analyserRafRef.current !== null) {
      window.cancelAnimationFrame(analyserRafRef.current)
      analyserRafRef.current = null
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    if (meterStreamRef.current) {
      meterStreamRef.current.getTracks().forEach((tr) => tr.stop())
      meterStreamRef.current = null
    }
    setMicLevels(DEFAULT_MIC_LEVELS)
  }

  const stopActivePlayback = () => {
    if (audioElRef.current) {
      audioElRef.current.pause()
      audioElRef.current.onended = null
      audioElRef.current.onerror = null
      audioElRef.current.src = ''
      audioElRef.current = null
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
  }

  const cleanupCallMedia = () => {
    shouldListenRef.current = false
    isSpeakingRef.current = false
    startingRecRef.current = false
    setInterimText('')
    stopRecognition()
    stopRecording()
    stopTracks()
    stopMicMeter()
    stopActivePlayback()
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  // ─── Speech Recognition ──────────────────────────────────────
  const stopRecognition = () => {
    startingRecRef.current = false
    if (recRef.current) {
      try {
        recRef.current.onresult = null
        recRef.current.onerror = null
        recRef.current.onend = null
        recRef.current.stop()
      } catch {
        // Ignore stop errors if already ended
      }
      recRef.current = null
    }
  }

  const sttErrorTimestampRef = useRef<number>(0)

  const startRecognition = () => {
    if (
      isMutedRef.current ||
      startingRecRef.current ||
      recRef.current ||
      !shouldListenRef.current ||
      isSpeakingRef.current ||
      callStateRef.current !== 'connected' ||
      phaseRef.current !== 'listening'
    ) {
      return
    }

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

    // If we have browser SR, start it but plan for MediaRecorder fallback
    if (sttMode === 'browser' && SR) {
      startingRecRef.current = true
      const rec = new SR()
      rec.lang = meta.recLang
      rec.continuous = false
      rec.interimResults = true
      rec.maxAlternatives = 1
      listenStartedAtRef.current = Date.now()
      speechStartedAtRef.current = 0

      rec.onspeechstart = () => {
        if (!speechStartedAtRef.current) {
          speechStartedAtRef.current = Date.now()
        }
      }

      rec.onresult = (e: any) => {
        let interim = ''
        let finalTranscript = ''

        for (let i = e.resultIndex; i < e.results.length; i += 1) {
          const chunk = e.results[i]?.[0]?.transcript || ''
          if (e.results[i].isFinal) {
            finalTranscript += `${chunk} `
          } else {
            interim += chunk
          }
        }

        if (interim.trim()) {
          interimTextRef.current = interim.trim()
          setInterimText(interim.trim())
        }

        const cleanFinal = finalTranscript.trim()
        if (cleanFinal) {
          interimTextRef.current = ''
          setInterimText('')
          const cue = computeClientProsodyCue(
            cleanFinal,
            listenStartedAtRef.current,
            speechStartedAtRef.current,
            Date.now()
          )
          void processUserSpeech(cleanFinal, cue)
        }
      }

      rec.onerror = (e: any) => {
        const code = e?.error
        sttErrorTimestampRef.current = Date.now()
        setInterimText('')

        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setError(
            'Microphone permission is blocked. Please allow mic access in your browser or type your message below.'
          )
          shouldListenRef.current = false
          setSttMode('text')
        } else if (code === 'audio-capture') {
          setError('No microphone detected. You can type your message below anytime.')
          setSttMode('text')
        } else if (code === 'network') {
          // After 1 network error, switch from browser SR to MediaRecorder
          const timeSinceLast = sttErrorTimestampRef.current - (sttErrorTimestampRef.current > 0 ? sttErrorTimestampRef.current : 0)
          if (!sttErrorTimestampRef.current || Date.now() - sttErrorTimestampRef.current > 2000) {
            setError('Connection hiccup — switching to recording mode, or type below.')
            setSttMode('media-recorder')
          }
        } else {
          setError('Speech recognition error — try typing below.')
          setSttMode('text')
        }
        setInterimText('')
      }

      rec.onend = () => {
        recRef.current = null
        startingRecRef.current = false
        setInterimText('')
        if (
          shouldListenRef.current &&
          !isSpeakingRef.current &&
          callStateRef.current === 'connected' &&
          phaseRef.current === 'listening' &&
          sttMode === 'browser'
        ) {
          // Only auto-restart in browser mode; switch to recording if we already switched
          setTimeout(() => {
            if (sttMode === 'browser') startRecognition()
          }, 60)
        }
      }

      try {
        rec.start()
        recRef.current = rec
      } catch {
        recRef.current = null
        setSttMode('media-recorder')
      } finally {
        startingRecRef.current = false
      }
    } else if (sttMode === 'media-recorder') {
      // MediaRecorder is already active; just ensure it's listening
      if (!mediaRecRef.current) {
        startRecording()
      }
    }
  }

  // ─── Push-to-talk recording fallback (Firefox / Safari) ──────
  const startRecording = async () => {
    if (isMutedRef.current || isSpeakingRef.current || isRecordingRef.current) return
    if (typeof navigator.mediaDevices === 'undefined' || !navigator.mediaDevices.getUserMedia) {
      setError('Microphone not available in this browser — you can type below instead.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      mediaStreamRef.current = stream
      // Prefer a container both STT providers accept and that the browser's
      // AudioContext can decode for the 16 kHz WAV re-encode:
      //   - audio/ogg;codecs=vorbis  → Firefox (its decodeAudioData handles ogg,
      //     not the webm/opus it emits by default, which neither provider takes)
      //   - audio/mp4                → Safari
      //   - audio/webm;codecs=opus   → Chrome fallback
      //   - audio/webm               → Chrome fallback
      // isTypeSupported() is false for each on browsers that can't emit it, so
      // the list degrades cleanly per-browser.
      const mime =
        ['audio/ogg;codecs=vorbis', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(
          (m) => MediaRecorder.isTypeSupported(m),
        ) || ''
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
      recordMimeRef.current = mime || 'audio/webm'
      audioChunksRef.current = []
      silenceStartTime = null
      lastSpeechTime = Date.now()

      rec.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }

      // Start silence timer when recording begins
      startSilenceTimer()

      rec.onstop = () => {
        stopSilenceTimer()
        transcribeRecording()
      }

      mediaRecRef.current = rec
      listenStartedAtRef.current = Date.now()
      speechStartedAtRef.current = Date.now()
      isRecordingRef.current = true
      setRecording(true)
      setSttMode('media-recorder')
      phaseRef.current = 'listening'
      setPhase('listening')
      rec.start()
    } catch {
      setError('Could not access the microphone. You can type your message below instead.')
      setSttMode('text')
      stopTracks()
    }
  }

  // ─── Stop recording / release mic tracks ─────────────────────
  const stopRecording = () => {
    isRecordingRef.current = false
    setRecording(false)
    stopSilenceTimer()
    if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
      try {
        mediaRecRef.current.stop()
      } catch {
        // Ignore
      }
    }
    mediaRecRef.current = null
  }

  const stopTracks = () => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop())
    mediaStreamRef.current = null
  }

  // ─── Deterministic Cloud TTS with non-locking per-turn fallback ─
  const speakCloud = async (text: string, sessionToken: number): Promise<void> => {
    stopActivePlayback()
    stopRecognition()
    isSpeakingRef.current = true
    phaseRef.current = 'speaking'
    setPhase('speaking')

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang }),
      })
      const data = await res.json()

      if (data?.fallback === 'browser') {
        // Handle different fallback codes from TTS route
        if (data.code === 'TTS_KEY_MISSING' || data.code === 'NO_GCP_TTS_KEY') {
          setCloudKeyMissing(true)
        } else if (data.code === 'SI_BROWSER_FALLBACK') {
          // Sinhala - just use browser TTS normally
          if (callSessionIdRef.current === sessionToken && callStateRef.current === 'connected') {
            await speakBrowser(text, sessionToken)
          }
          return
        } else if (data.code === 'TTS_EMPTY_OUTPUT') {
          // GCP returned no audio, fall back to browser TTS
          if (callSessionIdRef.current === sessionToken && callStateRef.current === 'connected') {
            await speakBrowser(text, sessionToken)
          }
          return
        } else if (data.code === 'TTS_ERROR') {
          // TTS error, fall back to browser TTS with error message
          console.warn('Cloud TTS error, using browser fallback:', data.error)
          if (callSessionIdRef.current === sessionToken && callStateRef.current === 'connected') {
            await speakBrowser(text || '', sessionToken)
          }
          return
        } else {
          // Unknown fallback code, default to browser TTS
          if (callSessionIdRef.current === sessionToken && callStateRef.current === 'connected') {
            await speakBrowser(text, sessionToken)
          }
          return
        }

        if (callSessionIdRef.current === sessionToken && callStateRef.current === 'connected') {
          await speakBrowser(text, sessionToken)
        }
        return
      }

      if (!res.ok || data.error || !data.audio) {
        throw new Error(data.error || 'Cloud TTS unavailable')
      }

      if (callSessionIdRef.current !== sessionToken || callStateRef.current !== 'connected') {
        isSpeakingRef.current = false
        return
      }

      setCloudKeyMissing(false)

      await new Promise<void>((resolve) => {
        const audio = new Audio(data.audio)
        audioElRef.current = audio

        const finish = () => {
          if (audioElRef.current === audio) {
            audioElRef.current = null
          }
          resolve()
        }

        audio.onended = finish
        audio.onerror = finish
        audio.play().catch(finish)
      })
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown error'
      console.warn('Cloud TTS transient fallback for this turn:', msg)
      if (callSessionIdRef.current === sessionToken && callStateRef.current === 'connected') {
        await speakBrowser(text, sessionToken)
        return
      }
    }

    isSpeakingRef.current = false
    if (callSessionIdRef.current === sessionToken && callStateRef.current === 'connected') {
      resumeListening()
    }
  }

  // ─── Deterministic Browser TTS using meta.recLang ────────────
  const pickWarmVoice = (voices: SpeechSynthesisVoice[], langCode: string) => {
  const preferredNames = [
    "Samantha (Enhanced)",
    "Samantha",
    "Ava",
    "Serena",
    "Google UK English Female",
    "Microsoft Aria Online (Natural) - English (United States)",
    "Microsoft Aria",
  ];
  const prefix = langCode.split("-")[0].toLowerCase();
  const matchingLang = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const pool = matchingLang.length > 0 ? matchingLang : voices;
  for (const name of preferredNames) {
    const found = pool.find((v) => v.name.toLowerCase().includes(name.toLowerCase()));
    if (found) return found;
  }
  return matchingLang[0] || voices[0] || null;
};

  const getWarmVoice = (synth: SpeechSynthesis, langCode: string): SpeechSynthesisVoice | null => {
    const voices = synth.getVoices()
    if (!voices.length) return null
    const warmNames = [
      "Samantha (Enhanced)",
      "Samantha",
      "Ava",
      "Serena",
      "Google UK English Female",
      "Microsoft Aria Online (Natural) - English (United States)",
      "Microsoft Aria",
      "Alex",
    ]
    const prefix = langCode.split("-")[0].toLowerCase()
    const langVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix))
    const pool = langVoices.length > 0 ? langVoices : voices
    for (const name of warmNames) {
      const match = pool.find((v) => v.name.toLowerCase().includes(name.toLowerCase()))
      if (match) return match
    }
    return langVoices[0] || voices.find((v) => v.default) || voices[0] || null
  }

  const speakBrowser = async (text: string, sessionToken: number): Promise<void> => {
    stopActivePlayback()
    stopRecognition()

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      isSpeakingRef.current = false
      resumeListening()
      return
    }

    isSpeakingRef.current = true
    phaseRef.current = 'speaking'
    setPhase('speaking')

    const synth = window.speechSynthesis
    const sentences = text
      .split(/(?<=[.!?।…\n])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
    const queue = sentences.length > 0 ? sentences : [text]

    for (const sentence of queue) {
      if (
        callSessionIdRef.current !== sessionToken ||
        callStateRef.current !== 'connected' ||
        !shouldListenRef.current
      ) {
        break
      }

      await new Promise<void>((resolve) => {
        const u = new SpeechSynthesisUtterance(sentence)
        u.lang = meta.recLang
        const chosenVoice = getWarmVoice(synth, meta.recLang)
        if (chosenVoice) u.voice = chosenVoice
        u.rate = 0.88
        u.pitch = 0.96

        let settled = false
        const done = () => {
          if (settled) return
          settled = true
          resolve()
        }

        // Open the mic as soon as the sentence actually finishes. The timer is
        // only a safety net for browsers (Firefox) where onend silently stalls —
        // so it tracks real speech length, with a small floor, not a 4s block.
        u.onend = () => setTimeout(done, 100)
        u.onerror = () => done()
        synth.speak(u)

        const safetyMs = Math.max(700, sentence.length * 110)
        setTimeout(done, safetyMs)
      })
    }

    isSpeakingRef.current = false
    if (callSessionIdRef.current === sessionToken && callStateRef.current === 'connected') {
      resumeListening()
    }
  }

  const speakReply = async (text: string, sessionToken: number) => {
    if (ttsMode === 'cloud') {
      await speakCloud(text, sessionToken)
    } else {
      await speakBrowser(text, sessionToken)
    }
  }

  const resumeListening = () => {
    if (callStateRef.current !== 'connected' || !shouldListenRef.current) return
    phaseRef.current = 'listening'
    setPhase('listening')
    setTimeout(() => {
      if (
        shouldListenRef.current &&
        !isSpeakingRef.current &&
        callStateRef.current === 'connected' &&
        phaseRef.current === 'listening'
      ) {
        startRecognition()
      }
    }, 60)
  }

  // Privacy-preserving client-side speech pacing & pause heuristic (browser memory only)
  const computeClientProsodyCue = (
    text: string,
    listenStart: number,
    speechStart: number,
    endedAt: number
  ): VoiceProsodyCue => {
    const words = text.trim().split(/\s+/).filter(Boolean).length
    const totalWindowMs = listenStart > 0 ? Math.max(500, endedAt - listenStart) : 0
    const hesitationMs =
      listenStart > 0 && speechStart > listenStart ? speechStart - listenStart : 0
    const activeSpeechMs =
      speechStart > 0 ? Math.max(800, endedAt - speechStart) : totalWindowMs
    const wpm = activeSpeechMs > 0 ? (words / (activeSpeechMs / 1000)) * 60 : 120

    if (words >= 5 && wpm >= 175) return 'rapid_agitated'
    if (hesitationMs >= 5000 || (words <= 4 && totalWindowMs >= 6000)) return 'hesitant_paused'
    if (words >= 3 && activeSpeechMs >= 3500 && wpm <= 75) return 'slow_fatigued'
    return 'steady'
  }

  // ─── Process user speech → /api/call → Voice reply ───────────
  const processUserSpeech = async (text: string, cue: VoiceProsodyCue = 'steady') => {
    const sessionToken = callSessionIdRef.current
    stopRecognition()
    setInterimText('')
    phaseRef.current = 'thinking'
    setPhase('thinking')
    setProsodyCue(cue)

    const boundedHistory = transcript.slice(-8).map((item) => ({
      role: item.role,
      content: item.text,
    }))
    setTranscript((prev) => [...prev, { role: 'user', text }])

    try {
      const res = await fetch('/api/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          lang,
          history: boundedHistory,
          prosodyCue: cue,
        }),
      })
      const data = await res.json()
      if (callSessionIdRef.current !== sessionToken || callStateRef.current !== 'connected') {
        return
      }

      const reply = data.response?.trim() || t.crisis_urgent
      setTranscript((prev) => [...prev, { role: 'assistant', text: reply }])

      if (data.riskTier) setRiskTier(data.riskTier)
      if (typeof data.emergencyRequired === 'boolean') {
        setEmergencyRequired(data.emergencyRequired)
      }
      if (Array.isArray(data.suggestedActions)) {
        setSuggestedActions(data.suggestedActions)
      }

      await speakReply(reply, sessionToken)
    } catch {
      if (callSessionIdRef.current !== sessionToken || callStateRef.current !== 'connected') {
        return
      }
      const fallback = t.crisis_urgent
      setTranscript((prev) => [...prev, { role: 'assistant', text: fallback }])
      await speakBrowser(fallback, sessionToken)
    }
  }

  const submitTyped = () => {
    const text = typedText.trim()
    if (!text || phase === 'thinking') return
    setTypedText('')
    if (liveMode && liveActive) {
      void processLiveTurn(text, callSessionIdRef.current)
    } else {
      void processUserSpeech(text)
    }
  }

  // ─── Gemini Live Voice Mode ────────────────────────────────────
  const processLiveTurn = async (text: string, sessionToken: number) => {
    stopRecognition()
    setInterimText('')
    phaseRef.current = 'thinking'
    setPhase('thinking')

    const boundedHistory = transcript.slice(-8).map((item) => ({
      role: item.role,
      content: item.text,
    }))
    setTranscript((prev) => [...prev, { role: 'user', text }])

    try {
      const res = await fetch('/api/voice/live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          lang,
          // audio: omitted — server handles text path
        }),
      })
      const data = await res.json()
      if (callSessionIdRef.current !== sessionToken || callStateRef.current !== 'connected') return

      const reply = data.response?.trim() || t.crisis_urgent
      setTranscript((prev) => [...prev, { role: 'assistant', text: reply }])

      if (data.riskTier) setRiskTier(data.riskTier)
      if (typeof data.emergencyRequired === 'boolean') setEmergencyRequired(data.emergencyRequired)
      if (Array.isArray(data.suggestedActions)) setSuggestedActions(data.suggestedActions)

      // Use browser TTS for the live reply (simpler, no cloud key needed)
      await speakBrowser(reply, sessionToken)
    } catch {
      if (callSessionIdRef.current !== sessionToken || callStateRef.current !== 'connected') return
      const fallback = t.crisis_urgent
      setTranscript((prev) => [...prev, { role: 'assistant', text: fallback }])
      await speakBrowser(fallback, sessionToken)
    }
  }

  // ─── Minimal Gemini Live bridge (browser → ws://localhost:3005 → Google) ──
  const [liveWs, setLiveWs] = useState<WebSocket | null>(null)
  const liveAudioCtxRef = useRef<AudioContext | null>(null)
  // Live mic-capture pipeline (separate from the 24kHz playback context above)
  const liveMicCtxRef = useRef<AudioContext | null>(null)
  const liveMicStreamRef = useRef<MediaStream | null>(null)
  const liveMicProcRef = useRef<ScriptProcessorNode | null>(null)

  const getOrCreateLiveAudioContext = () => {
    if (!liveAudioCtxRef.current) {
      liveAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 })
    }
    return liveAudioCtxRef.current
  }

  // ─── Real microphone capture for live voice (16kHz int16 PCM → ws) ─────────
  // Replaces the old sine-wave placeholder. ScriptProcessor runs at the browser's
  // native context rate; we linearly resample to 16kHz to match Gemini Live input.
  const int16ToB64 = (int16: Int16Array) => {
    const bytes = new Uint8Array(int16.length * 2)
    const dv = new DataView(bytes.buffer)
    for (let i = 0; i < int16.length; i += 1) dv.setInt16(i * 2, int16[i], true) // little-endian
    let bin = ''
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i])
    return btoa(bin)
  }

  const stopLiveMicCapture = () => {
    if (liveMicProcRef.current) {
      try { liveMicProcRef.current.disconnect() } catch {}
      liveMicProcRef.current = null
    }
    if (liveMicCtxRef.current) {
      void liveMicCtxRef.current.close().catch(() => {})
      liveMicCtxRef.current = null
    }
    if (liveMicStreamRef.current) {
      liveMicStreamRef.current.getTracks().forEach((tr) => tr.stop())
      liveMicStreamRef.current = null
    }
  }

  const startLiveMicCapture = async () => {
    if (liveMicProcRef.current) return
    if (!liveWs || liveWs.readyState !== WebSocket.OPEN) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      })
      liveMicStreamRef.current = stream
      const Ctx = window.AudioContext || (window as any).webkitAudioContext
      const ctx = new Ctx()
      liveMicCtxRef.current = ctx
      if (ctx.state === 'suspended') await ctx.resume()

      const source = ctx.createMediaStreamSource(stream)
      const proc = ctx.createScriptProcessor(4096, 1, 1)
      liveMicProcRef.current = proc
      const nativeRate = ctx.sampleRate
      const ratio = nativeRate / 16000

      proc.onaudioprocess = (e: AudioProcessingEvent) => {
        if (liveWs?.readyState !== WebSocket.OPEN || isMutedRef.current) return
        const input = e.inputBuffer.getChannelData(0)
        const outLen = Math.max(0, Math.floor(input.length / ratio))
        if (outLen === 0) return
        const int16 = new Int16Array(outLen)
        for (let i = 0; i < outLen; i += 1) {
          const pos = i * ratio
          const lo = Math.floor(pos)
          const hi = Math.min(input.length - 1, lo + 1)
          const frac = pos - lo
          let s = input[lo] * (1 - frac) + input[hi] * frac
          s = Math.max(-1, Math.min(1, s))
          int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff
        }
        liveWs.send(JSON.stringify({ type: 'audio', data: int16ToB64(int16) }))
      }
      source.connect(proc)
      proc.connect(ctx.destination)
    } catch (err) {
      console.warn('[voice] live mic capture unavailable:', err)
      setError('Microphone not available for live voice — type below instead.')
      stopLiveMicCapture()
    }
  }

  const connectLiveSession = useCallback(() => {
    if (liveWs) return liveWs

    const ws = new WebSocket('ws://localhost:3005')
    setLiveWs(ws)

    ws.onopen = () => {
      console.log('[voice] Live WS connected')
      setLiveActive(true)
      // Begin streaming the real mic to the model. The bridge buffers audio
      // until the Gemini handshake completes, so it is safe to start now.
      void startLiveMicCapture()
    }

    ws.onmessage = (ev) => {
      try {
        const m = JSON.parse(ev.data.toString())
        if (m.type === 'setup_complete') {
          console.log('[voice] Live session ready')
        } else if (m.type === 'audio') {
          // Decode base64 16-bit PCM → AudioBuffer
          // Google Gemini Live returns 24kHz 16-bit PCM audio
          try {
            const bytes = atob(m.data)
            const samples = bytes.length / 2 | 0 // integer division
            const pcm = new Float32Array(samples)

            // Decode 16-bit PCM (little-endian, signed)
            for (let i = 0; i < samples; i++) {
              const byte0 = bytes.charCodeAt(i * 2) & 0xff
              const byte1 = bytes.charCodeAt(i * 2 + 1) & 0xff
              // Little-endian: low byte first, high byte second
              let int16 = byte0 | (byte1 << 8)
              // Sign-extend to 32-bit
              int16 = int16 << 16 >> 16
              pcm[i] = int16 / 32768
            }

            // Get or create AudioContext
            const ctx = getOrCreateLiveAudioContext()
            if (ctx.state === 'suspended') {
              void ctx.resume()
            }

            // Create AudioBuffer at 24kHz (Gemini Live output rate)
            // AudioContext will resample to its native rate during playback
            const buf = ctx.createBuffer(1, samples, 24000)
            buf.getChannelData(0).set(pcm)

            const src = ctx.createBufferSource()
            src.buffer = buf
            src.connect(ctx.destination)
            src.start()
            console.log(`[voice] Played ${samples} audio samples`)
          } catch (playErr) {
            console.error('[voice] Audio playback error:', playErr)
          }
        } else if (m.type === 'transcript') {
          // Live mode streams the model's reply as audio (handled in the 'audio'
          // branch above). Transcripts are text-only companions: user transcript
          // is the user's own speech, assistant transcript mirrors already-played
          // audio. Just record them in the UI — never re-speak either one, or the
          // user hears their own voice and doubled audio.
          if (m.text && m.text.trim()) {
            setTranscript((prev) => [...prev, { role: m.role === 'user' ? 'user' : 'assistant', text: m.text }])
          }
        } else if (m.type === 'error') {
          setError(m.message)
        }
      } catch (e) {
        console.error('[voice] Live WS message error:', e)
      }
    }

    ws.onerror = (e) => {
      console.error('[voice] Live WS error:', e)
      setError('Live session error')
      setLiveActive(false)
    }

    ws.onclose = () => {
      setLiveWs(null)
      setLiveActive(false)
    }

    return ws
  }, [liveWs, speakBrowser, setLiveActive, setError, setTranscript, callSessionIdRef, startLiveMicCapture])

  const toggleLiveMode = () => {
    if (!liveMode) {
      setLiveMode(true)
      connectLiveSession()
    } else {
      liveWs?.close()
      setLiveWs(null)
      setLiveMode(false)
      setLiveActive(false)
      // Stop mic capture and clear both audio contexts when turning off live mode
      stopLiveMicCapture()
      if (liveAudioCtxRef.current) {
        void liveAudioCtxRef.current.close().catch(() => {})
        liveAudioCtxRef.current = null
      }
    }
  }


  // Translate whatever the caller was saying when they muted.
  //  - browser-SR mode (Chrome): the partial lives in interimTextRef; stop
  //    Recognition discards it, so we hand it to the brain explicitly.
  //  - media-recorder mode: stopRecording() fires MediaRecorder.onstop →
  //    transcribeRecording(), which already sends the buffered audio to STT.
  // Used by "mute = translate what I just said".
  const flushPendingSpeech = () => {
    if (sttMode !== 'browser') return
    const pending = interimTextRef.current.trim()
    interimTextRef.current = ''
    setInterimText('')
    if (pending && callStateRef.current === 'connected') {
      void processUserSpeech(pending)
    }
  }

  // Master mic on/off (meeting-mic style). Muting stops ALL voice input across
  // both STT modes and, first, translates whatever the caller just said;
  // unmuting resumes listening. This is the clean "stop it from listening"
  // control the call needs.
  const toggleMicMute = () => {
    const nextMuted = !isMutedRef.current
    isMutedRef.current = nextMuted
    setIsMuted(nextMuted)

    if (nextMuted) {
      // Cut 24X's voice instantly and translate what was in progress.
      stopActivePlayback()
      isSpeakingRef.current = false
      stopRecognition()
      stopRecording()
      flushPendingSpeech()
      stopTracks()
      shouldListenRef.current = false
      setInterimText('')
      phaseRef.current = 'listening'
      setPhase('listening')
    } else {
      // Start listening NOW — even if a reply is still playing, stop it first.
      stopActivePlayback()
      isSpeakingRef.current = false
      shouldListenRef.current = true
      phaseRef.current = 'listening'
      setPhase('listening')
      setTimeout(() => {
        if (
          !isMutedRef.current &&
          shouldListenRef.current &&
          callStateRef.current === 'connected'
        ) {
          startRecognition()
        }
      }, 100)
    }
  }

  const transcribeRecording = async () => {
    const sessionToken = callSessionIdRef.current
    const mime = recordMimeRef.current
    stopTracks()
    const blob = new Blob(audioChunksRef.current, { type: mime })
    audioChunksRef.current = []
    if (!blob.size) {
      phaseRef.current = 'listening'
      setPhase('listening')
      return
    }

    phaseRef.current = 'thinking'
    setPhase('thinking')

    // Prefer 16 kHz mono WAV so Azure STT can ingest it; if re-encoding is
    // unavailable, post the native format with a clean MIME (strip any
    // ";codecs=..." suffix so it matches the provider's format tables).
    // Still handled by the Gemini/Azure fallback either way.
    const wav = await encodeWav16kMono(blob)
    const postMime = wav ? 'audio/wav' : mime.split(';')[0]
    const b64 = wav
      ? wav.base64
      : await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result).split(',')[1])
          reader.onerror = reject
          reader.readAsDataURL(blob)
        }).catch(() => '')

    if (!b64 || callSessionIdRef.current !== sessionToken) {
      phaseRef.current = 'listening'
      setPhase('listening')
      return
    }

    try {
      const res = await fetch('/api/voice/stt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: b64, mimeType: postMime, lang }),
      })
      const data = await res.json()
      const text = (data.text || '').trim()
      if (text && callSessionIdRef.current === sessionToken) {
        const cue = computeClientProsodyCue(
          text,
          listenStartedAtRef.current,
          speechStartedAtRef.current,
          Date.now()
        )
        void processUserSpeech(text, cue)
      } else {
        phaseRef.current = 'listening'
        setPhase('listening')
      }
    } catch {
      setError('Could not understand that — please try again or type below.')
      phaseRef.current = 'listening'
      setPhase('listening')
    }
  }

  // ─── Start / End call ────────────────────────────────────────
  const startCall = () => {
    cleanupCallMedia()
    const sessionToken = callSessionIdRef.current + 1
    callSessionIdRef.current = sessionToken

    setError('')
    setCloudKeyMissing(false)
    setInterimText('')
    // A fresh call always begins listening (unmuted).
    isMutedRef.current = false
    setIsMuted(false)
    setCallState('ringing')
    callStateRef.current = 'ringing'
    setPhase('listening')
    phaseRef.current = 'listening'
    setTranscript([{ role: 'assistant', text: meta.greeting }])
    setDuration(0)
    setRiskTier('low')
    setEmergencyRequired(false)
    setSuggestedActions([])
    setProsodyCue('steady')

    // Initialize AudioContext after user gesture (required by browser)
    // This ensures ctx is ready when first audio message arrives
    getOrCreateLiveAudioContext()

    setTimeout(() => {
      if (callSessionIdRef.current !== sessionToken) return
      setCallState('connected')
      callStateRef.current = 'connected'
      shouldListenRef.current = true
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000)

      void speakReply(meta.greeting, sessionToken)
    }, 200)
  }

  const endCall = () => {
    callSessionIdRef.current += 1
    cleanupCallMedia()
    // Close the live AudioContext and release the live mic capture
    stopLiveMicCapture()
    if (liveAudioCtxRef.current) {
      void liveAudioCtxRef.current.close().catch(() => {})
      liveAudioCtxRef.current = null
    }
    callStateRef.current = 'ended'
    setCallState('ended')
    setRecording(false)
  }

  const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`

  return (
    <main className="min-h-screen bg-sand p-4 flex flex-col items-center justify-center">
      {/* Top Toolbar */}
      <div className="w-full max-w-lg mb-3 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink hover:text-deep-teal transition-colors"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>{t.back_home}</span>
        </Link>

        <CrisisToolbar
          compact
          showLanguageToggle={callState === 'idle' || callState === 'ended'}
          externalCalmOpen={calmOpen}
          onExternalCalmOpenChange={setCalmOpen}
        />
      </div>

      {/* Emergency bar with one-tap tel links */}
      <div className="w-full max-w-lg mb-4 bg-risk-critical/10 border border-risk-critical/40 text-ink rounded-xl px-4 py-2.5 text-xs font-medium flex flex-wrap items-center justify-between gap-2">
        <span>{t.disclaimer}</span>
        <div className="flex items-center gap-2">
          <a
            href="tel:1191"
            className="inline-flex items-center gap-1 rounded-full bg-teal text-teal-foreground px-2.5 py-1 font-semibold"
          >
            <Phone size={12} aria-hidden="true" />
            1191
          </a>
          <a
            href="tel:2477"
            className="inline-flex items-center gap-1 rounded-full bg-surface border border-border text-ink px-2.5 py-1 font-semibold"
          >
            <Phone size={12} aria-hidden="true" />
            2477
          </a>
        </div>
      </div>

      <div className="w-full max-w-lg bg-surface rounded-2xl shadow-sm border border-border overflow-hidden">
        {/* Card Header with Voice Engine Toggle Pill */}
        <div className="bg-teal text-teal-foreground px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Phone size={17} aria-hidden="true" className="shrink-0" />
            <h1 className="font-semibold text-sm sm:text-base truncate">24X Voice · {meta.label}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTtsMode((m) => (m === 'cloud' ? 'browser' : 'cloud'))}
              aria-label="Toggle Cloud or Browser voice"
              className="text-[11px] font-medium bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-full transition-colors"
            >
              {ttsMode === 'cloud' ? '✨ Cloud Voice' : '⚡ Browser Voice'}
            </button>
            <button
              type="button"
              onClick={toggleLiveMode}
              aria-label="Toggle Gemini Live voice mode"
              className={cn(
                'text-[11px] font-medium px-2.5 py-1 rounded-full transition-colors',
                liveActive
                  ? 'bg-white text-teal'
                  : 'bg-white/20 hover:bg-white/30'
              )}
            >
              {liveMode ? '🔴 Live Active' : '⚡ Live Mode'}
            </button>
            {callState === 'connected' && (
              <span className="text-xs bg-black/20 px-2.5 py-1 rounded-full font-mono tabular-nums">
                {fmt(duration)}
              </span>
            )}
          </div>
        </div>

        <div className="p-5 min-h-[440px] flex flex-col">
          {/* IDLE */}
          {callState === 'idle' && (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-5">
              <div className="w-24 h-24 bg-mist rounded-full flex items-center justify-center relative">
                <Mic size={38} className="text-deep-teal relative z-10" aria-hidden="true" />
                <div className="absolute inset-0 rounded-full border-2 border-teal/30 animate-ping opacity-30" />
              </div>

              <div className="space-y-2 max-w-sm">
                <h2 className="text-xl font-bold text-ink">{t.channel_voice} · {meta.label}</h2>
                <p className="text-sm text-muted leading-relaxed">
                  {t.channel_voice_desc}. {t.hero_subtitle}.
                </p>
              </div>

              <button
                type="button"
                onClick={startCall}
                className="btn-primary w-full py-3.5 text-base flex items-center justify-center gap-2"
              >
                <Phone size={18} aria-hidden="true" />
                <span>{t.call_start}</span>
              </button>

              <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <Headphones size={13} aria-hidden="true" /> Headphones recommended
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Shield size={13} aria-hidden="true" /> Private &amp; confidential
                </span>
              </div>
            </div>
          )}

          {/* RINGING */}
          {callState === 'ringing' && (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-24 h-24 bg-mist rounded-full flex items-center justify-center">
                <Phone size={36} className="text-deep-teal animate-pulse" aria-hidden="true" />
              </div>
              <div>
                <p className="text-lg font-semibold text-ink">{t.status_connecting}</p>
                <p className="text-sm text-muted mt-1">24X Voice · {meta.label}</p>
              </div>
            </div>
          )}

          {/* CONNECTED */}
          {callState === 'connected' && (
            <div className="flex-1 flex flex-col space-y-3">
              {error && (
                <div
                  role="alert"
                  className="p-3 bg-risk-high/10 border border-risk-high/40 text-ink rounded-xl text-xs"
                >
                  {error}
                </div>
              )}

              {cloudKeyMissing && (
                <div className="p-2.5 bg-mist/60 border border-border rounded-xl text-[11px] text-muted text-center">
                  Using browser voice fallback (set <code className="font-mono">GOOGLE_CLOUD_TTS_API_KEY</code> for Cloud voices).
                </div>
              )}
              {/* STT mode indicator */}
              {sttMode === 'text' && (
                <div className="p-2.5 bg-risk-critical/10 border border-risk-critical/40 rounded-xl text-[11px] text-risk-critical text-center">
                  Text input mode — tap below to type your message.
                </div>
              )}
              {sttMode === 'media-recorder' && (
                <div className="p-2.5 bg-mist/60 border border-teal/40 rounded-xl text-[11px] text-teal-foreground text-center">
                  Recording mode — speak after tapping "Tap to Speak", or type below.
                </div>
              )}
              {sttMode === 'browser' && (
                <div className="p-2.5 bg-mist/60 border border-teal/40 rounded-xl text-[11px] text-teal-foreground text-center">
                  Browser listening — if connection issues occur, mode will auto-switch.
                </div>
              )}

              {/* Live status pill + Mic audio visualizer */}
              <div className="text-center space-y-2" role="status" aria-live="polite">
                <div
                  className={cn(
                    'inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-xs sm:text-sm font-medium border',
                    phase === 'listening'
                      ? 'bg-mist border-teal/30 text-deep-teal'
                      : phase === 'thinking'
                        ? 'bg-risk-moderate/15 border-risk-moderate/40 text-ink'
                        : 'bg-teal/15 border-teal/40 text-deep-teal'
                  )}
                >
                  <span
                    className={cn(
                      'w-2.5 h-2.5 rounded-full',
                      phase === 'listening'
                        ? 'bg-teal animate-pulse'
                        : phase === 'thinking'
                          ? 'bg-risk-moderate animate-pulse'
                          : 'bg-deep-teal'
                    )}
                    aria-hidden="true"
                  />
                  <span>
                    {phase === 'listening'
                      ? t.status_listening
                      : phase === 'thinking'
                        ? t.status_thinking
                        : t.status_speaking}
                  </span>

                  {/* Live Mic Volume Bars */}
                  {phase === 'listening' && (
                    <span className="inline-flex items-end gap-0.5 h-4 ml-1" aria-hidden="true">
                      {micLevels.map((lvl, idx) => (
                        <span
                          key={idx}
                          className="w-1 rounded-full bg-teal transition-all duration-75"
                          style={{ height: `${Math.max(20, lvl)}%` }}
                        />
                      ))}
                    </span>
                  )}
                </div>

                {prosodyCue !== 'steady' && (
                  <p className="text-[11px] text-muted">
                    {prosodyCue === 'rapid_agitated'
                      ? 'Adapting to fast pace — taking a calm, unhurried tone'
                      : prosodyCue === 'slow_fatigued'
                        ? 'Adapting to low energy — keeping things gentle'
                        : 'Take all the time you need — zero rush'}
                  </p>
                )}
              </div>

              {/* Transcript + Live Interim Bubble */}
              <div className="flex-1 bg-sand rounded-xl p-3 overflow-y-auto space-y-2.5 max-h-[220px] min-h-[160px] border border-border/60">
                {transcript.map((line, idx) => (
                  <div key={idx} className={line.role === 'user' ? 'text-right' : 'text-left'}>
                    <span
                      className={cn(
                        'inline-block px-3.5 py-2 rounded-2xl max-w-[88%] text-xs leading-relaxed',
                        line.role === 'user'
                          ? 'bg-teal text-teal-foreground rounded-br-sm'
                          : 'bg-surface border border-border text-ink rounded-bl-sm'
                      )}
                    >
                      {line.text}
                    </span>
                  </div>
                ))}

                {interimText && (
                  <div className="text-right">
                    <span className="inline-block px-3.5 py-2 rounded-2xl rounded-br-sm max-w-[88%] text-xs leading-relaxed bg-teal/20 border border-teal/40 text-ink animate-pulse">
                      <span className="block text-[10px] font-semibold text-deep-teal mb-0.5">
                        You (speaking…)
                      </span>
                      {interimText}
                    </span>
                  </div>
                )}

                <div ref={transcriptEndRef} />
              </div>

              {(riskTier === 'high' || riskTier === 'critical' || emergencyRequired) && (
                <ImmediateSupportCard
                  compact
                  riskTier={riskTier}
                  emergencyRequired={emergencyRequired}
                  suggestedActions={suggestedActions}
                  onOpenCalmNow={() => setCalmOpen(true)}
                />
              )}

              {/* Mic master on/off (meeting-mic style).
                  Unmuted (tap) = 24X listens; muted (tap off) = stops all voice input. */}
              <div>
                <button
                  type="button"
                  onClick={toggleMicMute}
                  aria-pressed={!isMuted}
                  aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                  className={cn(
                    'w-full py-3 rounded-full text-sm font-semibold transition-[background-color,box-shadow,transform] duration-150 ease-out flex items-center justify-center gap-2',
                    isMuted
                      ? 'bg-surface border border-border text-muted hover:bg-mist active:scale-[0.97]'
                      : 'bg-teal text-teal-foreground shadow-sm hover:bg-deep-teal active:scale-[0.97]'
                  )}
                >
                  {isMuted ? (
                    <MicOff size={17} aria-hidden="true" />
                  ) : (
                    <Mic size={17} aria-hidden="true" />
                  )}
                  <span>{isMuted ? 'Muted — tap to listen' : 'Listening — tap to mute'}</span>
                </button>
              </div>

              {/* Text fallback */}
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  submitTyped()
                }}
              >
                <label htmlFor="voice-typed-input" className="sr-only">
                  {t.chat_placeholder}
                </label>
                <input
                  id="voice-typed-input"
                  value={typedText}
                  onChange={(e) => setTypedText(e.target.value)}
                  placeholder={`Type in ${meta.label}…`}
                  className="flex-1 px-4 py-2.5 rounded-full text-sm bg-sand border border-border focus:outline-none focus:ring-2 focus:ring-teal/50 text-ink placeholder:text-muted"
                />
                <button
                  type="submit"
                  disabled={!typedText.trim() || phase === 'thinking'}
                  aria-label={t.send}
                  className="px-4 py-2.5 rounded-full text-sm font-semibold bg-teal hover:bg-deep-teal text-teal-foreground disabled:opacity-40 transition-colors flex items-center gap-1"
                >
                  <Send size={15} aria-hidden="true" />
                  <span className="hidden sm:inline">{t.send}</span>
                </button>
              </form>

              <button
                type="button"
                onClick={endCall}
                className="w-full py-2.5 bg-risk-critical hover:opacity-90 text-white font-semibold rounded-full text-sm transition-opacity"
              >
                End Call
              </button>
            </div>
          )}

          {/* ENDED */}
          {callState === 'ended' && (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-5">
              <div className="w-20 h-20 bg-mist rounded-full flex items-center justify-center">
                <Phone size={30} className="text-deep-teal" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-ink">Call Ended</h2>
                <p className="text-sm text-muted mt-1.5">
                  Duration: {fmt(duration)} · Thank you for talking with us.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <a
                  href="tel:1191"
                  className="btn-secondary text-xs py-2 px-4 inline-flex items-center gap-1.5"
                >
                  <Phone size={14} aria-hidden="true" />
                  <span>{t.call_samaritans}</span>
                </a>
                <Link href="/safety" className="btn-secondary text-xs py-2 px-4">
                  {t.open_safety_plan}
                </Link>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCallState('idle')
                  setTranscript([])
                  setInterimText('')
                  setDuration(0)
                  setError('')
                }}
                className="btn-primary inline-flex items-center gap-2"
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>New Call</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="mt-4 text-xs text-muted text-center px-6">
        Your voice stays private. No audio recordings are stored.
      </p>
    </main>
  )
}