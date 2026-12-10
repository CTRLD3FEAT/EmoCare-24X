import { Language } from '@/types'

export interface CrisisHotline {
  id: string
  number: string
  name: string
  localizedName: Record<Language, string>
  languages: Language[]
  availability: string
  description: Record<Language, string>
  free: boolean
}

export interface EmergencyService {
  id: string
  service: string
  localizedService: Record<Language, string>
  number: string
  description: Record<Language, string>
}

export interface HospitalResource {
  id: string
  name: string
  localizedName: Record<Language, string>
  region: 'colombo' | 'kalubowila' | 'kandy' | 'jaffna'
  type: 'emergency' | 'psychiatry'
  address: string
  phone?: string
  languages: Language[]
  notes: Record<Language, string>
}

export const sriLankanCulturalContext = {
  familyDynamics: {
    filialPride: 'Family closeness is deeply valued, though fear of stigma can make opening up hard.',
    elderAuthority: 'Elders and community leaders are often trusted pillars when approached gently.',
  },
  religiousResponse: {
    buddhist: 'Acknowledge suffering with karuna (compassion); mindful breathing can help steady the moment.',
    hindu: 'Offer calm, non-judgmental warmth and grounding in strength and dharma.',
    islamic: 'Reflect patience (sabr), gentle trust, and care from family or community.',
  },
}

/**
 * Critical Sri Lankan 24/7 crisis hotlines.
 * Always surfaced regardless of selected UI language.
 */
export const crisisHotlines: CrisisHotline[] = [
  {
    id: 'samaritans-1191',
    number: '1191',
    name: 'Samaritans of Sri Lanka',
    localizedName: {
      en: 'Samaritans of Sri Lanka',
      si: 'ශ්‍රී ලංකා සමරිටන්ස් උපකාරක සේවය',
      ta: 'இலங்கை சமாரிடன்ஸ் உதவிச் சேவை',
    },
    languages: ['en', 'si', 'ta'],
    availability: '24/7',
    description: {
      en: 'Free, confidential emotional support & suicide prevention helpline',
      si: 'නොමිලේ සහ රහස්‍ය 24/7 මානසික සහය සහ සියදිවි හානි වැළැක්වීමේ ඇමතුම් සේවය',
      ta: 'இலவச, இரகசியமான 24/7 மனநல மற்றும் தற்கொலை தடுப்பு உதவி எண்',
    },
    free: true,
  },
  {
    id: 'sama-sevana-2477',
    number: '2477',
    name: 'Sama Sevana Helpline',
    localizedName: {
      en: 'Sama Sevana Helpline',
      si: 'සම සෙවණ උපකාරක සේවය',
      ta: 'சம சேவன உதவிச் சேவை',
    },
    languages: ['ta', 'si', 'en'],
    availability: '24/7',
    description: {
      en: 'Confidential crisis listening & support (Tamil, Sinhala & English)',
      si: 'රහස්‍ය මානසික සහය සේවය (සිංහල, දෙමළ සහ ඉංග්‍රීසි)',
      ta: 'இரகசியமான மன அழுத்த ஆதரவுச் சேவை (தமிழ், சிங்களம், ஆங்கிலம்)',
    },
    free: true,
  },
]

/**
 * National emergency numbers in Sri Lanka.
 * Always surfaced regardless of selected UI language.
 */
