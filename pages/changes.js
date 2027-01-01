import * as L from "../logic.js";
import { project, use, say, changed, h, button, badge, title, table, td, money, shortDate, plural, freshId, edit, remove } from "../ui.js";

export default function Changes() {
  const decide = (c, status) => {
    if (status === "Approved") {
      if (!confirm(`Approve "${c.name}"? This updates the plan, the cost and the agreed plan. It can't be undone.`)) return;
      use(L.withChange(project, c));
    }
    Object.assign(project.changes.find((x) => x.id === c.id), { status, decided: project.statusDate });
    changed(); say(status === "Approved" ? "Approved, and the plan is updated" : "Rejected");
  };
  const row = (c) => {
    const effect = c.status === "Waiting" ? L.changeImpact(project, c) : null, task = project.tasks.find((t) => t.id === c.task);
    const lock = c.status !== "Waiting";
    return h("tr", { class: lock ? "off" : "" }, td(lock ? c.name : edit(c, "name", "text", { class: "wide", label: "Change" })), td(lock ? c.reason : edit(c, "reason", "text", { class: "wide" })),
      td(lock ? task?.name ?? "" : edit(c, "task", "select", { class: "mid", choices: [["", "Choose"], ...project.tasks.filter((t) => t.progress < 100).map((t) => [t.id, t.name])] })),
      td(lock ? c.days : edit(c, "days", "number", { whole: true, max: 2000, label: "Extra days" })), td(lock ? money(c.cost) : edit(c, "cost", "number", { class: "mid", label: "Extra cost" })),
      td(lock ? "" : effect ? `${effect.days > 0 ? `Finish ${plural(effect.days, "working day")} later` : "Finish date stays the same"}, ${money(effect.cost)} more` : "Choose a task"),
      td(lock ? [badge(c.status === "Approved" ? "Green" : "Grey", c.status), c.decided ? ` ${shortDate(c.decided)}` : ""]
        : h("div", { class: "pair" }, effect && button("Approve", () => decide(c, "Approved")), button("Reject", () => decide(c, "Rejected")))), td(remove(project.changes, c)));
  };
  return [
    ...title("Changes", "Requests to change what was agreed. See what each one does to the finish date and cost before deciding."),
    table(["Change", "Why", "Task affected", "Extra days", "Extra cost", "Effect on the project", "Decision", ""], project.changes.map(row), "No change requests."),
    h("div", { class: "row" }, button("Add change", () => { project.changes.push({ id: freshId("c", project.changes), name: "New change", reason: "", task: "", days: 0, cost: 0, status: "Waiting", decided: "" }); changed(); }, "main")),
    h("p", { class: "lead note" }, "The effect includes the extra time of the task's owner. Approving also adds the time and cost to the agreed plan, so the change itself isn't reported as a delay. The agreed finish is worked out from the agreed dates, so it can move by more than the forecast when other work is already late."),
  ];
}
