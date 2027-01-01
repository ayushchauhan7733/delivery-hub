import * as L from "../logic.js";
import { project, say, changed, h, button, badge, title, table, td, plural, freshId, edit, remove, owners, pairs, ONE_TO_FIVE, spreadsheet } from "../ui.js";

let picked = null; // a square on the heatmap, such as "4x3"

/** Probability up the side, impact along the bottom. Press a square to see only its risks. */
function heatmap(open) {
  const square = (p, i) => {
    const count = open.filter((r) => r.probability === p && r.impact === i).length, key = `${p}x${i}`;
    return h("td", {}, h("button", { type: "button", class: `cell ${L.riskLevel(p * i)}${count ? "" : " none"}`, "data-id": "heat." + key, "aria-pressed": String(picked === key),
      "aria-label": `Probability ${p}, impact ${i}: ${plural(count, "risk")}`, onclick: () => { picked = picked === key ? null : key; changed(); } }, count || ""));
  };
  return h("div", { class: "scroll matrix" }, h("table", {}, [5, 4, 3, 2, 1].map((p) => h("tr", {}, h("th", {}, p === 5 ? "Probability 5" : p), [1, 2, 3, 4, 5].map((i) => square(p, i)))),
    h("tr", {}, h("th", {}, ""), [1, 2, 3, 4, 5].map((i) => h("th", {}, i === 1 ? "Impact 1" : i)))));
}

export default function Risks() {
  const open = project.risks.filter((r) => r.status === "Open");
  const rows = project.risks.filter((r) => !picked || (r.status === "Open" && `${r.probability}x${r.impact}` === picked))
    .sort((a, b) => (a.status === b.status ? L.riskScore(b) - L.riskScore(a) : a.status === "Open" ? -1 : 1));
  const happened = (r) => {
    project.issues.push({ id: freshId("q", project.issues), name: r.name, severity: { Red: "High", Amber: "Medium", Green: "Low" }[L.riskLevel(L.riskScore(r))], action: r.action, owner: r.owner, due: r.due, status: "Open" });
    r.status = "Closed"; changed(); say("Moved to the Issues page");
  };
  return [
    ...title("Risks", "Things that might go wrong. Score = probability × impact, each from 1 to 5. 15 or more is red, 8 or more is amber."),
    heatmap(open),
    h("p", { class: "lead note" }, picked ? "Showing one square. " : "Numbers are open risks. Press a square to see only those risks. ", picked && button("Show all risks", () => { picked = null; changed(); })),
    table(["Score", "Risk", "Probability", "Impact", "Action", "Owner", "Due", "Status", "", ""], rows.map((r) => h("tr", { class: r.status === "Closed" ? "off" : "" },
      td(badge(L.riskLevel(L.riskScore(r)), L.riskScore(r))), td(edit(r, "name", "text", { class: "wider", label: "Risk" })), td(edit(r, "probability", "select", { numeric: true, choices: ONE_TO_FIVE })), td(edit(r, "impact", "select", { numeric: true, choices: ONE_TO_FIVE })),
      td(edit(r, "action", "text", { class: "wider" })), td(edit(r, "owner", "select", { class: "mid", choices: owners() })),
      td(edit(r, "due", "date", { optional: true })), td(edit(r, "status", "select", { class: "mid", choices: pairs(["Open", "Closed"]) })),
      td(r.status === "Open" && button("It happened", () => happened(r))), td(remove(project.risks, r)))), picked ? "No open risks in this square." : "Add your first risk."),
    h("div", { class: "row" }, button("Add risk", () => { picked = null; project.risks.push({ id: freshId("r", project.risks), name: "New risk", probability: 3, impact: 3, action: "", owner: "", due: "", status: "Open" }); changed(); }, "main"), spreadsheet("risks")),
  ];
}
