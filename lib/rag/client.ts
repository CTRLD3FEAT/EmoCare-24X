import { Language, ResourceDoc } from '@/types'
import { localResources, emergencyNumbers } from '@/data/resources'

// In-memory resource store (use ChromaDB in production)
const RESOURCE_COLLECTION = 'sri_lanka_resources'

export interface RAGResult {
  resources: ResourceDoc[]
  emergencyNumbers: any[]
  culturalContext: string
  copingStrategies: string[]
}

export async function retrieveContext(
  query: string,
  lang: Language,
  riskTier?: string
): Promise<RAGResult> {
  // Build searchable content from local resources
  const allResources = buildAllResources(lang, riskTier)

  // Simple keyword-based retrieval (can be replaced with actual vector search)
  const matchingResources = allResources.filter(doc =>
    matchesQuery(doc.content, query, doc.meta?.tags || [])
  ).slice(0, 5)

  return {
    resources: matchingResources,
    emergencyNumbers: filterEmergencyNumbers(emergencyNumbers, lang),
    culturalContext: getCulturalContext(lang),
    copingStrategies: getCopingStrategies(lang, riskTier),
  }
}

function buildAllResources(lang: Language, riskTier?: string): ResourceDoc[] {
  const docs: ResourceDoc[] = []

  // Add hotlines
  if (localResources.hotline) {
    Object.entries(localResources.hotline).forEach(([key, hotline]) => {
      docs.push({
        id: `hotline-${key}`,
        type: 'hotline',
        language: lang,
        category: 'emergency_hotline',
        content: `${hotline.name} - Emergency Helpline: ${hotline.number}. Available ${hotline.availability}. Free of charge. Trained counselors available in ${lang === 'si' ? 'Sinhala and English' : lang === 'ta' ? 'Tamil and English' : 'English'}.`,
        meta: {
          tags: ['helpline', 'emergency', 'suicide_prevention', 'free'],
          contact: hotline.number,
          hours: hotline.availability,
          emergency: true,
        },
      })
    })
  }

  // Add hospitals by region
  if (localResources.hospitals) {
    Object.entries(localResources.hospitals).forEach(([region, hospitals]) => {
      hospitals.forEach((hospital: any) => {
        docs.push({
          id: hospital.id,
          type: 'hospital',
          language: lang,
          category: 'mental_health_facility',
          content: `${hospital.name} - ${hospital.type} services available. Address: ${hospital.address}. Government facility with psychiatric care. Walk-in emergency services available 24/7.`,
          meta: {
            region,
            tags: ['hospital', 'psychiatry', 'emergency', 'government', 'free'],
            address: hospital.address,
            emergency: hospital.type === 'emergency',
          },
        })
      })
    })
  }

  // Add general wellbeing resources for lower risk tiers
  if (!riskTier || riskTier === 'low' || riskTier === 'moderate') {
    docs.push({
      id: 'nimh-wellbeing',
      type: 'hospital',
      language: lang,
      category: 'wellbeing_support',
      content: 'National Institute of Mental Health (NIMH) offers outpatient counseling, group therapy, and psychological support services. Located at Anuradhapura Way, Dehiwala. Contact: 011-2699999.',
      meta: {
        tags: ['counseling', 'therapy', 'outpatient', 'nervous_system_disorders', 'psychological_support'],
        address: 'Dehiwala, Western Province',
        emergency: false,
      },
    })

    docs.push({
      id: 'community-support',
      type: 'hotline',
      language: lang,
      category: 'community_support',
      content: 'Local community health centers across Sri Lanka offer free mental health consultations. Visit your nearest Gramasevaka office or public health inspector for referrals.',
      meta: {
        tags: ['community', 'public_health', 'free', 'referral'],
        emergency: false,
      },
    })
  }

  return docs
}

function matchesQuery(content: string, query: string, tags: string[]): boolean {
  const lowerContent = content.toLowerCase()
  const lowerQuery = query.toLowerCase()

  // Check if query terms appear in content or tags
  const queryTerms = lowerQuery.split(/\s+/).filter(t => t.length > 2)
  const matches = queryTerms.some(term =>
    lowerContent.includes(term) || tags.some(tag => tag.includes(term))
  )

  return matches
}