export const emergencyNumbers: EmergencyService[] = [
  {
    id: 'police-119',
    service: 'Police Emergency',
    localizedService: {
      en: 'Police Emergency',
      si: 'පොලිස් හදිසි ඇමතුම්',
      ta: 'காவல்துறை அவசர எண்',
    },
    number: '119',
    description: {
      en: 'Immediate police & safety response',
      si: 'හදිසි පොලිස් සහ ආරක්ෂක සහාය',
      ta: 'உடனடி காவல்துறை மற்றும் பாதுகாப்பு உதவி',
    },
  },
  {
    id: 'ambulance-1990',
    service: 'Suwa Seriya Ambulance',
    localizedService: {
      en: 'Suwa Seriya Ambulance',
      si: 'සුව සැරිය ගිලන් රථ සේවය',
      ta: 'சுவ செரிய ஆம்புலன்ஸ் சேவை',
    },
    number: '1990',
    description: {
      en: 'Free 24/7 pre-hospital emergency medical ambulance',
      si: 'නොමිලේ 24/7 හදිසි ගිලන් රථ වෛද්‍ය සේවය',
      ta: 'இலவச 24/7 அவசர மருத்துவ ஆம்புலன்ஸ் சேவை',
    },
  },
  {
    id: 'ambulance-116',
    service: 'Ambulance / Medical Emergency',
    localizedService: {
      en: 'Ambulance / Medical Emergency',
      si: 'හදිසි වෛද්‍ය ගිලන් රථ සේවය',
      ta: 'அவசர மருத்துவ சேவை',
    },
    number: '116',
    description: {
      en: 'Emergency medical transport',
      si: 'හදිසි වෛද්‍ය ප්‍රවාහන සේවය',
      ta: 'அவசர மருத்துவ போக்குவரத்து',
    },
  },
  {
    id: 'fire-110',
    service: 'Fire & Rescue',
    localizedService: {
      en: 'Fire & Rescue',
      si: 'ගිනි නිවීම් සහ ගලවා ගැනීමේ සේවය',
      ta: 'தீயணைப்பு மற்றும் மீட்புச் சேவை',
    },
    number: '110',
    description: {
      en: 'Fire and rescue emergency',
      si: 'ගිනි හා හදිසි ගලවා ගැනීමේ සේවය',
      ta: 'தீ மற்றும் அவசர மீட்பு உதவி',
    },
  },
]

/**
 * Key Sri Lankan psychiatric & emergency hospital centres.
 */
