import * as L from "../logic.js";
import { project, h, title, table, td, num, money, edit } from "../ui.js";

export default function Breakdown() {
  const groups = L.breakdown(project), all = groups.reduce((s, g) => s + g.cost, 0);
  const rows = groups.flatMap((g, i) => [
    h("tr", { class: "group" }, td(String(i + 1)), td(g.phase), td(), num(g.days.toFixed(1)), num(money(g.cost)), num(all ? `${Math.round(100 * g.cost / all)}%` : ""), num(`${Math.round(g.progress)}%`)),
    ...g.tasks.map((t, j) => h("tr", {}, td(`${i + 1}.${j + 1}`), td(edit(t, "name", "text", { class: "wide", label: "Task" })), td(edit(t, "phase", "text", { class: "mid", label: "Phase" })),
      num((t.days * t.share / 100).toFixed(1)), num(money(L.taskCost(t, project.people))), num(""), num(`${t.progress}%`))),
  ]);
  return [
    ...title("Breakdown", "All the work, split into phases and tasks (a work breakdown structure). Change a task's phase to move it."),
    table(["No.", "Work", "Phase", "#Person-days", "#Cost", "#Share of cost", "#Done"], rows, "Add tasks on the Schedule page first."),
    h("p", { class: "lead note" }, "Person-days are the task's length × the share of time its owner gives it. Each phase is the sum of its tasks."),
  ];
}