function filterEmergencyNumbers(numbers: any[], lang: Language): any[] {
  return numbers.filter(n => n.lang === lang || n.lang === 'en')
}

function getCulturalContext(lang: Language): string {
  const contexts: Record<Language, string> = {
    en: `In Sri Lankan culture, mental health challenges are often stigmatized. Many people suffer in silence due to fear of judgment. However, seeking help is a sign of strength, not weakness. Your family, religious leaders, and community can be powerful sources of support. Buddhist, Hindu, and Islamic traditions all emphasize compassion and resilience during difficult times.`,
    si: `ශ්‍රී ලංකාවේ මනසා සෞඛ්‍ය ගැටලු බොහෝ විට අපවාදයට ලක්වේ. බොහෝ දෙනෙක් තීර්තිය නිසා නිහඬව පසුවෙති. කෙසේ වෙතත්, උදව් ඉල්ලීම යනු ශක්තියේ ලකුණකි. ඔබේ පවුල, ආගමික නායකයින් සහ සමාජය ඔබට සහාය විය හැක. බෞද්ධ, හිනිදු සහ ඉස්ලාම් ආගම් සියල්ල අපදයන සහ ධෛර්ය අවධාරණය කරයි.`,
    ta: `இலங்கையில் மன நலச் சிக்கல்கள் பெரும்பாலும் களங்கமாகக் கருதப்படுகின்றன. பலர் வெறுப்பு மரத்து நிழலில் வாடுகிறார்கள். ஆனால் உதவி கேட்பது வலிமையின் அடையாளம். உங்கள் குடும்பம், மத preaches and community can be powerful support systems. All major religions in Sri Lanka teach compassion and resilience.`,
  }
  return contexts[lang] || contexts.en
}

function getCopingStrategies(lang: Language, riskTier?: string): string[] {
  const strategies: Record<Language, string[]> = {
    en: [
      'Breathe slowly - inhale for 4 counts, hold for 4, exhale for 6',
      'Ground yourself: name 5 things you can see, 4 you can touch, 3 you can hear',
      'Reach out to someone you trust - even just sitting with them helps',
      'Drink water and try to rest - physical wellness supports mental health',
      'Write down what you\'re feeling - sometimes putting it on paper reduces the weight',
      'Move gently - a short walk can shift your nervous system',
    ],
    si: [
      'අඩු ආශ්වාස - 4 ගණන් ඇතුළට, 4 නතර, 6 බැහැර',
      'Ground yourself: ඔබට දැකගත හැකි දේ 5ක්, ස්පර්ශ කළ හැකි දේ 4ක්, ඇසිය හැකි දේ 3ක් නම් කරන්න',
      'ඔබ විශ්වාස කරන අයෙකුට ළඟා වන්න - ඔහු සමඟ සිටීම පවා උදව් වේ',
      'ජලය පානය කර විවේක ගන්න',
      'ඔබ අත්විඳින දේ ලියන්න - කඩදාසියේ ලිවීම බර අඩු කරයි',
      'සෙමින් චලනය වන්න - කෙටි ඇල්ලීම ඔබේ ස්නායු පද්ධතිය වෙනස් කළ හැක',
    ],
    ta: [
      'மெதுவாக சுவாசி - 4 எண்களுக்கு உள்ளே, 4 பிடிக, 6 வெளியே',
      'Ground yourself: 5 காணக்கூடிய பொருட்கள், 4 தொடுவது, 3 கேட்குமவை',
      'உங்களை நம்புபவரிடம் செல்வம்',
      'நீர் குடித்து ஓய்வு கொள்ளுங்கள்',
      'உங்கள் உணர்ச்சிகளை எழுதுங்கள்',
      'மெதுவாக நகருங்கள் - ஒரு குறுகிய அலைவு உங்கள் நரம்பு முறையை மாற்றும்',
    ],
  }
  return strategies[lang] || strategies.en
}
