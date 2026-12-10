'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  Phone,
  Mic,
  MicOff,
  Send,
  Shield,
  Headphones,
  RotateCcw,
  Sparkles,
  Heart,
  AlertCircle,
} from 'lucide-react'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import CrisisToolbar from '@/components/crisis/CrisisToolbar'
import ImmediateSupportCard from '@/components/crisis/ImmediateSupportCard'
import { lexicalTriage } from '@/lib/nlp/triage'
import {
  computeMicBars,
  createMicWorkletBlobUrl,
  decodePcm24kToFloat32,
  resampleTo16kPcmBase64,
} from '@/lib/voice/pcmAudio'
import { Language, RiskTier, VoiceProsodyCue } from '@/types'
import { cn } from '@/lib/utils'

type CallState = 'idle' | 'ringing' | 'connected' | 'ended'
type TurnPhase = 'listening' | 'thinking' | 'speaking'
type VoiceEngine = 'live' | 'standard'

const LANG_META: Record<Language, { label: string; recLang: string; greeting: string }> = {
  en: {
    label: 'English',
    recLang: 'en-US',
    greeting:
      'Hello, this is EmoCare 24X crisis support. I am here to listen without judgment. How are you feeling right now?',
  },
  si: {
    label: 'සිංහල',
    recLang: 'si-LK',
    greeting:
      'ආයුබෝවන්, මම EmoCare 24X මානසික සහය සේවාව. මම ඔබට සවන් දීමට සූදානම්. ඔබට මේ මොහොතේ කෙසේ දැනෙනවාද?',
  },
  ta: {
    label: 'தமிழ்',
    recLang: 'ta-IN',
    greeting:
      'வணக்கம், இது EmoCare 24X மனநல ஆதரவுச் சேவை. நான் கவனமாகக் கேட்கிறேன். இந்த நேரத்தில் நீங்கள் எப்படி உணர்கிறீர்கள்?',
  },
}

const DEFAULT_MIC_LEVELS = [16, 22, 18, 24, 16]

