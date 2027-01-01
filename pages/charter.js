import * as L from "../logic.js";
import { project, h, card, title, money, date, shortDate, lastDay, plural, edit, field } from "../ui.js";
import { facts } from "../status.js";

const box = (words, key) => field(words, edit(project.charter, key, "textarea", { label: words }), "text");

export default function Charter() {
  const c = project.charter, f = facts(), { ev } = f.health, cost = ev.forecast ?? ev.budget, b = L.businessCase(c, cost);
  const top = project.risks.filter((r) => r.status === "Open").sort((x, y) => L.riskScore(y) - L.riskScore(x)).slice(0, 3);
  return [
    ...title("Charter", "Why the project exists, what it includes, and whether it is worth the money. One page for the sponsor to agree."),
    h("div", { class: "forms" }, box("Why are we doing this?", "purpose"), box("How will we know it worked?", "success"), box("Included", "inScope"), box("Not included", "outScope")),
    h("div", { class: "row" }, field("Sponsor", edit(c, "sponsor"), true), field("Project manager", edit(c, "manager"), true)),
    h("h2", {}, "From the other pages"),
    h("div", { class: "cards" },
      card("Dates", `${shortDate(project.start)} to ${shortDate(lastDay(f.length))}`, project.deadline ? `Deadline ${date(project.deadline)}` : "No deadline set"),
      card("Cost", money(cost), `Limit ${money(project.limit)}`),
      card("Team", plural(project.people.length, "person").replace("persons", "people"), project.people.map((p) => p.name).join(", "))),
    top.length > 0 && h("p", {}, "Biggest risks: " + top.map((r) => r.name).join("; ") + "."),
    h("h2", {}, "Is it worth it?"),
    h("div", { class: "row" }, field("Benefit per year", edit(c, "benefit", "number")), field("Running cost per year", edit(c, "running", "number")),
      field("Years it will be used", edit(c, "years", "number", { min: 1, max: 20, whole: true })), field("Discount rate %", edit(c, "discount", "number", { max: 100 }))),
    h("div", { class: "cards" },
      card("Value today (NPV)", money(b.value), b.value > 0 ? "Above zero, so it earns more than it costs" : "Not above zero, so it doesn't earn back its cost"),
      card("Return (ROI)", b.roi === null ? "n/a" : `${Math.round(100 * b.roi)}%`, "Total gain ÷ cost, before discounting"),
      card("Pays back in", b.payback === null ? "Never" : `${b.payback.toFixed(1)} years`, "Cost ÷ yearly gain, counted from launch")),
    h("p", { class: "lead note" }, "The cost is the forecast from the Budget page. Money in later years counts for a little less, because it could have earned something elsewhere. That is the discount rate."),
  ];
}
