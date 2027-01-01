// Moves one list at a time between the app and a spreadsheet.
import { clean } from "./logic";
import type { Project } from "./types";

export type Kind = "tasks" | "people" | "risks" | "issues" | "stories";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// [column heading, field, kind]. People, sprints and tasks are written as names, not ids.
const COLUMNS: Record<Kind, string[][]> = {
  tasks: [["Task", "name"], ["Phase", "phase"], ["Owner", "owner", "people"], ["Share %", "share", "number"], ["Best days", "best", "number"], ["Likely days", "days", "number"],
    ["Worst days", "worst", "number"], ["Starts after", "after", "tasks"], ["Done %", "progress", "number"], ["Other costs", "other", "number"], ["Spent", "spent", "number"]],
  people: [["Name", "name"], ["Role", "role"], ["Available %", "available", "number"], ["Cost per day", "rate", "number"]],
  risks: [["Risk", "name"], ["Probability", "probability", "number"], ["Impact", "impact", "number"], ["Action", "action"], ["Owner", "owner", "people"], ["Due", "due", "date"], ["Status", "status"]],
  issues: [["Issue", "name"], ["Severity", "severity"], ["Action", "action"], ["Owner", "owner", "people"], ["Due", "due", "date"], ["Status", "status"]],
  stories: [["Story", "name"], ["Points", "points", "number"], ["Sprint", "sprint", "sprints"], ["Status", "status"], ["Done on", "doneOn", "date"], ["Plan task", "task", "task"]],
};
const LISTS: Record<string, "people" | "sprints" | "tasks"> = { people: "people", sprints: "sprints", task: "tasks", tasks: "tasks" };

// ---------- Plain CSV ----------

/** Text starting with = + - or @ would run as a formula in a spreadsheet, so it gets a ' in front. */
const safe = (v: unknown) => typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? "'" + v : String(v);
const cell = (v: unknown) => /[",;\n\r]/.test(safe(v)) ? `"${safe(v).replaceAll('"', '""')}"` : safe(v);

/** Split CSV text into rows of cells. Handles quotes, and files that use ; instead of a comma. */
export function parse(text: string): string[][] {
  text = text.replace(/^\uFEFF/, "");
  const first = text.split(/\r?\n/, 1)[0];
  const comma = first.split(";").length > first.split(",").length ? ";" : ",";
  const rows: string[][] = [[]];
  let now = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { now += '"'; i++; }
      else if (c === '"') quoted = false;
      else now += c;
    } else if (c === '"' && now === "") quoted = true;
    else if (c === comma) { rows.at(-1)!.push(now); now = ""; }
    else if (c === "\n") { rows.at(-1)!.push(now); now = ""; rows.push([]); }
    else if (c !== "\r") now += c;
  }
  rows.at(-1)!.push(now);
  return rows.map((r) => r.map((v) => v.trim())).filter((r) => r.some(Boolean));
}

/** Spreadsheets often rewrite dates, so 2026-10-09, 09/10/2026 and 09-10-2026 all work. Day comes first. */
export function readDate(text: string): string | null {
  let m: Any = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) { m = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); if (m) m = [0, m[3], m[2], m[1]]; }
  if (!m) return null;
  const date = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`, real = new Date(date + "T00:00:00Z");
  return !isNaN(+real) && real.toISOString().startsWith(date) ? date : null;
}

// ---------- A list from the project ----------

export function toCsv(project: Project, kind: Kind) {
  const p = project as Any;
  const nameOf = (list: string, id: string) => p[LISTS[list]].find((x: Any) => x.id === id)?.name ?? "";
  const show = (v: Any, type?: string) => type === "tasks" ? v.map((id: string) => nameOf(type, id)).filter(Boolean).join(" | ") : type && type in LISTS ? nameOf(type, v) : v;
  const rows = p[kind].map((item: Any) => [item.id, ...COLUMNS[kind].map(([, field, type]) => show(item[field], type))]);
  return "\uFEFF" + [["Id", ...COLUMNS[kind].map(([heading]) => heading)], ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

/**
 * Bring a CSV back in. A row whose Id is already in the list updates it, and any other row is added.
 * Nothing is deleted. Returns a new project, and counts cells it couldn't read.
 */
export function fromCsv(project: Project, kind: Kind, text: string) {
  const [headings, ...rows] = parse(text);
  const find = (heading: string) => (headings ?? []).findIndex((x) => x.toLowerCase() === heading.toLowerCase());
  const nameColumn = find(COLUMNS[kind][0][0]), idColumn = find("Id");
  if (nameColumn < 0) throw new Error(`The first row needs a column called "${COLUMNS[kind][0][0]}"`);
  const next = structuredClone(project) as Any, list = next[kind] as Any[];
  let added = 0, updated = 0, skipped = 0;

  // First make sure every row exists, so that a task can refer to one further down the file
  const pairs = rows.filter((r) => r[nameColumn]).map((row) => {
    let item: Any = idColumn >= 0 && row[idColumn] ? list.find((x) => x.id === row[idColumn]) : null;
    if (item) updated++;
    else {
      let n = list.length + 1;
      while (list.some((x) => x.id === kind[0] + n)) n++;
      item = { id: kind[0] + n }; list.push(item); added++;
    }
    item.name = row[nameColumn].replace(/^'(?=[=+\-@])/, "");
    return [item, row];
  });
  const idOf = (type: string, name: string) => next[LISTS[type]].find((x: Any) => x.name.toLowerCase() === name.toLowerCase())?.id;
  for (const [item, row] of pairs) for (const [heading, field, type] of COLUMNS[kind].slice(1)) {
    const at = find(heading);
    if (at < 0 || row[at] === undefined) continue;
    const v = row[at].replace(/^'(?=[=+\-@])/, "");
    let value: Any = v;
    if (type === "tasks") {
      const names = v.split("|").map((x: string) => x.trim()).filter(Boolean), ids = names.map((x: string) => idOf(type, x));
      skipped += ids.filter((x: string) => !x).length;
      value = ids.filter(Boolean);
    } else if (v && type && type in LISTS) value = idOf(type, v);
    else if (v && type === "date") value = readDate(v) ?? undefined;
    else if (type === "number") {
      if (!v) continue;
      const n = Number(v.replace(/[,%\s]/g, ""));
      value = Number.isFinite(n) ? n : undefined;
    }
    if (value === undefined) skipped++; else item[field] = value;
  }
  return { project: clean(next), added, updated, skipped };
}