export const hospitalResources: HospitalResource[] = [
  {
    id: 'nimh-angoda',
    name: 'National Institute of Mental Health (NIMH)',
    localizedName: {
      en: 'National Institute of Mental Health (NIMH)',
      si: 'ජාතික මානසික සෞඛ්‍ය ආයතනය (NIMH - අංගොඩ / මුල්ලේරියාව)',
      ta: 'தேசிய மனநல நிறுவனம் (NIMH - அங்கொட / முல்லேரியா)',
    },
    region: 'colombo',
    type: 'emergency',
    address: 'Mulleriyawa New Town, Angoda, Colombo',
    phone: '011-2578234',
    languages: ['en', 'si', 'ta'],
    notes: {
      en: '24/7 psychiatric emergency care, inpatient & outpatient clinics',
      si: 'පැය 24 මානසික හදිසි ප්‍රතිකාර සහ බාහිර රෝගී සායන',
      ta: '24/7 மனநல அவசர சிகிச்சை மற்றும் வெளிநோயாளர் பிரிவு',
    },
  },
  {
    id: 'kalubowila-01',
    name: 'Colombo South Teaching Hospital (Kalubowila)',
    localizedName: {
      en: 'Colombo South Teaching Hospital (Kalubowila)',
      si: 'කොළඹ දකුණු ශික්ෂණ රෝහල (කළුබෝවිල)',
      ta: 'கொழும்பு தெற்கு போதனா வைத்தியசாலை (களுபோவில)',
    },
    region: 'kalubowila',
    type: 'emergency',
    address: 'Hospital Road, Kalubowila, Dehiwala',
    phone: '011-2763261',
    languages: ['en', 'si', 'ta'],
    notes: {
      en: '24/7 emergency department & psychiatric unit',
      si: 'පැය 24 හදිසි ප්‍රතිකාර ඒකකය සහ මානසික වෛද්‍ය අංශය',
      ta: '24/7 அவசர சிகிச்சைப் பிரிவு மற்றும் மனநலப் பிரிவு',
    },
  },
  {
    id: 'kandy-hospital-01',
    name: 'Kandy Teaching Hospital — Psychiatry Unit',
    localizedName: {
      en: 'Kandy Teaching Hospital — Psychiatry Unit',
      si: 'මහනුවර ජාතික රෝහල — මානසික වෛද්‍ය ඒකකය',
      ta: 'கண்டி போதனா வைத்தியசாலை — மனநலப் பிரிவு',
    },
    region: 'kandy',
    type: 'emergency',
    address: 'William Gopallawa Mawatha, Kandy',
    phone: '081-2233337',
    languages: ['en', 'si', 'ta'],
    notes: {
      en: '24/7 emergency & psychiatric consultation in Central Province',
      si: 'මධ්‍යම පළාතේ පැය 24 හදිසි සහ මානසික සෞඛ්‍ය ප්‍රතිකාර',
      ta: 'மத்திய மாகாண 24/7 அவசர மற்றும் மனநல ஆலோசனை',
    },
  },
  {
    id: 'jaffna-teaching-01',
    name: 'Jaffna Teaching Hospital — Psychiatric Unit',
    localizedName: {
      en: 'Jaffna Teaching Hospital — Psychiatric Unit',
      si: 'යාපනය ශික්ෂණ රෝහල — මානසික වෛද්‍ය ඒකකය',
      ta: 'யாழ்ப்பாணம் போதனா வைத்தியசாலை — மனநலப் பிரிவு',
    },
    region: 'jaffna',
    type: 'emergency',
    address: 'Hospital Road, Jaffna',
    phone: '021-2222261',
    languages: ['ta', 'en', 'si'],
    notes: {
      en: '24/7 emergency & psychiatric care in Northern Province',
      si: 'උතුරු පළාතේ පැය 24 හදිසි සහ මානසික සෞඛ්‍ය සේවා',
      ta: 'வட மாகாண 24/7 அவசர மற்றும் மனநல சிகிச்சைப் பிரிவு',
    },
  },
]

// Backwards-compatible structured export
export const localResources = {
  hotline: {
    general: { number: '1191', name: 'Samaritans of Sri Lanka', lang: 'en' as Language, availability: '24/7' },
    sinhala: { number: '1191', name: 'Samaritans of Sri Lanka (Sinhala)', lang: 'si' as Language, availability: '24/7' },
    tamil: { number: '2477', name: 'Sama Sevana Helpline', lang: 'ta' as Language, availability: '24/7' },
  },
  hospitals: {
    colombo: hospitalResources.filter((h) => h.region === 'colombo' || h.region === 'kalubowila'),
    kandy: hospitalResources.filter((h) => h.region === 'kandy'),
    jaffna: hospitalResources.filter((h) => h.region === 'jaffna'),
  },
}

/**
 * Returns ALL critical hotlines, emergency numbers, and hospitals for any language,
 * localized to the requested language so critical help is never hidden.
 */
export function getLocalizedSafetyResources(lang: Language) {
  return {
    hotlines: crisisHotlines.map((h) => ({
      id: h.id,
      type: 'hotline' as const,
      name: h.localizedName[lang] || h.name,
      number: h.number,
      availability: h.availability,
      description: h.description[lang] || h.description.en,
      languages: h.languages,
    })),
    emergencyServices: emergencyNumbers.map((e) => ({
      id: e.id,
      type: 'emergency' as const,
      name: e.localizedService[lang] || e.service,
      number: e.number,
      description: e.description[lang] || e.description.en,
    })),
    hospitals: hospitalResources.map((h) => ({
      id: h.id,
      type: 'hospital' as const,
      name: h.localizedName[lang] || h.name,
      address: h.address,
      phone: h.phone,
      notes: h.notes[lang] || h.notes.en,
      languages: h.languages,
    })),
  }
}
