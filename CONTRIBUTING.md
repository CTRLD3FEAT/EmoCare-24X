# Contributing to 24X

**Access:** you're a collaborator on your own GitHub account (no shared creds). Clone:

```bash
git clone git@github.com:CTRLD3FEAT/24X.git && cd 24X
npm install
cp .env.example .env.local   # then put your Gemini key in .env.local
npm run dev                  # http://localhost:3000
```

> 🚫 **Never commit `.env.local`** — it's git-ignored. Only `.env.example` is tracked.

**Workflow** (`master` is protected — always via PR):
```bash
git checkout master && git pull origin master
git checkout -b yourname/task      # e.g. sara/tts-fix
git commit -am "Short imperative message"
git push origin yourname/task      # then open a PR on GitHub → get 1 review → merge
```

**Rules of thumb:** branch per task · one logical commit at a time · no secrets in diffs ·
keep `/voice` working in Firefox (use Hold-to-Talk / text, not Chrome-only mic).
