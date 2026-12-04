import { NextRequest, NextResponse } from 'next/server'
import { Language, RiskTier } from '@/types'

interface SafetyRequest {
  messages?: Array<{ role: string; content: string }>
  lang?: Language
}

export async function POST(request: NextRequest) {
  try {
    const body: SafetyRequest = await request.json()
    const lang = body.lang || 'en'
    
    const safetyResources = [
      { id: '1', type: 'hotline', name: 'Samaritans of Sri Lanka', number: '1191', languages: ['en', 'si'] },
      { id: '2', type: 'hotline', name: 'Sama Sevana', number: '2477', languages: ['ta', 'si'] },
      { id: '3', type: 'hospital', name: 'Colombo South Teaching Hospital', address: 'Kalubowila', languages: ['en', 'si', 'ta'] },
      { id: '4', type: 'hospital', name: 'National Institute of Mental Health', address: 'Dehiwala', languages: ['en', 'si', 'ta'] },
    ]

    return NextResponse.json({
      resources: safetyResources.filter(r => r.languages.includes(lang)),
      emergencyMessage: lang === 'si' 
        ? 'හදිසි අවස්ථාවක දී කරුණාකර 1191 වෙත හෝ ළඟම රෝහල්‍යට ඇමතුම් කරන්න.'
        : lang === 'ta'
          ? 'அவசர நிலையிலே 1191 அல்லது அருகில் உள்ள ஆஸ்பத்திரியில் தொடர்பு கொள்ளவும்.'
          : 'In an emergency, please call 1191 or visit your nearest hospital immediately.',
    })
  } catch (error) {
    console.error('Safety API error:', error)
    return NextResponse.json(
      { error: 'Failed to get safety resources' },
      { status: 500 }
    )
  }
}
