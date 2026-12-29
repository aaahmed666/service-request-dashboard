import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { CSRF_HEADER, ERROR_STATUS, SESSION_COOKIE } from "@/shared/constants";
import type { ErrorCode } from "@/shared/contracts";
import { MAX_BODY_BYTES } from "../constants";
import { getContainer, type Container } from "../container";
import { DomainError } from "../errors";
import type { Session } from "../repositories/session-repository";

interface Context<P> {
  request: NextRequest;
  params: P;
  container: Container;
}
type RouteArgs<P> = [request: NextRequest, segment: { params: Promise<P> }];

/** For sign-in only: no session is needed, but requests from other sites are refused. */
export const publicRoute = <P>(handler: (context: Context<P>) => Promise<Response>) =>
  (...[request, segment]: RouteArgs<P>) =>
    respond(async () => {
      const container = await getContainer();
      assertSameOrigin(request, container);
      return handler({ request, container, params: await segment.params });
    });

/** Every other route: a valid session, and a CSRF token on anything that is not a GET. */
export const protectedRoute = <P>(handler: (context: Context<P> & { session: Session }) => Promise<Response> | Response) =>
  (...[request, segment]: RouteArgs<P>) =>
    respond(async () => {
      const container = await getContainer();
      const session = container.auth.findSession(request.cookies.get(SESSION_COOKIE)?.value);
      if (!session) throw new DomainError("unauthenticated", "Sign in to continue.");
      if (request.method !== "GET") {
        assertSameOrigin(request, container);
        assertCsrfToken(request, session, container);
      }
      return handler({ request, container, session, params: await segment.params });
    });

export async function readJson<T extends z.ZodType>(request: NextRequest, schema: T): Promise<z.output<T>> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new DomainError("invalid_request", "The request body is too large.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new DomainError("invalid_request", "The request body must be JSON.");
  }
  return validate(schema, body);
}

export function readQuery<T extends z.ZodType>(request: NextRequest, schema: T): z.output<T> {
  return validate(schema, Object.fromEntries(request.nextUrl.searchParams));
}

function validate<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields = [...new Set(result.error.issues.map((issue) => issue.path.join(".") || "body"))].join(", ");
  throw new DomainError("invalid_request", `Check these fields: ${fields}.`);
}

/** Browsers always send Origin with a POST. A client without one, such as curl, has no user's cookies to misuse. */
function assertSameOrigin(request: NextRequest, { log }: Container): void {
  const origin = request.headers.get("origin");
  if (!origin || (URL.canParse(origin) && new URL(origin).host === request.headers.get("host"))) return;
  log("csrf_rejected", { reason: "origin", path: request.nextUrl.pathname });
  throw new DomainError("csrf_rejected", "This request came from another site.");
}

function assertCsrfToken(request: NextRequest, session: Session, { log }: Container): void {
  const sent = Buffer.from(request.headers.get(CSRF_HEADER) ?? "");
  const expected = Buffer.from(session.csrfToken);
  if (sent.length === expected.length && timingSafeEqual(sent, expected)) return;
  log("csrf_rejected", { reason: "token", email: session.user.email });
  throw new DomainError("csrf_rejected", "Reload the page and try again.");
}

/** The only place where errors become responses. */
async function respond(run: () => Promise<Response>): Promise<Response> {
  try {
    const response = await run();
    if (!response.headers.has("Cache-Control")) response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof DomainError) return failure(error.code, error.message);
    console.error(error);
    return failure("internal", "Something went wrong on the server.");
  }
}

const failure = (code: ErrorCode, message: string) =>
  NextResponse.json({ error: { code, message } }, { status: ERROR_STATUS[code], headers: { "Cache-Control": "no-store" } });
