import * as L from "../logic.js";
import { project, changed, h, button, title, table, td, freshId, edit, remove, pairs } from "../ui.js";

const LEVEL = pairs(["High", "Low"]);

export default function Stakeholders() {
  const group = (power, interest) => project.stakeholders.filter((s) => s.power === power && s.interest === interest);
  const square = (power, interest) => h("div", {}, h("h3", {}, L.approach({ power, interest })), h("small", {}, `${power} power, ${interest.toLowerCase()} interest`),
    group(power, interest).map((s) => h("div", { class: "tile" }, s.name, h("small", {}, s.view))));
  return [
    ...title("Stakeholders", "Who can help or stop the project, and how to work with each of them."),
    h("div", { class: "board two" }, square("High", "Low"), square("High", "High"), square("Low", "Low"), square("Low", "High")),
    h("h2", {}, "Everyone involved"),
    table(["Name", "Role", "Power", "Interest", "View", "What we do", ""], project.stakeholders.map((s) => h("tr", {},
      td(edit(s, "name", "text", { class: "wide", label: "Stakeholder" })), td(edit(s, "role", "text", { class: "mid" })), td(edit(s, "power", "select", { choices: LEVEL })), td(edit(s, "interest", "select", { choices: LEVEL })),
      td(edit(s, "view", "select", { class: "mid", choices: pairs(["Supports it", "Neutral", "Against it"]) })), td(edit(s, "plan", "text", { class: "wider", label: "What we do" })), td(remove(project.stakeholders, s)))), "Add the first person or group."),
    h("div", { class: "row" }, button("Add stakeholder", () => {
      project.stakeholders.push({ id: freshId("h", project.stakeholders), name: "New stakeholder", role: "", power: "High", interest: "High", view: "Neutral", plan: "" }); changed();
    }, "main")),
  ];
}
