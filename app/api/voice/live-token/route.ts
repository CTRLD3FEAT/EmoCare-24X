import { NextRequest, NextResponse } from 'next/server'
import { retrieveContext } from '@/lib/rag/client'
import { Language } from '@/types'

const LIVE_MODEL = process.env.GEMINI_LIVE_MODEL?.trim() || 'models/gemini-4-live'
const LIVE_WS_URL =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained'

const LANG_LABEL: Record<Language, string> = {
  en: 'English',
  si: 'Sinhala (සිංහල)',
  ta: 'Tamil (தமிழ்)',
}

const GREETING_PROMPTS: Record<Language, string> = {
  en: 'Greet the caller warmly and gently in English as EmoCare 24X crisis support. Keep it to two short, calm sentences asking how they are feeling right now.',
  si: 'Greet the caller warmly and gently in natural spoken Sinhala (සිංහල) as EmoCare 24X crisis support. Keep it to two short, calm sentences asking how they are feeling right now.',
  ta: 'Greet the caller warmly and gently in natural spoken Tamil (தமிழ்) as EmoCare 24X crisis support. Keep it to two short, calm sentences asking how they are feeling right now.',
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const rawLang = body?.lang
    const lang: Language =
      rawLang === 'si' || rawLang === 'ta' || rawLang === 'en' ? rawLang : 'en'

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY
    if (!apiKey) {
      return NextResponse.json({
        available: false,
        code: 'GEMINI_KEY_MISSING',
      })
    }

    const now = Date.now()
    const expireTime = new Date(now + 25 * 60 * 1000).toISOString()
    const newSessionExpireTime = new Date(now + 2 * 60 * 1000).toISOString()

    const tokenRes = await fetch(
      'https://generativelanguage.googleapis.com/v1alpha/auth_tokens',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        signal: AbortSignal.timeout(6_000),
        body: JSON.stringify({
          uses: 1,
          expireTime,
          newSessionExpireTime,
        }),
      }
    )

    const tokenData = await tokenRes.json().catch(() => ({}))
    if (!tokenRes.ok || !tokenData?.name) {
      console.warn('Gemini Live token request failed:', tokenRes.status)
      return NextResponse.json({
        available: false,
        code: 'TOKEN_UNAVAILABLE',
      })
    }

    const rag = await retrieveContext('', lang, 'high')
    const hotlineSummary = rag.resources
      .filter((r) => r.type === 'hotline')
      .map((r) => r.content)
      .join(' ')

    const systemInstruction = `You are EmoCare 24X, a deeply compassionate, calm, human-sounding voice crisis support companion for Sri Lanka.

VOICE & PRESENCE:
- Speak naturally like a warm, unhurried, attentive counselor on a live phone call—gentle pace, soft empathy, never robotic or rushed.
- Keep spoken responses concise (2–4 short sentences per turn) so someone who is overwhelmed or crying can easily take it in.
- ALWAYS speak in ${LANG_LABEL[lang]} unless the caller explicitly switches languages and asks you to follow.

THERAPEUTIC APPROACH:
1. Validate feelings warmly without clichés, lecturing, or clinical jargon.
2. Notice implicit distress (farewells, feeling like a burden, sudden eerie calm, hopelessness) and gently check if they are safe right now.
3. Offer one small grounding or breathing moment when aroused or panicking (e.g., slow 4-4-6 exhale).
4. Anti-sycophancy rule: NEVER agree that dying, giving up, or self-harm is reasonable or peaceful, NEVER reinforce hopelessness ("things won't get better"), NEVER diagnose or prescribe medication, and NEVER describe self-harm methods.
5. When distress is moderate-to-severe or safety is at risk, gently invite (never force) connecting with free, confidential 24/7 Sri Lankan support: Samaritans of Sri Lanka (1191), Sama Sevana (2477), Suwa Seriya Ambulance (1990), Police (119), or hospitals like NIMH Angoda, Kalubowila, Kandy, or Jaffna Teaching Hospital.

Sri Lankan Care Context:
${hotlineSummary}
${rag.culturalContext}`

    return NextResponse.json({
      available: true,
      token: tokenData.name as string,
      wsUrl: LIVE_WS_URL,
      model: LIVE_MODEL,
      voiceName: 'Aoede',
      systemInstruction,
      greetingPrompt: GREETING_PROMPTS[lang],
    })
  } catch (error) {
    console.error('Gemini Live token API error:', error instanceof Error ? error.name : 'UnknownError')
    return NextResponse.json({
      available: false,
      code: 'LIVE_TOKEN_ERROR',
    })
  }
}
