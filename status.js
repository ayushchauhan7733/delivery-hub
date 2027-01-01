// The state of the project today: what needs attention, and the four traffic lights.
import * as L from "./logic.js";
import { project, h, badge, card, money, date, shortDate, lastDay, person, plural } from "./ui.js";

/** Everything the pages need to know about the project today. */
export const facts = () => {
  const today = L.elapsed(project), { plan, length } = L.schedule(project.tasks, today);
  return { today, plan, length, health: L.health(project), people: L.workload(project.people, project.tasks, plan) };
};

/** The things that need action, most serious first. */
export function actions(f) {
  const out = [], { ev } = f.health;
  const late = project.risks.filter((r) => r.status === "Open" && r.due && r.due < project.statusDate);
  late.forEach((r) => out.push(["Red", `Risk action is overdue: ${r.action || r.name} (${person(r.owner)}, due ${shortDate(r.due)})`, "Risks"]));
  project.risks.filter((r) => r.status === "Open" && L.riskLevel(L.riskScore(r)) === "Red" && !late.includes(r))
    .forEach((r) => out.push(["Red", `High risk: ${r.name}`, "Risks"]));
  if (ev.slip > 0) {
    const cause = project.tasks.filter((t) => t.progress < 100 && f.plan[t.id].critical && f.plan[t.id].start <= f.today)[0];
    out.push([ev.slip > 10 ? "Red" : "Amber", `Finish has moved ${plural(ev.slip, "working day")} later than agreed${cause ? `. "${cause.name}" is setting the date` : ""}`, "Schedule"]);
  }
  if (ev.forecast && project.limit && ev.forecast > project.limit) out.push(["Red", `Forecast cost is ${money(ev.forecast - project.limit)} over the spending limit`, "Budget"]);
  else if (ev.cpi && ev.cpi < 0.95) out.push(["Amber", `Each ${project.currency} 1 spent is producing ${ev.cpi.toFixed(2)} of planned work`, "Budget"]);
  f.people.overloads.slice(0, 4).forEach((o) => {
    const covered = o.helpers.reduce((s, x) => s + x.room, 0) >= o.over - 0.01;
    out.push([covered ? "Amber" : "Red", `${o.person.name} is ${o.over.toFixed(1)} days over in the week of ${shortDate(L.workday(project.start, o.week * 5))}. ` +
      (covered ? `${o.helpers[0].name} has room` : "Nobody in the same role can cover it"), "People"]);
  });
  project.tasks.filter((t) => !project.people.some((p) => p.id === t.owner)).forEach((t) => out.push(["Amber", `"${t.name}" has no owner`, "Schedule"]));
  const overdue = (x) => x.due && x.due < project.statusDate;
  project.issues.filter((x) => x.status === "Open" && (x.severity === "High" || overdue(x)))
    .forEach((x) => out.push([x.severity === "High" ? "Red" : "Amber", `${x.severity === "High" ? "Serious issue" : "Issue is overdue"}: ${x.name} (${person(x.owner)})`, "Issues"]));
  project.dependencies.filter((x) => x.status === "Waiting" && overdue(x)).forEach((x) => out.push(["Red", `Still waiting for ${x.from || "others"}: ${x.name} (needed by ${shortDate(x.due)})`, "Issues"]));
  project.assumptions.filter((x) => x.status === "Not checked" && overdue(x)).forEach((x) => out.push(["Amber", `Not checked in time: ${x.name}`, "Issues"]));
  const waiting = project.changes.filter((c) => c.status === "Waiting").length;
  if (waiting) out.push(["Amber", `${plural(waiting, "change request")} waiting for a decision`, "Changes"]);
  return out.sort((a, b) => (a[0] === "Red" ? 0 : 1) - (b[0] === "Red" ? 0 : 1));
}

export function healthCards(f) {
  const { ev } = f.health, open = (list) => list.filter((x) => x.status === "Open").length;
  return h("div", { class: "cards" },
    card("Schedule", badge(f.health.Schedule), `Finish ${date(lastDay(f.length))}, ${ev.slip > 0 ? plural(ev.slip, "working day") + " late" : "on or ahead of plan"}`),
    card("Budget", badge(f.health.Budget), `Forecast ${money(ev.forecast ?? ev.budget)}, limit ${money(project.limit)}`),
    card("People", badge(f.health.People), f.people.overloads.length ? plural(f.people.overloads.length, "overloaded week") : "Nobody is overloaded"),
    card("Risks and issues", badge(f.health.Risks), `${plural(open(project.risks), "open risk")}, ${plural(open(project.issues), "open issue")}`));
}
