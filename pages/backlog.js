import * as L from "../logic.js";
import * as A from "../agile.js";
import { project, changed, h, button, card, title, table, td, num, date, shortDate, plural, freshId, edit, remove, spreadsheet } from "../ui.js";

export default function Backlog() {
  const today = project.statusDate, f = A.forecast(project.stories, project.sprints, today);
  const open = project.stories.filter((s) => s.status !== "Done"), done = project.stories.filter((s) => s.status === "Done");
  const move = (s, step) => { // swap with the next open story, and skip finished ones
    const other = open[open.indexOf(s) + step], list = project.stories, a = list.indexOf(s), b = list.indexOf(other);
    [list[a], list[b]] = [list[b], list[a]]; changed();
  };
  const sprints = [["", "Not planned"], ...A.inOrder(project.sprints).filter((s) => s.end > today).map((s) => [s.id, s.name])];
  const row = (s, i) => h("tr", {}, num(i + 1),
    td(h("button", { class: "x", type: "button", disabled: i === 0, "aria-label": `Move ${s.name} up`, onclick: () => move(s, -1) }, "↑"), h("button", { class: "x", type: "button", disabled: i === open.length - 1, "aria-label": `Move ${s.name} down`, onclick: () => move(s, 1) }, "↓")),
    td(edit(s, "name", "text", { class: "wider", label: "Story" })), td(edit(s, "points", "select", { numeric: true, choices: [...new Set([...L.POINTS, s.points])].sort((a, b) => a - b).map((p) => [p, String(p)]) })),
    td(edit(s, "sprint", "select", { class: "mid", choices: sprints.some(([id]) => id === s.sprint) ? sprints : [...sprints, [s.sprint, project.sprints.find((x) => x.id === s.sprint).name + " (ended)"]] })),
    td(edit(s, "task", "select", { class: "mid", label: "Plan task", choices: [["", "None"], ...project.tasks.map((t) => [t.id, t.name])] })), td(remove(project.stories, s)));
  return [
    ...title("Backlog", "Everything left to build, most important first. Points show size, not hours."),
    h("div", { class: "cards" },
      card("Left to do", plural(open.reduce((n, s) => n + s.points, 0), "point"), `${open.length} open, ${done.length} finished`),
      card("Likely finished by", f ? (f.likely ? date(f.likely.date) : "Can't tell yet") : "Finish a sprint first", f ? `At ${f.average.toFixed(1)} points a sprint` : "The forecast needs the team's real speed"),
      card("Range", f ? `${shortDate(f.best.date ?? today)} to ${f.worst ? shortDate(f.worst.date) : "unknown"}` : "n/a", "From the fastest and slowest of the last three sprints")),
    h("h2", {}, "Open stories"),
    table(["#", "", "Story", "Points", "Sprint", "Plan task", ""], open.map(row), "Nothing left to build."),
    h("div", { class: "row" }, button("Add story", () => { project.stories.push({ id: freshId("s", project.stories), name: "New story", points: 3, sprint: "", task: "", status: "To do", doneOn: "" }); changed(); }, "main"), spreadsheet("stories")),
  ];
}
