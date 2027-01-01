// The open project, and small helpers that every page uses to draw itself.
import * as L from "./logic.js";
import { sample } from "./sample.js";
import { toCsv, fromCsv } from "./csv.js";

const KEY = "delivery-hub";
const $ = (id) => document.getElementById(id);

// ---------- The open project ----------

/** Pages read this directly. Only `use` replaces it. */
export let project = load();
export function use(next) { project = next; save(); }

function load() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return L.clean(JSON.parse(saved));
  } catch { /* Storage is blocked or unreadable, so start with the sample */ }
  return sample();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(project)); } catch { say("This browser won't save your work. Use Save file."); }
}
let timer;
export function say(words) {
  $("message").textContent = words;
  $("message").classList.add("on");
  clearTimeout(timer);
  timer = setTimeout(() => $("message").classList.remove("on"), 4000);
}

// ---------- Redrawing ----------

let draw = () => {};
/** app.js passes in the function that draws the current page. */
export const onDraw = (f) => { draw = f; };

// A redraw replaces buttons, so it waits until a press has finished. Otherwise a click could be lost.
let pressed = false, waiting = false;
const redraw = () => { waiting = false; draw(); };
addEventListener("pointerdown", () => { pressed = true; }, true);
for (const name of ["pointerup", "pointercancel"]) addEventListener(name, () => { pressed = false; if (waiting) setTimeout(redraw); }, true);

/** Call this after changing anything in the project. */
export function changed() { save(); if (pressed) waiting = true; else setTimeout(redraw); }

/** Go to a page. The page name is in the address, so any page can be linked to. */
export function open(page) { if (location.hash === "#" + page) draw(); else location.hash = page; scrollTo(0, 0); }

// ---------- Drawing helpers ----------

/** Make an element. Text is always added as text, so nothing a user types can run as code. */
export function h(tag, options = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(options)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "style") Object.assign(e.style, v);
    else if (k === "value") e.value = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  if (tag === "select") e.value = options.value;
  return e;
}
export const button = (label, action, style = "") => h("button", { class: "b " + style, type: "button", onclick: action }, label);
export const badge = (level, words = level) => h("span", { class: "badge " + level }, String(words));
export const card = (title, main, note) => h("div", { class: "card" }, h("span", {}, title), h("strong", {}, main), h("small", {}, note));
export const title = (name, lead) => [h("h1", {}, name), h("p", { class: "lead" }, lead)];
export const table = (heads, rows, empty = "Nothing here yet.") => h("div", { class: "scroll" }, rows.length
  ? h("table", {}, h("tr", {}, heads.map((x) => h("th", { class: x.startsWith("#") ? "n" : "" }, x.replace("#", "")))), rows)
  : h("div", { class: "empty" }, empty));
export const td = (...c) => h("td", {}, c);
export const num = (x) => h("td", { class: "n" }, x);

export const money = (v) => v === null ? "n/a" : `${project.currency} ${Math.round(v).toLocaleString("en-IN")}`;
export const date = (d) => d ? L.toDate(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "no date";
export const shortDate = (d) => L.toDate(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const lastDay = (finish) => L.workday(project.start, Math.max(0, Math.ceil(finish) - 1));
export const person = (id) => project.people.find((p) => p.id === id)?.name ?? "Nobody";
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const freshId = (kind, items) => { let n = items.length + 1; while (items.some((x) => x.id === kind + n)) n++; return kind + n; };

/** An input tied to one value. A change that breaks the plan is undone with a message. */
export function edit(item, key, type = "text", options = {}) {
  const label = options.label ?? key, id = `${item.id ?? "project"}.${key}`;
  const change = (e) => {
    const before = item[key];
    let v = e.target.value;
    if (type === "number") {
      if (v === "" || !Number.isFinite(+v)) { draw(); return; }
      v = Math.min(Math.max(+v, options.min ?? 0), options.max ?? 1e12);
      if (options.whole) v = Math.round(v);
    }
    if (type === "date" && !v && !options.optional) { draw(); return; }
    item[key] = options.numeric ? +v : v;
    try { L.schedule(project.tasks); } catch (problem) { item[key] = before; say(problem.message); }
    changed();
  };
  const common = { "data-id": id, "aria-label": label, onchange: change, class: options.class };
  if (type === "select") return h("select", { ...common, value: String(item[key]) }, options.choices.map(([v, words]) => h("option", { value: String(v) }, words)));
  if (type === "textarea") return h("textarea", { ...common, rows: 3, value: item[key] });
  return h("input", { ...common, type, value: item[key], min: options.min ?? (type === "number" ? 0 : undefined), max: options.max, step: type === "number" ? "any" : undefined });
}
export const field = (words, input, long) => h("label", { class: "field" + (long ? " long" : "") }, words, input);
export const remove = (items, item, after) => h("button", { class: "x", type: "button", title: "Delete", "aria-label": "Delete " + item.name, onclick: () => {
  items.splice(items.indexOf(item), 1); after?.(); changed(); say(`Deleted "${item.name}"`);
} }, "×");

/** Choices for an owner picker. */
export const owners = () => [["", "Nobody"], ...project.people.map((p) => [p.id, p.name])];
export const pairs = (words) => words.map((w) => [w, w]);
export const ONE_TO_FIVE = [1, 2, 3, 4, 5].map((n) => [n, String(n)]);

/** An element for a chart. */
export function svg(tag, options = {}, ...children) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(options)) e.setAttribute(k, v);
  e.append(...children.flat());
  return e;
}

/** Buttons to take one list out to a spreadsheet and bring it back. */
export function spreadsheet(kind) {
  return [
    button("Download CSV", () => download(toCsv(project, kind), `${kind}.csv`, "text/csv")),
    h("label", { class: "b" }, "Import CSV", h("input", { type: "file", accept: ".csv,text/csv", hidden: true, onchange: async (e) => {
      try {
        const r = fromCsv(project, kind, await e.target.files[0].text());
        use(r.project); draw();
        say(`Added ${r.added}, updated ${r.updated}.${r.skipped ? ` ${plural(r.skipped, "cell")} couldn't be read and ${r.skipped === 1 ? "was" : "were"} left out.` : ""}`);
      } catch (problem) { say(problem.message); }
      e.target.value = "";
    } })),
  ];
}

export function download(words, name, type) {
  const link = h("a", { href: URL.createObjectURL(new Blob([words], { type })), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
