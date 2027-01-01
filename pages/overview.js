import * as L from "../logic.js";
import { project, changed, open, h, button, badge, title, date, edit, field } from "../ui.js";
import { facts, actions, healthCards } from "../status.js";

export default function Overview() {
  const f = facts(), list = actions(f);
  const done = project.tasks.length ? project.tasks.reduce((s, t) => s + t.days * t.progress, 0) / Math.max(1, project.tasks.reduce((s, t) => s + t.days, 0)) : 0;
  return [
    ...title(project.name, `Status at ${date(project.statusDate)}. ${Math.round(done)}% of the work is done.`),
    healthCards(f),
    h("h2", {}, "What needs attention"),
    list.length ? h("ul", { class: "todo" }, list.map(([level, words, where]) => h("li", {}, badge(level), h("span", {}, words), button("Open " + where.toLowerCase(), () => open(where)))))
      : h("div", { class: "card" }, "Nothing needs attention."),
    h("h2", {}, "Project details"),
    h("div", { class: "row" },
      field("Project name", edit(project, "name"), true), field("Start", edit(project, "start", "date")),
      field("Status date", edit(project, "statusDate", "date")), field("Deadline", edit(project, "deadline", "date", { optional: true })),
      field("Spending limit", edit(project, "limit", "number")), field("Currency", edit(project, "currency"))),
    h("div", { class: "row" }, button("Set status date to today", () => { project.statusDate = L.toText(new Date()); changed(); })),
  ];
}
