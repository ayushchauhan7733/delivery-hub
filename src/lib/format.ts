// Turning numbers and dates into words.
import { toDate, workday } from "./logic";
import type { Project } from "./types";

export const money = (p: Pick<Project, "currency">, v: number | null) => v === null ? "n/a" : `${p.currency} ${Math.round(v).toLocaleString("en-IN")}`;
/** Short money for charts and cards: INR 12.4L, INR 2.1Cr, USD 1.2M. */
export function compact(p: Pick<Project, "currency">, v: number | null) {
  if (v === null) return "n/a";
  const a = Math.abs(v), s = v < 0 ? "-" : "";
  if (p.currency === "INR") return `₹${s}${a >= 1e7 ? (a / 1e7).toFixed(2) + " Cr" : a >= 1e5 ? (a / 1e5).toFixed(1) + " L" : Math.round(a).toLocaleString("en-IN")}`;
  return `${p.currency} ${s}${a >= 1e6 ? (a / 1e6).toFixed(2) + "M" : a >= 1e3 ? (a / 1e3).toFixed(1) + "k" : Math.round(a)}`;
}
export const date = (d: string) => d ? toDate(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "no date";
export const shortDate = (d: string) => d ? toDate(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : "";
/** The calendar date of the last working day of a plan that ends at working day `finish`. */
export const lastDay = (p: Pick<Project, "start">, finish: number) => workday(p.start, Math.max(0, Math.ceil(finish) - 1));
export const dayOf = (p: Pick<Project, "start">, n: number) => workday(p.start, Math.max(0, Math.floor(n)));
export const plural = (n: number, word: string, many = word + "s") => `${n} ${n === 1 ? word : many}`;
export const personName = (p: Project, id: string) => p.people.find((x) => x.id === id)?.name ?? "Nobody";
export const freshId = (kind: string, items: { id: string }[]) => { let n = items.length + 1; while (items.some((x) => x.id === kind + n)) n++; return kind + n; };
export const percent = (x: number) => `${Math.round(x)}%`;
