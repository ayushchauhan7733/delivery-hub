// Downloadable templates. Each can be blank, or filled in from the open project.
import * as L from "../lib/logic";
import { toCsv } from "../lib/csv";
import { reportText } from "../lib/report";
import { money, date, personName } from "../lib/format";
import type { Project } from "../lib/types";

export interface Template { id: string; name: string; format: "Markdown" | "CSV"; blurb: string; tool: string; make: (p: Project | null) => string }

const csv = (rows: (string | number)[][]) => "\uFEFF" + rows.map((r) => r.map((v) => /[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v)).join(",")).join("\r\n") + "\r\n";
const lines = (text: string) => text.split("\n").map((x) => x.trim()).filter(Boolean).map((x) => `- ${x}`).join("\n") || "- ";

export const TEMPLATES: Template[] = [
  { id: "charter", name: "Project charter", format: "Markdown", tool: "charter", blurb: "Purpose, objectives, scope, constraints, sponsor and business case on one page.",
    make: (p) => {
      const c = p?.charter, cost = p ? (L.earnedValue(p).forecast ?? L.earnedValue(p).budget) : 0, b = p ? L.businessCase(p.charter, cost) : null;
      return `# Project charter: ${p?.name ?? "[Project name]"}\n\n**Sponsor:** ${c?.sponsor || "[name]"}  \n**Project manager:** ${c?.manager || "[name]"}  \n**Date:** ${p ? date(p.statusDate) : "[date]"}\n\n## Why are we doing this?\n${c?.purpose || "[The problem in one or two sentences]"}\n\n## Objectives\n${c ? lines(c.objectives) : "- [Something someone could check]"}\n\n## How we will know it worked\n${c?.success || "[A measurable result and when]"}\n\n## Included\n${c?.inScope || "[ ]"}\n\n## Not included\n${c?.outScope || "[ ]"}\n\n## Constraints\n${c ? lines(c.constraints) : "- [Fixed dates, budget, rules]"}\n\n## Business case\n| | |\n|---|---|\n| Forecast cost | ${p ? money(p, cost) : "[ ]"} |\n| Benefit per year | ${p ? money(p, c!.benefit) : "[ ]"} |\n| Running cost per year | ${p ? money(p, c!.running) : "[ ]"} |\n| Value today (NPV) | ${b ? money(p!, b.value) : "[ ]"} |\n| Pays back in | ${b?.payback ? b.payback.toFixed(1) + " years" : "[ ]"} |\n\n## Approval\nSponsor: ____________________  Date: __________\n`;
    } },
  { id: "risks", name: "Risk register", format: "CSV", tool: "risks", blurb: "Risk, probability, impact, response, owner, due date and status. Opens in Excel.",
    make: (p) => p ? toCsv(p, "risks") : csv([["Id", "Risk", "Probability", "Impact", "Action", "Owner", "Due", "Status"], ["r1", "[Cause], so [effect]", 3, 3, "[Response]", "[Owner]", "", "Open"]]) },
  { id: "raid", name: "RAID log", format: "CSV", tool: "raid", blurb: "Risks, assumptions, issues and dependencies in one sheet.",
    make: (p) => csv([["Type", "Item", "Score or severity", "Action", "Owner", "Due", "Status"],
      ...(p ? [...p.risks.map((r) => ["Risk", r.name, L.riskScore(r), r.action, personName(p, r.owner), r.due, r.status]),
        ...p.assumptions.map((a) => ["Assumption", a.name, "", a.action, personName(p, a.owner), a.due, a.status]),
        ...p.issues.map((i) => ["Issue", i.name, i.severity, i.action, personName(p, i.owner), i.due, i.status]),
        ...p.dependencies.map((d) => ["Dependency", `${d.name} (from ${d.from})`, "", d.action, personName(p, d.owner), d.due, d.status])]
        : [["Risk", "", "", "", "", "", "Open"], ["Assumption", "", "", "", "", "", "Not checked"], ["Issue", "", "Medium", "", "", "", "Open"], ["Dependency", "", "", "", "", "", "Waiting"]])]) },
  { id: "wbs", name: "Work breakdown and schedule", format: "CSV", tool: "schedule", blurb: "Tasks with phase, owner, three-point estimates and dependencies.",
    make: (p) => p ? toCsv(p, "tasks") : csv([["Id", "Task", "Phase", "Owner", "Share %", "Best days", "Likely days", "Worst days", "Starts after", "Done %", "Other costs", "Spent"], ["t1", "[Task]", "1. [Phase]", "", 100, 4, 5, 8, "", 0, 0, 0]]) },
  { id: "raci", name: "RACI matrix", format: "CSV", tool: "raci", blurb: "Tasks down the side, people across the top, R, A, C or I in each cell.",
    make: (p) => p ? csv([["Task", ...p.people.map((x) => x.name)], ...p.tasks.map((t) => [t.name, ...p.people.map((x) => L.raciOf(p, t, x.id))])]) : csv([["Task", "[Person 1]", "[Person 2]", "[Person 3]"], ["[Task]", "R", "A", "C"]]) },
  { id: "stakeholders", name: "Stakeholder register", format: "CSV", tool: "stakeholders", blurb: "Name, role, power, interest, view and engagement plan.",
    make: (p) => csv([["Name", "Role", "Power", "Interest", "Approach", "View", "What we do"], ...(p ? p.stakeholders.map((s) => [s.name, s.role, s.power, s.interest, L.approach(s), s.view, s.plan]) : [["[Name]", "[Role]", "High", "High", "Manage closely", "Neutral", "[Action]"]])]) },
  { id: "report", name: "Weekly status report", format: "Markdown", tool: "report", blurb: "Health, attention items, risks and decisions needed.",
    make: (p) => p ? reportText(p) : "# [Project]: status at [date]\n\nSchedule: | Budget: | People: | Risks:\n\n## Needs attention\n- \n\n## Top risks\n- \n\n## Decisions needed\n- \n" },
  { id: "decisions", name: "Decision log", format: "CSV", tool: "decisions", blurb: "Decision, options, reason, who decided and when.",
    make: (p) => csv([["Decision", "Options considered", "Why", "Decided by", "Date", "Status"], ...(p ? p.decisions.map((d) => [d.name, d.options, d.why, d.by, d.date, d.status]) : [["[Decision]", "[A; B; C]", "[Reason]", "[Name]", "", "Proposed"]])]) },
  { id: "lessons", name: "Lessons learned", format: "CSV", tool: "close", blurb: "Keep doing and do differently, each with an action.",
    make: (p) => csv([["Type", "What happened", "What to do next time"], ...(p ? p.lessons.map((l) => [l.kind, l.name, l.action]) : [["Keep doing", "", ""], ["Do differently", "", ""]])]) },
  { id: "retro", name: "Sprint retrospective", format: "Markdown", tool: "sprints", blurb: "What went well, what didn't, and what we'll try next sprint.",
    make: () => "# Sprint retrospective: [Sprint]\n\n**Date:** [ ]  **Facilitator:** [ ]\n\n## What went well\n- \n\n## What didn't go well\n- \n\n## What we'll try next sprint\n| Action | Owner | By |\n|---|---|---|\n| | | |\n\n## Shout-outs\n- \n" },
  { id: "kickoff", name: "Kickoff meeting agenda", format: "Markdown", tool: "charter", blurb: "A 60-minute agenda: goals, scope, roles, plan, risks and ways of working.",
    make: (p) => `# Kickoff: ${p?.name ?? "[Project]"}\n\n| Time | Topic | Who |\n|---|---|---|\n| 5 min | Welcome and introductions | PM |\n| 10 min | Why we are doing this, and what success looks like | Sponsor |\n| 10 min | What is and isn't included | PM |\n| 10 min | Roles and RACI | PM |\n| 10 min | Plan, milestones and the first sprint | PM and team |\n| 10 min | Top risks and assumptions | Team |\n| 5 min | How we work: meetings, tools, reporting | PM |\n\n## Actions\n- \n` },
  { id: "dod", name: "Definition of ready and done", format: "Markdown", tool: "backlog", blurb: "Checklists a story must meet before starting and before closing.",
    make: () => "# Definition of ready\n- [ ] Written from the user's view, with why\n- [ ] Acceptance criteria agreed\n- [ ] Sized, 8 points or fewer\n- [ ] No blocking dependency\n\n# Definition of done\n- [ ] Acceptance criteria pass\n- [ ] Reviewed by someone else\n- [ ] Tested, including on a phone\n- [ ] Documentation and help updated\n- [ ] Product owner accepts it\n" },
];
