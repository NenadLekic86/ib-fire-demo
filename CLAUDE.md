# CLAUDE.md – IB-FIRE Interactive Client Preview

## What this is
Browser-only client-validation prototype of a Serbian-language commercial CRM. Not production.
Production will later use Google Apps Script / Sheets / Drive / Firebase Auth – do NOT add those here.

## Hard rules
- `references/` holds the original confidential client documents. Never commit, copy into `public/`,
  bundle, upload, or quote them wholesale. It is git-ignored and denied by the Vite dev server.
- All data must stay fictional (`Demo …` companies, `@example.com` e-mails). No real people or companies.
- No backend, external APIs, auth, tracking, geolocation, analytics beacons or paid services.
- User-facing text: Serbian Latin with proper č ć š ž đ. Code, docs, commits: English.
- Report questions, options and instructions must match the Word source verbatim
  (`src/features/report/schema.ts`, `options.ts`). Document any change in `docs/SOURCE_FIELD_MAPPING.md`.
- Do not push to GitHub or deploy to Vercel without explicit Project Owner approval.

## Architecture
- `src/features/report/schema.ts` – schema-driven form (sections A–G, conditional `visible`/`required`).
- `src/features/report/validation.ts` / `submit.ts` – pure logic, unit-tested.
- `src/data/seed.ts` – deterministic seed (mulberry32, fixed SEED), dates relative to "now"; RNG call
  order must not depend on the date (keeps IDs stable day to day).
- `src/lib/store.ts` – persists only an overlay (new records + patches) under `ib-fire-demo:v1`;
  bump `STORAGE_VERSION` when the overlay shape changes.
- `src/lib/analytics.ts` – every dashboard number is computed here; EUR and RSD are never summed together;
  opportunities are de-duplicated by id.

## Commands
`npm run dev` · `npm run build` · `npm run lint` · `npm test` · `npm run test:e2e` (Edge channel).
Run unit tests with `TZ=Europe/Belgrade` for deterministic local-date behaviour.
