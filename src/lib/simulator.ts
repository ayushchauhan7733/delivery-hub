// A practice project, run one week at a time. Events happen, the player picks a response,
// and the same calculations as the real tools show what it did. Everything is repeatable from the seed.
import * as L from "./logic";
import { sample } from "../samples/inspection";
import type { Project, Task } from "./types";

export interface Option { label: string; detail: string }
export interface Event { id: string; title: string; story: string; options: Option[]; target?: string }
export interface LogLine { week: number; title: string; choice: string; effect: string }
export interface Sim {
  seed: number; week: number; project: Project; morale: number; trust: number; overtime: number;
  event: Event | null; log: LogLine[]; finished: boolean;
}

const clone = <T,>(x: T): T => structuredClone(x);
const name = (p: Project, id?: string) => p.tasks.find((t) => t.id === id)?.name ?? "a task";
const personOf = (p: Project, t?: Task) => p.people.find((x) => x.id === t?.owner);

/** A fresh practice project: the sample app plan, not started, with a tight deadline and budget. */
export function start(seed = Math.floor(Math.random() * 1e6)): Sim {
  const p = sample();
  for (const t of p.tasks) { t.progress = 0; t.spent = 0; }
  p.stories = []; p.sprints = []; p.changes = []; p.issues = []; p.name = "Practice run: site inspection app";
  p.statusDate = p.start;
  const base = L.makeBaseline(p);
  p.baseline = base;
  p.deadline = L.workday(p.start, Math.round(base.length * 1.08));
  p.limit = Math.round(Object.values(base.tasks).reduce((s, t) => s + t.cost, 0) * 1.08 / 10000) * 10000;
  return { seed, week: 0, project: p, morale: 80, trust: 70, overtime: 0, event: null, log: [], finished: false };
}

/** What happens in a given week, drawn from the seed so a replay gives the same story. */
function draw(sim: Sim): Event | null {
  const rnd = L.random(sim.seed * 7919 + sim.week * 104729), p = sim.project;
  if (rnd() < 0.2) return null; // a quiet week
  const today = L.elapsed(p), { plan } = L.schedule(p.tasks, today);
  const open = p.tasks.filter((t) => t.progress < 100), active = open.filter((t) => plan[t.id].start <= today + 5);
  const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)];
  const t = pick(active.length ? active : open);
  if (!t) return null;
  const who = personOf(p, t)?.name ?? "The owner";
  const deck: Event[] = [
    { id: "supplier", target: t.id, title: "A supplier is late", story: `The parts needed for "${t.name}" will arrive two weeks late.`,
      options: [{ label: "Accept the delay", detail: "No cost. The task gets 10 days longer." }, { label: "Pay to speed it up", detail: "Costs 8% of the task. Only 3 days are lost." }] },
    { id: "sick", target: t.id, title: `${who} is off sick`, story: `${who} will be away next week, and owns "${t.name}".`,
      options: [{ label: "Wait for them", detail: "No cost. The task gets 5 days longer." }, { label: "Bring in a contractor", detail: "Costs a week at 1.5 times the day rate. No delay." }, { label: "Ask the team to cover", detail: "No cost, 2 days lost, and the team gets more tired." }] },
    { id: "scope", target: t.id, title: "The sponsor wants more", story: `The sponsor asks for an extra feature in "${t.name}". It adds about 6 days and some cost.`,
      options: [{ label: "Approve it", detail: "6 more days and more cost. The sponsor is pleased." }, { label: "Say no, with reasons", detail: "No change to the plan. The sponsor is a little less happy." }, { label: "Put it on the roadmap for later", detail: "No change now. Most sponsors accept this." }] },
    { id: "estimate", target: t.id, title: "The estimate was too low", story: `"${t.name}" is bigger than anyone thought: about 30% more work.`,
      options: [{ label: "Accept the new estimate", detail: "The task gets longer. No extra cost beyond the time." }, { label: "Work overtime", detail: "Keeps the date. Costs 25% more on this task and tires the team." }, { label: "Cut the nice-to-haves", detail: "Half the extra work. The sponsor is a little less happy." }] },
    { id: "conflict", title: "Tension in the team", story: "Two team members disagree about how to build the next part, and it is slowing everyone down.",
      options: [{ label: "Hold a retrospective", detail: "Loses a day on active work. Morale rises." }, { label: "Decide for them", detail: "No time lost. Morale drops a little." }, { label: "Leave it", detail: "Nothing now. Morale drops more." }] },
    { id: "budget", title: "Finance asks for savings", story: "Finance wants 5% taken off the budget limit.",
      options: [{ label: "Agree", detail: "The spending limit drops by 5%." }, { label: "Push back with the business case", detail: "The limit stays. The sponsor trusts you a little less." }] },
    { id: "lucky", target: t.id, title: "Some good news", story: `A reusable component means "${t.name}" will be about 20% shorter.`, options: [{ label: "Great, carry on", detail: "The task gets shorter." }] },
  ];
  return pick(deck);
}

