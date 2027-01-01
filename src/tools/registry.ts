// The list of every tool: where it lives, what question it answers, and what data it shares.
// Pages, search, the home page and the learning hub all read from here.
import type { LucideIcon } from "lucide-react";
import {
  FileText, Users, Grid3x3, Network, CalendarRange, Flag, Wallet, Gauge, ShieldAlert, ListChecks, ListTodo, TimerReset, Columns3,
  Spade, GitPullRequestArrow, Scale, FileBarChart, DoorClosed, Milestone, Lightbulb, Map, Briefcase, Gamepad2, Star, GraduationCap, BookOpen,
} from "lucide-react";

export type CategoryId = "initiation" | "planning" | "resources" | "risk" | "agile" | "execution" | "governance" | "product" | "portfolio" | "career";

export const CATEGORIES: { id: CategoryId; name: string; blurb: string }[] = [
  { id: "initiation", name: "Project Initiation", blurb: "Agree why the project exists, who is involved and who decides." },
  { id: "planning", name: "Project Planning", blurb: "Break the work down, schedule it, and price it." },
  { id: "resources", name: "Resource Management", blurb: "See who is overloaded before it hurts the plan." },
  { id: "risk", name: "Risk Management", blurb: "Spot what could go wrong and track what already has." },
  { id: "agile", name: "Agile & Scrum", blurb: "Backlog, sprints, boards and estimates, linked to the plan." },
  { id: "execution", name: "Project Execution", blurb: "Handle change, record decisions and report status." },
  { id: "governance", name: "Project Governance", blurb: "Pass each gate and close the project properly." },
  { id: "product", name: "Product Management", blurb: "Decide which ideas are worth building, and when." },
  { id: "portfolio", name: "PMO & Portfolio", blurb: "Compare every project in one view." },
  { id: "career", name: "Career Development", blurb: "Practise, prepare for interviews and learn the words." },
];

export interface Tool {
  id: string; name: string; category: CategoryId; icon: LucideIcon; question: string; summary: string;
  uses: string[]; keywords: string; featured?: boolean; isNew?: boolean;
}

