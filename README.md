# YesTonite Evening Geo-Query & Anti-Abuse Guardrail Workbench

Internal backend engineering and trust-safety console built in TypeScript and Node.js. Models evening city traffic spikes with parameterized PostGIS bounding-box queries, sliding-window first-message burst rate limiting (keeping replies unlimited), and a moderation triage queue with append-only audit logging.

- **Live Demo:** https://yestonite-guardrail-workbench.vercel.app

## Local Development

```bash
npm install
npm run typecheck
npm test
npm run dev
```
