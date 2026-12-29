import type { NextResponse } from "next/server";
import { SECOND_MS, SESSION_COOKIE } from "@/shared/constants";
import type { Config } from "../config";

const options = (config: Config) =>
  ({ httpOnly: true, sameSite: "lax", secure: config.secureCookies, path: "/" }) as const;

export function setSessionCookie(response: NextResponse, token: string, config: Config): void {
  response.cookies.set(SESSION_COOKIE, token, { ...options(config), maxAge: config.sessionTtlMs / SECOND_MS });
}

export function clearSessionCookie(response: NextResponse, config: Config): void {
  response.cookies.set(SESSION_COOKIE, "", { ...options(config), maxAge: 0 });
}
