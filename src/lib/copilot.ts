// The PM Copilot's built-in analyst. It reads the project and writes plain-English advice.
// It needs no internet and no AI service; an AI model can be added on top, with the visitor's own key.
import * as L from "./logic";
import { facts, actions } from "./status";
import { money, date, shortDate, lastDay, personName, plural } from "./format";
import type { Level, Project } from "./types";

export interface Advice { level: Level; title: string; why: string; steps: string[]; tool: string }

/** Corrective actions, most serious first, each with the reason and concrete next steps. */
export function advise(p: Project): Advice[] {
  const f = facts(p), { ev } = f.health, out: Advice[] = [], today = f.today;
  if (ev.slip > 0) {
    const critical = p.tasks.filter((t) => t.progress < 100 && f.plan[t.id].critical).sort((a, b) => (f.plan[b.id].finish - f.plan[b.id].start) - (f.plan[a.id].finish - f.plan[a.id].start));
    const longest = critical[0];
    const sameRole = longest ? p.people.filter((x) => x.id !== longest.owner && x.role === p.people.find((y) => y.id === longest.owner)?.role) : [];
    out.push({ level: ev.slip > 10 ? "Red" : "Amber", title: `The finish has slipped ${plural(ev.slip, "working day")}`, tool: "schedule",
      why: `Only tasks on the critical path move the finish date. ${critical.length ? `There are ${critical.length}: ${critical.slice(0, 3).map((t) => `"${t.name}"`).join(", ")}${critical.length > 3 ? "…" : ""}.` : ""}`,
      steps: [
        longest ? `Look at "${longest.name}" first. It is the longest critical task, with ${Math.round(f.plan[longest.id].finish - Math.max(today, f.plan[longest.id].start))} working days left.` : "Check which tasks set the finish date.",
        sameRole.length ? `Split it with ${sameRole.map((x) => x.name).join(" or ")}, who ${sameRole.length === 1 ? "has" : "have"} the same role (crashing: more people, more cost, less time).` : "Consider adding a person to it (crashing), which costs more but saves time.",
        "Start dependent work in parallel where it is safe (fast-tracking), and record the extra risk.",
        "If neither is possible, ask the sponsor for a new date or less scope through a change request, not informally.",
      ] });
  }
  if (ev.forecast && p.limit && ev.forecast > p.limit) {
    const worst = [...p.tasks].map((t) => ({ t, gap: t.spent - (p.baseline?.tasks[t.id]?.cost ?? L.taskCost(t, p.people)) * t.progress / 100 })).sort((a, b) => b.gap - a.gap)[0];
    out.push({ level: "Red", title: `Forecast cost is ${money(p, ev.forecast - p.limit)} over the limit`, tool: "budget",
      why: `CPI is ${ev.cpi?.toFixed(2)}: each ${p.currency} 1 spent produces ${ev.cpi?.toFixed(2)} of planned work. If that continues, the project ends at ${money(p, ev.forecast)}.`,
      steps: [worst && worst.gap > 0 ? `Start with "${worst.t.name}", which has spent ${money(p, worst.gap)} more than its finished work was budgeted at.` : "Find the tasks where spending runs ahead of work done.",
        "Check whether the overspend is a one-off or a trend. A trend rarely corrects itself.", "Look for scope that can move to a later phase.", "Tell the sponsor now, with a new forecast and options, rather than at the end."] });
  } else if (ev.cpi !== null && ev.cpi < 0.95) {
    out.push({ level: "Amber", title: `Spending is running ahead of work done (CPI ${ev.cpi.toFixed(2)})`, tool: "budget", why: "The forecast is still within the limit, but the gap narrows if the trend continues.", steps: ["Review the tasks with the largest 'spent vs work done' gap.", "Confirm progress figures are honest before acting on them."] });
  }
  for (const o of f.people.overloads.slice(0, 3)) {
    const helper = o.helpers[0];
    out.push({ level: helper && helper.room >= o.over ? "Amber" : "Red", title: `${o.person.name} is overloaded in the week of ${shortDate(L.workday(p.start, o.week * 5))}`, tool: "people",
      why: `${o.person.name} has ${o.over.toFixed(1)} days more work than time, on ${o.tasks.join(" and ")}. Overloads quietly delay everything that person touches.`,
      steps: helper ? [`Move part of the work to ${helper.name}, who has ${helper.room.toFixed(1)} days free that week.`, "Or lower the share of time on the less urgent task and accept a later finish for it."]
        : ["Nobody in the same role has room. Move a task that has slack to a later week, or bring in help.", "Avoid fixing it with unplanned overtime: it hides the problem and tires the team."] });
  }
  for (const d of p.dependencies.filter((x) => x.status === "Waiting" && x.due && x.due < p.statusDate))
    out.push({ level: "Red", title: `Still waiting for ${d.from || "others"}: ${d.name}`, tool: "raid", why: `It was needed by ${date(d.due)}. Work that depends on it can't finish.`, steps: ["Escalate through the sponsor with the date and the cost of waiting.", "Agree a firm date in writing and add it to the risk register."] });
  for (const r of p.risks.filter((x) => x.status === "Open" && L.riskLevel(L.riskScore(x)) === "Red" && (!x.owner || !x.action)))
    out.push({ level: "Red", title: `High risk with no ${!r.owner ? "owner" : "response"}: ${r.name}`, tool: "risks", why: "A risk without an owner and a response is only a worry.", steps: ["Name one owner.", "Write one action that lowers the probability or the impact, with a date."] });
  const waiting = p.changes.filter((c) => c.status === "Waiting");
  if (waiting.length) out.push({ level: "Amber", title: `${plural(waiting.length, "change request")} waiting for a decision`, tool: "changes", why: "Undecided changes create uncertainty, and people often start on them informally.", steps: waiting.map((c) => { const e = L.changeImpact(p, c); return `"${c.name}": ${e ? `${plural(e.days, "working day")} later and ${money(p, e.cost)} more` : "pick the affected task to see its effect"}.`; }).concat(["Take them to the next steering meeting with the effect shown."]) });
  const gaps = L.raciGaps(p);
  if (gaps.length) out.push({ level: "Amber", title: "Some tasks have unclear ownership", tool: "raci", why: gaps.slice(0, 2).join(". ") + (gaps.length > 2 ? `, and ${gaps.length - 2} more.` : "."), steps: ["Give each task exactly one accountable person in the RACI."] });
  if (!p.baseline && p.tasks.length) out.push({ level: "Amber", title: "No agreed plan is saved", tool: "schedule", why: "Without a baseline, delays and overspends can't be measured.", steps: ["Save the plan as the agreed baseline on Schedule & Gantt once the sponsor agrees it."] });
  return out.sort((a, b) => (a.level === "Red" ? 0 : a.level === "Amber" ? 1 : 2) - (b.level === "Red" ? 0 : b.level === "Amber" ? 1 : 2));
}

