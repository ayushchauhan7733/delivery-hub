// All calculations live here, with no page code, so they can be tested on their own.

const DAY = 86400000;
export const toDate = (text) => new Date(text + "T00:00:00Z");
export const toText = (date) => date.toISOString().slice(0, 10);
const isWeekend = (date) => date.getUTCDay() === 0 || date.getUTCDay() === 6;

/** The date that is `n` working days after the first working day on or after `start`. */
export function workday(start, n) {
  let date = toDate(start);
  while (isWeekend(date)) date = new Date(+date + DAY);
  for (let left = n; left > 0;) {
    date = new Date(+date + DAY);
    if (!isWeekend(date)) left--;
  }
  return toText(date);
}

/** Working days from `start` up to and including `end`. Zero if `end` is earlier. */
export function workdaysBetween(start, end) {
  let count = 0;
  for (let d = +toDate(start); d <= +toDate(end); d += DAY) if (!isWeekend(new Date(d))) count++;
  return count;
}

// ---------- Product: which ideas are worth doing ----------

export const rice = (idea) => idea.effort > 0 ? idea.reach * idea.impact * (idea.confidence / 100) / idea.effort : 0;

/** Ideas ranked by score, marking those that fit in the capacity when taken from the top. */
export function rankIdeas(ideas, capacity) {
  let used = 0;
  return ideas.map((idea) => ({ idea, score: rice(idea) }))
    .sort((a, b) => b.score - a.score)
    .map((row) => {
      const fits = row.idea.stage !== "Rejected" && row.score > 0 && used + row.idea.effort <= capacity;
      if (fits) used += row.idea.effort;
      return { ...row, fits };
    });
}

// ---------- Project: when it will finish ----------

/** Tasks in an order where each one comes after the tasks it depends on. */
export function sortTasks(tasks) {
  const ids = new Set(tasks.map((t) => t.id));
  const done = new Set(), ordered = [];
  let waiting = [...tasks];
  while (waiting.length) {
    const ready = waiting.filter((t) => t.after.every((d) => done.has(d) || !ids.has(d)));
    if (!ready.length) throw new Error("These tasks depend on each other in a circle: " + waiting.map((t) => t.name).join(", "));
    ready.forEach((t) => { done.add(t.id); ordered.push(t); });
    waiting = waiting.filter((t) => !done.has(t.id));
  }
  return ordered;
}

/** Working days that have passed by the end of the status date. */
export const elapsed = (project) => workdaysBetween(project.start, project.statusDate);

/**
 * Critical path method. Start and finish are working-day numbers, where finish is not included.
 * With `today`, unfinished work can't be in the past: what is left of it starts from today.
 */
export function schedule(tasks, today = 0, daysOf = null) {
  const ordered = sortTasks(tasks), plan = {};
  for (const t of ordered) {
    const days = daysOf ? daysOf(t) : t.days;
    let start = Math.max(0, ...t.after.filter((d) => plan[d]).map((d) => plan[d].finish));
    let finish = start + days;
    if (start < today && t.progress < 100) {
      const left = days * (1 - t.progress / 100);
      finish = today + (daysOf ? left : Math.ceil(left - 1e-9));
      if (t.progress === 0) start = today;
    }
    plan[t.id] = { start, finish };
  }
  const length = Math.max(0, ...Object.values(plan).map((p) => p.finish));
  const latest = Object.fromEntries(ordered.map((t) => [t.id, length]));
  for (const t of [...ordered].reverse())
    for (const d of t.after) if (d in latest) latest[d] = Math.min(latest[d], latest[t.id] - (plan[t.id].finish - plan[t.id].start));
  for (const t of ordered) {
    plan[t.id].slack = latest[t.id] - plan[t.id].finish;
    plan[t.id].critical = plan[t.id].slack < 1e-9 && t.progress < 100; // finished work can't delay anything
  }
  return { plan, length };
}