export default function VoiceCallPage() {
  const { language, t } = useLanguage()
  const lang: Language = language === 'si' || language === 'ta' || language === 'en' ? language : 'en'
  const meta = LANG_META[lang]

  const [voiceEngine, setVoiceEngine] = useState<VoiceEngine>('live')
  const [callState, setCallState] = useState<CallState>('idle')
  const [phase, setPhase] = useState<TurnPhase>('listening')
  const [transcript, setTranscript] = useState<{ role: 'user' | 'assistant'; text: string }[]>([])
  const [interimUserText, setInterimUserText] = useState('')
  const [interimBotText, setInterimBotText] = useState('')
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState('')
  const [muted, setMuted] = useState(false)
  const [ttsMode, setTtsMode] = useState<'cloud' | 'browser'>('cloud')
  const [cloudKeyMissing, setCloudKeyMissing] = useState(false)
  const [typedText, setTypedText] = useState('')
  const [recording, setRecording] = useState(false)
  const [sttSupported, setSttSupported] = useState(false)
  const [riskTier, setRiskTier] = useState<RiskTier>('low')
  const [emergencyRequired, setEmergencyRequired] = useState(false)
  const [suggestedActions, setSuggestedActions] = useState<string[]>([])
  const [calmOpen, setCalmOpen] = useState(false)
  const [prosodyCue, setProsodyCue] = useState<VoiceProsodyCue>('steady')
  const [micLevels, setMicLevels] = useState<number[]>(DEFAULT_MIC_LEVELS)

  // Shared runtime refs
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const callStateRef = useRef<CallState>('idle')
  const phaseRef = useRef<TurnPhase>('listening')
  const callSessionIdRef = useRef(0)
  const transcriptEndRef = useRef<HTMLDivElement>(null)
  const transcriptRef = useRef<{ role: 'user' | 'assistant'; text: string }[]>([])
  const mutedRef = useRef(false)
  const activeEngineRef = useRef<VoiceEngine>('live')
  const preferredEngineRef = useRef<VoiceEngine>('live')

  // Gemini Live WebSocket + PCM audio refs
  const liveWsRef = useRef<WebSocket | null>(null)
  const livePlaybackCtxRef = useRef<AudioContext | null>(null)
  const liveMicStreamRef = useRef<MediaStream | null>(null)
  const liveWorkletNodeRef = useRef<AudioWorkletNode | null>(null)
  const liveProcessorRef = useRef<ScriptProcessorNode | null>(null)
  const liveWorkletUrlRef = useRef<string | null>(null)
  const liveSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set())
  const liveNextPlayTimeRef = useRef(0)
  const liveUserBufRef = useRef('')
  const liveBotBufRef = useRef('')
  const liveLastSpeechAtRef = useRef(0)

  // Standard fallback STT / TTS refs
  const recRef = useRef<any>(null)
  const startingRecRef = useRef(false)
  const mediaRecRef = useRef<MediaRecorder | null>(null)
  const recordingStoppedAtRef = useRef(0)
  const recordingStartingRef = useRef(false)
  const transcriptionRef = useRef<AbortController | null>(null)
  const recognitionFailedRef = useRef(false)
  const audioElRef = useRef<HTMLAudioElement | null>(null)
  const shouldListenRef = useRef(false)
  const isSpeakingRef = useRef(false)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const meterStreamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRafRef = useRef<number | null>(null)
  const isRecordingRef = useRef(false)
  const listenStartedAtRef = useRef<number>(0)
  const speechStartedAtRef = useRef<number>(0)

  useEffect(() => {
    callStateRef.current = callState
  }, [callState])

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    transcriptRef.current = transcript
    const transcriptList = transcriptEndRef.current?.parentElement
    transcriptList?.scrollTo({
      top: transcriptList.scrollHeight,
      behavior: interimUserText || interimBotText || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }, [transcript, interimUserText, interimBotText])

  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    setSttSupported(Boolean(SR))
  }, [])

  // Standard-mode mic meter (skipped in Live mode because Live mode reads levels directly from its capture stream)
  useEffect(() => {
    if (
      activeEngineRef.current !== 'standard' ||
      callState !== 'connected' ||
      phase !== 'listening' ||
      !sttSupported ||
      isRecordingRef.current
    ) {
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
        if (
          cancelled ||
          activeEngineRef.current !== 'standard' ||
          callStateRef.current !== 'connected' ||
          phaseRef.current !== 'listening' ||
          isRecordingRef.current
        ) {
          stream.getTracks().forEach((tr) => tr.stop())
          return
        }

        meterStreamRef.current = stream
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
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
          if (
            cancelled ||
            activeEngineRef.current !== 'standard' ||
            callStateRef.current !== 'connected' ||
            phaseRef.current !== 'listening'
          ) {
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
        // Fallback handles permission prompt
      }
    }

    void startMicMeter()

    return () => {
      cancelled = true
      stopMicMeter()
    }
  }, [callState, phase, sttSupported])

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
    if (activeEngineRef.current === 'standard') {
      setMicLevels(DEFAULT_MIC_LEVELS)
    }
  }

  const stopLiveQueuedAudio = () => {
    liveSourcesRef.current.forEach((src) => {
      try {
        src.stop()
      } catch {
        // Ignore already stopped sources
      }
    })
    liveSourcesRef.current.clear()
    liveNextPlayTimeRef.current = 0
  }

  const stopLiveSession = () => {
    stopLiveQueuedAudio()

    if (liveWorkletNodeRef.current) {
      try {
        liveWorkletNodeRef.current.port.onmessage = null
        liveWorkletNodeRef.current.disconnect()
      } catch {}
      liveWorkletNodeRef.current = null
    }
    if (liveProcessorRef.current) {
      try {
        liveProcessorRef.current.onaudioprocess = null
        liveProcessorRef.current.disconnect()
      } catch {}
      liveProcessorRef.current = null
    }
    if (liveWorkletUrlRef.current) {
      URL.revokeObjectURL(liveWorkletUrlRef.current)
      liveWorkletUrlRef.current = null
    }
    if (liveMicStreamRef.current) {
      liveMicStreamRef.current.getTracks().forEach((t) => t.stop())
      liveMicStreamRef.current = null
    }
    if (livePlaybackCtxRef.current) {
      void livePlaybackCtxRef.current.close().catch(() => {})
      livePlaybackCtxRef.current = null
    }
    if (liveWsRef.current) {
      try {
        liveWsRef.current.onopen = null
        liveWsRef.current.onmessage = null
        liveWsRef.current.onerror = null
        liveWsRef.current.onclose = null
        if (
          liveWsRef.current.readyState === WebSocket.OPEN ||
          liveWsRef.current.readyState === WebSocket.CONNECTING
        ) {
          liveWsRef.current.close(1000, 'Call ended')
        }
      } catch {}
      liveWsRef.current = null
    }
    liveUserBufRef.current = ''
    liveBotBufRef.current = ''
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
    setInterimUserText('')
    setInterimBotText('')
    stopLiveSession()
    stopRecognition()
    cancelRecording()
    transcriptionRef.current?.abort()
    transcriptionRef.current = null
    stopTracks()
    stopMicMeter()
    stopActivePlayback()
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  // Run lightweight client-side clinical risk triage on live voice turns (zero server storage)
  const evaluateUserRiskLive = (userText: string) => {
    const history = transcriptRef.current.slice(-8).map((item) => ({
      role: item.role,
      content: item.text,
    }))
    const analysis = lexicalTriage(userText, lang, history)
    setRiskTier(analysis.riskTier)
    setEmergencyRequired(analysis.emergencyRequired)
    setSuggestedActions(analysis.recommendations.slice(0, 3))
  }

  // ─── Gemini Live Native Audio Engine ─────────────────────────
  const schedulePcm24kPlayback = (base64Pcm: string) => {
    const ctx = livePlaybackCtxRef.current
    if (!ctx) return
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }

    const float32 = decodePcm24kToFloat32(base64Pcm)
    if (float32.length === 0) return

    const audioBuffer = ctx.createBuffer(1, float32.length, 24000)
    audioBuffer.getChannelData(0).set(float32)

    const source = ctx.createBufferSource()
    source.buffer = audioBuffer
    source.connect(ctx.destination)

    const now = ctx.currentTime
    const startAt = Math.max(now + 0.025, liveNextPlayTimeRef.current)
    liveNextPlayTimeRef.current = startAt + audioBuffer.duration

    liveSourcesRef.current.add(source)
    source.onended = () => {
      liveSourcesRef.current.delete(source)
      if (
        liveSourcesRef.current.size === 0 &&
        callStateRef.current === 'connected' &&
        activeEngineRef.current === 'live'
      ) {
        phaseRef.current = 'listening'
        setPhase('listening')
      }
    }

    phaseRef.current = 'speaking'
    setPhase('speaking')
    source.start(startAt)
  }

  const startLiveMicStreaming = async (ws: WebSocket, sessionToken: number) => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setError('Microphone not available in this browser — you can still type below to talk with Gemini.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      })

      if (callSessionIdRef.current !== sessionToken || ws.readyState !== WebSocket.OPEN) {
        stream.getTracks().forEach((tr) => tr.stop())
        return
      }

      const captureCtx = livePlaybackCtxRef.current
      if (!captureCtx || captureCtx.state === 'closed') {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      liveMicStreamRef.current = stream
      const source = captureCtx.createMediaStreamSource(stream)

      const forwardPcmFrame = (floatFrame: Float32Array) => {
        if (
          callSessionIdRef.current !== sessionToken ||
          ws.readyState !== WebSocket.OPEN
        ) {
          return
        }

        if (mutedRef.current) {
          setMicLevels(DEFAULT_MIC_LEVELS)
          return
        }

        const now = Date.now()
        if (now - liveLastSpeechAtRef.current > 80) {
          liveLastSpeechAtRef.current = now
          setMicLevels(computeMicBars(floatFrame))
        }

        const b64 = resampleTo16kPcmBase64(floatFrame, captureCtx.sampleRate)
        ws.send(
          JSON.stringify({
            realtimeInput: {
              audio: { mimeType: 'audio/pcm;rate=16000', data: b64 },
            },
          })
        )
      }

      const silentGain = captureCtx.createGain()
      silentGain.gain.value = 0
      silentGain.connect(captureCtx.destination)
      if (captureCtx.audioWorklet) {
        const workletUrl = createMicWorkletBlobUrl()
        liveWorkletUrlRef.current = workletUrl
        try {
          await captureCtx.audioWorklet.addModule(workletUrl)
          if (callSessionIdRef.current !== sessionToken || ws.readyState !== WebSocket.OPEN) return

          const workletNode = new AudioWorkletNode(captureCtx, 'pcm-mic-processor')
          liveWorkletNodeRef.current = workletNode
          workletNode.port.onmessage = (event) => {
            if (event.data instanceof Float32Array) forwardPcmFrame(event.data)
          }
          source.connect(workletNode)
          workletNode.connect(silentGain)
          return
        } catch {
          // Older browsers can expose AudioWorklet but fail to load a Blob module.
        } finally {
          // Closing the call can revoke the URL before module loading finishes.
          if (liveWorkletUrlRef.current === workletUrl) {
            URL.revokeObjectURL(workletUrl)
            liveWorkletUrlRef.current = null
          }
        }
      }

      if (callSessionIdRef.current !== sessionToken || ws.readyState !== WebSocket.OPEN) return
      const processor = captureCtx.createScriptProcessor(2048, 1, 1)
      liveProcessorRef.current = processor
      processor.onaudioprocess = (event) => forwardPcmFrame(event.inputBuffer.getChannelData(0))
      source.connect(processor)
      processor.connect(silentGain)
    } catch {
      setError(
        'Microphone permission is blocked or unavailable — you can type below and Gemini will still speak back to you.'
      )
    }
  }

  const startGeminiLiveCall = async (sessionToken: number): Promise<boolean> => {
    try {
      // Start Web Audio in the click handler. Waiting for Gemini first can
      // lose Safari's user activation and leave audio suspended indefinitely.
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) {
        setError('Live call audio is unavailable in this browser.')
        return false
      }
      const playbackCtx = new AudioCtx()
      livePlaybackCtxRef.current = playbackCtx
      if (playbackCtx.state !== 'running') void playbackCtx.resume().catch(() => {})

      const tokenRes = await fetch('/api/voice/live-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang }),
        signal: AbortSignal.timeout?.(8_000),
      })
      const tokenData = await tokenRes.json().catch(() => ({}))

      if (callSessionIdRef.current !== sessionToken) return false
      if (!tokenData?.available || !tokenData?.token || !tokenData?.wsUrl) {
        stopLiveSession()
        setError(tokenData?.code === 'GEMINI_KEY_MISSING'
          ? 'Gemini Live could not start because the server has no Gemini API key.'
          : 'The server could not open a Gemini Live session.')
        return false
      }

      const wsUrl = `${tokenData.wsUrl}?access_token=${encodeURIComponent(tokenData.token)}`
      const ws = new WebSocket(wsUrl)
      ws.binaryType = 'arraybuffer'
      const decoder = new TextDecoder()
      liveWsRef.current = ws

      const connectedOk = await new Promise<boolean>((resolve) => {
        let settled = false
        const timeout = setTimeout(() => {
          if (!settled) {
            settled = true
            resolve(false)
          }
        }, 12_000)

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              setup: {
                model: tokenData.model,
                generationConfig: {
                  temperature: 0.7,
                  responseModalities: ['AUDIO'],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: tokenData.voiceName || 'Aoede' },
                    },
                  },
                },
                systemInstruction: {
                  parts: [{ text: tokenData.systemInstruction }],
                },
                realtimeInputConfig: {
                  automaticActivityDetection: { prefixPaddingMs: 200, silenceDurationMs: 700 },
                },
                inputAudioTranscription: {},
                outputAudioTranscription: {},
              },
            })
          )
        }

        ws.onmessage = (event) => {
          if (callSessionIdRef.current !== sessionToken) return

          const rawText =
            typeof event.data === 'string' ? event.data : decoder.decode(event.data)
          if (!rawText) return

          let msg: any
          try {
            msg = JSON.parse(rawText)
          } catch {
            return
          }

          if (msg.setupComplete) {
            if (!settled) {
              settled = true
              clearTimeout(timeout)
              resolve(true)
            }

            setCallState('connected')
            callStateRef.current = 'connected'
            phaseRef.current = 'speaking'
            setPhase('speaking')
            timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000)

            // Start streaming user microphone in real time + trigger warm opening greeting
            void startLiveMicStreaming(ws, sessionToken)
            ws.send(
              JSON.stringify({
                clientContent: {
                  turns: [{ role: 'user', parts: [{ text: tokenData.greetingPrompt }] }],
                  turnComplete: true,
                },
              })
            )
            return
          }

          const sc = msg.serverContent
          if (!sc) return

          // Handle user barge-in interruption immediately
          if (sc.interrupted) {
            stopLiveQueuedAudio()
            if (liveBotBufRef.current.trim()) {
              const interruptedText = liveBotBufRef.current.trim()
              setTranscript((prev) => [...prev, { role: 'assistant', text: interruptedText }])
              liveBotBufRef.current = ''
              setInterimBotText('')
            }
            phaseRef.current = 'listening'
            setPhase('listening')
          }

          // Live user input transcription
          if (sc.inputTranscription?.text) {
            liveUserBufRef.current += sc.inputTranscription.text
            setInterimUserText(liveUserBufRef.current.trim())
          }

          // Live Gemini spoken output transcription
          if (sc.outputTranscription?.text) {
            // Commit accumulated user utterance once Gemini starts answering
            if (liveUserBufRef.current.trim()) {
              const userTurn = liveUserBufRef.current.trim()
              liveUserBufRef.current = ''
              setInterimUserText('')
              setTranscript((prev) => [...prev, { role: 'user', text: userTurn }])
              evaluateUserRiskLive(userTurn)
            }
            liveBotBufRef.current += sc.outputTranscription.text
            setInterimBotText(liveBotBufRef.current.trim())
          }

          // Stream 24kHz native Gemini audio chunks directly to playback scheduler
          const parts = sc.modelTurn?.parts
          if (Array.isArray(parts)) {
            for (const part of parts) {
              const inline = part?.inlineData
              if (inline?.data && String(inline.mimeType || '').includes('audio/pcm')) {
                schedulePcm24kPlayback(inline.data)
              }
            }
          }

          if (sc.turnComplete) {
            if (liveUserBufRef.current.trim()) {
              const userTurn = liveUserBufRef.current.trim()
              liveUserBufRef.current = ''
              setInterimUserText('')
              setTranscript((prev) => [...prev, { role: 'user', text: userTurn }])
              evaluateUserRiskLive(userTurn)
            }
            if (liveBotBufRef.current.trim()) {
              const botTurn = liveBotBufRef.current.trim()
              liveBotBufRef.current = ''
              setInterimBotText('')
              setTranscript((prev) => [...prev, { role: 'assistant', text: botTurn }])
            }
            if (liveSourcesRef.current.size === 0) {
              phaseRef.current = 'listening'
              setPhase('listening')
            }
          }
        }

        ws.onerror = () => {
          if (!settled) {
            settled = true
            clearTimeout(timeout)
            resolve(false)
          }
        }

        ws.onclose = (ev) => {
          if (!settled) {
            settled = true
            clearTimeout(timeout)
            resolve(false)
          } else if (callSessionIdRef.current === sessionToken && callStateRef.current === 'connected') {
            if (ev.code !== 1000) {
              setError('Live voice connection closed unexpectedly. You can start a new call or switch to Standard Voice.')
            }
            endCall()
          }
        }
      })

      if (callSessionIdRef.current !== sessionToken) return false
      if (!connectedOk) {
        stopLiveSession()
        setError('The browser could not connect to Gemini Live.')
        return false
      }
      return true
    } catch {
      if (callSessionIdRef.current === sessionToken) {
        stopLiveSession()
        setError('Gemini Live did not finish connecting.')
      }
      return false
    }
  }

  // ─── Standard Turn-Based Fallback Engine ─────────────────────
  const stopRecognition = () => {
    startingRecRef.current = false
    if (recRef.current) {
      try {
        recRef.current.onresult = null
        recRef.current.onerror = null
        recRef.current.onend = null
        recRef.current.onspeechend = null
        recRef.current.abort()
      } catch {}
      recRef.current = null
    }
  }

  const startRecognition = () => {
    if (
      activeEngineRef.current !== 'standard' ||
      startingRecRef.current ||
      recognitionFailedRef.current ||
      recRef.current ||
      !shouldListenRef.current ||
      isSpeakingRef.current ||
      callStateRef.current !== 'connected' ||
      phaseRef.current !== 'listening'
    ) {
      return
    }

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return

    startingRecRef.current = true
    const sessionToken = callSessionIdRef.current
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

    rec.onspeechend = () => {
      if (recRef.current !== rec) return
      try { rec.stop() } catch {}
    }

    rec.onresult = (e: any) => {
      if (recRef.current !== rec || callSessionIdRef.current !== sessionToken) return
      let interim = ''
      let finalTranscript = ''

      for (let i = 0; i < e.results.length; i += 1) {
        const chunk = e.results[i]?.[0]?.transcript || ''
        if (e.results[i].isFinal) {
          finalTranscript += `${chunk} `
        } else {
          interim += chunk
        }
      }

      setInterimUserText(interim.trim())

      const cleanFinal = finalTranscript.trim()
      if (cleanFinal) {
        setInterimUserText('')
        const cue = computeClientProsodyCue(
          cleanFinal,
          listenStartedAtRef.current,
          speechStartedAtRef.current,
          Date.now()
        )
        void processUserSpeechStandard(cleanFinal, cue)
      }
    }

    rec.onerror = (event: { error?: string }) => {
      if (recRef.current !== rec || callSessionIdRef.current !== sessionToken) return
      if (event.error && !['no-speech', 'aborted'].includes(event.error)) {
        recognitionFailedRef.current = true
        setSttSupported(false)
        setError('Automatic speech recognition is unavailable. Tap to Speak or type below.')
      }
      setInterimUserText('')
    }

    rec.onend = () => {
      if (recRef.current !== rec) return
      recRef.current = null
      startingRecRef.current = false
      setInterimUserText('')
      if (!recognitionFailedRef.current) {
        setTimeout(() => {
          if (callSessionIdRef.current === sessionToken) startRecognition()
        }, 100)
      }
    }

    try {
      recRef.current = rec
      rec.start()
    } catch {
      recRef.current = null
      recognitionFailedRef.current = true
      setSttSupported(false)
      setError('Automatic speech recognition is unavailable. Tap to Speak or type below.')
    } finally {
      startingRecRef.current = false
    }
  }

  const cancelRecording = () => {
    recordingStartingRef.current = false
    const recorder = mediaRecRef.current
    mediaRecRef.current = null
    isRecordingRef.current = false
    setRecording(false)
    if (!recorder) return
    recorder.onstop = null
    recorder.ondataavailable = null
    if (recorder.state !== 'inactive') {
      try { recorder.stop() } catch {}
    }
  }

  const stopTracks = () => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop())
    mediaStreamRef.current = null
  }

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
      const data = await res.json().catch(() => ({}))

      if (data?.fallback === 'browser') {
        if (data.code === 'TTS_KEY_MISSING') {
          setCloudKeyMissing(true)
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
    } catch {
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
        u.rate = 0.9
        u.pitch = 0.96

        let settled = false
        const done = () => {
          if (settled) return
          settled = true
          resolve()
        }

        u.onend = done
        u.onerror = () => done()
        synth.speak(u)

        const safetyMs = Math.max(4000, sentence.length * 140)
        setTimeout(done, safetyMs)
      })
    }

    isSpeakingRef.current = false
    if (callSessionIdRef.current === sessionToken && callStateRef.current === 'connected') {
      resumeListening()
    }
  }

  const speakReplyStandard = async (text: string, sessionToken: number) => {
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
    startRecognition()
  }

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

  const processUserSpeechStandard = async (text: string, cue: VoiceProsodyCue = 'steady') => {
    const sessionToken = callSessionIdRef.current
    stopRecognition()
    setInterimUserText('')
    phaseRef.current = 'thinking'
    setPhase('thinking')
    setProsodyCue(cue)

    const boundedHistory = transcriptRef.current.slice(-8).map((item) => ({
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
      const data = await res.json().catch(() => ({}))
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

      await speakReplyStandard(reply, sessionToken)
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
    if (!text) return

    if (
      activeEngineRef.current === 'live' &&
      liveWsRef.current &&
      liveWsRef.current.readyState === WebSocket.OPEN
    ) {
      setTypedText('')
      stopLiveQueuedAudio()
      setTranscript((prev) => [...prev, { role: 'user', text }])
      evaluateUserRiskLive(text)
      phaseRef.current = 'thinking'
      setPhase('thinking')
      liveWsRef.current.send(
        JSON.stringify({
          clientContent: {
            turns: [{ role: 'user', parts: [{ text }] }],
            turnComplete: true,
          },
        })
      )
      return
    }

    if (phaseRef.current === 'thinking' || isRecordingRef.current || recordingStartingRef.current) return
    setTypedText('')
    void processUserSpeechStandard(text)
  }

  const startRecording = async () => {
    if (phaseRef.current !== 'listening' || callStateRef.current !== 'connected' ||
      isRecordingRef.current || recordingStartingRef.current) return
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is unavailable in this browser. You can type below.')
      return
    }

    const sessionToken = callSessionIdRef.current
    recordingStartingRef.current = true
    setError('')
    stopMicMeter()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
      })
      if (callSessionIdRef.current !== sessionToken || phaseRef.current !== 'listening') {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      mediaStreamRef.current = stream
      const mimeType = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4']
        .find((type) => MediaRecorder.isTypeSupported(type))
      const rec = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 })
      const chunks: Blob[] = []
      const startedAt = Date.now()
      recordingStoppedAtRef.current = 0
      rec.ondataavailable = ({ data }) => {
        if (data.size) chunks.push(data)
      }
      rec.onstop = () => {
        if (mediaRecRef.current !== rec || callSessionIdRef.current !== sessionToken) return
        mediaRecRef.current = null
        isRecordingRef.current = false
        setRecording(false)
        stopTracks()
        void transcribeRecording(new Blob(chunks, { type: rec.mimeType }), startedAt, recordingStoppedAtRef.current || Date.now(), sessionToken)
      }
      rec.onerror = () => {
        if (mediaRecRef.current !== rec) return
        cancelRecording()
        stopTracks()
        setError('Recording stopped unexpectedly. Try again or type below.')
        resumeListening()
      }
      mediaRecRef.current = rec
      rec.start()
      isRecordingRef.current = true
      setRecording(true)
    } catch {
      if (callSessionIdRef.current === sessionToken) {
        cancelRecording()
        stopTracks()
        setError('Could not access the microphone. You can type below instead.')
      }
    } finally {
      if (callSessionIdRef.current === sessionToken) recordingStartingRef.current = false
    }
  }

  const stopAndTranscribe = () => {
    const rec = mediaRecRef.current
    if (!rec || rec.state !== 'recording') return
    recordingStoppedAtRef.current = Date.now()
    rec.stop()
  }

  const transcribeRecording = async (blob: Blob, startedAt: number, endedAt: number, sessionToken: number) => {
    const controller = new AbortController()
    transcriptionRef.current = controller
    phaseRef.current = 'thinking'
    setPhase('thinking')
    const timer = window.setTimeout(() => controller.abort(), 10_000)
    try {
      if (!blob.size) throw new Error('No audio was captured. Try again or type below.')
      const res = await fetch(`/api/voice/stt?lang=${lang}`, {
        method: 'POST',
        headers: { 'Content-Type': blob.type || 'audio/webm' },
        body: blob,
        signal: controller.signal,
      })
      const data = await res.json()
      if (callSessionIdRef.current !== sessionToken) return
      if (!res.ok) throw new Error(data.error || 'Transcription failed. Try again or type below.')
      const text = typeof data.text === 'string' ? data.text.trim() : ''
      if (!text) throw new Error('No speech was detected. Try again or type below.')
      void processUserSpeechStandard(text, computeClientProsodyCue(text, startedAt, startedAt, endedAt))
    } catch (cause) {
      if (callSessionIdRef.current !== sessionToken) return
      setError(cause instanceof Error && cause.name === 'Error' ? cause.message : 'Transcription did not finish. Try again or type below.')
      resumeListening()
    } finally {
      window.clearTimeout(timer)
      if (transcriptionRef.current === controller) transcriptionRef.current = null
    }
  }

  // ─── Start / End call ────────────────────────────────────────
  const startCall = async () => {
    cleanupCallMedia()
    const sessionToken = callSessionIdRef.current + 1
    callSessionIdRef.current = sessionToken

    setError('')
    recognitionFailedRef.current = false
    setSttSupported(Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition))
    setCloudKeyMissing(false)
    setInterimUserText('')
    setInterimBotText('')
    setMuted(false)
    mutedRef.current = false
    setCallState('ringing')
    callStateRef.current = 'ringing'
    setPhase('listening')
    phaseRef.current = 'listening'
    setTranscript([])
    setDuration(0)
    setRiskTier('low')
    setEmergencyRequired(false)
    setSuggestedActions([])
    setProsodyCue('steady')

    if (voiceEngine === 'live') {
      activeEngineRef.current = 'live'
      const liveConnected = await startGeminiLiveCall(sessionToken)
      if (liveConnected || callSessionIdRef.current !== sessionToken) {
        return
      }
      // Graceful fallback to Standard Mode if Live WebSocket/token is unavailable
      setVoiceEngine('standard')
      activeEngineRef.current = 'standard'
      setError((reason) => reason ? reason + ' Using Standard Voice for this call.' : 'Using Standard Voice for this call.')
    } else {
      activeEngineRef.current = 'standard'
    }

    // Standard mode startup
    setTranscript([{ role: 'assistant', text: meta.greeting }])
    setCallState('connected')
    callStateRef.current = 'connected'
    shouldListenRef.current = true
    timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000)
    void speakReplyStandard(meta.greeting, sessionToken)
  }

  const endCall = () => {
    callSessionIdRef.current += 1
    cleanupCallMedia()
    callStateRef.current = 'ended'
    setCallState('ended')
    setVoiceEngine(preferredEngineRef.current)
    setRecording(false)
  }

  const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`

  return (
    <main className="support-page p-4 py-5 sm:py-9 flex flex-col items-center">
      {/* Top Toolbar */}
      <div className="w-full max-w-xl mb-4 flex flex-wrap items-center justify-between gap-2">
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
      <div className="w-full max-w-xl mb-4 bg-risk-critical/10 border border-risk-critical/40 text-ink rounded-xl px-4 py-2.5 text-xs font-medium flex flex-wrap items-center justify-between gap-2">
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

      <div className="w-full max-w-xl support-panel bg-surface rounded-3xl border border-border overflow-hidden">
        {/* Card Header with Gemini Live / Standard Engine Toggle */}
        <div className="bg-teal text-teal-foreground px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Phone size={17} aria-hidden="true" className="shrink-0" />
            <h1 className="font-semibold text-sm sm:text-base break-words">EmoCare 24X Voice · {meta.label}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(callState === 'idle' || callState === 'ended') && (
              <button
                type="button"
                onClick={() => {
                  const choice = voiceEngine === 'live' ? 'standard' : 'live'
                  preferredEngineRef.current = choice
                  setVoiceEngine(choice)
                }}
                aria-label="Toggle Gemini Live or Standard voice mode"
                className="inline-flex items-center gap-1 text-[11px] font-medium bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-full transition-colors"
              >
                <Sparkles size={11} aria-hidden="true" />
                <span>{voiceEngine === 'live' ? 'Gemini Live' : 'Standard'}</span>
              </button>
            )}

            {callState === 'connected' && voiceEngine === 'standard' && (
              <button
                type="button"
                onClick={() => setTtsMode((m) => (m === 'cloud' ? 'browser' : 'cloud'))}
                className="text-[11px] font-medium bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-full transition-colors"
              >
                {ttsMode === 'cloud' ? 'Cloud TTS' : 'Browser TTS'}
              </button>
            )}

            {callState === 'connected' && voiceEngine === 'live' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-white/20 px-2.5 py-1 rounded-full">
                <Sparkles size={11} aria-hidden="true" />
                Gemini Live
              </span>
            )}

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
              <div className="w-24 h-24 bg-mist ring-8 ring-mist/40 rounded-full flex items-center justify-center relative">
                <Mic size={38} className="text-deep-teal relative z-10" aria-hidden="true" />
              </div>

              <div className="space-y-2 max-w-sm">
                <h2 className="text-xl font-bold text-ink">{t.channel_voice} · {meta.label}</h2>
                <p className="text-sm text-muted leading-relaxed">
                  {voiceEngine === 'live'
                    ? `Speak naturally with Gemini's warm native voice in ${meta.label} — real-time conversation with natural interruption.`
                    : `${t.channel_voice_desc}. ${t.hero_subtitle}.`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void startCall()}
                className="btn-primary w-full py-3.5 text-base flex items-center justify-center gap-2"
              >
                <Phone size={18} aria-hidden="true" />
                <span>{voiceEngine === 'live' ? 'Start Live Gemini Call' : 'Start Standard Call'}</span>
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
                <p className="text-sm text-muted mt-1">
                  {voiceEngine === 'live' ? `Gemini Live Voice · ${meta.label}` : `EmoCare 24X Voice · ${meta.label}`}
                </p>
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

              {cloudKeyMissing && voiceEngine === 'standard' && (
                <div className="p-2.5 bg-mist/60 border border-border rounded-xl text-[11px] text-muted text-center">
                  Using browser voice fallback in Standard mode.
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
                    {muted
                      ? 'Microphone muted'
                      : phase === 'listening'
                        ? t.status_listening
                        : phase === 'thinking'
                          ? t.status_thinking
                          : t.status_speaking}
                  </span>

                  {/* Live Mic Volume Bars */}
                  {!muted && (voiceEngine === 'live' || phase === 'listening') && (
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

                {prosodyCue !== 'steady' && voiceEngine === 'standard' && (
                  <p className="text-[11px] text-muted">
                    {prosodyCue === 'rapid_agitated'
                      ? 'Adapting to fast pace — taking a calm, unhurried tone'
                      : prosodyCue === 'slow_fatigued'
                        ? 'Adapting to low energy — keeping things gentle'
                        : 'Take all the time you need — zero rush'}
                  </p>
                )}
              </div>

              {/* Transcript + Live Interim Captions */}
              <div className="flex-1 bg-sand rounded-xl p-3 overflow-y-auto overscroll-contain space-y-2.5 max-h-[220px] min-h-[160px] border border-border/60">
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

                {interimUserText && (
                  <div className="text-right">
                    <span className="inline-block px-3.5 py-2 rounded-2xl rounded-br-sm max-w-[88%] text-xs leading-relaxed bg-teal/20 border border-teal/40 text-ink animate-pulse">
                      <span className="block text-[10px] font-semibold text-deep-teal mb-0.5">
                        You (speaking…)
                      </span>
                      {interimUserText}
                    </span>
                  </div>
                )}

                {interimBotText && (
                  <div className="text-left">
                    <span className="inline-block px-3.5 py-2 rounded-2xl rounded-bl-sm max-w-[88%] text-xs leading-relaxed bg-surface border border-teal/40 text-ink">
                      <span className="block text-[10px] font-semibold text-deep-teal mb-0.5">
                        EmoCare 24X (speaking…)
                      </span>
                      {interimBotText}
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

              {/* Standard mode push-to-talk fallback */}
              {voiceEngine === 'standard' && !sttSupported && (
                <div>
                  <button
                    type="button"
                    onClick={() => (recording ? stopAndTranscribe() : startRecording())}
                    disabled={phase !== 'listening'}
                    className={cn(
                      'w-full py-2.5 rounded-full text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-50',
                      recording
                        ? 'bg-risk-critical text-white animate-pulse'
                        : 'bg-teal hover:bg-deep-teal text-teal-foreground'
                    )}
                  >
                    {recording ? <MicOff size={16} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}
                    <span>{recording ? 'Stop & Send' : 'Tap to Speak'}</span>
                  </button>
                </div>
              )}

              {/* Text fallback (works inside both Gemini Live & Standard calls) */}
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
                  disabled={!typedText.trim() || (voiceEngine === 'standard' && (phase === 'thinking' || recording))}
                  aria-label={t.send}
                  className="px-4 py-2.5 rounded-full text-sm font-semibold bg-teal hover:bg-deep-teal text-teal-foreground disabled:opacity-40 transition-colors flex items-center gap-1"
                >
                  <Send size={15} aria-hidden="true" />
                  <span className="hidden sm:inline">{t.send}</span>
                </button>
              </form>

              <div className="flex gap-2">
                {voiceEngine === 'live' && (
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    className={cn(
                      'px-4 py-2.5 rounded-full text-sm font-semibold border transition-colors inline-flex items-center justify-center gap-1.5',
                      muted
                        ? 'bg-mist border-teal text-deep-teal'
                        : 'bg-sand border-border text-ink hover:bg-mist'
                    )}
                  >
                    {muted ? <MicOff size={15} aria-hidden="true" /> : <Mic size={15} aria-hidden="true" />}
                    <span>{muted ? 'Unmute' : 'Mute'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={endCall}
                  className="flex-1 py-2.5 bg-risk-critical hover:opacity-90 text-white font-semibold rounded-full text-sm transition-opacity"
                >
                  End Call
                </button>
              </div>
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
                  setInterimUserText('')
                  setInterimBotText('')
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

      {/* Footer with warning and credit */}
      <footer className="border-t border-border px-4 py-1.5 text-center text-xs">
        <div className="flex items-center justify-center gap-1.5 text-ink/70">
          <AlertCircle size={12} className="text-teal shrink-0" aria-hidden="true" />
          <span className="font-medium">If you are in immediate danger, please call 1191, 2477, 119, or 1990 directly.</span>
        </div>
        <div className="flex items-center justify-center gap-1 mt-1 text-ink/60">
          <Heart size={10} className="text-teal" aria-hidden="true" />
          <span>Developed with the love for humans by humans.</span>
        </div>
      </footer>
    </main>
  )
}
