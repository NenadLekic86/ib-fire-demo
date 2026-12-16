# Known Limitations – v0.1

## By design (prototype)
- **No authentication or authorization.** The role switcher is a demonstration aid, not access control.
  Anyone with the URL can switch to the administrator view.
- **Browser-local data.** Changes live in LocalStorage (`ib-fire-demo:v1`) of one browser profile; they are not
  shared between devices or users and disappear if site data is cleared.
- **Audit log is not a real audit trail.** It is editable/erasable browser data and is reset with the demo data.
- **Attachments are metadata only.** No files are uploaded, stored or downloadable.
- **No e-mail.** Password reset and notifications are simulated and recorded only as audit events.
- **No currency conversion.** EUR and RSD are always shown and summed separately.
- **Feedback is not transmitted.** It must be exported (JSON/TXT) and sent manually.

## Behavioural notes
- The seed dataset is regenerated relative to the current date on each load; only demo changes are persisted.
  Seeded report contents for older visits are therefore stable, while "today/this week" stays current.
- Obligations are seeded only for the most recent ~40 reports (latest visit per customer, plus recent ones);
  older seeded reports show no linked obligation. Every newly submitted report creates one.
- Seeded opportunity values and texts are illustrative and fictional; competitor names are invented.
- Opportunities are created only for Q17 = „Da“ (decision P9); „Još nije utvrđeno“ stores known data in the
  report only.
- Native date pickers follow the browser/OS locale (e.g. `mm/dd/yyyy` on an English Windows), while all dates
  rendered by the application use the Serbian format `dd.MM.yyyy.` and 24-hour time.
- Employees see only their own reports; customer and opportunity screens in the employee view are scoped to
  their assignments, but the customer search in the report form lists all active customers (needed to report
  on any customer).
- Correction does not allow changing the customer or the reporting employee; it does not retro-update
  previously created opportunities/obligations.
- PDF generation uses pdfmake with embedded Roboto (~1.7 MB, lazy-loaded on first PDF download). The browser
  print view is an alternative ("Sačuvaj kao PDF").
- The main JS bundle is ~1.2 MB (≈370 kB gzip) because Recharts and all pages are bundled together; acceptable
  for a demo, would be code-split in production.

## Device and browser coverage (pre-deployment QA)
- Tested with browser emulation (Chromium: Microsoft Edge and Google Chrome with touch + mobile emulation) and a
  headless Firefox rendering pass. **No physical Android or iOS device and no Safari/WebKit engine were tested** –
  Playwright's WebKit/Firefox builds are blocked on the test machine by Windows Smart App Control.
  Real-device checks (iPhone Safari, Android Chrome, iPad) are recommended before the client review.
- The virtual keyboard was approximated by reducing the viewport height; real on-screen keyboards may behave
  differently (especially iOS Safari with sticky elements).
- The obligation tab row („Istekao rok / Danas / Predstojeće / Završene“) scrolls horizontally on narrow phones;
  the last tab is reachable by swiping.
- In PDF reports, very long unbroken strings (e.g. pasted URLs) are wrapped every 30 characters with invisible
  break marks; copying such text from the PDF may include those marks.

## Pending client confirmation
See *Provisional business decisions* (P1–P12) in `docs/SOURCE_FIELD_MAPPING.md`.
