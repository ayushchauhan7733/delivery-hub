// The menu, and drawing the current page. Each page has its own file in pages/.
import * as L from "./logic.js";
import { project, use, say, onDraw, open, h, button, download } from "./ui.js";
import { sample } from "./sample.js";
import Overview from "./pages/overview.js";
import Ideas from "./pages/ideas.js";
import Charter from "./pages/charter.js";
import Stakeholders from "./pages/stakeholders.js";
import Roadmap from "./pages/roadmap.js";
import Breakdown from "./pages/breakdown.js";
import Schedule from "./pages/schedule.js";
import People from "./pages/people.js";
import RACI from "./pages/raci.js";
import Budget from "./pages/budget.js";
import Backlog from "./pages/backlog.js";
import Sprints from "./pages/sprints.js";
import Board from "./pages/board.js";
import Risks from "./pages/risks.js";
import Issues from "./pages/issues.js";
import Changes from "./pages/changes.js";
import Report from "./pages/report.js";
import Close from "./pages/close.js";

const MENU = {
  "": { Overview },
  Start: { Ideas, Charter, Stakeholders },
  Plan: { Roadmap, Breakdown, Schedule, People, RACI, Budget },
  Build: { Backlog, Sprints, Board },
  Control: { Risks, Issues, Changes },
  Finish: { Report, Close },
};
const PAGES = Object.assign({}, ...Object.values(MENU));
const $ = (id) => document.getElementById(id);
const current = () => { const page = location.hash.slice(1); return Object.hasOwn(PAGES, page) ? page : "Overview"; };

function render() {
  const view = current(), focus = document.activeElement?.dataset?.id;
  $("nav").replaceChildren(...Object.entries(MENU).map(([group, pages]) => h("div", {}, group && h("h2", {}, group),
    Object.keys(pages).map((page) => h("a", { href: "#" + page, "data-id": "nav." + page, "aria-current": page === view ? "page" : null }, page)))));
  // On a phone the menu is a single picker
  $("pick").replaceChildren(h("select", { "aria-label": "Go to page", "data-id": "pick", value: view, onchange: (e) => open(e.target.value) },
    Object.entries(MENU).map(([group, pages]) => h("optgroup", { label: group || "Summary" }, Object.keys(pages).map((page) => h("option", { value: page }, page))))));
  $("view").replaceChildren(...PAGES[view]().flat().filter(Boolean));
  document.title = `${view} | Delivery Hub`;
  if (focus) document.querySelector(`[data-id="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
}

const start = (next) => { use(next); open("Overview"); };
$("files").append(
  button("Save file", () => download(JSON.stringify(project, null, 2), (project.name.replace(/[^\w -]/g, "") || "project") + ".json", "application/json")),
  h("label", { class: "b" }, "Open file", h("input", { type: "file", accept: ".json", hidden: true, onchange: async (e) => {
    try { start(L.clean(JSON.parse(await e.target.files[0].text()))); say("Opened " + project.name); }
    catch (problem) { say(problem instanceof SyntaxError ? "That file can't be read" : problem.message); }
    e.target.value = "";
  } })),
  button("New", () => { if (confirm("Start an empty project? Save this one to a file first if you want to keep it.")) start(L.clean({ name: "My project", tasks: [] })); }),
  button("Sample", () => { if (confirm("Replace what's here with the sample project?")) start(sample()); }),
);
onDraw(render);
addEventListener("hashchange", () => { render(); scrollTo(0, 0); });
render();
