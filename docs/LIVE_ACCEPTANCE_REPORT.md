# Live Deployment Acceptance Report – IB-FIRE Interactive Client Preview v0.1

**URL:** https://ib-fire-demo.vercel.app/ · **Date:** 2026-12-16, about 09:50–11:10 CET · **Tested from:** Windows 11
Pro N desktop.

Feature freeze applied: no application code was changed. Only test infrastructure was extended so that the
existing suites can target a deployed URL with `BASE_URL`. Nothing was pushed or deployed. All test input was
fictional demo data, stored only in the test browsers' LocalStorage (the app has no backend).

## 1. Deployment verification
| Check | Result |
|---|---|
| HTTPS | `200 OK` over HTTPS. `http://` returns `308` to `https://`. HSTS `max-age=63072000; includeSubDomains; preload`. |
| Deployed build = committed code | Live `index.html` references `index-arWLZcI9.js` / `index-Dk0aXHXE.css`, identical to a local build of `6e615a1`. `main` = `origin/main`. |
| Production assets | JS 1,244,529 B (373,449 B compressed transfer), CSS 40,669 B (8,653 B). Fonts self-hosted. All 200. |
| Official logo | `/branding/firestop-logotip.png` is `200 image/png`, 6,584 B (byte size of the original). In the browser: natural width 439 and aspect ratio preserved at all tested sizes. |
| Console errors / failed requests | None. Every Playwright QA test fails on any console error, uncaught exception or request outside `https://ib-fire-demo.vercel.app`; none occurred (Lighthouse `errors-in-console` also passed). |
| Security headers | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, HSTS. No Content-Security-Policy or Permissions-Policy (see §6). |
| Noindex | `X-Robots-Tag: noindex, nofollow, noarchive` header, `<meta name="robots" content="noindex, nofollow, noarchive">`, `robots.txt` `Disallow: /`. Lighthouse SEO "is-crawlable" fails, which is expected and intended. |
| Nested routes, direct load and refresh | `/izvestaji/IZV-00001`, `/kupci/CUS-001`, `/izvestaji/IZV-00001/stampa`, `/novi-izvestaj` and unknown paths return the SPA shell (200). In the browser they render the correct screens on direct navigation and after reload (e2e + QA suites + Firefox). |
| Internal docs / reference documents | `/docs/*`, `/references/*` (including the original DOCX file name), `/README.md`, `/CLAUDE.md`, `/package.json`, `/.env`, `/.git/config`, `/src/main.tsx`, `/qa/screenshots/`, `/vercel.json` and `/branding/README.md` all return only the 767-byte `index.html` shell. No file content is exposed. Source maps (`*.js.map`) return 403. |
| Fresh browser profile | Every Playwright test runs in a new, empty browser context. Firefox 162 was also loaded with 15 brand-new profiles. The app is reachable without any login or prompt. |

## 2. Live functional regression (actual results)
| Suite | Browser | Result |
|---|---|---|
| Existing e2e `tests/e2e/workflows.spec.ts` | Edge | **10 / 10 passed** |
| QA viewport matrix + mobile/tablet workflows + acceptance | Edge + Chrome | **34 / 34 passed** (1 failure on the first run was a test race, see §8; it passed after the test fix) |
| Load / PDF metrics | Edge + Chrome | 8 / 8 runs passed (2 rounds × 2 browsers × 2 profiles) |

The existing e2e suite covers:
- Administrator and employee views.
- Customer search by code with autofill.
- Demo fill.
- Conditional Q17 (Ne/Da) and D1.
- Review.
- Double-click submit producing exactly one report.
- Success screen and PDF download (`%PDF`).
- Persistence after reload.
- Dashboard visit counter +1, report findable in "Svi izveštaji" and the audit log.
- Overdue obligation completion.
- Employee customer request approved by the administrator.
- Demo reset.
- Feedback save and JSON export.
- Every navigation item in both roles.

