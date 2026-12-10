# EmoCare 24X — 24/7 Suicide Prevention System

**AI Kasthiram Hackathon | DevFest Sri Lanka 2026**
**Track:** Government Digitalisation

## Overview
EmoCare 24X makes mental health crisis support accessible through AI-powered conversations in Sinhala, Tamil, and English with culturally-aware responses.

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

From the extracted project folder, install dependencies and start the app.

```bash
npm ci --legacy-peer-deps
npm run dev
```

The install flag works around a peer dependency conflict between the project's pinned ChromaDB and Google Generative AI packages.

Open http://localhost:3000. The landing page, Calm Now tools, and local safety plan work without service credentials. For live Gemini or cloud voice, copy `.env.example` to `.env.local` and configure the services you use.

Run `npm run build` to check the production build.

## Twilio Voice webhook

The browser Voice Call uses 24X directly. To connect an inbound Twilio phone number, deploy the app at a public HTTPS URL and configure `TWILIO_AUTH_TOKEN` and `TWILIO_WEBHOOK_ORIGIN` on the server. Set the origin to the public scheme and hostname exactly as configured in Twilio, with no route or query string.

In the Twilio number's Voice settings, set the incoming call webhook to `https://YOUR_HOST/api/call?lang=en` using HTTP POST. Use `lang=ta` for Tamil. English and Tamil have Twilio voices. Sinhala remains available in the browser. The webhook checks Twilio signatures on the greeting and follow-up requests. Configure `GOOGLE_GENERATIVE_AI_API_KEY` for live replies to transcribed speech.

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

