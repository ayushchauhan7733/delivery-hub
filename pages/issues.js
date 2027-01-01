import { project, say, changed, h, button, title, table, td, freshId, edit, remove, owners, pairs, spreadsheet } from "../ui.js";

/** The cells every list on this page shares. */
const todo = (x) => [td(edit(x, "action", "text", { class: "wider" })), td(edit(x, "owner", "select", { class: "mid", choices: owners() })), td(edit(x, "due", "date", { optional: true }))];

export default function Issues() {
  const add = (label, kind, letter, item) => button(label, () => { project[kind].push({ id: freshId(letter, project[kind]), action: "", owner: "", due: "", ...item }); changed(); }, "main");
  const worry = (a) => a.status === "False" && button("Make it a risk", () => {
    project.risks.push({ id: freshId("r", project.risks), name: `Not true: ${a.name}`, probability: 4, impact: 3, action: a.action, owner: a.owner, due: a.due, status: "Open" }); changed(); say("Added to the Risks page. Check its score");
  });
  return [
    ...title("Issues", "Problems happening now, things taken for granted, and things needed from others. With the Risks page, this is the project's RAID log."),
    h("h2", {}, "Issues"),
    table(["Severity", "Issue", "Action", "Owner", "Due", "Status", ""], project.issues.map((x) => h("tr", { class: x.status === "Closed" ? "off" : "" },
      td(edit(x, "severity", "select", { class: "mid", choices: pairs(["High", "Medium", "Low"]) })), td(edit(x, "name", "text", { class: "wider", label: "Issue" })), todo(x),
      td(edit(x, "status", "select", { class: "mid", choices: pairs(["Open", "Closed"]) })), td(remove(project.issues, x)))), "No issues."),
    h("div", { class: "row" }, add("Add issue", "issues", "q", { name: "New issue", severity: "Medium", status: "Open" }), spreadsheet("issues")),
    h("h2", {}, "Assumptions"),
    table(["Is it true?", "We assume that", "How to check", "Owner", "Check by", "", ""], project.assumptions.map((x) => h("tr", {},
      td(edit(x, "status", "select", { class: "mid", choices: pairs(["Not checked", "True", "False"]) })), td(edit(x, "name", "text", { class: "wider", label: "Assumption" })), todo(x), td(worry(x)), td(remove(project.assumptions, x)))), "No assumptions written down."),
    h("div", { class: "row" }, add("Add assumption", "assumptions", "a", { name: "New assumption", status: "Not checked" })),
    h("h2", {}, "Needed from others"),
    table(["Status", "What we need", "From", "Action", "Owner", "Needed by", ""], project.dependencies.map((x) => h("tr", { class: x.status === "Received" ? "off" : "" },
      td(edit(x, "status", "select", { class: "mid", choices: pairs(["Waiting", "Received"]) })), td(edit(x, "name", "text", { class: "wider", label: "What we need" })), td(edit(x, "from", "text", { class: "mid" })), todo(x), td(remove(project.dependencies, x)))), "Not waiting for anyone."),
    h("div", { class: "row" }, add("Add dependency", "dependencies", "d", { name: "New dependency", from: "", status: "Waiting" })),
  ];
}