/** A small repeatable random number generator, so the same plan always gives the same forecast. */
function random(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One draw from a triangular distribution between best and worst, peaking at likely. */
export function triangular(u, best, likely, worst) {
  if (worst <= best) return likely;
  const cut = (likely - best) / (worst - best);
  return u < cut ? best + Math.sqrt(u * (worst - best) * (likely - best))
    : worst - Math.sqrt((1 - u) * (worst - best) * (worst - likely));
}

/** Simulated project lengths in working days, shortest first. Finished tasks don't vary. */
export function simulate(tasks, today = 0, runs = 2000) {
  const next = random(1), lengths = [];
  for (let i = 0; i < runs; i++) {
    const drawn = Object.fromEntries(tasks.map((t) => [t.id, t.progress >= 100 ? t.days
      : triangular(next(), Math.min(t.best, t.days), t.days, Math.max(t.worst, t.days))]));
    lengths.push(schedule(tasks, today, (t) => drawn[t.id]).length);
  }
  return lengths.sort((a, b) => a - b);
}

export const percentile = (sorted, share) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil(share * sorted.length) - 1)] : 0;

// ---------- People: who is overloaded ----------

/** Planned days per person per week, and who with the same role has room. */
export function workload(people, tasks, plan) {
  const weeks = Math.max(1, Math.ceil(Math.max(0, ...Object.values(plan).map((p) => p.finish)) / 5));
  const load = Object.fromEntries(people.map((p) => [p.id, Array(weeks).fill(0)]));
  for (const t of tasks) {
    if (!load[t.owner]) continue;
    for (let day = plan[t.id].start; day < plan[t.id].finish; day++) load[t.owner][Math.floor(day / 5)] += t.share / 100;
  }
  const limit = (p) => 5 * p.available / 100;
  const overloads = [];
  for (const p of people) load[p.id].forEach((days, week) => {
    const over = days - limit(p);
    if (over < 0.01) return;
    const helpers = people.filter((q) => q.id !== p.id && q.role === p.role)
      .map((q) => ({ name: q.name, room: limit(q) - load[q.id][week] })).filter((q) => q.room > 0.01)
      .sort((a, b) => b.room - a.room);
    overloads.push({ person: p, week, over, helpers });
  });
  return { weeks, load, limit, overloads };
}

// ---------- Budget: what it will cost ----------

/** People cost plus other costs for one task. */
export function taskCost(task, people) {
  const owner = people.find((p) => p.id === task.owner);
  return task.days * task.share / 100 * (owner ? owner.rate : 0) + task.other;
}

/** A frozen copy of the plan, used to measure delay and cost against. */
export function makeBaseline(project) {
  const { plan, length } = schedule(project.tasks);
  return {
    length,
    tasks: Object.fromEntries(project.tasks.map((t) => [t.id,
      { start: plan[t.id].start, finish: plan[t.id].finish, cost: taskCost(t, project.people) }])),
  };
}

/** Earned value at the status date. Tasks added after the baseline use their current plan. */
export function earnedValue(project) {
  const agreed = makeBaseline(project), base = project.baseline?.tasks ?? {};
  const today = elapsed(project), { length } = schedule(project.tasks, today);
  let planned = 0, earned = 0, spent = 0, budget = 0;
  for (const t of project.tasks) {
    const b = base[t.id] ?? agreed.tasks[t.id], span = b.finish - b.start;
    const due = span > 0 ? Math.min(Math.max(today - b.start, 0), span) / span : today >= b.finish ? 1 : 0;
    budget += b.cost;
    planned += b.cost * due;
    earned += b.cost * t.progress / 100;
    spent += t.spent;
  }
  const cpi = spent > 0 ? earned / spent : null;
  return { budget, planned, earned, spent, spi: planned > 0 ? earned / planned : null, cpi,
    forecast: cpi ? budget / cpi : null, slip: length - (project.baseline?.length ?? agreed.length), length };
}

// ---------- Overall health ----------

export const riskScore = (r) => r.probability * r.impact;
export const riskLevel = (score) => score >= 15 ? "Red" : score >= 8 ? "Amber" : "Green";
const indexLevel = (x) => x === null || x >= 0.95 ? "Green" : x >= 0.85 ? "Amber" : "Red";
export const worst = (...levels) => ["Red", "Amber", "Green"].find((l) => levels.includes(l));

