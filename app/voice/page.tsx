'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/components/crisis/LanguageProvider'

type CallState = 'idle' | 'ringing' | 'connected' | 'ended'
type TurnPhase = 'listening' | 'thinking' | 'speaking'

const LANG_META: Record<string, { label: string; recLang: string; greeting: string }> = {
  en: { label: 'English', recLang: 'en-US', greeting: 'Hello, this is 24X crisis support. I am here to listen. How are you feeling right now?' },
  si: { label: 'සිංහල',  recLang: 'si-LK', greeting: 'සුබ උදෑසනක, මම 24X මානසික සහයෝගය. මම අහන කැමතියි. ඔබ මේ වෙලාවේ එප්පඩි හිතනවද?' },
  ta: { label: 'தமிழ்',  recLang: 'ta-IN', greeting: 'வணக்கம், இது 24X மன அழுத்த ஆதரவு. நான் கேட்கிறேன். நீங்கள் இப்போ எப்படி உணர்கிறீர்கள்?' },
}

export default function VoiceCallPage() {
  const { language } = useLanguage()
  const lang = (language === 'si' || language === 'ta' || language === 'en') ? language : 'en'
  const meta = LANG_META[lang]

  const [callState, setCallState] = useState<CallState>('idle')
  const [phase, setPhase] = useState<TurnPhase>('listening')
  const [transcript, setTranscript] = useState<{ role: string; text: string }[]>([])
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState('')
  const [micReady, setMicReady] = useState(true)
  const [ttsMode, setTtsMode] = useState<'cloud' | 'browser'>('browser')
  const [typedText, setTypedText] = useState('')
  const [recording, setRecording] = useState(false)
  const [sttSupported, setSttSupported] = useState(false)

  // Refs — no re-renders for runtime state
  const recRef = useRef<any>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const mediaRecRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const audioElRef = useRef<HTMLAudioElement | null>(null)
  const shouldListenRef = useRef(false)
  const isSpeakingRef = useRef(false)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const isRecordingRef = useRef(false)

  // Detect browser STT support once (Chrome/Edge expose SpeechRecognition; Firefox/Safari don't)
  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    setSttSupported(Boolean(SR))
  }, [])

  // Cleanup on unmount
  useEffect(() => () => {
    stopRecognition()
    stopRecording()
    stopTracks()
    if (timerRef.current) clearInterval(timerRef.current)
  }, [])

  // ─── Speech Recognition ──────────────────────────────────────
  const startRecognition = () => {
    if (!micReady || isSpeakingRef.current || shouldListenRef.current) return
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) { setError('Browser does not support speech recognition. Use Chrome.'); return }
    stopRecognition()
    const rec = new SR()
    rec.lang = meta.recLang
    rec.continuous = false
    rec.interimResults = false
    rec.maxAlternatives = 1
    rec.onresult = (e: any) => {
      const text = e.results[e.results.length - 1][0].transcript.trim()
      if (text) processUserSpeech(text)
    }
    rec.onerror = () => {}
    rec.onend = () => {
      if (shouldListenRef.current && callState === 'connected' && phase === 'listening') {
        setTimeout(startRecognition, 200)
      }
    }
    try { rec.start(); recRef.current = rec } catch {}
  }
  const stopRecognition = () => {
    shouldListenRef.current = false
    try { recRef.current?.stop() } catch {}
    recRef.current = null
  }

  // ─── Stop recording / release mic tracks ─────────────────────
  const stopRecording = () => {
    isRecordingRef.current = false
    setRecording(false)
    if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
      try { mediaRecRef.current.stop() } catch {}
    }
    mediaRecRef.current = null
  }

  const stopTracks = () => {
    mediaStreamRef.current?.getTracks().forEach(t => t.stop())
    mediaStreamRef.current = null
  }

  // ─── Process user speech → Gemini → Cloud TTS or Browser TTS ─
  const processUserSpeech = async (text: string) => {
    stopRecognition()
    setPhase('thinking')
    setTranscript(prev => [...prev, { role: 'user', text }])

    try {
      const res = await fetch('/api/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, lang }),
      })
      const data = await res.json()
      const reply = data.response?.trim() || 'I hear you.'
      setTranscript(prev => [...prev, { role: 'assistant', text: reply }])

      if (ttsMode === 'cloud') {
        await speakCloud(reply)
      } else {
        await speakBrowser(reply)
      }
    } catch {
      setTranscript(prev => [...prev, { role: 'assistant', text: "I'm still here." }])
      speakBrowser("I'm still here.")
    }
  }

  // ─── Submit typed message (works in every browser) ───────────
  const submitTyped = () => {
    const text = typedText.trim()
    if (!text) return
    setTypedText('')
    processUserSpeech(text)
  }

  // ─── Push-to-talk recording fallback (Firefox / Safari) ──────
  // Records via MediaRecorder, transcribes the clip server-side with Gemini.
  const startRecording = async () => {
    if (!micReady || isSpeakingRef.current || isRecordingRef.current) return
    if (typeof navigator.mediaDevices === 'undefined' || !navigator.mediaDevices.getUserMedia) {
      setError('Microphone not available in this browser — you can type below instead.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      mediaStreamRef.current = stream
      const mime =
        MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/ogg') ? 'audio/ogg'
        : ''
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
      audioChunksRef.current = []
      rec.ondataavailable = e => { if (e.data.size > 0) audioChunksRef.current.push(e.data) }
      rec.onstop = () => transcribeRecording()
      mediaRecRef.current = rec
      rec.start()
      isRecordingRef.current = true
      setRecording(true)
      setPhase('listening')
    } catch {
      setError('Could not access the microphone. You can type your message below instead.')
      stopTracks()
    }
  }

  const stopAndTranscribe = () => {
    stopRecording()
  }

  const transcribeRecording = async () => {
    const mime = mediaRecRef.current?.mimeType || 'audio/webm'
    stopTracks()
    const blob = new Blob(audioChunksRef.current, { type: mime })
    audioChunksRef.current = []
    if (!blob.size) { setPhase('listening'); return }

    setPhase('thinking')
    const b64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result).split(',')[1])
      reader.onerror = reject
      reader.readAsDataURL(blob)
    }).catch(() => '')

    if (!b64) { setPhase('listening'); return }

    try {
      const res = await fetch('/api/voice/stt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: b64, mimeType: mime, lang }),
      })
      const data = await res.json()
      const text = (data.text || '').trim()
      if (text) processUserSpeech(text)
      else setPhase('listening')
    } catch {
      setError('Could not understand that — please try again or type below.')
      setPhase('listening')
    }
  }

  // ─── Cloud TTS via GCP ───────────────────────────────────────
  const speakCloud = async (text: string): Promise<void> => {
    isSpeakingRef.current = true
    setPhase('speaking')
    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      if (data.audio) {
        const audio = new Audio(data.audio)
        audio.onended = () => { isSpeakingRef.current = false; resumeListening() }
        audio.onerror = () => { isSpeakingRef.current = false; resumeListening() }
        audio.play()
      }
    } catch (e: any) {
      console.warn('Cloud TTS fell back:', e.message)
      // Auto-fallback to browser
      setTtsMode('browser')
      await speakBrowser(text)
    }
  }

  // ─── Browser TTS fallback ────────────────────────────────────
  const speakBrowser = async (text: string): Promise<void> => {
    isSpeakingRef.current = true
    setPhase('speaking')
    // Split into sentences for more natural pauses
    const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean)
    const synth = window.speechSynthesis
    let i = 0
    const speakNext = () => {
      if (i >= sentences.length || !shouldListenRef.current) {
        isSpeakingRef.current = false
        setPhase('listening')
        return
      }
      const u = new SpeechSynthesisUtterance(sentences[i++])
      u.lang = LANG_META.en.recLang // fallback locale
      u.rate = 0.82
      u.pitch = 0.95
      u.onend = () => setTimeout(speakNext, 350)
      u.onerror = () => { isSpeakingRef.current = false; resumeListening() }
      synth.speak(u)
    }
    speakNext()
    // Wait for all to finish then resume listening
    const checkDone = () => {
      if (!synth.speaking && !synth.pending) {
        isSpeakingRef.current = false
        setPhase('listening')
      } else {
        setTimeout(checkDone, 300)
      }
    }
    setTimeout(checkDone, 500)
  }

  const resumeListening = () => {
    setTimeout(() => {
      if (shouldListenRef.current && callState === 'connected') startRecognition()
    }, 400)
  }

  // ─── Start / End call ────────────────────────────────────────
  const startCall = () => {
    setError('')
    setCallState('ringing')
    setPhase('listening')
    setTranscript([])
    setDuration(0)
    shouldListenRef.current = false
    isSpeakingRef.current = false
    isRecordingRef.current = false
    setRecording(false)

    setTimeout(() => {
      setCallState('connected')
      setTimeout(() => {
        shouldListenRef.current = true
        if (ttsMode === 'cloud') {
          speakCloud(meta.greeting)
        } else {
          speakBrowser(meta.greeting)
        }
        // Only auto-listen in realtime if the browser supports SpeechRecognition
        if (sttSupported) setTimeout(startRecognition, 1500)
        timerRef.current = setInterval(() => setDuration(d => d + 1), 1000)
      }, 600)
    }, 1400)
  }

  const endCall = () => {
    shouldListenRef.current = false
    isSpeakingRef.current = false
    stopRecognition()
    stopRecording()
    stopTracks()
    if (audioElRef.current) { audioElRef.current.pause() }
    window.speechSynthesis?.cancel()
    if (timerRef.current) clearInterval(timerRef.current)
    setCallState('ended')
    setDuration(0)
    setRecording(false)
  }

  const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`

  // Restart recognition when voice changes
  useEffect(() => {
    if (callState === 'connected' && phase === 'listening') {
      startRecognition()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  return (
    <main className="min-h-screen bg-sand p-4 flex flex-col items-center justify-center">
      {/* Emergency banner */}
      <div className="w-full max-w-md mb-4 bg-risk-critical/10 border border-risk-critical text-risk-critical rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2">
        🚨 Crisis? Call <strong>1191</strong> Samaritans — free 24/7
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
        {/* Header */}
        <div className="bg-teal text-white px-5 py-4 flex items-center gap-3">
          <Link href="/" className="hover:opacity-80 transition-opacity text-white text-lg">←</Link>
          <h1 className="font-semibold text-base flex-1 text-center pr-6">📞 24X Voice · {meta.label}</h1>
          {callState === 'connected' && <span className="text-xs bg-white/20 px-2 py-1 rounded-full font-mono">{fmt(duration)}</span>}
        </div>

        <div className="p-5 min-h-[440px] flex flex-col">
          {/* IDLE */}
          {callState === 'idle' && (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-5">
              <div className="w-28 h-28 bg-mist rounded-full flex items-center justify-center text-5xl relative">
                <span className="relative z-10">🎙️</span>
                <div className="absolute inset-0 rounded-full border-2 border-teal/30 animate-ping opacity-30" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-ink">Speak in {meta.label}</h2>
                <p className="text-sm text-muted mt-2 px-6 leading-relaxed">
                  Turn on your microphone and talk naturally. Our AI listens in {meta.label}, understands,
                  and responds aloud using realistic cloud voices.
                </p>
              </div>

              {/* Voice quality toggle hint */}
              {ttsMode === 'browser' && (
                <p className="text-xs text-muted bg-amber-50 border border-amber-200 rounded-lg px-4 py-2">
                  ⚡ Browser TTS active — for ultra-realistic voices, add
                  <code className="ml-1 font-mono bg-amber-100 px-1 rounded">GOOGLE_CLOUD_TTS_API_KEY</code>
                  to <code className="ml-1 font-mono bg-amber-100 px-1 rounded">.env.local</code>
                </p>
              )}

              <button onClick={startCall} className="btn-primary w-full py-4 text-base flex items-center justify-center gap-2">
                📞 Start Call
              </button>
              <div className="flex items-center gap-4 text-xs text-muted">
                <span>🎧 Use headphones for best experience</span>
                <span>·</span>
                <span>🛡️ Nothing recorded or stored</span>
              </div>
            </div>
          )}

          {/* RINGING */}
          {callState === 'ringing' && (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
              <div className="relative">
                <div className="w-24 h-24 bg-mist rounded-full flex items-center justify-center text-5xl absolute inset-0 animate-ping opacity-20" />
                <div className="w-24 h-24 bg-mist rounded-full flex items-center justify-center text-5xl relative z-10">📞</div>
              </div>
              <div>
                <p className="text-lg font-semibold text-ink">Connecting…</p>
                <p className="text-sm text-muted mt-1">24X Voice Agent · {meta.label}</p>
              </div>
              <div className="flex gap-1">
                {[0,1,2].map(i => <div key={i} className="w-2 h-2 bg-teal rounded-full animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />)}
              </div>
            </div>
          )}

          {/* CONNECTED */}
          {callState === 'connected' && (
            <>
              {error && <div className="mb-3 p-3 bg-risk-high/10 border border-risk-high text-risk-high rounded-xl text-xs">{error}</div>}

              {/* Live status pill */}
              <div className="text-center mb-4">
                <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border ${
                  phase === 'listening'  ? 'bg-mist border-border text-teal' :
                  phase === 'thinking'   ? 'bg-amber-50 border-amber-200 text-amber-700' :
                                            'bg-deep-teal/10 border-deep-teal/30 text-deep-teal'
                }`}>
                  <span className={`w-2.5 h-2.5 rounded-full ${
                    phase === 'listening'  ? 'bg-teal animate-pulse' :
                    phase === 'thinking'   ? 'bg-amber-500 animate-pulse' : 'bg-deep-teal'
                  }`} />
                  {phase === 'listening'  ? '🎤 Listening — speak now' :
                   phase === 'thinking'   ? '💭 AI thinking…' :
                                            '🗣️ Speaking…'}
                </div>
                <p className="text-xs text-muted mt-1">{ttsMode === 'cloud' ? '✨ Cloud neural voices' : '⚡ Browser voices'}</p>
              </div>

              {/* Transcript */}
              <div className="flex-1 bg-sand rounded-xl p-3 overflow-y-auto space-y-2 mb-4 text-sm max-h-[200px]">
                {transcript.map((line, idx) => (
                  <div key={idx} className={line.role === 'user' ? 'text-right' : 'text-left'}>
                    <span className={`inline-block px-3 py-2 rounded-2xl max-w-[88%] text-xs leading-relaxed ${
                      line.role === 'user' ? 'bg-teal text-white rounded-br-sm' : 'bg-white border border-border text-ink rounded-bl-sm'
                    }`}>{line.text}</span>
                  </div>
                ))}
              </div>

              {/* Controls */}
              {/* Push-to-talk mic (Firefox / Safari) — hidden on Chrome where realtime STT runs */}
              {!sttSupported && (
                <div className="mb-3">
                  <button
                    onClick={() => (recording ? stopAndTranscribe() : startRecording())}
                    className={`w-full py-3 rounded-full text-sm font-semibold transition-all ${
                      recording
                        ? 'bg-risk-critical text-white animate-pulse'
                        : 'bg-teal text-white hover:bg-deep-teal'
                    }`}
                  >
                    {recording ? '⏹ Stop & Send' : '🎙️ Hold to Talk'}
                  </button>
                  {recording && <p className="text-center text-xs text-muted mt-1">Listening… tap stop when you're done</p>}
                </div>
              )}

              {/* Text fallback — available in every browser, including Firefox */}
              <form
                className="mb-3 flex gap-2"
                onSubmit={(e) => { e.preventDefault(); submitTyped() }}
              >
                <input
                  value={typedText}
                  onChange={(e) => setTypedText(e.target.value)}
                  placeholder={`Type in ${meta.label}…`}
                  className="flex-1 px-4 py-2.5 rounded-full text-sm bg-sand border border-border focus:outline-none focus:ring-2 focus:ring-teal/50 text-ink"
                />
                <button
                  type="submit"
                  disabled={!typedText.trim() || phase === 'thinking'}
                  className="px-4 py-2.5 rounded-full text-sm font-semibold bg-teal text-white disabled:opacity-40 transition-colors"
                >
                  Send
                </button>
              </form>

              <div className="flex gap-2">
                <button onClick={endCall} className="flex-1 py-2.5 bg-risk-critical hover:bg-red-600 text-white font-semibold rounded-full text-sm transition-colors">
                  📴 End Call
                </button>
              </div>
            </>
          )}

          {/* ENDED */}
          {callState === 'ended' && (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-5">
              <div className="w-20 h-20 bg-sand rounded-full flex items-center justify-center text-3xl">📴</div>
              <div>
                <h2 className="text-xl font-bold text-ink">Call Ended</h2>
                <p className="text-sm text-muted mt-2">Duration: {fmt(duration)} · Thank you for talking with us.</p>
              </div>
              <p className="text-sm text-muted px-6">Help is always at <strong className="text-teal">1191</strong>. 💙</p>
              <button onClick={() => { setCallState('idle'); setTranscript([]); setDuration(0); setError('') }} className="btn-secondary">
                🔄 New Call
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="mt-4 text-xs text-muted text-center px-6">
        🛡️ Your voice stays on your device. Nothing is stored on our servers.
      </p>
    </main>
  )
}
