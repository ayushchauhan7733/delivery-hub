// Every project calculation. No page code lives here, so each one can be tested on its own.
import type { Baseline, Idea, Level, Person, Plan, Project, Risk, Task } from "./types";

const DAY = 86400000;
export const toDate = (text: string) => new Date(text + "T00:00:00Z");
export const toText = (date: Date) => date.toISOString().slice(0, 10);
const isWeekend = (date: Date) => date.getUTCDay() === 0 || date.getUTCDay() === 6;

/** The date that is `n` working days after the first working day on or after `start`. */
export function workday(start: string, n: number): string {
  let date = toDate(start);
  while (isWeekend(date)) date = new Date(+date + DAY);
  for (let left = n; left > 0;) {
    date = new Date(+date + DAY);
    if (!isWeekend(date)) left--;
  }
  return toText(date);
}

/** Working days from `start` up to and including `end`. Zero if `end` is earlier. */
export function workdaysBetween(start: string, end: string): number {
  let count = 0;
  for (let d = +toDate(start); d <= +toDate(end); d += DAY) if (!isWeekend(new Date(d))) count++;
  return count;
}

// ---------- Product: which ideas are worth doing ----------

export const rice = (idea: Pick<Idea, "reach" | "impact" | "confidence" | "effort">) =>
  idea.effort > 0 ? idea.reach * idea.impact * (idea.confidence / 100) / idea.effort : 0;

/** Ideas ranked by score, marking those that fit in the capacity when taken from the top. */
export function rankIdeas<T extends Pick<Idea, "reach" | "impact" | "confidence" | "effort" | "stage">>(ideas: T[], capacity: number) {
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

type Sched = Pick<Task, "id" | "after" | "days" | "progress"> & { name?: string };

/** Tasks in an order where each one comes after the tasks it depends on. */
export function sortTasks<T extends Sched>(tasks: T[]): T[] {
  const ids = new Set(tasks.map((t) => t.id));
  const done = new Set<string>(), ordered: T[] = [];
  let waiting = [...tasks];
  while (waiting.length) {
    const ready = waiting.filter((t) => t.after.every((d) => done.has(d) || !ids.has(d)));
    if (!ready.length) throw new Error("These tasks depend on each other in a circle: " + waiting.map((t) => t.name ?? t.id).join(", "));
    ready.forEach((t) => { done.add(t.id); ordered.push(t); });
    waiting = waiting.filter((t) => !done.has(t.id));
  }
  return ordered;
}

/** Working days that have passed by the end of the status date. */
export const elapsed = (project: Pick<Project, "start" | "statusDate">) => workdaysBetween(project.start, project.statusDate);

/**
 * Critical path method. Start and finish are working-day numbers, where finish is not included.
 * With `today`, unfinished work can't be in the past: what is left of it starts from today.
 */
export function schedule<T extends Sched>(tasks: T[], today = 0, daysOf: ((t: T) => number) | null = null): { plan: Plan; length: number } {
  const ordered = sortTasks(tasks), plan: Plan = {};
  for (const t of ordered) {
    const days = daysOf ? daysOf(t) : t.days;
    let start = Math.max(0, ...t.after.filter((d) => plan[d]).map((d) => plan[d].finish));
    let finish = start + days;
    if (start < today && t.progress < 100) {
      const left = days * (1 - t.progress / 100);
      finish = today + (daysOf ? left : Math.ceil(left - 1e-9));
      if (t.progress === 0) start = today;
    }
    plan[t.id] = { start, finish, slack: 0, critical: false };
  }
  const length = Math.max(0, ...Object.values(plan).map((p) => p.finish));
  const latest: Record<string, number> = Object.fromEntries(ordered.map((t) => [t.id, length]));
  for (const t of [...ordered].reverse())
    for (const d of t.after) if (d in latest) latest[d] = Math.min(latest[d], latest[t.id] - (plan[t.id].finish - plan[t.id].start));
  for (const t of ordered) {
    plan[t.id].slack = latest[t.id] - plan[t.id].finish;
    plan[t.id].critical = plan[t.id].slack < 1e-9 && t.progress < 100; // finished work can't delay anything
  }
  return { plan, length };
}

/** A small repeatable random number generator, so the same plan always gives the same forecast. */
export function random(seed: number) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One draw from a triangular distribution between best and worst, peaking at likely. */
export function triangular(u: number, best: number, likely: number, worst: number) {
  if (worst <= best) return likely;
  const cut = (likely - best) / (worst - best);
  return u < cut ? best + Math.sqrt(u * (worst - best) * (likely - best))
    : worst - Math.sqrt((1 - u) * (worst - best) * (worst - likely));
}

/** Simulated project lengths in working days, shortest first. Finished tasks don't vary. */
export function simulate(tasks: Task[], today = 0, runs = 2000) {
  const next = random(1), lengths: number[] = [];
  for (let i = 0; i < runs; i++) {
    const drawn: Record<string, number> = Object.fromEntries(tasks.map((t) => [t.id, t.progress >= 100 ? t.days
      : triangular(next(), Math.min(t.best, t.days), t.days, Math.max(t.worst, t.days))]));
    lengths.push(schedule(tasks, today, (t) => drawn[t.id]).length);
  }
  return lengths.sort((a, b) => a - b);
}

export const percentile = (sorted: number[], share: number) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil(share * sorted.length) - 1)] : 0;

