export type SecurityEvent =
  | "login_succeeded" | "login_failed" | "login_blocked" | "logout"
  | "csrf_rejected" | "permission_denied" | "request_cancelled";

export type SecurityLog = (event: SecurityEvent, details: Record<string, string>) => void;

const ALERTS: ReadonlySet<SecurityEvent> = new Set(["login_blocked", "csrf_rejected"]);

/** One JSON object per line. Never pass passwords, cookies or tokens in `details`. */
export const consoleSecurityLog: SecurityLog = (event, details) => {
  const level = ALERTS.has(event) ? "alert" : "info";
  console.log(JSON.stringify({ time: new Date().toISOString(), type: "security", level, event, ...details }));
};
