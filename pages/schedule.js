import * as L from "../logic.js";
import { project, say, changed, h, button, card, title, table, td, date, shortDate, lastDay, freshId, edit, remove, spreadsheet } from "../ui.js";
import { facts } from "../status.js";

export default function Schedule() {
  const f = facts(), runs = project.tasks.length ? L.simulate(project.tasks, f.today) : [];
  const end = Math.max(f.length, project.baseline?.length ?? 0, f.today, 5), at = (x) => `${100 * x / end}%`;
  const step = 5 * Math.max(1, Math.ceil(end / 5 / 9)), limit = project.deadline ? L.workdaysBetween(project.start, project.deadline) : null;
  const chance = limit !== null && runs.length ? runs.filter((x) => x <= limit + 1e-9).length / runs.length : null;
  return [
    ...title("Schedule", "Dates are worked out from durations and dependencies. Unfinished work is moved forward from the status date."),
    project.tasks.length > 0 && h("div", { class: "cards" },
      card("Forecast finish", date(lastDay(f.length)), project.baseline ? `Agreed: ${date(lastDay(project.baseline.length))}` : "No agreed plan saved yet"),
      card("80% sure by", date(lastDay(L.percentile(runs, 0.8))), "From 2,000 simulated runs"),
      card("Chance of the deadline", chance === null ? "Set a deadline" : `${Math.round(100 * chance)}%`, project.deadline ? `Deadline ${date(project.deadline)}` : "Add one on the Overview page")),
    project.tasks.length > 0 && [h("h2", {}, "Timeline"), h("div", { class: "scroll" }, h("div", { class: "gantt" },
      h("div", { class: "g" }, h("span", {}), h("div", { class: "axis" }, Array.from({ length: Math.ceil(end / step) }, (_, i) => h("span", { style: { left: at(i * step) } }, shortDate(L.workday(project.start, i * step)))))),
      L.sortTasks(project.tasks).map((t) => { const p = f.plan[t.id], b = project.baseline?.tasks[t.id];
        return h("div", { class: "g", title: `${t.name}: ${date(L.workday(project.start, p.start))} to ${date(lastDay(p.finish))}` }, h("span", { class: "name" }, t.name), h("div", { class: "track" },
          h("i", { class: t.progress >= 100 ? "done" : p.critical ? "critical" : "", style: { left: at(p.start), width: at(p.finish - p.start) } }),
          b && h("u", { style: { left: at(b.start), width: at(b.finish - b.start) } }), f.today > 0 && h("b", { style: { left: at(Math.min(f.today, end)) } }))); }))),
      h("div", { class: "key" }, [["var(--red)", "Sets the finish date"], ["var(--pale)", "Has some slack"], ["#c3cdd6", "Finished"], ["#7c8994", "Agreed plan (thin line)"], ["var(--ink)", "Status date (vertical line)"]].map(([c, w]) => h("span", {}, h("i", { style: { background: c } }), w)))],
    h("h2", {}, "Tasks"),
    table(["Task", "Owner", "#Share of time %", "#Best days", "#Likely days", "#Worst days", "Starts after", "#Done %", "Forecast finish", ""], project.tasks.map((t) => h("tr", {},
      td(edit(t, "name", "text", { class: "wide", label: "Task" })), td(edit(t, "owner", "select", { class: "mid", choices: [["", "Nobody"], ...project.people.map((p) => [p.id, p.name])] })),
      td(edit(t, "share", "number", { max: 100, label: "Share of time" })), td(edit(t, "best", "number")), td(edit(t, "days", "number", { whole: true, label: "Likely days" })), td(edit(t, "worst", "number")),
      td(after(t)), td(edit(t, "progress", "number", { max: 100 })), td(shortDate(lastDay(f.plan[t.id].finish))),
      td(remove(project.tasks, t, () => project.tasks.forEach((x) => { x.after = x.after.filter((d) => d !== t.id); }))))), "Add your first task, or make one from an idea."),
    h("div", { class: "row" }, button("Add task", () => { project.tasks.push(L.newTask(freshId("t", project.tasks))); changed(); }, "main"),
      button(project.baseline ? "Replace the agreed plan" : "Save as the agreed plan", () => {
        if (project.baseline && !confirm("Replace the agreed plan? Delays and costs will be measured from today's plan instead.")) return;
        project.baseline = L.makeBaseline(project); changed(); say("Saved. Delay and cost are now measured against this plan");
      }), spreadsheet("tasks")),
  ];
}

/** The "starts after" picker: chosen tasks with a way to remove them, and a list to add more. */
function after(t) {
  const names = Object.fromEntries(project.tasks.map((x) => [x.id, x.name]));
  const set = (next) => { const before = t.after; t.after = next; try { L.schedule(project.tasks); } catch { t.after = before; say("That would make tasks wait for each other in a circle"); } changed(); };
  return h("div", { class: "mid" }, t.after.filter((d) => names[d]).map((d) => h("div", { style: { whiteSpace: "nowrap" } }, names[d],
    h("button", { class: "x", type: "button", "aria-label": `Stop waiting for ${names[d]}`, onclick: () => set(t.after.filter((x) => x !== d)) }, "×"))),
  h("select", { "aria-label": "Add a task to wait for", "data-id": t.id + ".after", value: "", onchange: (e) => set([...t.after, e.target.value]) },
    h("option", { value: "" }, "Add…"), project.tasks.filter((x) => x !== t && !t.after.includes(x.id)).map((x) => h("option", { value: x.id }, x.name))));
}