// ---------- People: who is overloaded ----------

export interface Overload { person: Person; week: number; over: number; helpers: { name: string; room: number }[]; tasks: string[] }

/** Planned days per person per week, and who with the same role has room. */
export function workload(people: Person[], tasks: Task[], plan: Plan) {
  const weeks = Math.max(1, Math.ceil(Math.max(0, ...Object.values(plan).map((p) => p.finish)) / 5));
  const load: Record<string, number[]> = Object.fromEntries(people.map((p) => [p.id, Array(weeks).fill(0)]));
  for (const t of tasks) {
    if (!load[t.owner] || !plan[t.id]) continue;
    for (let day = plan[t.id].start; day < plan[t.id].finish; day++) load[t.owner][Math.floor(day / 5)] += t.share / 100;
  }
  const limit = (p: Person) => 5 * p.available / 100;
  const busyWith = (p: Person, week: number) => tasks.filter((t) => t.owner === p.id && t.share > 0
    && plan[t.id].start < (week + 1) * 5 && plan[t.id].finish > week * 5).map((t) => t.name);
  const overloads: Overload[] = [];
  for (const p of people) load[p.id].forEach((days, week) => {
    const over = days - limit(p);
    if (over < 0.01) return;
    const helpers = people.filter((q) => q.id !== p.id && q.role === p.role)
      .map((q) => ({ name: q.name, room: limit(q) - load[q.id][week] })).filter((q) => q.room > 0.01)
      .sort((a, b) => b.room - a.room);
    overloads.push({ person: p, week, over, helpers, tasks: busyWith(p, week) });
  });
  return { weeks, load, limit, overloads };
}

// ---------- Budget: what it will cost ----------

/** People cost plus other costs for one task. */
export function taskCost(task: Task, people: Person[]) {
  const owner = people.find((p) => p.id === task.owner);
  return task.days * task.share / 100 * (owner ? owner.rate : 0) + task.other;
}

/** A frozen copy of the plan, used to measure delay and cost against. */
export function makeBaseline(project: Pick<Project, "tasks" | "people">): Baseline {
  const { plan, length } = schedule(project.tasks);
  return {
    length,
    tasks: Object.fromEntries(project.tasks.map((t) => [t.id,
      { start: plan[t.id].start, finish: plan[t.id].finish, cost: taskCost(t, project.people) }])),
  };
}

