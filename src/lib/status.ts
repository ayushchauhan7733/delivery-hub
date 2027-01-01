// The state of a project today: the numbers every tool shares, and what needs attention.
import * as L from "./logic";
import { money, plural, personName, shortDate } from "./format";
import type { Level, Project } from "./types";

/** Everything the tools need to know about the project today. */
export function facts(project: Project) {
  const today = L.elapsed(project), { plan, length } = L.schedule(project.tasks, today);
  return { today, plan, length, health: L.health(project), people: L.workload(project.people, project.tasks, plan) };
}
export type Facts = ReturnType<typeof facts>;

export interface Action { level: Level; words: string; tool: string }

/** The things that need action, most serious first. */
export function actions(project: Project, f: Facts): Action[] {
  const out: Action[] = [], { ev } = f.health, add = (level: Level, words: string, tool: string) => out.push({ level, words, tool });
  const person = (id: string) => personName(project, id);
  const late = project.risks.filter((r) => r.status === "Open" && r.due && r.due < project.statusDate);
  late.forEach((r) => add("Red", `Risk action is overdue: ${r.action || r.name} (${person(r.owner)}, due ${shortDate(r.due)})`, "risks"));
  project.risks.filter((r) => r.status === "Open" && L.riskLevel(L.riskScore(r)) === "Red" && !late.includes(r))
    .forEach((r) => add("Red", `High risk: ${r.name}`, "risks"));
  if (ev.slip > 0) {
    const cause = project.tasks.filter((t) => t.progress < 100 && f.plan[t.id].critical && f.plan[t.id].start <= f.today)[0];
    add(ev.slip > 10 ? "Red" : "Amber", `Finish has moved ${plural(ev.slip, "working day")} later than agreed${cause ? `. "${cause.name}" is setting the date` : ""}`, "schedule");
  }
  if (ev.forecast && project.limit && ev.forecast > project.limit) add("Red", `Forecast cost is ${money(project, ev.forecast - project.limit)} over the spending limit`, "budget");
  else if (ev.cpi && ev.cpi < 0.95) add("Amber", `Each ${project.currency} 1 spent is producing ${ev.cpi.toFixed(2)} of planned work`, "budget");
  f.people.overloads.slice(0, 4).forEach((o) => {
    const covered = o.helpers.reduce((s, x) => s + x.room, 0) >= o.over - 0.01;
    add(covered ? "Amber" : "Red", `${o.person.name} is ${o.over.toFixed(1)} days over in the week of ${shortDate(L.workday(project.start, o.week * 5))}. ` +
      (covered ? `${o.helpers[0].name} has room` : "Nobody in the same role can cover it"), "people");
  });
  project.tasks.filter((t) => !project.people.some((p) => p.id === t.owner)).forEach((t) => add("Amber", `"${t.name}" has no owner`, "schedule"));
  const overdue = (x: { due: string }) => x.due && x.due < project.statusDate;
  project.issues.filter((x) => x.status === "Open" && (x.severity === "High" || overdue(x)))
    .forEach((x) => add(x.severity === "High" ? "Red" : "Amber", `${x.severity === "High" ? "Serious issue" : "Issue is overdue"}: ${x.name} (${person(x.owner)})`, "raid"));
  project.dependencies.filter((x) => x.status === "Waiting" && overdue(x)).forEach((x) => add("Red", `Still waiting for ${x.from || "others"}: ${x.name} (needed by ${shortDate(x.due)})`, "raid"));
  project.assumptions.filter((x) => x.status === "Not checked" && overdue(x)).forEach((x) => add("Amber", `Not checked in time: ${x.name}`, "raid"));
  const waiting = project.changes.filter((c) => c.status === "Waiting").length;
  if (waiting) add("Amber", `${plural(waiting, "change request")} waiting for a decision`, "changes");
  return out.sort((a, b) => (a.level === "Red" ? 0 : 1) - (b.level === "Red" ? 0 : 1));
}

/** Dated items coming up in the next few weeks, nearest first. */
export function upcoming(project: Project, f: Facts, weeks = 4) {
  const until = L.workday(project.statusDate, weeks * 5), out: { date: string; what: string; kind: string; tool: string }[] = [];
  const inWindow = (d: string) => d && d >= project.statusDate && d <= until;
  for (const t of project.tasks) {
    if (t.progress >= 100) continue;
    const d = L.workday(project.start, Math.max(0, Math.ceil(f.plan[t.id].finish) - 1));
    if (inWindow(d)) out.push({ date: d, what: `${t.name} finishes`, kind: "Task", tool: "schedule" });
  }
  for (const r of project.risks) if (r.status === "Open" && inWindow(r.due)) out.push({ date: r.due, what: r.action || r.name, kind: "Risk action", tool: "risks" });
  for (const x of project.issues) if (x.status === "Open" && inWindow(x.due)) out.push({ date: x.due, what: x.action || x.name, kind: "Issue", tool: "raid" });
  for (const x of project.dependencies) if (x.status === "Waiting" && inWindow(x.due)) out.push({ date: x.due, what: `${x.name} from ${x.from || "others"}`, kind: "Needed", tool: "raid" });
  for (const s of project.sprints) if (inWindow(s.end)) out.push({ date: s.end, what: `${s.name} ends`, kind: "Sprint", tool: "sprints" });
  if (inWindow(project.deadline)) out.push({ date: project.deadline, what: "Project deadline", kind: "Deadline", tool: "schedule" });
  return out.sort((a, b) => a.date < b.date ? -1 : 1);
}

/** Share of the work finished, weighted by task length. */
export const doneShare = (project: Project) => project.tasks.length
  ? project.tasks.reduce((s, t) => s + t.days * t.progress, 0) / Math.max(1, project.tasks.reduce((s, t) => s + t.days, 0)) : 0;