export const TOOLS: Tool[] = [
  { id: "charter", name: "Charter & Business Case", category: "initiation", icon: FileText, question: "Why are we doing this, and is it worth the money?", featured: true,
    summary: "Purpose, objectives, scope, constraints and a business case with NPV, ROI and payback. Dates, cost and risks fill in from the other tools.", uses: ["Schedule", "Budget", "Risks"], keywords: "charter business case npv roi payback scope objectives constraints proposal" },
  { id: "stakeholders", name: "Stakeholder Map", category: "initiation", icon: Users, question: "Who can help or stop us?",
    summary: "A power and interest grid with a plan for each person or group.", uses: [], keywords: "stakeholder analysis power interest grid register engagement" },
  { id: "raci", name: "RACI Matrix", category: "initiation", icon: Grid3x3, question: "Who does each task, and who answers for it?",
    summary: "Responsible, accountable, consulted and informed for every task, with gaps flagged.", uses: ["Schedule", "People"], keywords: "raci responsibility assignment matrix accountable consulted informed" },
  { id: "wbs", name: "Work Breakdown Structure", category: "planning", icon: Network, question: "What is all the work, by phase?",
    summary: "Tasks grouped into phases, with effort, cost and progress rolled up.", uses: ["Schedule", "People"], keywords: "wbs work breakdown structure phases deliverables decomposition" },
  { id: "schedule", name: "Schedule & Gantt", category: "planning", icon: CalendarRange, question: "When will it finish, and how sure are we?", featured: true,
    summary: "Critical path, Gantt chart, baseline and a 2,000-run Monte Carlo forecast of the deadline.", uses: ["People"], keywords: "schedule gantt critical path cpm dependencies monte carlo baseline estimate pert three point" },
  { id: "milestones", name: "Milestone Tracker", category: "planning", icon: Flag, question: "Which milestones are slipping?",
    summary: "The end of each phase, forecast against the agreed date.", uses: ["Schedule", "WBS"], keywords: "milestone tracker deliverables phase gate dates slip" },
  { id: "budget", name: "Budget & Earned Value", category: "planning", icon: Wallet, question: "What will it cost by the end?",
    summary: "Cost from the plan, spending against work done, CPI, SPI and an S-curve.", uses: ["Schedule", "People"], keywords: "budget cost baseline earned value evm cpi spi eac s-curve" },
  { id: "people", name: "Capacity & Workload", category: "resources", icon: Gauge, question: "Who is overloaded, and who can help?", featured: true,
    summary: "Weekly load for each person as a heatmap, with conflicts and who has room.", uses: ["Schedule"], keywords: "resource allocation capacity utilization workload conflict leveling team availability skills" },
  { id: "risks", name: "Risk Register & Heatmap", category: "risk", icon: ShieldAlert, question: "What could go wrong?", featured: true,
    summary: "Probability × impact scoring, a 5×5 heatmap, owners and responses. A risk that happens becomes an issue.", uses: ["People"], keywords: "risk register assessment matrix heatmap probability impact response owner" },
  { id: "raid", name: "RAID Log", category: "risk", icon: ListChecks, question: "What has gone wrong, what are we assuming, and what are we waiting for?",
    summary: "Issues, assumptions and dependencies next to the risks. A false assumption becomes a risk.", uses: ["Risks", "People"], keywords: "raid log issues assumptions dependencies escalation tracker" },
  { id: "backlog", name: "Product Backlog", category: "agile", icon: ListTodo, question: "What is left, and when will it be done?",
    summary: "Ordered stories with points, acceptance criteria, a quality check and a forecast from real velocity.", uses: ["Sprints", "Schedule"], keywords: "product backlog user story acceptance criteria invest definition of ready story points" },
  { id: "sprints", name: "Sprints & Burndown", category: "agile", icon: TimerReset, question: "Are we on track, and how fast do we really go?",
    summary: "Burndown, velocity and cumulative flow for each sprint.", uses: ["Backlog"], keywords: "sprint planning burndown burnup velocity capacity cumulative flow diagram" },
  { id: "board", name: "Scrum Board", category: "agile", icon: Columns3, question: "What is everyone working on?",
    summary: "Drag cards between columns. The burndown and plan progress follow.", uses: ["Sprints", "Schedule"], keywords: "scrum board kanban board cards wip daily standup" },
  { id: "poker", name: "Planning Poker", category: "agile", icon: Spade, question: "How big is this story?", isNew: true,
    summary: "Each person picks a card, then all are shown at once. The agreed size goes straight onto the story.", uses: ["Backlog"], keywords: "planning poker story point estimator estimation fibonacci consensus" },
  { id: "changes", name: "Change Control", category: "execution", icon: GitPullRequestArrow, question: "What happens if we say yes?", featured: true,
    summary: "Each request shows its effect on the finish date and cost before anyone decides.", uses: ["Schedule", "Budget"], keywords: "change request management impact assessment control board scope creep" },
  { id: "decisions", name: "Decision Log", category: "execution", icon: Scale, question: "What did we decide, and why?", isNew: true,
    summary: "Each decision with the options, the reason and who made it.", uses: [], keywords: "decision log record rationale options governance" },
  { id: "report", name: "Status Report", category: "execution", icon: FileBarChart, question: "What do I send the sponsor?",
    summary: "A one-page report that is always up to date. Print it or save it as PDF.", uses: ["Everything"], keywords: "status report weekly progress report generator health dashboard pdf" },
  { id: "gates", name: "Stage Gate Review", category: "governance", icon: Milestone, question: "Are we ready to move to the next stage?", isNew: true,
    summary: "Each gate is checked from the project's own data, so nobody has to fill in a form.", uses: ["Everything"], keywords: "stage gate review checklist approval governance audit" },
  { id: "close", name: "Closure & Lessons", category: "governance", icon: DoorClosed, question: "Is it really finished, and what did we learn?",
    summary: "Automatic and manual closure checks, and a lessons learned register.", uses: ["Everything"], keywords: "project closure checklist lessons learned register handover" },
  { id: "ideas", name: "RICE Prioritisation", category: "product", icon: Lightbulb, question: "Which ideas are worth doing, and how many fit?",
    summary: "Reach × impact × confidence ÷ effort, with a capacity line. Turn an idea into a task in one click.", uses: ["Schedule"], keywords: "rice prioritization feature prioritization matrix moscow" },
  { id: "roadmap", name: "Product Roadmap", category: "product", icon: Map, question: "What comes now, next and later?",
    summary: "A now, next, later roadmap fed by the RICE scores.", uses: ["Ideas"], keywords: "product roadmap builder now next later release planning" },
  { id: "portfolio", name: "Portfolio Dashboard", category: "portfolio", icon: Briefcase, question: "Which project needs help first?", isNew: true,
    summary: "Every project in this browser side by side: health, finish date, cost and risks.", uses: ["All projects"], keywords: "project portfolio dashboard pmo multi project health prioritization" },
  { id: "simulator", name: "Project Simulator", category: "career", icon: Gamepad2, question: "Can you bring a troubled project home?", featured: true, isNew: true,
    summary: "Run a project week by week. Deal with late suppliers, sick leave and scope requests, and see the real numbers move.", uses: ["Schedule", "People", "Budget", "Risks"], keywords: "project simulator scenario game practice training" },
  { id: "star", name: "STAR Answer Builder", category: "career", icon: Star, question: "How do I tell this story in an interview?", isNew: true,
    summary: "Build interview answers as situation, task, action and result, with checks on each part.", uses: [], keywords: "star interview answer builder preparation behavioural" },
  { id: "quiz", name: "PM Knowledge Quiz", category: "career", icon: GraduationCap, question: "How well do I know the basics?", isNew: true,
    summary: "Twenty questions on planning, risk, agile and earned value, each with an explanation.", uses: [], keywords: "pmp knowledge assessment agile quiz test exam" },
  { id: "glossary", name: "PM Glossary", category: "career", icon: BookOpen, question: "What does this word mean?",
    summary: "Project management terms in plain English, linked to the tool that uses them.", uses: [], keywords: "project management glossary terms definitions" },
];

export const toolById = (id: string) => TOOLS.find((t) => t.id === id);
export const toolsIn = (c: CategoryId) => TOOLS.filter((t) => t.category === c);
export const toolPath = (id: string) => `/tools/${id}`;
