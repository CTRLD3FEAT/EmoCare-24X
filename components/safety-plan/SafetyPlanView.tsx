'use client'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import i18n from '@/data/i18n/strings'

export default function SafetyPlanView() {
  const { language } = useLanguage()
  const t = i18n[language] as typeof i18n.en
  
  const localResources = [
    { name: 'Samaritans of Sri Lanka', number: '1191', type: 'hotline' },
    { name: 'Sama Sevana', number: '2477', type: 'tamil_hotline' },
    { name: 'Lincoln Hospital', address: 'Colombo 02', type: 'hospital' },
    { name: 'NIMH Dehiwala', address: 'Western Province', type: 'hospital' },
  ]

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-4">{t.safety_plan_title}</h2>
      <div className="space-y-4 bg-white rounded-lg p-4 shadow">
        <div>
          <h3 className="font-semibold text-red-500 mb-2">{t.emergency_numbers}</h3>
          <ul className="space-y-1">
            {localResources.map((r, i) => (
              <li key={i} className="text-sm">{r.name}: {r.number || r.address}</li>
            ))}
          </ul>
        </div>
        <div className="pt-4 border-t">
          <p className="text-sm text-muted-foreground">{t.crisis_escalation}</p>
        </div>
      </div>
    </div>
  )
}
