import * as L from "../logic.js";
import { project, say, changed, h, button, title, table, td, num, freshId, edit, field, remove } from "../ui.js";

export default function Ideas() {
  const rows = L.rankIdeas(project.ideas, project.capacity), used = rows.filter((r) => r.fits).reduce((s, r) => s + r.idea.effort, 0);
  return [
    ...title("Ideas", "Score each idea, then see which ones fit. Score = people reached × impact × confidence ÷ effort (the RICE method)."),
    h("div", { class: "row" }, field("Capacity (person-months)", edit(project, "capacity", "number")), h("span", {}, `${used} of ${project.capacity} used by the ideas that fit`)),
    table(["Idea", "#Reach", "Impact", "#Confidence %", "#Effort (months)", "#Score", "Fits?", "Roadmap", "", ""], rows.map(({ idea, score, fits }) => h("tr", { class: fits ? "" : "off" },
      td(edit(idea, "name", "text", { class: "wide", label: "Idea" })), td(edit(idea, "reach", "number")),
      td(edit(idea, "impact", "select", { class: "mid", numeric: true, choices: [[3, "Massive"], [2, "High"], [1, "Medium"], [0.5, "Low"], [0.25, "Tiny"]] })),
      td(edit(idea, "confidence", "number", { max: 100 })), td(edit(idea, "effort", "number")), num(score.toFixed(0)), td(fits ? "Yes" : "No"),
      td(edit(idea, "stage", "select", { class: "mid", label: "Roadmap stage", choices: L.STAGES.map((s) => [s, s]) })),
      td(button("Make a task", () => {
        project.tasks.push({ ...L.newTask(freshId("t", project.tasks)), name: idea.name }); changed(); say(`Added "${idea.name}" to the plan`);
      })), td(remove(project.ideas, idea)))), "Add your first idea."),
    h("div", { class: "row" }, button("Add idea", () => { project.ideas.push({ id: freshId("i", project.ideas), name: "New idea", reach: 100, impact: 1, confidence: 50, effort: 1, stage: "Idea" }); changed(); }, "main")),
  ];
}
