import * as A from "../agile.js";
import { project, changed, h, button, title, plural } from "../ui.js";
import { chosenSprint, sprintPicker, addSprint } from "./sprints.js";

const COLUMNS = ["To do", "Doing", "Done"];

export default function Board() {
  const s = chosenSprint(), head = title("Board", "The stories in this sprint. Moving a card updates the burndown and the forecast.");
  if (!s) return [...head, h("div", { class: "card" }, "Add a sprint first."), h("div", { class: "row" }, addSprint())];
  const mine = project.stories.filter((x) => x.sprint === s.id);
  const move = (x, status) => { x.status = status; x.doneOn = status === "Done" ? project.statusDate : ""; changed(); };
  const behind = project.tasks.map((t) => ({ t, now: A.storyProgress(project.stories, t.id) })).filter(({ t, now }) => now !== null && now !== Math.round(t.progress));
  return [
    ...head, h("div", { class: "row" }, sprintPicker(), s.goal && h("span", {}, "Goal: " + s.goal)),
    h("div", { class: "board" }, COLUMNS.map((c) => { const cards = mine.filter((x) => x.status === c);
      return h("div", {}, h("h3", {}, `${c} (${plural(cards.reduce((n, x) => n + x.points, 0), "point")})`), cards.map((x) => h("div", { class: "tile" }, x.name,
        h("small", {}, `${plural(x.points, "point")}${x.task ? ", " + (project.tasks.find((t) => t.id === x.task)?.name ?? "") : ""}`),
        h("div", { class: "row" }, COLUMNS.filter((o) => o !== c).map((o) => button(`Move to "${o}"`, () => move(x, o))))))); })),
    behind.length > 0 && [h("h2", {}, "Does the plan match?"), h("p", { class: "lead" }, "Finished points suggest different progress for these tasks. The plan only changes if you agree, because points don't cover everything."),
      h("ul", { class: "todo" }, behind.map(({ t, now }) => h("li", {}, h("span", {}, `${t.name}: the plan says ${Math.round(t.progress)}%, the stories say ${now}%`), button(`Use ${now}%`, () => { t.progress = now; changed(); }))))].flat(),
  ];
}
