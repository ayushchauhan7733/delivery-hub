// The status report as plain text, for email or chat. The Status Report tool and the PM Copilot share it.
import * as L from "./logic";
import * as A from "./agile";
import { actions, facts } from "./status";
import { date, lastDay, money, personName, plural } from "./format";
import type { Project } from "./types";

export function reportText(p: Project) {
  const f = facts(p), { ev } = f.health, list = actions(p, f), sprint = A.currentSprint(p.sprints, p.statusDate);
  const lights = (["Schedule", "Budget", "People", "Risks"] as const).map((k) => `${k}: ${f.health[k]}`).join(" | ");
  const open = p.risks.filter((r) => r.status === "Open").sort((a, b) => L.riskScore(b) - L.riskScore(a)).slice(0, 3);
  const waiting = p.changes.filter((c) => c.status === "Waiting");
  const lines = [
    `${p.name}: status at ${date(p.statusDate)}`, "", lights, "",
    `Forecast finish ${date(lastDay(p, f.length))}${p.baseline ? ` (agreed ${date(lastDay(p, p.baseline.length))})` : ""}. ${ev.slip > 0 ? plural(ev.slip, "working day") + " late." : "On or ahead of plan."}`,
    `Forecast cost ${money(p, ev.forecast ?? ev.budget)} against a limit of ${money(p, p.limit)}. Spent so far ${money(p, ev.spent)}.`,
    "", "Needs attention:", ...(list.length ? list.slice(0, 6).map((a) => `- ${a.words}`) : ["- Nothing"]),
    "", "Top risks:", ...(open.length ? open.map((r) => `- ${r.name} (score ${L.riskScore(r)}, ${personName(p, r.owner)}): ${r.action || "no response yet"}`) : ["- None open"]),
  ];
  if (sprint) { const b = A.burndown(p.stories, sprint, p.statusDate); lines.push("", `${sprint.name}: ${b.done} of ${b.committed} points finished${sprint.goal ? `. Goal: ${sprint.goal}` : ""}`); }
  if (waiting.length) lines.push("", "Decisions needed:", ...waiting.map((c) => { const e = L.changeImpact(p, c); return `- ${c.name}${e ? `: ${plural(e.days, "working day")} later, ${money(p, e.cost)} more` : ""}`; }));
  return lines.join("\n");
}
