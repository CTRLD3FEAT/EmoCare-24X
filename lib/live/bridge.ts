import WebSocket from 'ws'

const GOOGLE_URL = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent'
// The Live API only accepts dedicated live models; general flash models are
// rejected with 1008. Set LIVE_MODEL to override (e.g. gemini-4-live).
const MODEL = process.env.LIVE_MODEL || 'models/gemini-3.1-flash-live-preview'
// Native-audio Live models output audio only; requesting TEXT alongside AUDIO
// is rejected (1007). Transcripts still arrive as text parts of modelTurn.
const RESPONSE_MODALITIES = ['AUDIO']

const SYSTEM_PROMPT_EN = 'You are 24X, a compassionate mental-health crisis companion. Speak slowly and clearly. Offer hotlines (1191, 2477) if distress is high.'
const SYSTEM_PROMPT_SI = 'මම 24X යනු ශිලානු මානසික සහය සේවාවක්. ඉතිහාසිකවම සිංහලෙන් කතා කරන්නෙමි.'
const SYSTEM_PROMPT_TA = 'உன்னாடு 24X மனவளவு உணவுப் பரிந்துரைக்கும் ஒரு அழகான உதவியாகும்.'

type LangCode = 'en' | 'si' | 'ta'

export interface BridgeOptions {
  lang?: LangCode
  onTranscript?: (text: string, isUser: boolean) => void
  onError?: (msg: string) => void
}

export function createLiveBridge(clientWs: WebSocket, opts: BridgeOptions = {}): () => void {
  const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY || ''
  if (!key) {
    clientWs.send(JSON.stringify({ type: 'error', message: 'No API key configured' }))
    clientWs.close()
    return () => {}
  }

  const googleWs = new WebSocket(`${GOOGLE_URL}?key=${encodeURIComponent(key)}`)
  const lang = opts.lang || 'en'

  // Gemini Live is a two-phase handshake: send `setup`, wait for `setupComplete`,
  // then stream `realtimeInput`. Client input arriving before the handshake
  // finishes (or before the Google socket is open) is buffered and flushed in
  // order, so the first user utterance is never dropped.
  let setupReady = false
  const pendingInput: string[] = []
  const sendToGoogle = (payload: string) => {
    if (setupReady && googleWs.readyState === WebSocket.OPEN) googleWs.send(payload)
    else pendingInput.push(payload)
  }
  const flushPending = () => {
    while (pendingInput.length > 0 && googleWs.readyState === WebSocket.OPEN) {
      googleWs.send(pendingInput.shift() as string)
    }
  }
  const sysPrompt = lang === 'si' ? SYSTEM_PROMPT_SI : lang === 'ta' ? SYSTEM_PROMPT_TA : SYSTEM_PROMPT_EN

  const closeBoth = () => {
    try { googleWs.close() } catch {}
    try { clientWs.close(1000, 'bridge closed') } catch {}
  }

  googleWs.on('open', () => {
    googleWs.send(JSON.stringify({
      setup: {
        model: MODEL,
        generationConfig: { responseModalities: RESPONSE_MODALITIES },
        systemInstruction: { parts: [{ text: sysPrompt }] },
      },
    }))
  })

  googleWs.on('message', (raw: WebSocket.RawData) => {
    try {
      const data = raw.toString()
      const parsed = JSON.parse(data)
      if (parsed.setupComplete) {
        setupReady = true
        flushPending()
        clientWs.send(JSON.stringify({ type: 'setup_complete' }))
        return
      }
      if (parsed.serverContent?.modelTurn?.parts) {
        for (const part of parsed.serverContent.modelTurn.parts) {
          if (part.inlineData?.data) clientWs.send(JSON.stringify({ type: 'audio', data: part.inlineData.data }))
          if (part.text) {
            clientWs.send(JSON.stringify({ type: 'transcript', text: part.text, role: 'assistant' }))
            opts.onTranscript?.(part.text, false)
          }
        }
      }
      if (parsed.serverContent?.inputTranscription?.text) {
        clientWs.send(JSON.stringify({ type: 'transcript', text: parsed.serverContent.inputTranscription.text, role: 'user' }))
        opts.onTranscript?.(parsed.serverContent.inputTranscription.text, true)
      }
    } catch (e) { console.error('Bridge parse error:', e) }
  })

  googleWs.on('error', (err: Error) => {
    opts.onError?.(err.message)
    clientWs.send(JSON.stringify({ type: 'error', message: err.message }))
  })

  clientWs.on('error', closeBoth)

  clientWs.on('message', (raw: WebSocket.RawData) => {
    try {
      const m = JSON.parse(raw.toString())
      if (m.type === 'audio' && m.data) sendToGoogle(JSON.stringify({ realtimeInput: { audio: { mimeType: 'audio/pcm;rate=16000', data: m.data } } }))
      else if (m.type === 'text' && m.text) sendToGoogle(JSON.stringify({ realtimeInput: { text: m.text } }))
      // Native-audio Live models detect turns via VAD; `turnComplete` is not a
      // valid field and sending it closes the session, so it is intentionally ignored.
    } catch (e) { console.error('Bridge client message error:', e) }
  })

  clientWs.on('close', closeBoth)
  googleWs.on('close', closeBoth)

  return closeBoth
}
