import { Language } from '@/types'

// Cultural context for Sri Lanka
export const sriLankanCulturalContext = {
  familyDynamics: {
    filialPride: 'When family talks, everyone listens.',
    elderAuthority: 'Elders are respected for wisdom.',
  },
  religiousResponse: {
    buddhist: 'Acknowledge suffering, mention mindfulness can help.',
    hindu: 'Accept without judgment. The Bhagavad Gita teaches acceptance.',
    islamic: 'Sabr (patience) and Tawakkul (trust in Allah).',
  },
}

export const localResources = {
  hotline: {
    general: { number: '1191', name: 'Samaritans of Sri Lanka', lang: 'en', availability: '24/7' },
    sinhala: { number: '1191', name: 'Suicide Prevention Trust', lang: 'si', availability: '24/7' },
    tamil: { number: '2477', name: 'Sama Sevana', lang: 'ta', availability: '24/7' }
  },
  hospitals: {
    colombo: [
      { id: 'lincoln-01', name: 'Lincoln Nurses Home', type: 'psychiatrist', address: 'No. 29, Union Place, Colombo 02', language: 'en' },
    ],
    kandy: [
      { id: 'kandy-hospital-01', name: 'Kandy Teaching Hospital - Psychiatry Wing', type: 'emergency', address: 'D.S. Senanayake Mawatha, Kandy', language: 'en' }
    ],
    jaffna: [
      { id: 'jaffna-teaching-01', name: 'Jaffna Teaching Hospital - Psychiatric ICU', type: 'emergency', address: 'Hospital Road, Jaffna', language: 'ta' }
    ]
  }
}

export const emergencyNumbers = [
  { service: 'Police', number: '119', description: 'Emergency police assistance', lang: 'en' },
  { service: 'Fire Brigade', number: '110', description: 'Fire emergency', lang: 'en' },
  { service: 'Ambulance', number: '116', description: 'Emergency medical transport', lang: 'en' },
]
