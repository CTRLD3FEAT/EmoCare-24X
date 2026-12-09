import { NextRequest, NextResponse } from 'next/server'
import { TextToSpeechClient } from '@google-cloud/text-to-speech'

// ─── Browser TTS fallback using Web Speech API ──────────────────────────
function speakWithBrowserTTS(text: string, lang: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      reject(new Error('Web Speech API not available'))
      return
    }

    const synth = window.speechSynthesis
    const sentences = text
      .split(/(?<=[.!?。…\n])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)

    if (sentences.length === 0) {
      reject(new Error('No valid text to speak'))
      return
    }

    let idx = 0
    function speakNext() {
      if (idx >= sentences.length) {
        resolve()
        return
      }

      const u = new SpeechSynthesisUtterance(sentences[idx])
      u.lang = lang

      // Try to find a warm, natural voice
      const voices = synth.getVoices()
      const prefix = lang.split('-')[0].toLowerCase()
      const langVoices = voices.filter((v: any) => v.lang.toLowerCase().startsWith(prefix))
      const pool = langVoices.length > 0 ? langVoices : voices

      const preferredNames = [
        "Samantha (Enhanced)",
        "Samantha",
        "Ava",
        "Serena",
        "Google UK English Female",
        "Microsoft Aria Online (Natural) - English (United States)",
        "Microsoft Aria",
      ]

      let foundVoice = false
      // Priority order for natural, warm voices across providers
      const allPreferredNames = [
        // Enhanced/Samantha voices (common across browsers)
        "Samantha (Enhanced)",
        "Samantha",
        "Ava",
        "Serena",
        // Google voices
        "Google UK English Female",
        "Google US English Male",
        // Microsoft voices (natural sounding)
        "Microsoft Aria Online (Natural) - English (United States)",
        "Microsoft Aria",
        "Microsoft Guy Online (Natural) - English (United States)",
        "Microsoft Guy",
        // Fallback to any good match
        "Alex",
        "Daniel",
        "Fiona",
      ]

      for (const name of allPreferredNames) {
        const match = pool.find((v: any) => v.name.toLowerCase().includes(name.toLowerCase()))
        if (match) {
          u.voice = match
          foundVoice = true
          break
        }
      }
      if (!foundVoice) {
        // Use first available voice matching lang, or default
        // Prefer voices with "Natural" in the name
        const naturalVoices = pool.filter((v: any) => /natural/i.test(v.name))
        u.voice = naturalVoices[0] || pool.find((v: any) => v.default) || pool[0] || voices[0]
      }

      // Human-like pacing: slightly slower rate, natural pitch
      // Rate 0.88 = calm, conversational pace (default is 1.0)
      // Pitch 0.96 = slightly lower, warmer voice
      u.rate = 0.88
      u.pitch = 0.96

      // Human-like safety timing: base 4s + per-char time
      // ~140ms/char at calm pace, with minimum 4s pause between sentences
      const baseSafetyMs = 4000
      const charPerSec = 3.5 // calm speaking rate ~3.5 chars/sec
      const charBasedMs = sentences[idx].length / charPerSec * 1000
      const safetyMs = Math.max(baseSafetyMs, charBasedMs + 2000)

      // Add a small natural variation (±10%) to avoid robotic exact timing
      const variationMs = Math.floor(Math.random() * 400) - 200
      const adjustedSafetyMs = Math.max(1000, safetyMs + variationMs)

      const onDone = () => {
        idx++
        speakNext()
      }

      u.onend = () => setTimeout(onDone, 180)
      u.onerror = () => setTimeout(onDone, 180)

      synth.speak(u)
      setTimeout(onDone, safetyMs)
    }

    speakNext()
  })
}

// ─── Voice config for GCP TTS ───────────────────────────────────────────
interface TtsVoice {
  name: string
  lang: string
  speakingRate: number
}
const VOICE_CONFIG: Partial<Record<'en' | 'ta' | 'si', TtsVoice>> = {
  en: {
    name: 'en-US-Chirp3-HD-Aoede',
    lang: 'en-US',
    speakingRate: 0.91,
  },
  ta: {
    name: 'ta-IN-Wavenet-A',
    lang: 'ta-IN',
    speakingRate: 0.92,
  },
  // Sinhala is not supported in Google Cloud TTS, so we use browser fallback
}

