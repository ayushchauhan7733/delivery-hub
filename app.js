// The screens. Every number comes from logic.js.
import * as L from "./logic.js";
import { sample } from "./sample.js";

const KEY = "delivery-hub";
const $ = (id) => document.getElementById(id);
let project = load(), view = "Overview";

// ---------- Saving ----------

function load() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return L.clean(JSON.parse(saved));
  } catch { /* Storage is blocked or unreadable, so start with the sample */ }
  return sample();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(project)); } catch { say("This browser won't save your work. Use Save to file."); }
}
let timer;
function say(words) {
  $("message").textContent = words;
  $("message").classList.add("on");
  clearTimeout(timer);
  timer = setTimeout(() => $("message").classList.remove("on"), 4000);
}

// ---------- Drawing helpers ----------

/** Make an element. Text is always added as text, so nothing a user types can run as code. */
function h(tag, options = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(options)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "style") Object.assign(e.style, v);
    else if (k === "value") e.value = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  if (tag === "select") e.value = options.value;
  return e;
}
const button = (label, action, style = "") => h("button", { class: "b " + style, type: "button", onclick: action }, label);
const badge = (level, words = level) => h("span", { class: "badge " + level }, String(words));
const card = (title, main, note) => h("div", { class: "card" }, h("span", {}, title), h("strong", {}, main), h("small", {}, note));
const title = (name, lead) => [h("h1", {}, name), h("p", { class: "lead" }, lead)];
const table = (heads, rows, empty = "Nothing here yet.") => h("div", { class: "scroll" }, rows.length
  ? h("table", {}, h("tr", {}, heads.map((x) => h("th", { class: x.startsWith("#") ? "n" : "" }, x.replace("#", "")))), rows)
  : h("div", { class: "empty" }, empty));
const td = (...c) => h("td", {}, c), num = (x) => h("td", { class: "n" }, x);