/** Each open risk explained in a sentence or two, highest first. */
export function explainRisks(p: Project) {
  return p.risks.filter((r) => r.status === "Open").sort((a, b) => L.riskScore(b) - L.riskScore(a)).map((r) => {
    const s = L.riskScore(r), level = L.riskLevel(s);
    const likely = ["very unlikely", "unlikely", "possible", "likely", "very likely"][r.probability - 1], impact = ["a minor", "a small", "a noticeable", "a serious", "a severe"][r.impact - 1];
    const late = r.due && r.due < p.statusDate;
    return { risk: r, level, text: `This is ${likely}, and would have ${impact} effect, so it scores ${s} (${level.toLowerCase()}). ${r.action ? `The response is: ${r.action.charAt(0).toLowerCase() + r.action.slice(1)}${r.action.endsWith(".") ? "" : "."}` : "It has no response yet."} ${r.owner ? `${personName(p, r.owner)} owns it` : "Nobody owns it"}${r.due ? `, due ${date(r.due)}${late ? ", which has passed" : ""}` : ""}.` };
  });
}

/** Checks and suggestions for one user story. */
export function improveStory(text: string, criteria = "") {
  const t = text.trim(), words = t.split(/\s+/).filter(Boolean);
  const m = t.match(/^as an? (.+?),? i want (.+?)(?:,? so that (.+))?$/i);
  const checks = [
    { ok: !!m, words: "Follows \"As a…, I want…, so that…\"" },
    { ok: !!m?.[3], words: "Says why (the \"so that\" part)" },
    { ok: words.length <= 30, words: "Short enough to read in one go (30 words or fewer)" },
    { ok: !/\b(and|also)\b/i.test(m?.[2] ?? t), words: "Asks for one thing (no \"and\" in what is wanted)" },
    { ok: !/\b(fast|easy|user[- ]friendly|better|improve|optimi[sz]e|robust)\b/i.test(t), words: "Avoids vague words like fast, easy or better" },
    { ok: criteria.trim().length > 0, words: "Has acceptance criteria" },
  ];
  const who = m?.[1] ?? "user", want = m?.[2] ?? (t.replace(/\.$/, "") || "to do something"), why = m?.[3] ?? "I can get my work done";
  const rewrite = `As a ${who}, I want ${want.replace(/\b(and|also)\b.*$/i, "").trim()}, so that ${why.replace(/\.$/, "")}.`;
  const draftCriteria = [`Given I am a ${who}`, `When I ${want.replace(/^to /, "").replace(/\b(and|also)\b.*$/i, "").trim()}`, "Then I see that it worked, and nothing else changed", "And it works on a phone and a laptop"].join("\n");
  const split = /\b(and|also)\b/i.test(m?.[2] ?? t) ? (m?.[2] ?? t).split(/\b(?:and|also)\b/i).map((s) => s.trim()).filter(Boolean).map((s) => `As a ${who}, I want ${s.replace(/^to /, "to ")}, so that ${why.replace(/\.$/, "")}.`) : [];
  return { checks, rewrite, draftCriteria, split };
}

/** A short summary of the project for an AI model. Only numbers and names from the project, nothing else. */
export function summaryForAI(p: Project) {
  const f = facts(p), ev = f.health.ev;
  return JSON.stringify({
    name: p.name, statusDate: p.statusDate, deadline: p.deadline, forecastFinish: lastDay(p, f.length), agreedFinish: p.baseline ? lastDay(p, p.baseline.length) : null,
    health: { schedule: f.health.Schedule, budget: f.health.Budget, people: f.health.People, risks: f.health.Risks },
    money: { currency: p.currency, budget: Math.round(ev.budget), spent: Math.round(ev.spent), forecast: Math.round(ev.forecast ?? ev.budget), limit: p.limit, cpi: ev.cpi, spi: ev.spi },
    charter: { purpose: p.charter.purpose, objectives: p.charter.objectives, inScope: p.charter.inScope, outScope: p.charter.outScope },
    tasks: p.tasks.map((t) => ({ name: t.name, phase: t.phase, owner: personName(p, t.owner), days: t.days, done: t.progress, critical: f.plan[t.id].critical })),
    openRisks: p.risks.filter((r) => r.status === "Open").map((r) => ({ name: r.name, score: L.riskScore(r), response: r.action })),
    openIssues: p.issues.filter((i) => i.status === "Open").map((i) => ({ name: i.name, severity: i.severity })),
    attention: actions(p, f).map((a) => a.words),
  });
}
