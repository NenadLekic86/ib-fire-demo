# Demo Scope – IB-FIRE Interactive Client Preview v0.1

## Purpose
Let INTERNACIONAL experience the proposed commercial reporting workflow and management overview, and give
informed feedback **before** production development. The prototype validates content, workflow and layout –
not infrastructure.

## In scope (implemented)

| Area | What the client can do |
|---|---|
| Demo mode | Opens directly on the dashboard; "DEMO VERZIJA – demonstracioni podaci" indicator; role switcher (Prikaz komercijaliste / Prikaz administratora); employee selector. |
| Reporting wizard | All 39 original questions + D1 (6), D2 (5), D3 (5); conditional rules; validation; draft autosave; review step; "Popuni demo podacima"; new-customer request; attachment metadata. |
| Submission | Report ID, timestamp, employee; opportunity create/link (no duplicates); follow-up from Q35; audit event; duplicate-submit guard; success screen with view / PDF / new / dashboard. |
| Reports | Own vs all reports, search, filters, sorting, pagination, CSV export, detail view (A–G), print view, PDF download, correction workflow with preserved previous values. |
| Customers | Directory, search by name/code/city, detail page (contacts, visits, opportunities, obligations, potential history, documents), new customer request, admin approval/rejection. |
| Opportunities | Table + Kanban, filters, detail, internal status separate from original project stage, per-currency totals. |
| Obligations | Overdue / today / upcoming / completed, completion with note, reopen. |
| Employees (admin) | List, detail, simulated activation/deactivation, simulated password reset (no e-mail). |
| Analytics (admin) | Filters (period, employee, customer, type, potential, opportunity status), 15+ calculated views, CSV export. |
| Documents (admin) | Generated report PDFs (on demand) and fictional attachment records, search/filters. |
| Audit log (admin) | 150 seeded + locally generated events, filters, CSV export. |
| Settings (admin) | App info, demo info, logo placeholder preview, default currency, reset demo data (with confirmation). |
| Feedback | "Predlozi i komentari": stored locally, exported as JSON/TXT; not sent anywhere. |
| Responsive | Desktop, tablet and phone layouts; mobile navigation drawer; sticky wizard controls. |

## Out of scope (by design)
Backend, database, real authentication/authorization, Google Apps Script/Sheets/Drive, Firebase,
e-mail delivery, file upload/storage, external APIs, AI features, geolocation/GPS, employee monitoring,
multi-user synchronisation, production audit trail, paid services.

## Data
Deterministic fictional dataset: 40 customers, 10 commercial employees + 1 administrator, 180 reports,
25 opportunities, 40 obligations, 20 attachment records, 150 audit events. Dates are relative to today.
