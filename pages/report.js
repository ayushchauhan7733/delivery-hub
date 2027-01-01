import * as L from "../logic.js";
import * as A from "../agile.js";
import { project, h, button, badge, title, table, td, num, money, date, lastDay, person, plural } from "../ui.js";
import { facts, actions, healthCards } from "../status.js";

export default function Report() {
  const f = facts(), { ev } = f.health, now = project.tasks.filter((t) => t.progress > 0 && t.progress < 100), list = actions(f);
  const next = project.tasks.filter((t) => t.progress === 0).sort((a, b) => f.plan[a.id].start - f.plan[b.id].start).slice(0, 3);
  const sprint = A.currentSprint(project.sprints, project.statusDate), burn = sprint && A.burndown(project.stories, sprint, project.statusDate);
  return [
    h("div", { class: "row noprint" }, button("Print or save as PDF", () => print(), "main")),
    ...title(`${project.name}: status report`, date(project.statusDate)),
    healthCards(f),
    h("h2", {}, "Needs attention"), list.length ? h("ul", { class: "todo" }, list.map(([level, words]) => h("li", {}, badge(level), h("span", {}, words)))) : h("p", {}, "Nothing."),
    h("h2", {}, "In progress and next"),
    table(["Task", "Owner", "#Done", "Forecast finish"], [...now, ...next].map((t) => h("tr", {}, td(t.name), td(person(t.owner)), num(t.progress + "%"), td(date(lastDay(f.plan[t.id].finish))))), "No open tasks."),
    h("h2", {}, "Money"),
    table(["Budget", "Spent", "Forecast at the end", "Limit"], [h("tr", {}, [ev.budget, ev.spent, ev.forecast ?? ev.budget, project.limit].map((v) => td(money(v))))]),
    h("h2", {}, "Top risks"),
    table(["Score", "Risk", "Action", "Owner", "Due"], project.risks.filter((r) => r.status === "Open").sort((a, b) => L.riskScore(b) - L.riskScore(a)).slice(0, 5)
      .map((r) => h("tr", {}, td(badge(L.riskLevel(L.riskScore(r)), L.riskScore(r))), td(r.name), td(r.action), td(person(r.owner)), td(date(r.due)))), "No open risks."),
    sprint && [h("h2", {}, sprint.name), h("p", {}, `${burn.done} of ${burn.committed} points finished${sprint.goal ? `. Goal: ${sprint.goal}` : ""}`)],
    h("h2", {}, "Open issues"),
    table(["Severity", "Issue", "Action", "Owner", "Due"], project.issues.filter((x) => x.status === "Open").map((x) => h("tr", {}, td(badge(L.severityLevel(x.severity), x.severity)), td(x.name), td(x.action), td(person(x.owner)), td(date(x.due)))), "No open issues."),
    h("h2", {}, "Decisions needed"),
    table(["Change", "Why", "Effect"], project.changes.filter((c) => c.status === "Waiting").map((c) => { const e = L.changeImpact(project, c);
      return h("tr", {}, td(c.name), td(c.reason), td(e ? `${plural(e.days, "working day")} later, ${money(e.cost)} more` : "Not worked out yet")); }), "None."),
  ].flat();
}