The QA workflows cover, on phone 390×844 and tablet 820×1180, in both browsers:
- Navigation drawer.
- Customer search by name, code and city (diacritics-insensitive).
- New customer request from the report form.
- Required-field validation (Serbian messages).
- Q17 Da / Još nije utvrđeno / Ne.
- D1, D2, D3 and the no-subsection case.
- Numeric field filtering.
- Long text.
- Sticky controls.
- Draft preserved across refresh and navigation.
- Portrait ↔ landscape rotation.
- Keyboard approximation.
- Double-tap submit producing one report.
- PDF with embedded logo.
- Follow-up created from Q35 and completed.
- Report correction with reason and revision history.
- Admin dashboard and analytics.

The new acceptance test (`tests/qa/live-acceptance.spec.ts`) covers, at 1440×900 in both browsers:
- A report with Q17 = Da creates exactly one new opportunity (KPI +1).
- A second report for the same customer, linked to that opportunity, does not create a duplicate (KPI still +1,
  visits +2).
- The opportunity detail shows both reports.
- Analytics loads with the new data.

PDF from the live site (`qa/live/screenshots/chrome/phone-390x844-IZV-00181.pdf`): valid, 3 pages, the 439 × 133
logo image is embedded, and the extracted text contains č ć š ž đ Č Š Ž.

## 3. Browser and viewport coverage
| Engine | Coverage on the live URL |
|---|---|
| Chromium – Microsoft Edge (installed) | Full scripted coverage (e2e, matrix, workflows, acceptance, metrics) |
| Chromium – Google Chrome (installed) | Matrix, workflows, acceptance, metrics, Lighthouse |
| Gecko – Firefox 162 (installed) | Rendering only (headless screenshots, fresh profiles): dashboard, report form, analytics, report detail, print view at 390×844, 820×1180, 1440×900. No scripted interaction. |
| WebKit / Safari | **Not tested.** Playwright's WebKit build is blocked by Windows Smart App Control on the test machine, and this was not bypassed. |

Prioritized viewports, all passing in Edge and Chrome, with phone/tablet sizes using touch and mobile emulation:
- **Phone portrait:** 360×800, 390×844, 430×932.
- **Phone landscape:** 844×390.
- **Tablet portrait:** 768×1024, 820×1180.
- **Tablet landscape:** 1024×768, 1180×820.
- **Desktop:** 1440×900, 1920×1080.

On each viewport the suite checks:
- **Admin pages:** 12, including nested routes loaded directly, plus the admin report form.
- **Employee pages:** 6, plus the full report wizard (A–G and review).
- **Logo:** present, loaded and not distorted.
- **Layout:** no horizontal page scroll and no element sticking out of the viewport.
- **Touch targets** (touch sizes): every control at least 24 × 24 px (WCAG 2.2 SC 2.5.8).
- **Navigation drawer:** works below 1024 px.

The existing e2e suite additionally checked 1920, 1440, 1024, 768, 390 and 360 px in Edge.

## 4. Performance measurements
### 4.1 Lighthouse 12.8.2 (Chrome, headless, simulated throttling, one run each)
| | Mobile (Moto G Power profile, 150 ms RTT, ~1.6 Mbps, 4× CPU) | Desktop (40 ms RTT, 10 Mbps, 1× CPU) |
|---|---|---|
| Performance score | **83** | **99** |
| First Contentful Paint | 3.5 s | 0.7 s |
| Largest Contentful Paint | 3.6 s | 0.7 s |
| Total Blocking Time | 0 ms | 0 ms |
| Cumulative Layout Shift | 0.002 | 0 |
| Speed Index | 3.5 s | 0.9 s |
| Time to Interactive | 3.6 s | 0.7 s |
| Server response (root document) | 70 ms | 80 ms |
| Total transfer | 515 KiB | 515 KiB |
| Unused JavaScript (estimated) | 197 KiB | 188 KiB |
| Accessibility / Best practices / SEO | 96 / 100 / 66 | 96 / 100 / 66 |

The SEO score of 66 is caused only by the intentional `noindex`. Accessibility is 96 because of colour contrast
(defect L1).

