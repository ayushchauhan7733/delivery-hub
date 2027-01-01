import * as L from "../logic.js";
import { project, changed, open, h, button, badge, card, title, table, td, plural, freshId, edit, remove, pairs } from "../ui.js";

export default function Close() {
  const checks = L.closureChecks(project), left = checks.filter((c) => c.left).length + Object.values(project.closing).filter((x) => !x).length;
  return [
    ...title("Close", "Check that the project is really finished, and keep what was learned."),
    h("div", { class: "cards" }, card("Ready to close?", badge(left ? "Amber" : "Green", left ? "Not yet" : "Yes"), left ? `${plural(left, "thing")} left` : "Everything is done")),
    h("h2", {}, "Checked by the app"),
    h("ul", { class: "todo" }, checks.map((c) => h("li", {}, badge(c.left ? "Amber" : "Green", c.left ? `${c.left} left` : "Done"), h("span", {}, c.name), c.left > 0 && button("Open " + c.page.toLowerCase(), () => open(c.page))))),
    h("h2", {}, "Checked by you"),
    h("ul", { class: "todo" }, Object.entries(L.CLOSING).map(([key, words]) => h("li", {}, h("label", { class: "tick" }, h("input", { type: "checkbox", "data-id": "closing." + key, checked: project.closing[key], onchange: (e) => { project.closing[key] = e.target.checked; changed(); } }), words)))),
    h("h2", {}, "Lessons"),
    table(["Type", "What happened", "What to do next time", ""], project.lessons.map((x) => h("tr", {}, td(edit(x, "kind", "select", { class: "mid", choices: pairs(["Keep doing", "Do differently"]) })),
      td(edit(x, "name", "text", { class: "wider", label: "What happened" })), td(edit(x, "action", "text", { class: "wider", label: "What to do next time" })), td(remove(project.lessons, x)))), "Write lessons down as they happen, not at the end."),
    h("div", { class: "row" }, button("Add lesson", () => { project.lessons.push({ id: freshId("l", project.lessons), name: "New lesson", kind: "Do differently", action: "" }); changed(); }, "main")),
  ];
}
