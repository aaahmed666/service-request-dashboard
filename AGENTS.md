# Project rules

These rules were agreed before the first line of code. Every change follows them.

## Layers

Server: route handler → service → repository → in-memory data.

- Route handlers read and validate the request, check the session, call one service and shape the response. No business rules.
- Services hold every business rule and know nothing about HTTP or cookies.
- Repositories are the only code that touches stored data.
- The simulator calls the same services as the API, so events and API state always match.

Client: component → hook → one API client. Components never call `fetch`.

## TypeScript and data

- Strict mode. No `any`, no `@ts-ignore`.
- Shapes are defined once, as Zod schemas in `src/shared/contracts.ts`. Server and client both use them.
- Server data lives in TanStack Query only. Filters, sorting and page live in the URL.
- An event or a response with an older version never replaces a newer one.
- Fixed values live in `src/shared/constants.ts` (both sides), `src/lib/constants.ts` (browser) or `src/server/constants.ts` (server), even when used once.
- After every reconnect the client reloads from the API.
- A cancellation appears only after the server accepts it.

## Security

- The server checks session, role and CSRF on every request. Hiding a button is not a check.
- Session cookies are HttpOnly and SameSite, and Secure in production.
- Sign-in attempts are limited. A wrong email and a wrong password give the same answer.
- Errors have one shape and no internal details. Sign-ins, refusals and cancellations are logged without passwords or tokens.

## Interface

- Buttons, links, fields, titles and other basic pieces come from `src/components/ui`, even when used once. Import the file itself, not an index.
- A crash stays inside the part that broke: wrap it in `Contained`. Never show what was thrown.
- Every view has loading, empty, error and retry states.
- Works from 360 px wide and with the keyboard only.
- Status is always written in words, never shown by colour alone.

## Code and Git

- One job per file, about 200 lines at most. Comments explain why, not what.
- A new dependency needs a reason in the README.
- Each important rule has a test that gives the same result on every run.
- `npm run check` passes before every push. One step per commit.
