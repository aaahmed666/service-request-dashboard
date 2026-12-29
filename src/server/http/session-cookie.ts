import type { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/shared/session-cookie-name";
import type { Config } from "../config";

const options = (config: Config) =>
  ({ httpOnly: true, sameSite: "lax", secure: config.secureCookies, path: "/" }) as const;

export function setSessionCookie(response: NextResponse, token: string, config: Config): void {
  response.cookies.set(SESSION_COOKIE, token, { ...options(config), maxAge: config.sessionTtlMs / 1000 });
}

export function clearSessionCookie(response: NextResponse, config: Config): void {
  response.cookies.set(SESSION_COOKIE, "", { ...options(config), maxAge: 0 });
}
