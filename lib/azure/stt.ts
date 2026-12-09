// ─── Microsoft Azure Speech-to-Text (free F0 tier) ──────────────────────
// "Ears" helper for the voice routes. Preferred when AZURE_SPEECH_ENDPOINT +
// AZURE_SPEECH_KEY are set; otherwise returns null and the caller falls back
// to Gemini. Never throws: any failure degrades to null so a bad Azure call
// can never break the turn.
//
// Uses the synchronous fast-transcription API — the v3.0 spreeto-text
// endpoint was RETIRED on 2026-03-31:
//   POST {endpoint}/speechtotext/transcriptions:transcribe?api-version=2025-10-15
//   auth header: Ocp-Apim-Subscription-Key
//   body: multipart/form-data (audio part + definition JSON with locales)
// The voice page re-encodes recordings to 16 kHz mono WAV client-side;
// webm/opus is not accepted here → null → Gemini fallback.

const LANG_TO_AZURE_LOCALE: Record<string, string> = { en: 'en-US', si: 'si-LK', ta: 'ta-IN' }

// Clean MIME types the fast-transcription API accepts as the audio part
const SUPPORTED_MIMES = new Set(['audio/wav', 'audio/ogg', 'audio/mp3', 'audio/mp4', 'audio/aac', 'audio/mpeg'])

export async function transcribeWithAzure(
  audioBase64: string,
  mimeType: string,
  lang: string,
): Promise<string | null> {
  const key = process.env.AZURE_SPEECH_KEY
  const endpoint = (process.env.AZURE_SPEECH_ENDPOINT || '').replace(/\/+$/, '')
  if (!key || !endpoint) return null
  const cleanMime = mimeType.split(';')[0]
  if (!SUPPORTED_MIMES.has(cleanMime)) return null // e.g. webm/opus → Gemini fallback
  const locale = LANG_TO_AZURE_LOCALE[lang] || LANG_TO_AZURE_LOCALE.en

  const url = `${endpoint}/speechtotext/transcriptions:transcribe?api-version=2025-10-15`
  const audioBytes = Buffer.from(audioBase64, 'base64')
  const definitionJson = JSON.stringify({ locales: [locale] })

  // Build the multipart/form-data body by hand (no FormData/Blob dependency).
  const boundary = `----24xSpeechBoundary${Date.now().toString(16)}`
  const parts: Buffer[] = []
  const part = (pre: string, data: Buffer, post: string) =>
    parts.push(Buffer.concat([Buffer.from(pre), data, Buffer.from(post)]))
  part(
    `--${boundary}\r\nContent-Disposition: form-data; name="audio"; filename="audio.${cleanMime.split('/')[1] || 'ogg'}"\r\nContent-Type: ${cleanMime}\r\n\r\n`,
    audioBytes,
    '\r\n',
  )
  part(
    `--${boundary}\r\nContent-Disposition: form-data; name="definition"; filename="definition.json"\r\nContent-Type: application/json\r\n\r\n`,
    Buffer.from(definitionJson),
    `\r\n--${boundary}--\r\n`,
  )
  const body = Buffer.concat(parts)

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      body,
    })
  } catch (e) {
    console.error('Azure STT fetch error, falling back to Gemini:', e)
    return null
  }

  if (!res.ok) {
    const text = (await res.text()).slice(0, 200)
    console.error(`Azure STT ${res.status}, falling back to Gemini:`, text)
    return null
  }

  const json = await res.json()
  let display = typeof json?.combinedPhrases === 'string' ? json.combinedPhrases : ''
  if (!display && Array.isArray(json?.phrases)) {
    display = json.phrases
      .map((seg: any) =>
        Array.isArray(seg?.phrases)
          ? seg.phrases.map((u: any) => u?.text || '').join(' ')
          : typeof seg?.text === 'string'
            ? seg.text
            : '',
      )
      .join(' ')
  }
  display = display.trim()
  return display || null
}
