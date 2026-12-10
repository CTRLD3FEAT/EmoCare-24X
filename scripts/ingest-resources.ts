import { crisisHotlines, emergencyNumbers, hospitalResources } from '../data/resources'

function verifyResources() {
  console.log('=== EmoCare 24X Sri Lankan Resource Seed Verification ===')
  console.log(`Crisis Hotlines: ${crisisHotlines.length}`)
  crisisHotlines.forEach((h) => console.log(`  - ${h.name}: ${h.number} (${h.availability})`))
  console.log(`Emergency Numbers: ${emergencyNumbers.length}`)
  emergencyNumbers.forEach((e) => console.log(`  - ${e.service}: ${e.number}`))
  console.log(`Hospitals: ${hospitalResources.length}`)
  hospitalResources.forEach((h) => console.log(`  - ${h.name} (${h.region})`))
}

verifyResources()
