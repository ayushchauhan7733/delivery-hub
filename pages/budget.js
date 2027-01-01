import * as L from "../logic.js";
import { project, h, card, title, table, td, num, money, edit, field } from "../ui.js";

export default function Budget() {
  const ev = L.earnedValue(project), base = project.baseline?.tasks ?? {};
  return [
    ...title("Budget", "People cost comes from the plan: days × share of time × cost per day. Add other costs and what has been spent."),
    h("div", { class: "cards" },
      card("Budget", money(ev.budget), project.baseline ? "From the agreed plan" : "From the current plan"),
      card("Spent", money(ev.spent), `Work finished is worth ${money(ev.earned)}`),
      card("Forecast at the end", money(ev.forecast ?? ev.budget), `Limit ${money(project.limit)}`),
      card("Cost index (CPI)", ev.cpi === null ? "n/a" : ev.cpi.toFixed(2), "Below 1 means over cost"),
      card("Schedule index (SPI)", ev.spi === null ? "n/a" : ev.spi.toFixed(2), "Below 1 means behind plan")),
    h("h2", {}, "Cost by task"),
    table(["Task", "#People cost", "#Other costs", "#Planned total", "#Agreed budget", "#Spent", "#Spent vs work done"], project.tasks.map((t) => {
      const total = L.taskCost(t, project.people), agreed = base[t.id]?.cost ?? total, gap = t.spent - agreed * t.progress / 100;
      return h("tr", {}, td(t.name), num(money(total - t.other)), td(edit(t, "other", "number", { label: "Other costs" })), num(money(total)), num(money(agreed)), td(edit(t, "spent", "number")),
        h("td", { class: "n", style: { color: gap > 0.5 ? "var(--red)" : "" } }, t.spent || t.progress ? `${gap > 0 ? "+" : ""}${Math.round(gap).toLocaleString("en-IN")}` : "")); }), "Add tasks on the Schedule page first."),
    h("div", { class: "row" }, field("Spending limit", edit(project, "limit", "number"))),
  ];
}
