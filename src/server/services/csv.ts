import type { ServiceRequest } from "@/shared/contracts";

const HEADER = ["Request ID", "Customer", "Provider", "Status", "Created", "Updated"];

/** Spreadsheets run cells that start with these characters as formulas, so they get a leading quote mark. */
const cell = (value: string) => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
};

export function toCsv(requests: readonly ServiceRequest[]): string {
  const rows = requests.map((r) => [r.id, r.customer, r.provider?.name ?? "", r.status, r.createdAt, r.updatedAt]);
  return [HEADER, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}