### 4.2 Measured in real browsers (Playwright, cache disabled, 2 rounds; ranges show both rounds)
| Profile | Browser | Dashboard visible | TTFB | DOMContentLoaded | LCP | CLS | Long tasks / longest | Blocking time (sum >50 ms) | PDF 1st (cold) | PDF 2nd (warm) |
|---|---|---|---|---|---|---|---|---|---|---|
| Desktop 1440×900, no throttling | Edge | 1.54–1.79 s | 0.97–1.00 s | 1.21–1.24 s | 1.64 s | 0.0004 | 2 / 202–221 ms | 168–200 ms | 0.40–0.42 s | 0.27–0.33 s |
| Desktop 1440×900, no throttling | Chrome | 1.47–1.80 s | 0.98–1.30 s | 1.21–1.53 s | 1.58–1.90 s | 0.0004 | 2 / 188–201 ms | 147–171 ms | 0.43–0.46 s | 0.18–0.22 s |
| Phone 390×844, slow 4G (1.6 Mbps / 750 kbps, 150 ms) + 4× CPU | Edge | 4.69–4.96 s | 0.84–1.06 s | 3.32–3.56 s | 4.32–4.61 s | 0.001 | 2 / 954–991 ms | 1.22–1.27 s | 5.40 s | 0.80–0.84 s |
| Phone 390×844, slow 4G + 4× CPU | Chrome | 5.07–5.12 s | 0.94–1.16 s | 3.38–3.64 s | 4.76–4.78 s | 0.001 | 2 / 1.07–1.35 s | 1.34–1.63 s | 5.39–5.40 s | 0.76–0.77 s |

Transfer on first load (all runs): JS 373,749 B, CSS 8,953 B, fonts 134,132 B, images 7,432 B, total 525,333 B.
The first PDF additionally lazy-loads the PDF engine and fonts, which explains the ~5.4 s on slow 4G; later PDFs
take under 1 s.

Notes:
- TTFB includes DNS and TLS from this machine to Vercel `fra1` with the cache disabled.
- The Playwright mobile profile uses real CPU throttling on this desktop, while Lighthouse uses simulated
  throttling. That explains the different blocking-time results (Lighthouse 0 ms vs about 1.2–1.6 s measured).
- Both measurements are emulations; a mid-range real phone may differ.

## 5. Visual evidence (local only, git-ignored; 177 files, about 30 MB)
| Path | Contents |
|---|---|
| `qa/live/screenshots/edge/` | 360×800, 390×844, 844×390, 820×1180, 1024×768, 1440×900, 1920×1080, each with: admin dashboard, analytics, mobile navigation (under 1024 px), employee dashboard, customer selection, report form (A), customer-specific questions (D), final review, completed report. Also phone/tablet workflow shots (validation, city search, section D, landscape, review, success), acceptance shots (opportunity created, opportunity detail, analytics) and downloaded PDFs. |
| `qa/live/screenshots/chrome/` | Same workflow and acceptance shots in Chrome, plus PDFs |
| `qa/live/screenshots/firefox/` | Gecko renders (fresh profiles) at 390×844, 820×1180, 1440×900 |
| `qa/live/e2e/` | Screenshots and PDF from the existing e2e suite run against the live URL |
| `qa/live/lighthouse/` | `lh-mobile.report.html/json`, `lh-desktop.report.html/json` |
| `qa/live/run1/`, `qa/live/run2/` | Raw metrics JSON per browser and profile |

## 6. Security and privacy findings
- **No exposure:** no reference document, internal doc, source file, env file or Git metadata is reachable
  (§1). No source maps are served.
- **No backend and no external calls:** nothing is sent anywhere, because data lives only in the visitor's
  LocalStorage.
- **Demo labeling:** all data is fictional and clearly labeled DEMO on every screen, in the PDF and in the print
  view.
- **Public access (expected, decision for the Project Owner):** the deployment is publicly reachable without
  authentication, and Vercel Deployment Protection is not active. `noindex` and `robots.txt` only discourage
  search engines; anyone with the link can open the demo, including the source-derived form wording and the
  official logo.
- **Informational hardening (no action required for a demo):**
  - No `Content-Security-Policy` / `Permissions-Policy` headers.
  - `Access-Control-Allow-Origin: *` (Vercel static default; there is no sensitive data to read).
  - Hashed assets are served with `max-age=0, must-revalidate` rather than long-term `immutable` caching. This
    affects repeat-visit performance only.

