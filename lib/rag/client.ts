import { CrisisAnalysis, Language, ResourceDoc } from '@/types'
import {
  crisisHotlines,
  emergencyNumbers,
  hospitalResources,
  sriLankanCulturalContext,
} from '@/data/resources'

export interface RAGResult {
  resources: ResourceDoc[]
  emergencyNumbers: Array<{
    id: string
    service: string
    number: string
    description: string
  }>
  culturalContext: string
  copingStrategies: string[]
}

export async function retrieveContext(
  query: string,
  lang: Language,
  riskTier?: string
): Promise<RAGResult> {
  const allResources = buildAllResources(lang, riskTier)

  // Keyword match; if non-ASCII/short query yields few matches, always include core hotlines & hospitals
  let matchingResources = allResources
    .filter((doc) => matchesQuery(doc.content, query, doc.meta?.tags || []))
    .slice(0, 6)

  if (matchingResources.length < 2) {
    const priorityDocs = allResources.filter(
      (doc) => doc.type === 'hotline' || (riskTier === 'high' || riskTier === 'critical' ? doc.meta.emergency : true)
    )
    const seen = new Set(matchingResources.map((d) => d.id))
    for (const doc of priorityDocs) {
      if (!seen.has(doc.id)) {
        matchingResources.push(doc)
        seen.add(doc.id)
      }
      if (matchingResources.length >= 6) break
    }
  }

  return {
    resources: matchingResources,
    // Never filter out emergency numbers by language — critical help must always be visible
    emergencyNumbers: emergencyNumbers.map((e) => ({
      id: e.id,
      service: e.localizedService[lang] || e.service,
      number: e.number,
      description: e.description[lang] || e.description.en,
    })),
    culturalContext: getCulturalContext(lang),
    copingStrategies: getCopingStrategies(lang),
  }
}

/**
 * Formats retrieved RAG context + triage state into a clean prompt context string for Gemini.
 */
export function formatRAGContextForLLM(
  rag: RAGResult,
  analysis?: CrisisAnalysis
): string {
  const lines: string[] = []

  if (analysis) {
    lines.push(
      `Assessed Risk Tier: ${analysis.riskTier} (score ${analysis.riskScore}/100, trajectory: ${analysis.trajectory || 'stable'}, emergencyRequired: ${analysis.emergencyRequired})`
    )
    if (analysis.factors.acuteStressors.length > 0) {
      lines.push(`Detected Stressors: ${analysis.factors.acuteStressors.join(', ')}`)
    }
    if (analysis.implicitSignals && analysis.implicitSignals.length > 0) {
      lines.push(
        `Veiled/Implicit Risk Cues Detected (${analysis.implicitSignals.join(', ')}): gently check on immediate safety without sounding accusatory or dismissive.`
      )
    }
    if (analysis.protectiveFactors && analysis.protectiveFactors.length > 0) {
      lines.push(
        `User's Protective Anchors (${analysis.protectiveFactors.join(', ')}): gently honour or reinforce these personal anchors without lecturing.`
      )
    }
  }

  if (rag.resources.length > 0) {
    lines.push('Sri Lankan Support Resources:')
    rag.resources.forEach((r) => lines.push(`- ${r.content}`))
  }

  if (rag.emergencyNumbers.length > 0) {
    lines.push(
      `National Emergency Numbers: ${rag.emergencyNumbers.map((e) => `${e.service}: ${e.number}`).join(' | ')}`
    )
  }

  if (rag.copingStrategies.length > 0) {
    lines.push('Evidence-Based Grounding/Coping Options:')
    rag.copingStrategies.slice(0, 3).forEach((c) => lines.push(`- ${c}`))
  }

  if (rag.culturalContext) {
    lines.push(`Cultural Sensitivity Note: ${rag.culturalContext}`)
  }

  return lines.join('\n')
}

function buildAllResources(lang: Language, riskTier?: string): ResourceDoc[] {
  const docs: ResourceDoc[] = []

  // Centralized 24/7 crisis hotlines
  crisisHotlines.forEach((hotline) => {
    docs.push({
      id: hotline.id,
      type: 'hotline',
      language: lang,
      category: 'emergency_hotline',
      content: `${hotline.name} (${hotline.localizedName[lang]}) — Number: ${hotline.number}. ${hotline.description[lang]}. Available ${hotline.availability}, free & confidential.`,
      meta: {
        tags: ['helpline', 'hotline', 'emergency', 'suicide_prevention', 'free', hotline.number],
        contact: hotline.number,
        hours: hotline.availability,
        emergency: true,
        affordable: true,
      },
    })
  })

  // Centralized Sri Lankan psychiatric & emergency hospitals
  hospitalResources.forEach((hospital) => {
    docs.push({
      id: hospital.id,
      type: 'hospital',
      language: lang,
      category: 'mental_health_facility',
      content: `${hospital.name} — ${hospital.notes[lang]}. Address: ${hospital.address}${hospital.phone ? `, Tel: ${hospital.phone}` : ''}.`,
      meta: {
        region: hospital.region,
        tags: ['hospital', 'psychiatry', 'emergency', 'government', 'free', hospital.region],
        contact: hospital.phone,
        address: hospital.address,
        emergency: hospital.type === 'emergency',
        affordable: true,
      },
    })
  })

  // Cultural / community framing for gentle support
  if (!riskTier || riskTier === 'low' || riskTier === 'moderate') {
    docs.push({
      id: 'cultural-care-note',
      type: 'cultural-framework',
      language: lang,
      category: 'cultural_support',
      content: `${sriLankanCulturalContext.religiousResponse.buddhist} ${sriLankanCulturalContext.religiousResponse.hindu}`,
      meta: {
        tags: ['mindfulness', 'community', 'family', 'wellbeing', 'counseling'],
        emergency: false,
      },
    })
  }

  return docs
}