/** Apply the player's choice to a copy of the game. */
export function choose(sim: Sim, option: number): Sim {
  const s = clone(sim), p = s.project, e = s.event;
  if (!e) return s;
  const t = p.tasks.find((x) => x.id === e.target), cost = t ? L.taskCost(t, p.people) : 0;
  const longer = (days: number) => { if (t) { for (const k of ["best", "days", "worst"] as const) t[k] = Math.max(1, Math.round(t[k] + days)); } };
  let effect = "";
  switch (e.id) {
    case "supplier": if (option === 0) { longer(10); effect = "10 days added"; } else { longer(3); t!.other += Math.round(cost * 0.08); effect = `3 days added, ${Math.round(cost * 0.08).toLocaleString("en-IN")} spent to speed it up`; } break;
    case "sick": {
      const rate = personOf(p, t)?.rate ?? 0;
      if (option === 0) { longer(5); effect = "5 days added"; }
      else if (option === 1) { t!.other += Math.round(rate * 1.5 * 5); effect = `Contractor cost ${Math.round(rate * 7.5).toLocaleString("en-IN")}`; }
      else { longer(2); s.morale -= 10; effect = "2 days added, morale down"; }
      break;
    }
    case "scope": if (option === 0) { longer(6); t!.other += Math.round(cost * 0.06); s.trust += 10; effect = "6 days and some cost added, sponsor pleased"; }
      else if (option === 1) { s.trust -= 8; effect = "Plan unchanged, sponsor less happy"; }
      else { s.trust -= 2; p.ideas.push({ id: L.newId(), name: `Later: extra for ${name(p, t?.id)}`, reach: 100, impact: 1, confidence: 50, effort: 1, stage: "Later" }); effect = "Added to the roadmap for later"; }
      break;
    case "estimate": {
      const extra = Math.round((t?.days ?? 0) * 0.3);
      if (option === 0) { longer(extra); effect = `${extra} days added`; }
      else if (option === 1) { t!.other += Math.round(cost * 0.25); s.morale -= 12; s.overtime++; effect = "Date kept with overtime, morale down"; }
      else { longer(Math.round(extra / 2)); s.trust -= 5; effect = `${Math.round(extra / 2)} days added, some features cut`; }
      break;
    }
    case "conflict": if (option === 0) { s.morale += 15; const today = L.elapsed(p), { plan } = L.schedule(p.tasks, today); p.tasks.filter((x) => x.progress < 100 && plan[x.id].start <= today).forEach((x) => { x.days += 1; x.best += 1; x.worst += 1; }); effect = "A day lost on active work, morale up"; }
      else if (option === 1) { s.morale -= 5; effect = "Decided quickly, morale down a little"; } else { s.morale -= 15; effect = "Morale down"; } break;
    case "budget": if (option === 0) { p.limit = Math.round(p.limit * 0.95); effect = "Spending limit cut by 5%"; } else { s.trust -= 6; effect = "Limit kept, sponsor trust down"; } break;
    case "lucky": { const less = Math.round((t?.days ?? 0) * 0.2); longer(-less); effect = `${less} days saved`; break; }
  }
  s.morale = Math.max(0, Math.min(100, s.morale)); s.trust = Math.max(0, Math.min(100, s.trust));
  s.log.unshift({ week: s.week, title: e.title, choice: e.options[option].label, effect });
  s.event = null;
  return s;
}

/** Move one week on: work gets done at a speed set by morale, money is spent, and the next event is drawn. */
export function advance(sim: Sim): Sim {
  const s = clone(sim), p = s.project;
  if (s.event || s.finished) return s;
  const today = L.elapsed(p), { plan } = L.schedule(p.tasks, today), speed = 0.7 + 0.3 * s.morale / 100;
  for (const t of p.tasks) {
    if (t.progress >= 100) continue;
    const r = plan[t.id], from = Math.max(r.start, today), to = Math.min(r.finish, today + 5), worked = Math.max(0, to - from);
    if (!worked || !t.days) continue;
    const before = t.progress;
    t.progress = Math.min(100, Math.round(10 * (t.progress + 100 * worked * speed / t.days)) / 10);
    const owner = personOf(p, t);
    t.spent += Math.round(worked * t.share / 100 * (owner?.rate ?? 0) + t.other * (t.progress - before) / 100);
  }
  s.week++;
  p.statusDate = L.workday(p.start, today + 4);
  s.morale = Math.min(100, s.morale + (s.overtime ? -2 : 1));
  s.overtime = Math.max(0, s.overtime - 1);
  if (p.tasks.every((t) => t.progress >= 100) || s.week >= 40) { s.finished = true; return s; }
  s.event = draw(s);
  return s;
}

/** The numbers shown each week, from the real calculations. */
export function readout(sim: Sim) {
  const p = sim.project, today = L.elapsed(p), { length } = L.schedule(p.tasks, today), ev = L.earnedValue(p);
  const runs = L.simulate(p.tasks, today, 300), deadline = L.workdaysBetween(p.start, p.deadline);
  const overloads = L.workload(p.people, p.tasks, L.schedule(p.tasks, today).plan).overloads.length;
  return { length, deadline, late: Math.max(0, length - deadline), chance: runs.filter((x) => x <= deadline + 1e-9).length / runs.length,
    forecast: ev.forecast ?? ev.budget, spent: ev.spent, limit: p.limit, done: p.tasks.reduce((s, t) => s + t.days * t.progress, 0) / p.tasks.reduce((s, t) => s + t.days, 0), overloads };
}

/** Final score out of 100: time 40, money 30, team 15, sponsor 15. */
export function score(sim: Sim) {
  const r = readout(sim), time = Math.max(0, 40 - 2 * r.late), over = Math.max(0, r.forecast - r.limit) / Math.max(1, r.limit);
  const money = Math.max(0, Math.round(30 - over * 150)), team = Math.round(15 * sim.morale / 100), sponsor = Math.round(15 * sim.trust / 100);
  return { total: time + money + team + sponsor, time, money, team, sponsor, r };
}
