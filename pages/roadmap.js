import * as L from "../logic.js";
import { project, changed, h, button, title, plural } from "../ui.js";

export default function Roadmap() {
  const ranked = L.rankIdeas(project.ideas, project.capacity);
  return [
    ...title("Roadmap", "What comes now, next and later. No dates, because later items will change."),
    h("div", { class: "board" }, ["Now", "Next", "Later"].map((stage, i, all) => h("div", {}, h("h3", {}, stage),
      ranked.filter((r) => r.idea.stage === stage).map(({ idea, score }) => h("div", { class: "tile" }, idea.name, h("small", {}, `Score ${score.toFixed(0)}, ${plural(idea.effort, "month")}`),
        h("div", { class: "row" }, all.filter((s) => s !== stage).map((s) => button(`Move to "${s}"`, () => { idea.stage = s; changed(); })))))))),
    h("p", { class: "lead", style: { marginTop: "16px" } }, `${plural(project.ideas.filter((x) => x.stage === "Idea").length, "idea")} not on the roadmap yet.`),
  ];
}