/** Earned value at the status date. Tasks added after the baseline use their current plan. */
export function earnedValue(project: Project) {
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

/** Planned value at the end of each week, from the agreed plan, for the money chart. */
export function valueCurve(project: Project) {
  const agreed = project.baseline ?? makeBaseline(project);
  const end = Math.max(agreed.length, 1), weeks = Math.ceil(end / 5);
  return Array.from({ length: weeks + 1 }, (_, w) => {
    const day = Math.min(w * 5, end);
    let planned = 0;
    for (const t of project.tasks) {
      const b = agreed.tasks[t.id];
      if (!b) continue;
      const span = b.finish - b.start;
      planned += b.cost * (span > 0 ? Math.min(Math.max(day - b.start, 0), span) / span : day >= b.finish ? 1 : 0);
    }
    return { week: w, day, planned };
  });
}

// ---------- Start: is it worth doing, and who is involved ----------

/**
 * Value of the project over the years it is used. The cost is counted up front,
 * and each later year is worth a little less, by the discount rate.
 */
export function businessCase({ benefit, running, years, discount }: { benefit: number; running: number; years: number; discount: number }, cost: number) {
  const yearly = benefit - running;
  let value = -cost;
  for (let year = 1; year <= years; year++) value += yearly / (1 + discount / 100) ** year;
  return { yearly, value, roi: cost > 0 ? (yearly * years - cost) / cost : null, payback: yearly > 0 ? cost / yearly : null };
}

/** How to work with a stakeholder, from how much power and interest they have. */
export const approach = ({ power, interest }: { power: string; interest: string }) => power === "High"
  ? (interest === "High" ? "Manage closely" : "Keep satisfied")
  : (interest === "High" ? "Keep informed" : "Check now and then");

/** Who does what on a task: R does it, A answers for it, C is asked, I is told. The task owner always does it. */
export function raciOf(project: Project, task: Task, personId: string) {
  const set = project.raci[task.id]?.[personId] ?? "";
  return task.owner === personId && !set.includes("R") ? "R" + (set === "A" ? "+A" : "") : set;
}

/** Every task needs someone doing it and exactly one person answering for it. */
export function raciGaps(project: Project) {
  return project.tasks.flatMap((task) => {
    const letters = project.people.map((p) => raciOf(project, task, p.id));
    const answer = letters.filter((x) => x.includes("A")).length, out: string[] = [];
    if (!letters.some((x) => x.includes("R"))) out.push(`"${task.name}" has nobody doing it`);
    if (answer !== 1) out.push(answer ? `"${task.name}" has ${answer} people answering for it. Pick one` : `"${task.name}" has nobody answering for it`);
    return out;
  });
}

/** Tasks grouped by phase, with each phase's effort, cost and progress added up. */
export function breakdown(project: Project) {
  const groups = new Map<string, Task[]>();
  for (const t of project.tasks) {
    const phase = t.phase.trim() || "No phase yet";
    groups.set(phase, [...(groups.get(phase) ?? []), t]);
  }
  return [...groups].map(([phase, tasks]) => {
    const effort = (t: Task) => t.days * t.share / 100, sum = (f: (t: Task) => number) => tasks.reduce((s, t) => s + f(t), 0), days = sum(effort);
    return { phase, tasks, days, cost: sum((t) => taskCost(t, project.people)), progress: days ? sum((t) => effort(t) * t.progress) / days : 0 };
  });
}

/** Each phase ends with a milestone: its forecast date against the agreed date. */
export function milestones(project: Project) {
  const today = elapsed(project), { plan } = schedule(project.tasks, today), agreed = project.baseline;
  return breakdown(project).map((g) => {
    const finish = Math.max(0, ...g.tasks.map((t) => plan[t.id].finish));
    const base = agreed ? Math.max(0, ...g.tasks.map((t) => agreed.tasks[t.id]?.finish ?? plan[t.id].finish)) : null;
    return { phase: g.phase, finish, agreed: base, late: base === null ? 0 : finish - base, done: g.progress >= 99.999 };
  }).sort((a, b) => a.finish - b.finish);
}

// ---------- Control: change requests ----------

export interface ChangeInput { task: string; days: number; cost: number }

/** A copy of the project with a change applied to both the plan and the agreed plan. */
export function withChange(project: Project, change: ChangeInput): Project | null {
  const next = structuredClone(project), task = next.tasks.find((t) => t.id === change.task);
  if (!task) return null;
  const cost = taskCost(task, next.people), days = task.days + change.days;
  // The work already done stays done, so it becomes a smaller share of a longer task
  if (days > 0) task.progress = Math.round(10 * task.progress * task.days / days) / 10;
  for (const key of ["best", "days", "worst"] as const) task[key] += change.days;
  task.other += change.cost;
  const b = next.baseline;
  if (b?.tasks[task.id]) {
    // Move the agreed plan only by what this change adds, so that earlier delays still show
    const agreed = (extra: number) => schedule(next.tasks.map((t) => ({ ...t, progress: 0,
      days: (b.tasks[t.id] ? b.tasks[t.id].finish - b.tasks[t.id].start : t.days) + (t === task ? extra : 0) })));
    const before = agreed(0), after = agreed(change.days);
    b.length += after.length - before.length;
    for (const [id, x] of Object.entries(b.tasks)) {
      if (!before.plan[id]) continue;
      x.start += after.plan[id].start - before.plan[id].start;
      x.finish += after.plan[id].finish - before.plan[id].finish;
    }
    b.tasks[task.id].cost += taskCost(task, next.people) - cost;
  }
  return next;
}

/** What a change would do to the finish date (working days) and the cost. */
export function changeImpact(project: Project, change: ChangeInput) {
  const next = withChange(project, change);
  if (!next) return null;
  const today = elapsed(project), cost = (p: Project) => p.tasks.reduce((s, t) => s + taskCost(t, p.people), 0);
  return { days: schedule(next.tasks, today).length - schedule(project.tasks, today).length, cost: cost(next) - cost(project) };
}

// ---------- Close: is it really finished ----------

/** Checks the app can make itself, from the other tools. */
export function closureChecks(project: Project) {
  const open = (list: { status: string }[], done: string[]) => list.filter((x) => !done.includes(x.status)).length;
  return ([
    ["Every task is finished", project.tasks.filter((t) => t.progress < 100).length, "schedule"],
    ["No open risks", open(project.risks, ["Closed"]), "risks"],
    ["No open issues", open(project.issues, ["Closed"]), "raid"],
    ["Nothing still awaited from others", open(project.dependencies, ["Received"]), "raid"],
    ["Every change request is decided", open(project.changes, ["Approved", "Rejected"]), "changes"],
  ] as const).map(([name, left, tool]) => ({ name, left, tool }));
}
export const CLOSING: Record<string, string> = {
  accepted: "The customer has accepted the result", handover: "Support knows how to run it", costs: "Final costs are agreed",
  files: "Documents are stored where people can find them", team: "The team has been thanked and released", lessons: "Lessons have been shared with other teams",
};

// ---------- Overall health ----------

export const riskScore = (r: Pick<Risk, "probability" | "impact">) => r.probability * r.impact;
export const riskLevel = (score: number): Level => score >= 15 ? "Red" : score >= 8 ? "Amber" : "Green";
export const severityLevel = (s: string): Level => ({ High: "Red", Medium: "Amber", Low: "Green" } as Record<string, Level>)[s] ?? "Green";
const indexLevel = (x: number | null): Level => x === null || x >= 0.95 ? "Green" : x >= 0.85 ? "Amber" : "Red";
export const worst = (...levels: Level[]): Level => (["Red", "Amber", "Green"] as Level[]).find((l) => levels.includes(l)) ?? "Green";

/** Traffic lights. The schedule light also looks at the finish date, because SPI can hide one late task. */
export function health(project: Project) {
  const ev = earnedValue(project);
  const { plan } = schedule(project.tasks, elapsed(project));
  const overloads = workload(project.people, project.tasks, plan).overloads;
  const open = project.risks.filter((r) => r.status === "Open"), issues = project.issues.filter((x) => x.status === "Open");
  return {
    ev,
    Schedule: worst(indexLevel(ev.spi), ev.slip <= 0 ? "Green" : ev.slip <= 10 ? "Amber" : "Red"),
    Budget: worst(indexLevel(ev.cpi), ev.forecast && ev.forecast > project.limit ? "Red" : "Green"),
    People: overloads.some((o) => o.helpers.reduce((s, h) => s + h.room, 0) < o.over - 0.01) ? "Red" : overloads.length ? "Amber" : "Green" as Level,
    Risks: worst("Green", ...open.map((r) => riskLevel(riskScore(r))), ...issues.map((x) => severityLevel(x.severity))),
  };
}

/** One overall light: the worst of the four. */
export const overall = (h: ReturnType<typeof health>) => worst(h.Schedule, h.Budget, h.People, h.Risks);

// ---------- Opening files safely ----------

const text = (v: unknown, fallback = "") => typeof v === "string" ? v.slice(0, 2000) : fallback;
const number = (v: unknown, fallback: number, low = 0, high = 1e12) => v !== "" && v !== null && Number.isFinite(Number(v)) ? Math.min(Math.max(Number(v), low), high) : fallback;
const day = (v: unknown, fallback: string) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(+toDate(v)) ? v : fallback;
const choice = <T,>(v: unknown, options: readonly T[]): T => options.includes(v as T) ? v as T : options[0];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;
const list = (v: unknown): Raw[] => Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [];

export const STAGES = ["Idea", "Now", "Next", "Later", "Rejected"] as const;
export const LEVELS = ["Low", "Medium", "High"] as const;
export const POINTS = [1, 2, 3, 5, 8, 13] as const;
export const LETTERS = ["", "R", "A", "C", "I", "R+A"] as const;
export const IMPACTS = [0.25, 0.5, 1, 2, 3] as const;
export const newTask = (id: string): Task => ({ id, name: "New task", phase: "", owner: "", share: 100, best: 4, days: 5, worst: 8, after: [], progress: 0, other: 0, spent: 0 });
export const newId = () => "x" + Math.random().toString(36).slice(2, 10);

/** Turn any opened file into a complete project, filling gaps and limiting odd values. */
export function clean(raw: unknown): Project {
  if (!raw || typeof raw !== "object" || !Array.isArray((raw as Raw).tasks)) throw new Error("This file isn't a Delivery Hub project");
  const r = raw as Raw, today = toText(new Date());
  const start = day(r.start, today);
  const id = (v: Raw, i: number, kind: string) => text(v.id) || kind + (i + 1);
  const tasks: Task[] = list(r.tasks).map((t, i) => ({
    id: id(t, i, "t"), name: text(t.name, "Task"), phase: text(t.phase), owner: text(t.owner), share: number(t.share, 100, 0, 100),
    best: number(t.best, number(t.days, 1, 0, 2000), 0, 2000), days: Math.round(number(t.days, 1, 0, 2000)), worst: number(t.worst, number(t.days, 1, 0, 2000), 0, 2000),
    after: Array.isArray(t.after) ? t.after.filter((x: unknown) => typeof x === "string") : [],
    progress: number(t.progress, 0, 0, 100), other: number(t.other, 0), spent: number(t.spent, 0),
  }));
  if (new Set(tasks.map((t) => t.id)).size !== tasks.length) throw new Error("Two tasks in this file have the same id");
  sortTasks(tasks);
  const statusDate = day(r.statusDate, today);
  const entry = (x: Raw, i: number, kind: string, name: string) => ({ id: id(x, i, kind), name: text(x.name, name) });
  const todo = (x: Raw) => ({ action: text(x.action), owner: text(x.owner), due: day(x.due, "") });
  const c: Raw = r.charter && typeof r.charter === "object" ? r.charter : {};
  const project: Project = {
    id: text(r.id) || newId(),
    name: text(r.name, "My project"), start, statusDate, currency: text(r.currency, "INR").slice(0, 5),
    limit: number(r.limit, 0), capacity: number(r.capacity, 12), deadline: day(r.deadline, ""),
    ideas: list(r.ideas).map((x, i) => ({ id: id(x, i, "i"), name: text(x.name, "Idea"), reach: number(x.reach, 0), impact: choice(+x.impact, [1, ...IMPACTS]),
      confidence: number(x.confidence, 50, 0, 100), effort: number(x.effort, 1), stage: choice(x.stage, STAGES) })),
    people: list(r.people).map((p, i) => ({ id: id(p, i, "p"), name: text(p.name, "Person"), role: text(p.role), available: number(p.available, 100, 0, 100), rate: number(p.rate, 0) })),
    tasks,
    risks: list(r.risks).map((x, i) => ({ id: id(x, i, "r"), name: text(x.name, "Risk"), probability: Math.round(number(x.probability, 3, 1, 5)), impact: Math.round(number(x.impact, 3, 1, 5)),
      action: text(x.action), owner: text(x.owner), due: day(x.due, ""), status: choice(x.status, ["Open", "Closed"] as const) })),
    charter: { purpose: text(c.purpose), success: text(c.success), inScope: text(c.inScope), outScope: text(c.outScope), sponsor: text(c.sponsor), manager: text(c.manager),
      objectives: text(c.objectives), constraints: text(c.constraints),
      benefit: number(c.benefit, 0), running: number(c.running, 0), years: Math.round(number(c.years, 3, 1, 20)), discount: number(c.discount, 10, 0, 100) },
    stakeholders: list(r.stakeholders).map((x, i) => ({ ...entry(x, i, "h", "Stakeholder"), role: text(x.role), power: choice(x.power, ["High", "Low"] as const),
      interest: choice(x.interest, ["High", "Low"] as const), view: choice(x.view, ["Neutral", "Supports it", "Against it"] as const), plan: text(x.plan) })),
    raci: {},
    sprints: list(r.sprints).map((x, i) => {
      const first = day(x.start, start), end = day(x.end, first);
      return { ...entry(x, i, "n", "Sprint"), goal: text(x.goal), start: first, end: end < first ? first : end };
    }),
    stories: list(r.stories).map((x, i) => {
      const status = choice(x.status, ["To do", "Doing", "Done"] as const);
      return { ...entry(x, i, "s", "Story"), points: number(x.points, 3, 0, 100), sprint: text(x.sprint), task: text(x.task), status,
        doneOn: status === "Done" ? day(x.doneOn, statusDate) : "", criteria: text(x.criteria) };
    }),
    issues: list(r.issues).map((x, i) => ({ ...entry(x, i, "q", "Issue"), severity: choice(x.severity, ["Medium", "High", "Low"] as const), ...todo(x), status: choice(x.status, ["Open", "Closed"] as const) })),
    assumptions: list(r.assumptions).map((x, i) => ({ ...entry(x, i, "a", "Assumption"), ...todo(x), status: choice(x.status, ["Not checked", "True", "False"] as const) })),
    dependencies: list(r.dependencies).map((x, i) => ({ ...entry(x, i, "d", "Dependency"), from: text(x.from), ...todo(x), status: choice(x.status, ["Waiting", "Received"] as const) })),
    changes: list(r.changes).map((x, i) => ({ ...entry(x, i, "c", "Change"), reason: text(x.reason), task: text(x.task), days: Math.round(number(x.days, 0, 0, 2000)),
      cost: number(x.cost, 0), status: choice(x.status, ["Waiting", "Approved", "Rejected"] as const), decided: day(x.decided, "") })),
    decisions: list(r.decisions).map((x, i) => ({ ...entry(x, i, "e", "Decision"), why: text(x.why), options: text(x.options), by: text(x.by), date: day(x.date, ""),
      status: choice(x.status, ["Proposed", "Agreed", "Reversed"] as const) })),
    lessons: list(r.lessons).map((x, i) => ({ ...entry(x, i, "l", "Lesson"), kind: choice(x.kind, ["Keep doing", "Do differently"] as const), action: text(x.action) })),
    closing: Object.fromEntries(Object.keys(CLOSING).map((k) => [k, r.closing?.[k] === true])),
    baseline: null,
  };
  for (const s of project.stories) if (!project.sprints.some((x) => x.id === s.sprint)) s.sprint = "";
  for (const t of tasks) {
    const row = r.raci?.[t.id];
    if (!row || typeof row !== "object") continue;
    const set = project.people.filter((p) => LETTERS.indexOf(row[p.id]) > 0).map((p) => [p.id, row[p.id]]);
    if (set.length) project.raci[t.id] = Object.fromEntries(set);
  }
  const b = r.baseline;
  if (b && typeof b === "object" && b.tasks && typeof b.tasks === "object") {
    project.baseline = { length: number(b.length, 0), tasks: Object.fromEntries(Object.entries(b.tasks as Raw).filter(([, v]) => v && typeof v === "object")
      .map(([k, v]) => [k, { start: number(v.start, 0), finish: number(v.finish, 0), cost: number(v.cost, 0) }])) };
  }
  return project;
}
