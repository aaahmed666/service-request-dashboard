import { ALERT_EVENTS } from "./constants";

export type SecurityEvent =
  | "login_succeeded" | "login_failed" | "login_blocked" | "logout"
  | "csrf_rejected" | "permission_denied" | "request_cancelled";

export type SecurityLog = (event: SecurityEvent, details: Record<string, string>) => void;

/** One JSON object per line. Never pass passwords, cookies or tokens in `details`. */
export const consoleSecurityLog: SecurityLog = (event, details) => {
  const level = ALERT_EVENTS.includes(event) ? "alert" : "info";
  console.log(JSON.stringify({ time: new Date().toISOString(), type: "security", level, event, ...details }));
};
