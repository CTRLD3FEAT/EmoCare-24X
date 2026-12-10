import { NextRequest, NextResponse } from 'next/server'
import { Language } from '@/types'
import { getLocalizedSafetyResources } from '@/data/resources'

interface SafetyRequest {
  messages?: Array<{ role: string; content: string }>
  lang?: Language
}

const EMERGENCY_MESSAGES: Record<Language, string> = {
  en: 'In an emergency, please call 1191 (Samaritans), 2477 (Sama Sevana), 119 (Police), or 1990 (Suwa Seriya Ambulance), or visit your nearest hospital immediately.',
  si: 'හදිසි අවස්ථාවකදී කරුණාකර 1191 (Samaritans), 2477 (සම සෙවණ), 119 (පොලිසිය), හෝ 1990 (සුව සැරිය) අමතන්න, නැතහොත් ළඟම ඇති රෝහල වෙත වහාම යන්න.',
  ta: 'அவசர நிலையில் தயவுசெய்து 1191 (Samaritans), 2477 (சம சேவன), 119 (காவல்துறை), அல்லது 1990 (சுவ செரிய) ஐ அழைக்கவும், அல்லது அருகிலுள்ள வைத்தியசாலைக்கு உடனடியாகச் செல்லவும்.',
}

export async function POST(request: NextRequest) {
  try {
    const body: SafetyRequest = await request.json().catch(() => ({}))
    const lang: Language =
      body.lang === 'si' || body.lang === 'ta' || body.lang === 'en' ? body.lang : 'en'

    const localized = getLocalizedSafetyResources(lang)

    // Never hide critical crisis hotlines or emergency services behind strict language filters
    const resources = [
      ...localized.hotlines,
      ...localized.emergencyServices,
      ...localized.hospitals,
    ]

    return NextResponse.json({
      resources,
      hotlines: localized.hotlines,
      emergencyServices: localized.emergencyServices,
      hospitals: localized.hospitals,
      emergencyMessage: EMERGENCY_MESSAGES[lang],
    })
  } catch (error) {
    console.error('Safety API error:', error)
    return NextResponse.json(
      { error: 'Failed to get safety resources' },
      { status: 500 }
    )
  }
}
