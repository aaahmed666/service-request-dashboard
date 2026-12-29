# Service Request Operations Dashboard

An admin dashboard for a service request platform. Operations staff follow requests, see where providers are, and cancel pending requests. Built for assessment FE-ASMT-001.

Everything runs on your machine: one Next.js app holds the interface, a mock API and an event simulator. There is no database, no paid service and no key to set up. All names, accounts and coordinates are invented.

## Run it

You need Node.js 22 or newer.

```bash
npm ci
npm run dev
```

Open http://localhost:3400 and sign in:

| Role | Email | Password | Can cancel |
|---|---|---|---|
| Operations Admin | `admin@example.com` | `admin-demo-2027` | Yes |
| Read-only Viewer | `viewer@example.com` | `viewer-demo-2027` | No |

To see live updates, open one browser as the admin and a private window as the viewer. A cancellation in the first appears in the second without a reload.

Settings are optional and listed in `.env.example`. With `SESSION_TTL_MINUTES=1` you can watch a session expire. `SIMULATE_REQUESTS=false` keeps request statuses still.

For the production build, use `npm run build` and `npm start`. Its session cookie is `Secure`, which Safari refuses on `http://localhost`. Use another browser, or set `COOKIE_SECURE=false`.

## Test it

```bash
npm test                          # unit, API and component tests (Vitest)
npx playwright install chromium   # once
npm run build && npm run e2e      # browser tests (Playwright), against the production build
npm run check                     # lint, types, tests, build and browser tests
```

| Required by the assessment | Where it is tested |
|---|---|
| Filtering, pagination, error recovery | `test/request-service.test.ts`, `test/requests-panel.test.tsx`, `e2e/dashboard.spec.ts` |
| Admin cancellation, and refusal of unauthorized or invalid ones | `test/request-service.test.ts`, `test/api.test.ts`, `e2e/dashboard.spec.ts` |
| Duplicate and outdated events | `test/live-updates.test.ts` |
| Sign in, view a request, cancel it | `test/screens.test.tsx`, `e2e/dashboard.spec.ts` |

The browser tests also cover a change missed while disconnected, session expiry, sign-out, a map that cannot load, a lost connection, broken API answers, strange addresses, an axe accessibility scan, and page width at 360, 768 and 1280 px.

## Architecture

```
Browser   component → hook → API client (src/lib/api.ts)
Server    route handler → service → repository → in-memory data
                               ↑
                           simulator
```

- `src/shared/contracts.ts` defines the API once, as Zod schemas. The server validates input with them, the client checks responses with them, and the TypeScript types come from them.
- Route handlers read the request, check the session and call one service. `src/server/http/route.ts` wraps them all, so no route can forget the session or CSRF check.
- Services hold the rules, for example "only a pending request can be cancelled". The simulator calls the same services, so the API and the events cannot disagree.
- Server data lives in TanStack Query only. Filters, sorting and page live in the URL, so a view can be reloaded or shared.
- The basic interface pieces are in `src/components/ui`. Fixed values are in `src/shared/constants.ts`, `src/lib/constants.ts` and `src/server/constants.ts`.
- TanStack Table holds the columns and sorting state. Filtering, sorting and paging happen in the API.

`AGENTS.md` lists the rules the code follows.

### API

All routes are under `/api`. Errors look like `{ "error": { "code", "message" } }`.

| Method and path | Purpose | Errors |
|---|---|---|
| `POST /auth/login` | Start a session | 400, 401, 403, 429 |
| `GET /auth/me` | Current user, role and CSRF token | 401 |
| `POST /auth/logout` | End the session | 401, 403 |
| `GET /requests` | List with `search`, `status`, `sort`, `order`, `page`, `pageSize`. Also returns the counts | 400, 401 |
| `GET /requests/export` | The filtered list as CSV | 400, 401 |
| `GET /requests/:id` | Details | 401, 404 |
| `POST /requests/:id/cancel` | Cancel a pending request | 401, 403, 404, 409 |
| `GET /providers` | Status and latest coordinates | 401 |
| `GET /events` | Live changes, as Server-Sent Events | 401 |

## Synchronization

I chose Server-Sent Events because data only flows from server to browser. It is plain HTTP, so the stream uses the same session cookie as the API.

Every request and provider has a `version` that goes up by one on each change. Each event carries an event ID, the entity ID, the version, a time and the new state.

1. **Duplicate or late events.** `EntityLedger` remembers the newest version of each entity and ignores anything that is not newer. API responses pass through it too, so a slow response cannot undo a newer event. The simulator repeats an old event every 9 seconds to exercise this, and the dashboard shows how many updates were ignored.
2. **Reconnecting.** Events sent while the browser was away are lost. The client opens the stream first, then reloads from the API, and only then shows "Live". Retries wait 1, 2, 4 and up to 10 seconds. No message for 25 seconds, although the server sends a heartbeat every 10, also counts as a lost connection.
3. **Lists.** An event updates the visible row at once. Because a new status can change counts, filters and order, the list is then reloaded, once for events that arrive together.
4. **Stale locations.** Moving providers report every 2 seconds. After 15 seconds without a report a location is marked stale, measured with the server's clock. Lotus Delivery loses signal for part of every minute, and Pyramid Freight is offline, so the state is easy to see.
5. **Cancelling.** The new status appears only after the API accepts it. If someone else changed the request first, the API answers 409, and the page explains it and reloads the request.