## 7. Remaining limitations
- No physical-device and no Safari/WebKit testing.
- The keyboard was approximated by reducing the viewport height.
- Firefox was checked for rendering only, without interaction.
- Prototype limitations as documented in `docs/KNOWN_LIMITATIONS.md`:
  - No authentication; the role switcher is not access control.
  - Browser-local data.
  - The audit log is not a real audit trail.
  - Attachment metadata only.
  - No e-mail.
  - Native date pickers follow the OS locale.
- Lighthouse results come from single runs; scores can vary by a few points between runs.

## 8. Discovered defects by severity
| ID | Severity | Finding | Status |
|---|---|---|---|
| — | Critical / High | None | — |
| M1 | Medium (performance, slow networks) | First load on slow 4G with 4× CPU: LCP about 3.6 s (Lighthouse) to 4.3–4.8 s (measured). The first PDF takes about 5.4 s because the PDF engine and fonts (~1.7 MB) are lazy-loaded. The main bundle carries about 190 KiB of JavaScript not needed for the first screen. | Documented. Not fixed during the freeze. Recommended later: route-level code splitting and `immutable` caching for hashed assets. Acceptable for a client demo. |
| L1 | Low (accessibility) | Colour contrast 2.5–2.6:1 (WCAG AA needs 4.5:1) on secondary text: the percentage column of the "Potencijal posećenih kupaca" donut legend (`text-slate-400`) and the footer hint "Kartice i stavke su klikabilne…". | Documented, not fixed (feature freeze; cosmetic). One-line style change each (slate-400 → slate-500) if desired. |
| L2 | Low (hardening) | No CSP / Permissions-Policy; non-immutable caching of hashed assets (§6). | Documented. This is a production-infrastructure change, so it is not made here. |
| T1 | Test-only (not an app defect) | The new acceptance test read the debounced draft before the autosave had run, so it never saw Q17 = „Da“ in Edge. | Fixed in the test; passes in both browsers. |

No functional defect was found in the approved demo workflow on the live deployment.

## 9. Physical-device testing requirements (before or at the client review)
Browser emulation is **not** equivalent to physical devices. Recommended manual checks, about 10 minutes per
device, following `docs/CLIENT_REVIEW_GUIDE.md`:
1. **iPhone, Safari (iOS 17+), portrait and landscape.** Checks:
   - Navigation drawer.
   - Customer search with the on-screen keyboard open.
   - Date/time pickers (Q1, Q35).
   - Sticky "Prethodno / Sledeće" bar while the keyboard is open.
   - Draft after switching apps.
   - PDF download/open.
2. **Android phone, Chrome.** The same flow, plus the PDF download notification.
3. **iPad (Safari) or Android tablet,** portrait and landscape.
4. Optional: one desktop Safari check on macOS.

## 10. Final recommendation
**APPROVED FOR CLIENT REVIEW.**

The deployed build matches the committed code. All automated functional, responsive and acceptance tests pass on
the live URL in Edge and Chrome. No internal or reference documents are exposed, no console errors or external
requests occur, and layout shift is negligible. The remaining findings are one medium performance observation on
slow mobile networks and low-severity contrast and hardening items; none blocks the demo.

Conditions:
- **Confirm access.** The Project Owner accepts that the URL is publicly accessible, or enables Vercel
  Deployment Protection.
- **Spot-check devices.** Do a short check on a real iPhone (Safari) and Android phone before or during the
  review.

## Test infrastructure changes (no application changes)
- `playwright.config.ts`, `playwright.qa.config.ts`: `BASE_URL` selects the target, and no local server is
  started when it is set. `QA_OUT` sets the results folder.
- `tests/qa/fixtures.ts`: the external-request guard follows `BASE_URL`. `QA_SHOTS` sets the screenshot folder
  and `QA_VIEWPORTS` selects a viewport subset.
- `tests/e2e/workflows.spec.ts`: `E2E_SHOTS` sets the screenshot folder.
- New `tests/qa/live-acceptance.spec.ts`: opportunity create/link without duplicates, KPI and analytics updates,
  load and PDF timing metrics.

Reproduce from the project folder (PowerShell):
```powershell
$env:BASE_URL='https://ib-fire-demo.vercel.app'; $env:QA_OUT='qa/live'; $env:QA_SHOTS='qa/live/screenshots'; npm run test:qa
```
