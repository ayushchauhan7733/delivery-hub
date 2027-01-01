import * as A from "../agile.js";
import { project, say, changed, h, button, badge, card, title, date, shortDate, plural, freshId, edit, field, svg } from "../ui.js";

let chosen = null;

/** The sprint picked on this page, or the one running now. The board uses it too. */
export const chosenSprint = () => project.sprints.find((s) => s.id === chosen) ?? A.currentSprint(project.sprints, project.statusDate);
export const sprintPicker = () => h("label", { class: "field" }, "Sprint", h("select", { "data-id": "sprint.pick", value: chosenSprint()?.id, onchange: (e) => { chosen = e.target.value; changed(); } },
  A.inOrder(project.sprints).map((s) => h("option", { value: s.id }, s.name))));
export const addSprint = () => button("Add sprint", () => {
  const next = A.nextSprint(freshId("n", project.sprints), project.sprints, project.statusDate);
  project.sprints.push(next); chosen = next.id; changed();
}, "main");

/** Points left each day, against a steady line down to zero. */
function burndownChart(b) {
  const small = innerWidth < 800, W = small ? 340 : 640, H = small ? 200 : 240, left = 34, bottom = 26, top = 10, n = Math.max(1, b.days.length - 1), max = Math.max(1, b.committed);
  const x = (i) => left + i * (W - left - 12) / n, y = (v) => top + (1 - v / max) * (H - top - bottom);
  const line = (points, color, more = {}) => svg("polyline", { points: points.map(([i, v]) => `${x(i)},${y(v)}`).join(" "), fill: "none", stroke: color, "stroke-width": 2.5, ...more });
  const real = b.days.map((d, i) => [i, d.left]).filter(([, v]) => v !== null);
  const text = (words, px, py, anchor) => svg("text", { x: px, y: py, "text-anchor": anchor, "font-size": 12, fill: "#52616e" }, String(words));
  return svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Burndown: ${real.at(-1)[1]} of ${b.committed} points left` },
    [0, 0.5, 1].map((share) => [svg("line", { x1: left, x2: W - 12, y1: y(max * share), y2: y(max * share), stroke: "#e6ebef" }), text(+(max * share).toFixed(1), left - 8, y(max * share) + 4, "end")]).flat(),
    b.days.map((d, i) => i > 0 && (i % (small ? 4 : 2) === 1 || n < 5) ? text(shortDate(d.date), x(i), H - 6, "middle") : "").filter(Boolean),
    line(b.days.map((d, i) => [i, d.ideal]), "#7c8994", { "stroke-dasharray": "5 5", "stroke-width": 1.5 }), line(real, "#1f4e79"),
    real.map(([i, v]) => svg("circle", { cx: x(i), cy: y(v), r: 3.5, fill: "#1f4e79" })));
}

export default function Sprints() {
  const s = chosenSprint(), today = project.statusDate;
  const head = title("Sprints", "Short blocks of work. See if this one is on track, and how much the team usually finishes.");
  if (!s) return [...head, h("div", { class: "card" }, "No sprints yet. The first one will be two weeks long."), h("div", { class: "row" }, addSprint())];
  const b = A.burndown(project.stories, s, today), speed = A.velocity(project.stories, project.sprints, today), f = A.forecast(project.stories, project.sprints, today);
  const ended = s.end <= today, now = b.days.filter((d) => d.left !== null).at(-1), gap = now.left - now.ideal;
  const unfinished = project.stories.filter((x) => x.sprint === s.id && x.status !== "Done"), most = Math.max(1, ...speed.map((v) => v.points));
  const after = A.inOrder(project.sprints).find((x) => x.start > s.end);
  return [
    ...head,
    h("div", { class: "row" }, sprintPicker(), field("Name", edit(s, "name")), field("Goal", edit(s, "goal"), true), field("Start", edit(s, "start", "date")), field("End", edit(s, "end", "date"))),
    s.end < s.start && h("p", {}, badge("Amber", "Fix"), " The sprint ends before it starts."),
    h("div", { class: "cards" },
      card("Finished", `${b.done} of ${b.committed} points`, `${date(s.start)} to ${date(s.end)}`),
      card("Status", s.start > today ? "Not started" : ended ? "Ended" : badge(gap <= 0.5 ? "Green" : gap <= b.committed * 0.2 ? "Amber" : "Red", gap <= 0.5 ? "On track" : `${Math.round(gap)} points behind`), ended ? plural(unfinished.length, "story").replace("storys", "stories") + " left over" : "Compared with a steady pace"),
      card("Usual speed", f ? `${f.average.toFixed(1)} points` : "Not known yet", f ? (!ended && b.committed > f.average * 1.1 ? "This sprint has more than the team usually finishes" : "Average of the last three sprints") : "Finish a sprint to find out")),
    h("h2", {}, "Burndown"),
    b.committed ? h("div", { class: "card chart" }, burndownChart(b), h("div", { class: "key" }, h("span", {}, h("i", { style: { background: "#1f4e79" } }), "Points left"), h("span", {}, h("i", { style: { background: "#7c8994" } }), "Steady pace")))
      : h("div", { class: "card" }, "No stories in this sprint. Add them on the Backlog page."),
    speed.length > 0 && [h("h2", {}, "Velocity: points finished each sprint"), h("div", { class: "card" }, speed.map((v) => h("div", { class: "bar" }, h("span", {}, v.sprint.name), h("div", {}, h("i", { style: { width: `${100 * v.points / most}%` } })), h("b", {}, v.points))))].flat(),
    h("div", { class: "row" }, addSprint(),
      ended && unfinished.length > 0 && button(after ? `Move unfinished stories to ${after.name}` : "Move unfinished stories to the backlog", () => { unfinished.forEach((x) => { x.sprint = after?.id ?? ""; }); changed(); say(`Moved ${unfinished.length}`); }),
      button("Delete this sprint", () => {
        if (!confirm(`Delete ${s.name}? Its stories go back to the backlog.`)) return;
        project.stories.forEach((x) => { if (x.sprint === s.id) x.sprint = ""; }); project.sprints.splice(project.sprints.indexOf(s), 1); chosen = null; changed();
      })),
  ];
}