## When something breaks

The smallest part that broke says so and offers a way on. The rest of the page keeps working.

| What breaks | What the person sees |
|---|---|
| The API fails, or answers in a shape the contract does not allow | A message in that section with "Try again". Older data stays on screen |
| A message on the live stream is not valid | Nothing. It is ignored |
| Drawing the counts, the list, the map or the progress fails | A notice in that part only (`src/components/crash.tsx`) |
| A page fails | A notice inside the frame, so the header and the way home stay |
| The root layout fails | A full page notice (`src/app/global-error.tsx`) |
| A tab is older than the running release | One reload by itself, then a "Reload" button |

`e2e/resilience.spec.ts` and `test/crash.test.tsx` break most of these on purpose. The root layout notice has no test that triggers it.

## Install it as an app

The dashboard is a PWA. In Chrome or Edge use the install button in the address bar. On an iPhone use Share, then Add to Home Screen. Outside `localhost` this needs HTTPS.

The service worker (`public/sw.js`) runs in the production build only. It stores one page, which says that the connection is lost. It never stores requests or locations: they change every few seconds and need a session, so a saved copy would be out of date and could be read by the next person on a shared device.

## Speed

Measured on the production build on my machine, in Chromium set up as a slow phone (4x slower processor, 1.6 Mbit/s, 150 ms delay):

| Page | Largest Contentful Paint | Layout shift | JavaScript, compressed |
|---|---|---|---|
| Sign-in | 0.8 s | 0 | 205 KB |
| Dashboard | 2.0 s | 0.04 | 492 KB, of which the map is 258 KB |
| Request details | 2.3 s | 0.05 | 525 KB, of which the map is 258 KB |

The map loads after the page, so counts and lists do not wait for it. The account and the list load at the same time. A request opened from the list appears at once from data the browser already has, and the API then confirms it.

On a slow phone, starting the map still keeps the processor busy for a moment.

## Security

What this mock does:

- The session cookie is `HttpOnly` and `SameSite=Lax`, and `Secure` in production mode. It holds a random token, and the server stores only the token's hash.
- The server checks the session on every request, and the role before a cancellation. Hiding the button from viewers is only for clarity.
- Every `POST` must come from the same origin. After sign-in it also needs the session's CSRF token in a header.
- Passwords are hashed with scrypt. A wrong email and a wrong password give the same answer, and 10 attempts in 15 minutes block an account.
- Sign-ins, refusals and cancellations are logged as JSON, without passwords or tokens.
- Unexpected errors return a plain 500. CSV cells that could run as formulas are escaped.

What production needs on top:

- Serve session cookies over HTTPS only, with the `__Host-` prefix. Keep sessions in a shared store such as Redis, with an idle limit and a way to revoke them. Better still, let a company identity provider with a second factor handle sign-in.
- Keep the same CSRF token and origin checks. Behind a proxy, compare the origin with a configured address, not the `Host` header.
- The backend that owns the data must enforce authorization, including which organization or region a user may see. This mock has roles only.
- Limit sign-in attempts per IP address as well as per account, in a shared store. Limiting only by account lets an attacker lock someone out.
- Give the Content Security Policy a nonce per request, so that `'unsafe-inline'` can be removed from `script-src`.
- Remove the seeded accounts, and send the logs to a system that alerts on the events marked `alert`.

## Assumptions and limits

- State is in memory. A restart resets the data and signs everyone out, and the app must run as one process.
- Map tiles come from OpenFreeMap, which is free and needs no key, but does need internet. Without it the page says so, and every position is still listed as text.
- Provider movement ignores roads. The simulator stops creating requests at 300.
- A browser allows about 6 open streams per site over HTTP/1.1, so a seventh tab would wait. HTTP/2 removes this.
- The CI workflow is included but has not run yet, because GitHub Actions is currently disabled on my account. Until that changes it only starts by hand. The same steps pass locally with `npm run check`.
- Not built: account registration, and cancelling directly from the list.

## Libraries beyond the required ones

| Library | Why |
|---|---|
| Zod | One definition for validation and types |
| Radix Dialog | Focus handling and keyboard behaviour of the confirmation dialog |
| MapLibre GL | Interactive map without a paid service |
| Instrument Sans (Fontsource) | The font is bundled, so nothing loads from a font server |

## Use of AI tools

I built this with Claude Code (Anthropic). It wrote the code, the tests and this document from a plan and rules that I approved before the work began. Playwright, axe, ESLint and the TypeScript compiler were used to check the result.
