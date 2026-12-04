# 24X — 24/7 Suicide Prevention System

**AI Kasthiram Hackathon | DevFest Sri Lanka 2026**
**Track:** Government Digitalisation

## Overview
24X makes mental health crisis support accessible through AI-powered conversations in Sinhala, Tamil, and English with culturally-aware responses.

> 🤝 **Team member?** Read [CONTRIBUTING.md](CONTRIBUTING.md) for access, setup, and the pull-request workflow.
> 🗺️ **Roadmap:** see [ROADMAP.md](ROADMAP.md) for what's shipped, what's next, and how we maintain it.

## Problem
- 70%+ call abandonment rate on Sri Lankan suicide hotlines
- Mental health services are English-first, excluding 98% of population
- Stigma prevents people from seeking help

## Solution
- Multi-lingual AI companion (Sinhala/Tamil/English)
- Cultural RAG system with Sri Lankan resources
- Risk tiering: Low → Moderate → High → Critical
- Post-crisis continuity with safety plans
- Trusted contact notifications with consent

## Tech Stack
- **Frontend:** Next.js 14, TypeScript, Tailwind CSS
- **AI:** Google Gemini API (multilingual support)
- **RAG:** ChromaDB for cultural context retrieval
- **Voice:** Twilio (sandbox/demo mode)
- **Deployment:** Vercel

## Getting Started
```bash
cd lifeline-ai
npm install
cp .env.local.example .env.local
# Add your Gemini API key to .env.local
npm run dev
```

## Demo Flow
1. Visit http://localhost:3000
2. Select language (English/Sinhala/Tamil)
3. Choose Chat or Voice channel
4. Type a crisis message
5. See risk assessment + resource recommendations
6. Get personalized safety plan

## Key Features
- **Cultural RAG:** Responses informed by Buddhist/Hindu/Islamic frameworks
- **Risk Assessment:** Automated tier classification via Gemini
- **Privacy First:** Consent-based trusted contact notifications
- **Post-Crisis:** Safety plan generation and follow-up scheduling

## Future Roadmap
WhatsApp Business API → SMS/USSD fallback → IVR phone line, and more.
Full phased plan in [ROADMAP.md](ROADMAP.md).

## Credits
Built By Humans for the Sake of Humanity :heart: 
<br>Powered by Google Gemini API.</br>