// ─── Microsoft Azure Speech TTS (free F0 tier) ──────────────────────────
// Preferred provider when AZURE_SPEECH_KEY + AZURE_SPEECH_ENDPOINT are set.
// Unlike Google Cloud TTS, Azure has neural voices for all three languages
// including Sinhala (si-LK), which Google TTS cannot produce.
// Voice names are overridable via env since Azure's catalog drifts.
interface AzureVoice {
  voice: string
  language: string
}
const AZURE_VOICE_CONFIG: Record<'en' | 'ta' | 'si', AzureVoice> = {
  en: { voice: process.env.AZURE_VOICE_EN || 'en-US-AriaNeural', language: 'en-US' },
  ta: { voice: process.env.AZURE_VOICE_TA || 'ta-IN-PoorvaNeural', language: 'ta-IN' },
  si: { voice: process.env.AZURE_VOICE_SI || 'si-LK-SirishaNeural', language: 'si-LK' },
}

// XML-escape text for SSML so synthesis never chokes on markup characters.
function xmlEscape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

async function synthesizeWithAzure(clean: string, lang: 'en' | 'ta' | 'si'): Promise<string | null> {
  const key = process.env.AZURE_SPEECH_KEY
  const endpoint = (process.env.AZURE_SPEECH_ENDPOINT || '').replace(/\/+$/, '')
  if (!key || !endpoint) return null
  const cfg = AZURE_VOICE_CONFIG[lang]
  if (!cfg) return null

  // Neural TTS via the current REST API (v3.0 was retired 2026-03-31).
  // POST {endpoint}/cognitiveservices/v1 with SSML + output-format header.
  const url = `${endpoint}/cognitiveservices/v1`
  const ssml = `<speak version='1.0' xml:lang='${cfg.language}'><voice xml:lang='${cfg.language}' name='${cfg.voice}'>${xmlEscape(clean)}</voice></speak>`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', // 24kHz matches existing playback
      'User-Agent': '24x-crisis-voice',
    },
    body: ssml,
  })
  if (!res.ok) {
    const body = (await res.text()).slice(0, 200)
    throw new Error(`Azure TTS ${res.status}: ${body}`)
  }
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length === 0) return null
  return buf.toString('base64')
}

// ─── Advanced text preprocessing for natural TTS ────────────────────────
// Strip markdown, URLs, and emoji so the voice never reads punctuation.
// Also normalize quotes, dashes, and numbers for smoother synthesis.

