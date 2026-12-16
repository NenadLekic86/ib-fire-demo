# Final QA Report – Branding & Pre-Deployment Quality Gate

Date: 2026-12-16 · Baseline: `78e0eb8` · Scope: feature freeze. Only branding, confirmed defects and tests
changed. Provisional decisions P1–P12 are unchanged. Nothing was pushed or deployed.

## 1. Branding implementation
- The official logo `firestop-logotip.png` (PNG, 439 × 133 px, RGBA with transparency) was verified and copied
  unmodified (byte-identical) to `public/branding/`.
- It is integrated through the existing `Logo` component and `src/lib/branding.ts` (`horizontalLogoSrc`,
  intrinsic size, alt text "Firestop Internacional"). Sizing is height-driven with `w-auto` / `object-contain`,
  so the logo is never stretched, cropped or recolored.
- **Sidebar (dark navy):** the logo sits on a clean white rounded plate, because the dark lettering is unreadable
  on navy. The sidebar header grew from 64 to 72 px.
- **Mobile and tablet header (white) and the navigation drawer:** the logo is shown directly. There is no
  separate square mark, so the compact slot shows the full logo at a smaller height.
- **Print view:** the logo appears above the existing navy title band.
- **PDF:** the logo is embedded (read from the app's own origin and converted to a data URL) above the existing
  navy band. The PDF is still generated without it if loading fails.
- **Settings → Brending:** previews the logo on both dark and light backgrounds.
- The text placeholder remains only as a fallback when no logo is configured.

## 2. Viewport and browser coverage (actual)
| Engine | How | Coverage |
|---|---|---|
| Chromium – Microsoft Edge (installed) | Playwright, `isMobile` + `hasTouch` for phone/tablet sizes | All 20 viewports + mobile/tablet workflows + existing e2e |
| Chromium – Google Chrome (installed) | same | All 20 viewports + mobile/tablet workflows |
| Gecko – Mozilla Firefox 162 (installed) | headless screenshots of the production preview (no scripted interaction) | 390×844, 360×800, 820×1180, 1440×900: dashboard, report form (admin view), customers, customer detail, reports, obligations, opportunities, analytics, report detail, print view; PDF rendered in Firefox's PDF viewer |
| WebKit (Safari engine) | **not tested** | Playwright's WebKit and Firefox builds were downloaded but are blocked by Windows Smart App Control on this machine. This was not bypassed. |

Viewports covered (Edge + Chrome):
- **Mobile portrait:** 320×568, 360×800, 375×812, 390×844, 393×852, 414×896, 430×932.
- **Mobile landscape:** 844×390, 932×430.
- **Tablet portrait:** 768×1024, 800×1280, 820×1180, 834×1194.
- **Tablet landscape:** 1024×768, 1180×820, 1280×800, 1194×834.
- **Desktop:** 1366×768, 1440×900, 1920×1080.

On each viewport the suite checks:
- **Admin pages:** 12 (including nested detail routes, opened by direct navigation), plus the admin report form.
- **Employee pages:** 6.
- **Report wizard:** every section A–G and the review step.
- **Logo:** visible, loaded (natural width 439) and aspect ratio preserved within 0.05.
- **Layout:** no horizontal page scroll, and no element outside the viewport unless it is inside its own scroll
  container.
- **Touch targets** (phone/tablet sizes): every control in `<main>` is at least 24 × 24 CSS px (WCAG 2.2 SC
  2.5.8); inline text links are exempt.
- **Guards:** no console errors, no uncaught exceptions, and no request outside `http://localhost:4173`.

**Physical devices:** none. Browser emulation is **not** equivalent to physical Android/iOS testing; differences
in iOS Safari (WebKit, virtual keyboard, sticky positioning, date pickers) are not covered.

## 3. Critical mobile workflows (390×844 phone, 820×1180 tablet; Edge + Chrome)
Verified by `tests/qa/mobile-workflows.spec.ts`:
- Navigation drawer: open, navigate, auto-close, Escape.
- Customer search by name, by code (case-insensitive) and by city (diacritics-insensitive, "nis" finds Niš).
- Customer selection with auto-fill.
- New customer request from inside the report.
- Required-field validation blocking the step, with Serbian messages.
- Q17 Da / Još nije utvrđeno / Ne show/hide behavior.
- Section D for D1, D2, D3 and a type without a subsection.
- Numeric fields accept only digits and separators.
- Long text (about 1,100 characters plus a 160-character unbroken token): no layout break in the form, review or
  detail views.
- Sticky step controls stay in view while scrolling.
- Draft preserved across refresh and across navigating away and back.
- Portrait ↔ landscape rotation keeps values and layout.
- Virtual keyboard (approximation): with the viewport at 55% height, the focused field is not covered by the
  sticky controls.
- Review, then submit by double tap: exactly one report is created.
- Success screen, PDF download (valid `%PDF`, logo image embedded), report detail.
- Follow-up created from Q35 and completed on the device.
- Report correction with reason and revision history.
- Admin dashboard and analytics on the device.

## 4. Automated test results (final build)
| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass (0 problems) |
| `npm test` (`TZ=Europe/Belgrade`) | **60 / 60 passed** (5 files; 6 new regression tests) |
| `npm run test:e2e` (Edge) | **10 / 10 passed** |
| `npm run test:qa` (Edge + Chrome, against `vite preview` of the production build) | **52 / 52 passed** (40 viewport-matrix runs + 12 workflow runs) |
| `npm run build` | Pass |
| `npm audit` | 0 vulnerabilities |

New regression unit tests (`tests/unit/regression.test.ts`):
- Demo changes still apply when the app is opened 3 days later (stable IDs).
- Every link between seeded records resolves on two different dates.
- A second report on a linked opportunity does not duplicate it.
- The PDF header embeds the logo, and the PDF still builds without it with Serbian characters intact.
- Long-token wrapping for PDFs.

The existing tests still cover: correction history, EUR/RSD separation, customer approval, demo reset,
LocalStorage persistence and recovery, and feedback export (JSON).

## 5. Defects discovered and fixed
| # | Defect | Where | Fix |
|---|---|---|---|
| 1 | Customer search list ran off-screen in phone landscape (844×390, 932×430), so customers could not be selected | Report form, Q3 | Popover limited to the available height with an internal scrolling list. On short screens the field scrolls to the top before opening, so about 3 results are visible. |
| 2 | Admin "Izveštaj podnosi komercijalista…" notice squeezed into a ~1-word column and its label overlapped the text on phones (found in the Firefox pass) | Novi izveštaj, admin view, under 640 px | Notice text gets a 16rem basis and wraps; the selector takes the full width below it. The admin report form is now in the matrix. |
| 3 | Touch targets below 24 px: period chips (23 px), "Danas / 7 dana / 30 dana", "Poništi filtere", filter checkboxes, card-header links ("Sve", "Svi", "Svi izveštaji" 16 px), back links, links on customer detail | Dashboard, reports, customers, customer detail, all page headers | Minimum 28 px hit area (32 px for checkbox labels, 16 px checkboxes), same visual style |
| 4 | On phones the demo role/employee switcher was inside the sticky header, so about 110 px stayed pinned (about 27% of a landscape phone screen) | App shell under 1280 px | The switcher row now scrolls with the page; only the 56 px bar stays sticky |
| 5 | PDF: very long unbroken text (pasted URL) pushed the answer column past the page edge, clipping text | PDF export (existed before this gate) | Zero-width break opportunities every 30 characters inside tokens longer than 30 characters |
| 6 | PDF navy title band lost its fill after the logo was added (white with border) | PDF header (regression introduced and caught during this gate) | Fill set per cell; borderless layout |
| 7 | `public/branding/README.md` would have been deployed publicly at `/branding/README.md` | Build output | Moved to `docs/BRANDING.md` |

Test-only issues (not app defects) corrected along the way: ambiguous `option` selector (matched the employee
`<select>`) and a wrong step count in the workflow test.

## 6. Remaining prototype limitations
See `docs/KNOWN_LIMITATIONS.md`, now updated with: no physical-device or WebKit testing, the keyboard
approximation, obligation tabs that scroll horizontally on narrow phones, and invisible break marks in PDF
long-text wrapping. These are documented prototype limitations, not defects that block the demo:
- No authentication.
- Browser-local data.
- The audit log is not tamper-proof.
- Attachments are metadata only.
- No e-mail.
- Native date pickers follow the OS locale.

## 7. Privacy and publication review
- **Reference documents:** the DOCX and XLSX are not tracked. No path or blob with
  `.docx/.xlsx/.xls/.doc/.pdf/.zip` or `references/` exists anywhere in Git history (3 commits checked with
  `git log --all` and `git rev-list --all --objects`).
- **Build output (`dist/`):** contains only app assets, self-hosted fonts, `favicon.svg`, `index.html`,
  `robots.txt` and `branding/firestop-logotip.png`. There are no reference documents, no source file names, no
  QA screenshots and no docs.
- **Data:** all people and companies are fictional. "Demo …" company names, invented surnames and
  `@example.com` e-mails; no non-example e-mail addresses in tracked files or the bundle.
- **Secrets:** no credentials, tokens or keys in tracked files. `.env*` is ignored.
- **Local files:** QA evidence (`qa/`), `test-results/`, `dist/` and `node_modules/` are git-ignored. `qa/` is
  outside `public/`, so it is never deployed.
- **Demo labeling:** the "DEMO VERZIJA – demonstracioni podaci" badge and strip appear on every screen, the
  PDF and print view are marked "DEMO – izmišljeni podaci", and the footer says "demonstracioni dokument".
- **Requires Project Owner publication approval:**
  - The app bundle contains the **source-derived questions, options and instructions** from the client's Word
    form (verbatim by design).
  - `docs/SOURCE_FIELD_MAPPING.md` (tracked, not deployed) documents the client's source documents in detail,
    including the Excel/Word differences, and should be treated as internal.
- **Branding:** the official Firestop Internacional logo is now public in any deployment, which needs the
  client's consent.
- `noindex` / `robots.txt` / `X-Robots-Tag` are **not access control**. A public URL is reachable by anyone who
  has it; use Vercel Deployment Protection (or equivalent) if access must be restricted.

## 8. Production build verification (local `vite preview`)
- **Assets and logo:** load without 404s or console errors; logo natural size checked on every viewport.
- **SPA navigation:** passes.
- **Direct navigation to nested routes:** passes for `/izvestaji/IZV-00001`, `/kupci/CUS-001`, `/novi-izvestaj`
  and `/izvestaji/IZV-00001/stampa`.
- **Browser refresh on nested routes:** passes.
- **PDF generation:**
  - The PDF is created in the browser and is a valid 3-page file.
  - It contains Roboto glyphs for č ć š ž đ and an embedded 439 × 133 logo image.
  - It was visually checked in Firefox's PDF viewer.
- **LocalStorage persistence:** passes.
- **Network:** all 52 QA runs fail on any request outside the local origin, and none occurred. The app makes no
  external requests.
- **Vercel compatibility:**
  - `vercel.json` uses framework `vite`, build `npm run build` and output `dist`.
  - SPA rewrite `/(.*)` → `/index.html` (static files take precedence on Vercel, so assets and the logo are
    served directly).
  - Headers: `X-Robots-Tag: noindex, nofollow, noarchive`, `nosniff`, `no-referrer`, `X-Frame-Options: DENY`.
  - Not deployed, so headers were not verified on Vercel itself.
- **Bundle:** main JS about 1.2 MB (about 370 kB gzip); pdfmake and fonts are lazy-loaded on first PDF.
  `npm audit`: 0 known vulnerabilities; no dependency upgrades were made.

## 9. Screenshot locations (local only, git-ignored)
- `qa/screenshots/edge/` – viewport matrix at 360×800, 390×844, 844×390, 820×1180, 1024×768, 1440×900 and
  1920×1080. Screens: admin dashboard, analytics, mobile navigation, employee dashboard, customer search, report
  form, customer-specific questions (D), final review, completed report. Also the phone/tablet workflow shots
  (validation, city search, section D, landscape, review, success) and the generated PDFs.
- `qa/screenshots/chrome/` – the same workflow shots in Chrome, plus PDFs.
- `qa/screenshots/firefox/` – Gecko renders of key screens at 360/390/820/1440 px, the print view, and PDF page 1.

Regenerate with `npm run test:qa`. The Firefox shots were taken with the installed Firefox in headless
screenshot mode, using throwaway profiles.

## 10. Deployment readiness
**Technically ready** as a static Vite SPA:
- All checks are green.
- No known open defects in the approved demo workflow.

Before publishing, the Project Owner should:
1. Approve publication of the source-derived form content and the official logo.
2. Choose access protection and the hosting plan (Vercel Hobby is non-commercial; consider Pro with Deployment
   Protection).
3. Ideally run a short check on a real iPhone (Safari) and Android phone.

Not pushed, not deployed.

## 11. Files modified in this gate
**Added:**
- `public/branding/firestop-logotip.png`
- `playwright.qa.config.ts`
- `tests/qa/fixtures.ts`, `tests/qa/matrix.spec.ts`, `tests/qa/mobile-workflows.spec.ts`
- `tests/unit/regression.test.ts`
- `docs/FINAL_QA_REPORT.md`
- `docs/BRANDING.md` (moved from `public/branding/README.md`)

**Modified:**
- Branding and PDF: `src/lib/branding.ts`, `src/components/layout/Logo.tsx`, `src/lib/pdf.ts`,
  `src/pages/ReportPrintPage.tsx`, `src/pages/AdminPages.tsx`.
- App shell and report form: `src/components/layout/AppShell.tsx`, `src/components/forms/CustomerCombobox.tsx`,
  `src/pages/NewReportPage.tsx`.
- Touch targets: `src/components/ui/index.tsx`, `src/components/common.tsx`, `src/pages/DashboardPage.tsx`,
  `src/pages/ReportsPage.tsx`, `src/pages/CustomersPage.tsx`, `src/pages/CustomerDetailPage.tsx`.
- Config and docs: `package.json` (`test:qa` script), `tsconfig.node.json`, `.gitignore` (`/qa/`), `README.md`,
  `docs/KNOWN_LIMITATIONS.md`, `docs/IMPLEMENTATION_REPORT.md`.
