import { NextRequest, NextResponse } from 'next/server'
import twilio from 'twilio'
import { Language } from '@/types'
import { getFallbackResponse } from '@/lib/gemini'

const VOICES = {
  en: {
    language: 'en-US',
    greeting: 'You have reached EmoCare 24X. Share as much or as little as you feel comfortable sharing.',
    prompt: 'Speak whenever you are ready, or press 1 to hear support numbers.',
    goodbye: 'We did not hear a reply. You can call again whenever you are ready.',
  },
  ta: {
    language: 'ta-IN',
    voice: 'Google.ta-IN-Standard-C',
    greeting: 'நீங்கள் EmoCare 24X சேவையை அழைத்துள்ளீர்கள். உங்களுக்கு வசதியான அளவுக்குப் பகிரலாம்.',
    prompt: 'தயாரானதும் பேசுங்கள். உதவி எண்களைக் கேட்க 1 ஐ அழுத்துங்கள்.',
    goodbye: 'உங்கள் பதில் கேட்கவில்லை. தயாரானதும் மீண்டும் அழைக்கலாம்.',
  },
} as const

export function createCallTwiML(lang: Language, message?: string): string {
  const response = new twilio.twiml.VoiceResponse()
  if (lang === 'si') {
    response.say({ language: 'en-US' }, 'Sinhala is available in the browser version of EmoCare 24X. This phone line does not currently offer Sinhala.')
    response.hangup()
    return response.toString()
  }

  const { greeting, prompt, goodbye, ...voice } = VOICES[lang]
  response.say(voice, message || greeting)
  const gather = response.gather({
    action: `/api/call/input?lang=${lang}`,
    method: 'POST',
    input: ['speech', 'dtmf'],
    language: voice.language,
    numDigits: 1,
    timeout: 6,
    speechTimeout: '2',
  })
  gather.say(voice, prompt)
  response.say(voice, goodbye)
  response.hangup()
  return response.toString()
}

export function twimlResponse(lang: Language, message?: string): NextResponse {
  return new NextResponse(createCallTwiML(lang, message), {
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

export function callLanguage(request: NextRequest): Language {
  const lang = request.nextUrl.searchParams.get('lang')
  return lang === 'ta' || lang === 'si' ? lang : 'en'
}

export function isTwilioForm(request: NextRequest): boolean {
  return request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ===
    'application/x-www-form-urlencoded'
}

export async function readTwilioRequest(request: NextRequest): Promise<Record<string, string> | null> {
  const token = process.env.TWILIO_AUTH_TOKEN?.trim()
  const signature = request.headers.get('x-twilio-signature')
  if (!token || !signature) return null

  const params: Record<string, string> = Object.create(null)
  if (isTwilioForm(request)) {
    const form = await request.formData()
    for (const [name, value] of Array.from(form.entries())) {
      if (typeof value !== 'string' || Object.hasOwn(params, name)) return null
      params[name] = value
    }
  }

  const { pathname, search } = request.nextUrl
  const origin = process.env.TWILIO_WEBHOOK_ORIGIN?.trim() || request.nextUrl.origin
  const webhookUrl = new URL(pathname + search, origin).href
  return twilio.validateRequest(token, signature, webhookUrl, params) ? params : null
}

export async function incomingTwilioCall(request: NextRequest): Promise<NextResponse> {
  const params = await readTwilioRequest(request)
  if (!params) return new NextResponse(null, { status: 403 })
  return twimlResponse(callLanguage(request))
}

export function hotlineTwiML(lang: Language): NextResponse {
  return twimlResponse(lang, getFallbackResponse(lang, true))
}

