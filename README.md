# POS Frontend (Angular)
Angular 20 · standalone components · signals · typed reactive forms · functional interceptors · PrimeNG 20 (Aura theme) · Vitest unit tests · Playwright e2e.
Talks only to the gateway (`/api/*` -> http://localhost:8080 via `proxy.conf.json`).

Quick start: `npm install` then `npm start` -> http://localhost:4200
Full Visual Studio / VS Code instructions: see `VISUAL_STUDIO_SETUP.md`.

## Included
Login (password + PIN), role-aware shell, cashier till (cart, coupons, hold/resume, split pay, void, receipt),
shift (open, cash in/out, X-read, close + variance), sales history and refunds.

## Back-office areas (generic, config-driven)
Catalog, categories, tax rates, promotions, stock (+receive/adjust/transfer), movements, counts, suppliers, purchase orders,
customers (+loyalty/credit), payments, reports (+CSV), stores, terminals, settings, users, roles, audit, notifications, companies.
Defined in `src/app/features/resource/resources.ts`; rendered by one paged table with a JSON editor for create/edit/actions.
Columns come from the API response, so no field names are guessed. Actions marked with a hint use a body shape the brief
did not give; check `http/pos.http`. Replace any area with a typed form once its model is confirmed.