const money = (v) => v === null ? "n/a" : `${project.currency} ${Math.round(v).toLocaleString("en-IN")}`;
const date = (d) => d ? L.toDate(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "no date";
const shortDate = (d) => L.toDate(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const lastDay = (finish) => L.workday(project.start, Math.max(0, Math.ceil(finish) - 1));
const person = (id) => project.people.find((p) => p.id === id)?.name ?? "Nobody";
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const freshId = (kind, items) => { let n = items.length + 1; while (items.some((x) => x.id === kind + n)) n++; return kind + n; };

/** An input tied to one value. A change that breaks the plan is undone with a message. */
function edit(item, key, type = "text", options = {}) {
  const label = options.label ?? key, id = `${item.id ?? "project"}.${key}`;
  const change = (e) => {
    const before = item[key];
    let v = e.target.value;
    if (type === "number") {
      if (v === "" || !Number.isFinite(+v)) { render(); return; }
      v = Math.min(Math.max(+v, options.min ?? 0), options.max ?? 1e12);
      if (options.whole) v = Math.round(v);
    }
    if (type === "date" && !v && !options.optional) { render(); return; }
    item[key] = options.numeric ? +v : v;
    try { L.schedule(project.tasks); } catch (problem) { item[key] = before; say(problem.message); }
    changed();
  };
  const common = { "data-id": id, "aria-label": label, onchange: change, class: options.class };
  if (type === "select") return h("select", { ...common, value: String(item[key]) }, options.choices.map(([v, words]) => h("option", { value: String(v) }, words)));
  return h("input", { ...common, type, value: item[key], min: options.min ?? (type === "number" ? 0 : undefined), max: options.max, step: type === "number" ? "any" : undefined });
}
const field = (words, input, long) => h("label", { class: "field" + (long ? " long" : "") }, words, input);
const remove = (items, item, after) => h("button", { class: "x", type: "button", title: "Delete", "aria-label": "Delete " + item.name, onclick: () => {
  items.splice(items.indexOf(item), 1); after?.(); changed(); say(`Deleted "${item.name}"`);
} }, "×");

// ---------- Redrawing ----------

// A redraw replaces buttons, so it waits until a press has finished. Otherwise a click could be lost.
let pressed = false, waiting = false;
addEventListener("pointerdown", () => { pressed = true; }, true);
for (const name of ["pointerup", "pointercancel"]) addEventListener(name, () => { pressed = false; if (waiting) setTimeout(render); }, true);
function changed() { save(); if (pressed) waiting = true; else setTimeout(render); }

function render() {
  waiting = false;
  const focus = document.activeElement?.dataset?.id;
  $("nav").replaceChildren(...Object.keys(views).map((name) => h("button", { type: "button", "data-id": "nav." + name, "aria-current": name === view ? "page" : null, onclick: () => open(name) }, name)));
  $("view").replaceChildren(...views[name()]().flat().filter(Boolean));
  if (focus) document.querySelector(`[data-id="${CSS.escape(focus)}"]`)?.focus();
}
const name = () => view;
function open(next) { view = next; render(); scrollTo(0, 0); }

// ---------- Screens ----------

const facts = () => {
  const today = L.elapsed(project), { plan, length } = L.schedule(project.tasks, today);
  return { today, plan, length, health: L.health(project), people: L.workload(project.people, project.tasks, plan) };
};

/** The things that need action, most serious first. */
function actions(f) {
  const out = [], { ev } = f.health;
  const late = project.risks.filter((r) => r.status === "Open" && r.due && r.due < project.statusDate);
  late.forEach((r) => out.push(["Red", `Risk action is overdue: ${r.action || r.name} (${person(r.owner)}, due ${shortDate(r.due)})`, "Risks"]));
  project.risks.filter((r) => r.status === "Open" && L.riskLevel(L.riskScore(r)) === "Red" && !late.includes(r))
    .forEach((r) => out.push(["Red", `High risk: ${r.name}`, "Risks"]));
  if (ev.slip > 0) {
    const cause = project.tasks.filter((t) => t.progress < 100 && f.plan[t.id].critical && f.plan[t.id].start <= f.today)[0];
    out.push([ev.slip > 10 ? "Red" : "Amber", `Finish has moved ${plural(ev.slip, "working day")} later than agreed${cause ? `. "${cause.name}" is setting the date` : ""}`, "Plan"]);
  }
  if (ev.forecast && project.limit && ev.forecast > project.limit) out.push(["Red", `Forecast cost is ${money(ev.forecast - project.limit)} over the spending limit`, "Budget"]);
  else if (ev.cpi && ev.cpi < 0.95) out.push(["Amber", `Each ${project.currency} 1 spent is producing ${ev.cpi.toFixed(2)} of planned work`, "Budget"]);
  f.people.overloads.slice(0, 4).forEach((o) => {
    const covered = o.helpers.reduce((s, x) => s + x.room, 0) >= o.over - 0.01;
    out.push([covered ? "Amber" : "Red", `${o.person.name} is ${o.over.toFixed(1)} days over in the week of ${shortDate(L.workday(project.start, o.week * 5))}. ` +
      (covered ? `${o.helpers[0].name} has room` : "Nobody in the same role can cover it"), "People"]);
  });
  project.tasks.filter((t) => !project.people.some((p) => p.id === t.owner)).forEach((t) => out.push(["Amber", `"${t.name}" has no owner`, "Plan"]));
  return out.sort((a, b) => (a[0] === "Red" ? 0 : 1) - (b[0] === "Red" ? 0 : 1));
}

function healthCards(f) {
  const { ev } = f.health, red = project.risks.filter((r) => r.status === "Open").length;
  return h("div", { class: "cards" },
    card("Schedule", badge(f.health.Schedule), `Finish ${date(lastDay(f.length))}, ${ev.slip > 0 ? plural(ev.slip, "working day") + " late" : "on or ahead of plan"}`),
    card("Budget", badge(f.health.Budget), `Forecast ${money(ev.forecast ?? ev.budget)}, limit ${money(project.limit)}`),
    card("People", badge(f.health.People), f.people.overloads.length ? plural(f.people.overloads.length, "overloaded week") : "Nobody is overloaded"),
    card("Risks", badge(f.health.Risks), plural(red, "open risk")));
}

const views = {
  Overview() {
    const f = facts(), list = actions(f);
    const done = project.tasks.length ? project.tasks.reduce((s, t) => s + t.days * t.progress, 0) / Math.max(1, project.tasks.reduce((s, t) => s + t.days, 0)) : 0;
    return [
      ...title(project.name, `Status at ${date(project.statusDate)}. ${Math.round(done)}% of the work is done.`),
      healthCards(f),
      h("h2", {}, "What needs attention"),
      list.length ? h("ul", { class: "todo" }, list.map(([level, words, where]) => h("li", {}, badge(level), h("span", {}, words), button("Open " + where.toLowerCase(), () => open(where)))))
        : h("div", { class: "card" }, "Nothing needs attention."),
      h("h2", {}, "Project details"),
      h("div", { class: "row" },
        field("Project name", edit(project, "name"), true), field("Start", edit(project, "start", "date")),
        field("Status date", edit(project, "statusDate", "date")), field("Deadline", edit(project, "deadline", "date", { optional: true })),
        field("Spending limit", edit(project, "limit", "number")), field("Currency", edit(project, "currency"))),
      h("div", { class: "row" }, button("Set status date to today", () => { project.statusDate = L.toText(new Date()); changed(); })),
    ];
  },

  Ideas() {
    const rows = L.rankIdeas(project.ideas, project.capacity), used = rows.filter((r) => r.fits).reduce((s, r) => s + r.idea.effort, 0);
    return [
      ...title("Ideas", "Score each idea, then see which ones fit. Score = people reached × impact × confidence ÷ effort (the RICE method)."),
      h("div", { class: "row" }, field("Capacity (person-months)", edit(project, "capacity", "number")), h("span", {}, `${used} of ${project.capacity} used by the ideas that fit`)),
      table(["Idea", "#Reach", "Impact", "#Confidence %", "#Effort (months)", "#Score", "Fits?", "Roadmap", "", ""], rows.map(({ idea, score, fits }) => h("tr", { class: fits ? "" : "off" },
        td(edit(idea, "name", "text", { class: "wide", label: "Idea" })), td(edit(idea, "reach", "number")),
        td(edit(idea, "impact", "select", { class: "mid", numeric: true, choices: [[3, "Massive"], [2, "High"], [1, "Medium"], [0.5, "Low"], [0.25, "Tiny"]] })),
        td(edit(idea, "confidence", "number", { max: 100 })), td(edit(idea, "effort", "number")), num(score.toFixed(0)), td(fits ? "Yes" : "No"),
        td(edit(idea, "stage", "select", { class: "mid", label: "Roadmap stage", choices: L.STAGES.map((s) => [s, s]) })),
        td(button("Make a task", () => {
          project.tasks.push({ ...L.newTask(freshId("t", project.tasks)), name: idea.name }); changed(); say(`Added "${idea.name}" to the plan`);
        })), td(remove(project.ideas, idea)))), "Add your first idea."),
      h("div", { class: "row" }, button("Add idea", () => { project.ideas.push({ id: freshId("i", project.ideas), name: "New idea", reach: 100, impact: 1, confidence: 50, effort: 1, stage: "Idea" }); changed(); }, "main")),
    ];
  },

  Roadmap() {
    const ranked = L.rankIdeas(project.ideas, project.capacity);
    return [
      ...title("Roadmap", "What comes now, next and later. No dates, because later items will change."),
      h("div", { class: "board" }, ["Now", "Next", "Later"].map((stage, i, all) => h("div", {}, h("h3", {}, stage),
        ranked.filter((r) => r.idea.stage === stage).map(({ idea, score }) => h("div", { class: "tile" }, idea.name, h("small", {}, `Score ${score.toFixed(0)}, ${plural(idea.effort, "month")}`),
          h("div", { class: "row" }, all.filter((s) => s !== stage).map((s) => button(`Move to "${s}"`, () => { idea.stage = s; changed(); })))))))),
      h("p", { class: "lead", style: { marginTop: "16px" } }, `${plural(project.ideas.filter((x) => x.stage === "Idea").length, "idea")} not on the roadmap yet.`),
    ];
  },

  Plan() {
    const f = facts(), runs = project.tasks.length ? L.simulate(project.tasks, f.today) : [];
    const end = Math.max(f.length, project.baseline?.length ?? 0, f.today, 5), at = (x) => `${100 * x / end}%`;
    const step = 5 * Math.max(1, Math.ceil(end / 5 / 9)), limit = project.deadline ? L.workdaysBetween(project.start, project.deadline) : null;
    const chance = limit !== null && runs.length ? runs.filter((x) => x <= limit + 1e-9).length / runs.length : null;
    return [
      ...title("Plan", "Dates are worked out from durations and dependencies. Unfinished work is moved forward from the status date."),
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
        })),
    ];
  },

  Board() {
    const columns = [["To do", (t) => t.progress === 0, 0], ["Doing", (t) => t.progress > 0 && t.progress < 100, 50], ["Done", (t) => t.progress >= 100, 100]];
    return [
      ...title("Board", "The same tasks as the plan, by status. Moving a card updates its progress."),
      h("div", { class: "board" }, columns.map(([label, test]) => { const mine = project.tasks.filter(test);
        return h("div", {}, h("h3", {}, `${label} (${mine.length})`), mine.map((t) => h("div", { class: "tile" }, t.name, h("small", {}, `${person(t.owner)}, ${t.progress}% done`),
          h("div", { class: "row" }, columns.filter(([l]) => l !== label).map(([l, , value]) => button(`Move to "${l}"`, () => { t.progress = value; changed(); })))))); })),
    ];
  },

  People() {
    const { people: w } = facts();
    const names = Array.from({ length: w.weeks }, (_, i) => shortDate(L.workday(project.start, i * 5)));
    return [
      ...title("People", "Planned work as a share of each person's available time. Red is over 100%."),
      project.people.length > 0 && h("div", { class: "scroll" }, h("table", { class: "heat" }, h("tr", {}, h("th", {}, "Week of"), names.map((n) => h("th", {}, n))),
        project.people.map((p) => h("tr", {}, h("td", { class: "who" }, `${p.name} (${p.role || "no role"})`), w.load[p.id].map((d) => {
          const full = w.limit(p), share = full > 0 ? d / full : d > 0 ? 9.99 : 0;
          return h("td", { class: share > 1.002 ? "l3" : share >= 0.8 ? "l2" : share >= 0.01 ? "l1" : "l0" }, d ? `${Math.round(100 * share)}%` : "");
        }))))),
      h("h2", {}, "Overloads"),
      w.overloads.length ? h("ul", { class: "todo" }, w.overloads.map((o) => { const room = o.helpers.reduce((s, x) => s + x.room, 0), ok = room >= o.over - 0.01;
        return h("li", {}, badge(ok ? "Amber" : "Red", ok ? "Can move" : "No cover"), h("span", {}, `${o.person.name}, week of ${names[o.week]}: ${o.over.toFixed(1)} days over. ` +
          (o.helpers.length ? o.helpers.map((x) => `${x.name} has ${x.room.toFixed(1)} days free`).join(", ") : `No other ${o.person.role || "person in this role"} has room`))); })) : h("div", { class: "card" }, "Nobody is overloaded."),
      h("h2", {}, "Team"),
      table(["Name", "Role", "#Available %", "#Cost per day", ""], project.people.map((p) => h("tr", {}, td(edit(p, "name", "text", { class: "mid" })), td(edit(p, "role", "text", { class: "mid" })),
        td(edit(p, "available", "number", { max: 100 })), td(edit(p, "rate", "number", { label: "Cost per day" })), td(remove(project.people, p)))), "Add your team."),
      h("div", { class: "row" }, button("Add person", () => { project.people.push({ id: freshId("p", project.people), name: "New person", role: "", available: 100, rate: 0 }); changed(); }, "main")),
    ];
  },

  Budget() {
    const ev = L.earnedValue(project), base = project.baseline?.tasks ?? {};
    return [
      ...title("Budget", "People cost comes from the plan: days × share of time × cost per day. Add other costs and what has been spent."),
      h("div", { class: "cards" },
        card("Budget", money(ev.budget), project.baseline ? "From the agreed plan" : "From the current plan"),
        card("Spent", money(ev.spent), `Work finished is worth ${money(ev.earned)}`),
        card("Forecast at the end", money(ev.forecast ?? ev.budget), `Limit ${money(project.limit)}`),
        card("Cost index (CPI)", ev.cpi === null ? "n/a" : ev.cpi.toFixed(2), "Below 1 means over cost"),
        card("Schedule index (SPI)", ev.spi === null ? "n/a" : ev.spi.toFixed(2), "Below 1 means behind plan")),
      h("h2", {}, "Cost by task"),
      table(["Task", "#People cost", "#Other costs", "#Planned total", "#Agreed budget", "#Spent", "#Spent vs work done"], project.tasks.map((t) => {
        const total = L.taskCost(t, project.people), agreed = base[t.id]?.cost ?? total, gap = t.spent - agreed * t.progress / 100;
        return h("tr", {}, td(t.name), num(money(total - t.other)), td(edit(t, "other", "number", { label: "Other costs" })), num(money(total)), num(money(agreed)), td(edit(t, "spent", "number")),
          h("td", { class: "n", style: { color: gap > 0.5 ? "var(--red)" : "" } }, t.spent || t.progress ? `${gap > 0 ? "+" : ""}${Math.round(gap).toLocaleString("en-IN")}` : "")); }), "Add tasks on the Plan page first."),
      h("div", { class: "row" }, field("Spending limit", edit(project, "limit", "number"))),
    ];
  },

  Risks() {
    const five = [1, 2, 3, 4, 5].map((n) => [n, String(n)]);
    const rows = [...project.risks].sort((a, b) => (a.status === b.status ? L.riskScore(b) - L.riskScore(a) : a.status === "Open" ? -1 : 1));
    return [
      ...title("Risks", "Score = probability × impact, each from 1 to 5. 15 or more is red, 8 or more is amber."),
      table(["Score", "Risk", "Probability", "Impact", "Action", "Owner", "Due", "Status", ""], rows.map((r) => h("tr", { class: r.status === "Closed" ? "off" : "" },
        td(badge(L.riskLevel(L.riskScore(r)), L.riskScore(r))), td(edit(r, "name", "text", { class: "wider", label: "Risk" })), td(edit(r, "probability", "select", { numeric: true, choices: five })), td(edit(r, "impact", "select", { numeric: true, choices: five })),
        td(edit(r, "action", "text", { class: "wider" })), td(edit(r, "owner", "select", { class: "mid", choices: [["", "Nobody"], ...project.people.map((p) => [p.id, p.name])] })),
        td(edit(r, "due", "date", { optional: true })), td(edit(r, "status", "select", { class: "mid", choices: [["Open", "Open"], ["Closed", "Closed"]] })), td(remove(project.risks, r)))), "Add your first risk."),
      h("div", { class: "row" }, button("Add risk", () => { project.risks.push({ id: freshId("r", project.risks), name: "New risk", probability: 3, impact: 3, action: "", owner: "", due: "", status: "Open" }); changed(); }, "main")),
    ];
  },

  Report() {
    const f = facts(), { ev } = f.health, now = project.tasks.filter((t) => t.progress > 0 && t.progress < 100), list = actions(f);
    const next = project.tasks.filter((t) => t.progress === 0).sort((a, b) => f.plan[a.id].start - f.plan[b.id].start).slice(0, 3);
    return [
      h("div", { class: "row noprint" }, button("Print or save as PDF", () => print(), "main")),
      ...title(`${project.name}: status report`, date(project.statusDate)),
      healthCards(f),
      h("h2", {}, "Needs attention"), list.length ? h("ul", { class: "todo" }, list.map(([level, words]) => h("li", {}, badge(level), h("span", {}, words)))) : h("p", {}, "Nothing."),
      h("h2", {}, "In progress and next"),
      table(["Task", "Owner", "#Done", "Forecast finish"], [...now, ...next].map((t) => h("tr", {}, td(t.name), td(person(t.owner)), num(t.progress + "%"), td(date(lastDay(f.plan[t.id].finish))))), "No open tasks."),
      h("h2", {}, "Money"),
      table(["Budget", "Spent", "Forecast at the end", "Limit"], [h("tr", {}, [ev.budget, ev.spent, ev.forecast ?? ev.budget, project.limit].map((v) => td(money(v))))]),
      h("h2", {}, "Top risks"),
      table(["Score", "Risk", "Action", "Owner", "Due"], project.risks.filter((r) => r.status === "Open").sort((a, b) => L.riskScore(b) - L.riskScore(a)).slice(0, 5)
        .map((r) => h("tr", {}, td(badge(L.riskLevel(L.riskScore(r)), L.riskScore(r))), td(r.name), td(r.action), td(person(r.owner)), td(date(r.due)))), "No open risks."),
    ];
  },
};

