# IB-FIRE – Interactive Client Preview (v0.1)

A fully interactive, browser-only demonstration of the proposed **Komercijalni CRM** for INTERNACIONAL
(project codename **IB-FIRE**). It lets the client explore the customer-visit reporting workflow,
management dashboards and supporting modules before production development starts.

> **Demo only.** All customers, employees, contacts and values are fictional. There is no login,
> no backend, no external API, and no data leaves the browser. Changes are stored in LocalStorage.

## Quick start

```powershell
npm install
npm run dev          # http://localhost:5173
```

Production build and local preview:

```powershell
npm run build
npm run preview      # http://localhost:4173
```

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Strict TypeScript check + production build into `dist/` |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit/component tests (`tests/unit`) |
| `npm run test:e2e` | Playwright workflows + responsive checks (`tests/e2e`, uses installed Microsoft Edge) |
| `npm run test:qa` | Pre-deployment QA: 20 viewports × Edge/Chrome + mobile/tablet workflows (`tests/qa`); evidence in `qa/` (git-ignored) |

## Stack

React 19 · Vite 8 · TypeScript (strict) · Tailwind CSS 4 · shadcn/ui-style components on Radix primitives ·
Lucide icons · Recharts · React Router · React Hook Form + Zod · pdfmake (client-side PDF) · LocalStorage.

## Structure

```
src/
  features/report/   schema.ts (all 39 questions + D1–D3), options.ts, validation.ts, submit.ts, autofill.ts
  data/              seed.ts (deterministic fictional dataset), content.ts (answer content)
  lib/               store.ts (versioned LocalStorage overlay), analytics.ts, format.ts, pdf.ts, branding.ts
  components/        ui/, layout/, forms/, charts/, ReportView, FeedbackDialog, common
  pages/             one file per screen
docs/                source mapping, scope, review guide, limitations, implementation report
public/branding/     official Firestop Internacional logo (see docs/BRANDING.md)
references/          ORIGINAL CLIENT DOCUMENTS – git-ignored, never bundled or deployed
```

## Documentation

- [docs/SOURCE_FIELD_MAPPING.md](docs/SOURCE_FIELD_MAPPING.md) – every source question, options, differences, provisional decisions
- [docs/DEMO_SCOPE.md](docs/DEMO_SCOPE.md)
- [docs/CLIENT_REVIEW_GUIDE.md](docs/CLIENT_REVIEW_GUIDE.md) – 5-minute walkthrough (Serbian)
- [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md)
- [docs/IMPLEMENTATION_REPORT.md](docs/IMPLEMENTATION_REPORT.md)
- [docs/FINAL_QA_REPORT.md](docs/FINAL_QA_REPORT.md) – branding and pre-deployment quality gate
- [docs/BRANDING.md](docs/BRANDING.md)

## Deployment

`vercel.json` configures a Vite SPA with route fallback and `X-Robots-Tag: noindex, nofollow`.
Deployment requires explicit Project Owner approval. A public Vercel URL is reachable by anyone who has
the link — `noindex` is not access control.