function preprocessTextForTts(raw: string): string {
  // 1. Remove markdown: *, #, _, >, |, ~, +
  let text = raw.replace(/[*#_~+>]/g, '')

  // 2. Remove URLs (preserve if somehow needed, but usually better to strip)
  text = text.replace(/https?:\/\/\S+|www\.\S+/gi, '')

  // 3. Remove emoji characters (comprehensive range)
  text = text.replace(
    /([℀-➿]|[⤀-〿]|[\uD800-\uDBFF][\uDC00-\uDFFF])/g,
    ""
  )

  // 4. Normalize common typographic replacements
  text = text
    .replace(/--/g, '-')       // em/dash → hyphen
    .replace(/---/g, '-')       // em/dash → hyphen
    .replace(/\*\*/g, '')       // bold markdown
    .replace(/\*/g, '')         // italic markdown

  // 5. Normalize common abbreviations for smoother flow
  text = text
    .replace(/\bMr\.?\b/gi, 'Mister')
    .replace(/\bMs\.?\b/gi, 'Ms')
    .replace(/\bDr\.?\b/gi, 'Doctor')
    .replace(/\betc\.?\b/gi, 'et cetera')
    .replace(/\bvs\.?\b/gi, 'versus')

  // 6. Clean whitespace
  text = text.replace(/\s+/g, ' ').trim()

  return text
}

// ─── Split text into natural phrases/sentences for better flow ──────────
function splitIntoPhrases(text: string): string[] {
  // Split on sentence-ending punctuation, but keep contractions and abbreviations together
  // Handle: . ! ? followed by whitespace (and optional quotes)
  const sentences = text.match(
    /[^.!?]*[.!?](?:\s+|$)|[^.!?]+$/g
  )

  if (!sentences) return [text.trim()]

  // Clean each sentence and filter empties
  return sentences
    .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
    .filter((s) => s.length > 0 && s.length < 200)
}

// ─── Estimate duration in ms ────────────────────────────────────────────
function estimateDuration(cleanText: string): number {
  const words = cleanText.split(/\s+/).filter(Boolean).length
  // Calm pace: ~130 words per minute
  const wpm = 130
  return Math.ceil((words / wpm) * 60 * 1000)
}

export async function POST(request: NextRequest) {
  let rawTextForError = ''
  try {
    const body = await request.json()
    const rawText = String(body?.text || '').trim()
    rawTextForError = rawText
    const rawLang = body?.lang
    const lang: 'en' | 'ta' | 'si' =
      rawLang === 'si' || rawLang === 'ta' || rawLang === 'en' ? rawLang : 'en'

    if (!rawText) {
      return NextResponse.json({ error: 'text is required' }, { status: 400 })
    }

    // Preprocess text: strip punctuation, URLs, emoji, normalize
    const clean = preprocessTextForTts(rawText)

    if (!clean) {
      return NextResponse.json({ error: 'No valid text after preprocessing' }, { status: 400 })
    }

    // Preferred provider: Microsoft Azure Speech (free F0). Activates only when
    // both AZURE_SPEECH_KEY and AZURE_SPEECH_ENDPOINT are set. Supports Sinhala,
    // which Google Cloud TTS cannot.
    if (process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_ENDPOINT) {
      const azureB64 = await synthesizeWithAzure(clean, lang)
      if (azureB64) {
        const phrases = splitIntoPhrases(clean)
        return NextResponse.json({
          audio: `data:audio/mpeg;base64,${azureB64}`,
          durationMs: estimateDuration(clean),
          phrases: phrases.slice(0, 5),
          cleanText: clean,
          ttsUsed: 'azure',
        })
      }
      // azureB64 === null only when the lang has no Azure config; fall through to GCP/browser.
    }

    // Check if we have a GCP TTS key for this language
    const hasGcpKey = process.env.GOOGLE_CLOUD_TTS_API_KEY !== undefined
    const ttsConfig = VOICE_CONFIG[lang]

    // For Sinhala, or if no GCP key, use browser TTS fallback
    if (lang === 'si' || !hasGcpKey || !ttsConfig) {
      // Use browser TTS as fallback - send cleaned text so client can use browser TTS
      return NextResponse.json({
        fallback: 'browser',
        code: lang === 'si' ? 'SI_BROWSER_FALLBACK' : 'NO_GCP_TTS_KEY',
        text: clean, // Send cleaned text so client can use browser TTS
      })
    }

    // Use GCP Cloud TTS
    const client = new TextToSpeechClient({ apiKey: process.env.GOOGLE_CLOUD_TTS_API_KEY })

    // Build voice config — NO pitch parameter (Chirp3-HD/Studio don't support it)
    const voice = {
      languageCode: ttsConfig.lang,
      name: ttsConfig.name,
    }

    // Speaking rates calibrated for natural, calm cadence
    const speakingRate = ttsConfig.speakingRate

    // Synthesize speech with cleaned text
    const [response] = await client.synthesizeSpeech({
      input: { text: clean },
      voice: voice,
      audioConfig: {
        audioEncoding: 'MP3',
        speakingRate,
      },
    })

    const rawContent = response.audioContent
    const audioBase64 =
      typeof rawContent === 'string'
        ? rawContent
        : Buffer.from(rawContent || []).toString('base64')

    if (!audioBase64) {
      // Fall back to browser TTS if GCP returned no audio
      return NextResponse.json({
        fallback: 'browser',
        code: 'TTS_EMPTY_OUTPUT',
        text: clean,
      })
    }

    // Split into phrases for better client-side flow (optional: send phrase markers)
    const phrases = splitIntoPhrases(clean)

    return NextResponse.json({
      audio: `data:audio/mpeg;base64,${audioBase64}`,
      durationMs: estimateDuration(clean),
      phrases: phrases.slice(0, 5), // first 5 phrases for UI display
      cleanText: clean,
      ttsUsed: 'gcp',
    })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'TTS synthesis failed'
    console.error('TTS error:', message.slice(0, 300))

    // Determine if we should fall back to browser
    const fallbackToBrowser = true

    return NextResponse.json({
      fallback: 'browser',
      code: 'TTS_ERROR',
      error: message,
      text: rawTextForError,
    }, { status: 500 })
  }
}