/** The "starts after" picker: chosen tasks with a way to remove them, and a list to add more. */
function after(t) {
  const names = Object.fromEntries(project.tasks.map((x) => [x.id, x.name]));
  const set = (next) => { const before = t.after; t.after = next; try { L.schedule(project.tasks); } catch { t.after = before; say("That would make tasks wait for each other in a circle"); } changed(); };
  return h("div", { class: "mid" }, t.after.filter((d) => names[d]).map((d) => h("div", { style: { whiteSpace: "nowrap" } }, names[d],
    h("button", { class: "x", type: "button", "aria-label": `Stop waiting for ${names[d]}`, onclick: () => set(t.after.filter((x) => x !== d)) }, "×"))),
  h("select", { "aria-label": "Add a task to wait for", "data-id": t.id + ".after", value: "", onchange: (e) => set([...t.after, e.target.value]) },
    h("option", { value: "" }, "Add…"), project.tasks.filter((x) => x !== t && !t.after.includes(x.id)).map((x) => h("option", { value: x.id }, x.name))));
}

// ---------- Files ----------

$("files").append(
  button("Save to file", () => {
    const link = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(project, null, 2)], { type: "application/json" })), download: (project.name.replace(/[^\w -]/g, "") || "project") + ".json" });
    link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }),
  h("label", { class: "b" }, "Open a file", h("input", { type: "file", accept: ".json", hidden: true, onchange: async (e) => {
    try { project = L.clean(JSON.parse(await e.target.files[0].text())); save(); open("Overview"); say("Opened " + project.name); }
    catch (problem) { say(problem instanceof SyntaxError ? "That file can't be read" : problem.message); }
    e.target.value = "";
  } })),
  button("New project", () => { if (confirm("Start an empty project? Save this one to a file first if you want to keep it.")) { project = L.clean({ name: "My project", tasks: [] }); save(); open("Overview"); } }),
  button("Show the sample", () => { if (confirm("Replace what's here with the sample project?")) { project = sample(); save(); open("Overview"); } }),
);
render();