/** Traffic lights. The schedule light also looks at the finish date, because SPI can hide one late task. */
export function health(project) {
  const ev = earnedValue(project);
  const { plan } = schedule(project.tasks, elapsed(project));
  const overloads = workload(project.people, project.tasks, plan).overloads;
  const open = project.risks.filter((r) => r.status === "Open");
  return {
    ev,
    Schedule: worst(indexLevel(ev.spi), ev.slip <= 0 ? "Green" : ev.slip <= 10 ? "Amber" : "Red"),
    Budget: worst(indexLevel(ev.cpi), ev.forecast && ev.forecast > project.limit ? "Red" : "Green"),
    People: overloads.some((o) => o.helpers.reduce((s, h) => s + h.room, 0) < o.over - 0.01) ? "Red" : overloads.length ? "Amber" : "Green",
    Risks: worst("Green", ...open.map((r) => riskLevel(riskScore(r)))),
  };
}

// ---------- Opening files safely ----------

const text = (v, fallback = "") => typeof v === "string" ? v.slice(0, 500) : fallback;
const number = (v, fallback, low = 0, high = 1e12) => Number.isFinite(+v) && v !== "" && v !== null ? Math.min(Math.max(+v, low), high) : fallback;
const day = (v, fallback) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(toDate(v)) ? v : fallback;
const choice = (v, options) => options.includes(v) ? v : options[0];
const list = (v) => Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [];

export const STAGES = ["Idea", "Now", "Next", "Later", "Rejected"];
export const IMPACTS = [0.25, 0.5, 1, 2, 3];
export const newTask = (id) => ({ id, name: "New task", owner: "", share: 100, best: 4, days: 5, worst: 8, after: [], progress: 0, other: 0, spent: 0 });

/** Turn any opened file into a complete project, filling gaps and limiting odd values. */
export function clean(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.tasks)) throw new Error("This file isn't a Delivery Hub project");
  const today = toText(new Date());
  const start = day(raw.start, today);
  const id = (v, i, kind) => text(v.id) || kind + (i + 1);
  const tasks = list(raw.tasks).map((t, i) => ({
    id: id(t, i, "t"), name: text(t.name, "Task"), owner: text(t.owner), share: number(t.share, 100, 0, 100),
    best: number(t.best, number(t.days, 1, 0, 2000), 0, 2000), days: Math.round(number(t.days, 1, 0, 2000)), worst: number(t.worst, number(t.days, 1, 0, 2000), 0, 2000),
    after: Array.isArray(t.after) ? t.after.filter((x) => typeof x === "string") : [],
    progress: number(t.progress, 0, 0, 100), other: number(t.other, 0), spent: number(t.spent, 0),
  }));
  if (new Set(tasks.map((t) => t.id)).size !== tasks.length) throw new Error("Two tasks in this file have the same id");
  sortTasks(tasks);
  const project = {
    name: text(raw.name, "My project"), start, statusDate: day(raw.statusDate, today), currency: text(raw.currency, "INR").slice(0, 5),
    limit: number(raw.limit, 0), capacity: number(raw.capacity, 12), deadline: day(raw.deadline, ""),
    ideas: list(raw.ideas).map((x, i) => ({ id: id(x, i, "i"), name: text(x.name, "Idea"), reach: number(x.reach, 0), impact: choice(+x.impact, [1, ...IMPACTS]),
      confidence: number(x.confidence, 50, 0, 100), effort: number(x.effort, 1), stage: choice(x.stage, STAGES) })),
    people: list(raw.people).map((p, i) => ({ id: id(p, i, "p"), name: text(p.name, "Person"), role: text(p.role), available: number(p.available, 100, 0, 100), rate: number(p.rate, 0) })),
    tasks,
    risks: list(raw.risks).map((r, i) => ({ id: id(r, i, "r"), name: text(r.name, "Risk"), probability: Math.round(number(r.probability, 3, 1, 5)), impact: Math.round(number(r.impact, 3, 1, 5)),
      action: text(r.action), owner: text(r.owner), due: day(r.due, ""), status: choice(r.status, ["Open", "Closed"]) })),
    baseline: null,
  };
  const b = raw.baseline;
  if (b && typeof b === "object" && b.tasks && typeof b.tasks === "object") {
    project.baseline = { length: number(b.length, 0), tasks: Object.fromEntries(Object.entries(b.tasks).filter(([, v]) => v && typeof v === "object")
      .map(([k, v]) => [k, { start: number(v.start, 0), finish: number(v.finish, 0), cost: number(v.cost, 0) }])) };
  }
  return project;
}