function matchesQuery(content: string, query: string, tags: string[]): boolean {
  const lowerContent = content.toLowerCase()
  const lowerQuery = query.toLowerCase()
  const queryTerms = lowerQuery.split(/\s+/).filter((t) => t.length > 2)
  if (queryTerms.length === 0) return false
  return queryTerms.some(
    (term) => lowerContent.includes(term) || tags.some((tag) => tag.toLowerCase().includes(term))
  )
}

function getCulturalContext(lang: Language): string {
  const contexts: Record<Language, string> = {
    en: 'In Sri Lankan communities, stigma often keeps people silent about emotional pain. Reaching out is an act of courage, not weakness. Compassionate traditions across Buddhism, Hinduism, Islam, and Christianity all honour care, patience, and mutual support.',
    si: 'ශ්‍රී ලංකාවේ බොහෝ දෙනෙක් සමාජ ලැජ්ජාව හෝ විනිශ්චයට ඇති බිය නිසා මානසික වේදනාව නිහඬව දරා සිටිති. නමුත් උදව් ඉල්ලීම දුර්වලකමක් නොව ධෛර්යයේ ලකුණකි. බෞද්ධ, හින්දු, ඉස්ලාම් සහ ක්‍රිස්තියානි සම්ප්‍රදායන් සියල්ල කරුණාව සහ එකිනෙකාට උපකාර කිරීම අගය කරයි.',
    ta: 'இலங்கை சமூகத்தில் பலர் தயக்கம் அல்லது விமர்சனத்திற்கு அஞ்சி மன வேதனையை மௌனமாகத் தாங்குகிறார்கள். ஆனால் உதவி கேட்பது பலவீனமல்ல, அது மன வலிமையின் அடையாளம். பௌத்த, இந்து, இஸ்லாமிய மற்றும் கிறிஸ்தவ மரபுகள் அனைத்தும் கருணையையும் ஆதரவையும் வலியுறுத்துகின்றன.',
  }
  return contexts[lang] || contexts.en
}

function getCopingStrategies(lang: Language): string[] {
  const strategies: Record<Language, string[]> = {
    en: [
      '4-4-6 Paced Breathing: inhale gently for 4 seconds, hold for 4, exhale slowly for 6',
      '5-4-3-2-1 Grounding: name 5 things you see, 4 you can feel, 3 you hear, 2 you smell, 1 slow breath',
      'Drink a glass of cool water or wash your face to reset your nervous system',
      'Reach out to one trusted person — even sitting quietly together helps',
    ],
    si: [
      '4-4-6 හුස්ම ගැනීම: තත්පර 4ක් හෙමින් හුස්ම ගන්න, 4ක් රඳවා ගන්න, තත්පර 6ක් හෙමින් පිට කරන්න',
      '5-4-3-2-1 සිත සන්සුන් කිරීම: පෙනෙන දේ 5ක්, ස්පර්ශ කළ හැකි දේ 4ක්, ඇසෙන ශබ්ද 3ක් හඳුනා ගන්න',
      'සිසිල් ජලය වීදුරුවක් පානය කරන්න හෝ මුහුණ සෝදා මොහොතක් විවේක ගන්න',
      'ඔබ විශ්වාස කරන හිතවතෙකුට කෙටි පණිවිඩයක් යවන්න — කෙනෙකු සමඟ සිටීම පවා සහනයක් වේ',
    ],
    ta: [
      '4-4-6 சுவாசப் பயிற்சி: 4 விநாடிகள் மெதுவாக மூச்சை உள்ளிழுத்து, 4 விநாடிகள் நிறுத்தி, 6 விநாடிகள் வெளிவிடுங்கள்',
      '5-4-3-2-1 மன அமைதி: பார்க்கும் 5 பொருள்கள், தொடக்கூடிய 4 பொருள்கள், கேட்கும் 3 ஒலிகளைக் கவனியுங்கள்',
      'குளிர்ந்த தண்ணீர் சிறிது குடிக்கவும் அல்லது முகத்தைக் கழுவி உடலைத் தளர்த்தவும்',
      'நம்பிக்கையான ஒருவருக்குச் சிறிய செய்தி அனுப்புங்கள் — அருகில் ஒருவர் இருப்பதே பெரிய ஆறுதலாகும்',
    ],
  }
  return strategies[lang] || strategies.en
}
