# FleetSim progress

## Current state, 13 December 2026

- Built the redesigned Next.js 16 App Router site in `site/` on branch `redesign/site`, with fog-over-warehouse-aisles scenery, Better Auth (email/password, optional OAuth, shared read-only guest demo), Drizzle + Postgres (with embedded PGlite fallback for local dev), a 36-run seeded library from the C++ FleetSim engine, Scenarios, Warehouse replay, Fleet metrics, Compare, a folder/star/trash library, and a domain AI copilot with citations and daily/IP caps.
- Passed the full site gate locally: `tsc --noEmit`, `eslint`, Vitest (19/19 with a 30-second timeout), `next build`, Playwright + axe WCAG 2.2 AA (10/10), Lighthouse on home (96/100/100/100), and 12 light/dark desktop/phone screenshots in `site/docs/screenshots/`.
- Run `./verify --fast` before each commit and `./verify --full` before a pull request.
- Measured engine results and known limits are in README.md.

## Next

- Owner review of the draft PR (`redesign/site`), hero copy, and screenshots, plus deployment secrets (`DATABASE_URL`, `BETTER_AUTH_SECRET`, optional `OPENAI_API_KEY`, OAuth, Resend, Turnstile).
