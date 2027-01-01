import * as L from "../logic.js";
import { project, changed, h, button, badge, title, table, td, shortDate, freshId, edit, remove, spreadsheet } from "../ui.js";
import { facts } from "../status.js";

export default function People() {
  const { people: w } = facts();
  const names = Array.from({ length: w.weeks }, (_, i) => shortDate(L.workday(project.start, i * 5)));
  return [
    ...title("People", "Planned work as a share of each person's available time. Red is over 100%."),
    project.people.length > 0 && h("div", { class: "scroll" }, h("table", { class: "heat" }, h("tr", {}, h("th", {}, "Week of"), names.map((n) => h("th", {}, n))),
      project.people.map((p) => h("tr", {}, h("td", { class: "who" }, `${p.name} (${p.role || "no role"})`), w.load[p.id].map((d) => {
        const full = w.limit(p), share = full > 0 ? d / full : d > 0 ? 9.99 : 0;
        return h("td", { class: share > 1.002 ? "l3" : share >= 0.8 ? "l2" : share >= 0.01 ? "l1" : "l0" }, d ? `${Math.round(100 * share)}%` : "");
      }))))),
    h("h2", {}, "Overloads"),
    w.overloads.length ? h("ul", { class: "todo" }, w.overloads.map((o) => { const room = o.helpers.reduce((s, x) => s + x.room, 0), ok = room >= o.over - 0.01;
      return h("li", {}, badge(ok ? "Amber" : "Red", ok ? "Can move" : "No cover"), h("span", {}, `${o.person.name}, week of ${names[o.week]}: ${o.over.toFixed(1)} days over. ` +
        (o.helpers.length ? o.helpers.map((x) => `${x.name} has ${x.room.toFixed(1)} days free`).join(", ") : `No other ${o.person.role || "person in this role"} has room`) + `. Busy with ${o.tasks.join(" and ")}.`)); })) : h("div", { class: "card" }, "Nobody is overloaded."),
    h("h2", {}, "Team"),
    table(["Name", "Role", "#Available %", "#Cost per day", ""], project.people.map((p) => h("tr", {}, td(edit(p, "name", "text", { class: "mid" })), td(edit(p, "role", "text", { class: "mid" })),
      td(edit(p, "available", "number", { max: 100 })), td(edit(p, "rate", "number", { label: "Cost per day" })), td(remove(project.people, p)))), "Add your team."),
    h("div", { class: "row" }, button("Add person", () => { project.people.push({ id: freshId("p", project.people), name: "New person", role: "", available: 100, rate: 0 }); changed(); }, "main"), spreadsheet("people")),
  ];
}
