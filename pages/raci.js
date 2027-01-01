import * as L from "../logic.js";
import { project, changed, h, badge, title, table, td } from "../ui.js";

export default function RACI() {
  const gaps = L.raciGaps(project);
  const pick = (t, p) => {
    const owns = t.owner === p.id, letters = owns ? ["R", "R+A"] : L.LETTERS, now = L.raciOf(project, t, p.id);
    return h("select", { "aria-label": `${p.name} on ${t.name}`, "data-id": `${t.id}.${p.id}`, class: "letter " + (now.includes("A") ? "answers" : now ? "set" : ""), value: now, onchange: (e) => {
      const row = { ...project.raci[t.id], [p.id]: e.target.value };
      if (!e.target.value) delete row[p.id];
      project.raci[t.id] = row; changed();
    } }, letters.map((x) => h("option", { value: x }, x || "–")));
  };
  return [
    ...title("RACI", "Who does what on each task. R does the work, A answers for it, C is asked first, I is kept informed."),
    table(project.people.length ? ["Task", ...project.people.map((p) => p.name)] : ["Task"], project.people.length ? project.tasks.map((t) => h("tr", {}, td(t.name), project.people.map((p) => td(pick(t, p))))) : [], "Add people and tasks first."),
    h("h2", {}, "Gaps"),
    gaps.length ? h("ul", { class: "todo" }, gaps.map((g) => h("li", {}, badge("Amber", "Fix"), h("span", {}, g)))) : h("div", { class: "card" }, "Every task has someone doing it and one person answering for it."),
    h("p", { class: "lead note" }, "The task owner from the Schedule page always has the R."),
  ];
}
