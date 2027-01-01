import { useEffect } from "react";
import { Link } from "react-router-dom";
import { CATEGORIES, toolsIn, toolPath, TOOLS } from "../tools/registry";
import { Badge, Card, Github } from "../components/ui";

const CHANGES = [
  { v: "3.0.0", date: "January 2027", items: ["Rebuilt in React, TypeScript, Vite and Tailwind", "Home page, Command Center, search (Ctrl K), dark mode and favourites", "Several projects side by side, with a portfolio dashboard", "Sample programme: Enterprise Digital Transformation", "New: project simulator, PM Copilot, planning poker, stage gates, decision log, milestones, STAR builder, quiz, glossary, templates and learning hub", "Undo for every change, including approved change requests", "Old links such as #Changes still work, and version 2 projects open automatically"] },
  { v: "2.0.0", date: "January 2027", items: ["Charter, RACI, sprints, issues, changes, closing and CSV import and export"] },
  { v: "1.0.0", date: "January 2027", items: ["First version: ideas, roadmap, plan, people, budget, risks and status report"] },
];
const NEXT = ["Public holidays in working-day calendars", "Resource levelling that suggests new dates automatically", "Sharing a read-only view of a project by link", "Importing from Microsoft Project and Jira"];
const NUMBERS = [["Finish date", "Critical path: the longest chain of tasks that depend on each other. Unfinished work is moved forward from the status date."], ["Chance of the deadline", "The plan is run 2,000 times with lengths between best and worst (triangular distribution). This is the share that finish in time."],
  ["CPI and SPI", "Value of finished work ÷ money spent, and ÷ value of work due by now. Below 1 is over cost or behind."], ["Forecast cost (EAC)", "Budget ÷ CPI."], ["NPV", "Yearly gains, with later years counting for less by the discount rate, minus the cost."], ["Velocity", "Points finished per sprint. The forecast uses the last three."], ["Risk score", "Probability × impact, each from 1 to 5."], ["RICE", "Reach × impact × confidence ÷ effort."]];

export default function About() {
  useEffect(() => { document.title = "About | Delivery Hub"; }, []);
  return (
    <div className="mx-auto max-w-4xl animate-rise">
      <div className="flex flex-wrap gap-2"><Badge level="Blue">v3.0.0</Badge><Badge level="Grey">MIT licence</Badge><Badge level="Grey">React 19</Badge><Badge level="Grey">TypeScript</Badge><Badge level="Grey">No backend</Badge></div>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">About Delivery Hub</h1>
      <p className="mt-3 text-lg text-zinc-600 dark:text-zinc-300">A project management operating system that runs in your browser. It is built as one connected system rather than a set of separate calculators: the charter, breakdown, schedule, people, budget, risks, sprints and report all share the same data.</p>
      <p className="mt-3 text-zinc-600 dark:text-zinc-300">It is a personal project by <a className="link" href="https://github.com/ayushchauhan7733">Ayush Chauhan</a>, who leads engineering projects and an 18-member team in offshore wind, built with the help of AI tools. It contains nothing from any employer, and all sample data is invented.</p>
      <a href="https://github.com/ayushchauhan7733/delivery-hub" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"><Github className="size-4" />View the code on GitHub</a>

      <h2 className="mt-10 text-xl font-semibold">Your data</h2>
      <p className="mt-2 text-zinc-600 dark:text-zinc-300">Everything is saved in this browser only, with no account and no server. Use the project menu to export a project to a file, or open one. The PM Copilot's built-in analyst runs on your device; its optional AI mode sends a summary of the project only to the AI service you choose, with your own key.</p>

      <h2 className="mt-10 text-xl font-semibold">Feature directory</h2>
      <p className="mt-1 text-sm text-zinc-500">{TOOLS.length} tools in {CATEGORIES.length} areas.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{CATEGORIES.map((c) => <Card key={c.id}><div className="font-medium">{c.name}</div><ul className="mt-1 text-sm">{toolsIn(c.id).map((t) => <li key={t.id}><Link className="link font-normal" to={toolPath(t.id)}>{t.name}</Link></li>)}</ul></Card>)}</div>

      <h2 className="mt-10 text-xl font-semibold">How the numbers work</h2>
      <dl className="mt-3 divide-y divide-zinc-100 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">{NUMBERS.map(([k, v]) => <div key={k} className="grid gap-1 p-3 sm:grid-cols-[180px_1fr]"><dt className="font-medium">{k}</dt><dd className="text-sm text-zinc-600 dark:text-zinc-300">{v}</dd></div>)}</dl>

      <h2 className="mt-10 text-xl font-semibold">Technology</h2>
      <p className="mt-2 text-zinc-600 dark:text-zinc-300">React 19, TypeScript, Vite, Tailwind CSS, Recharts, Lucide icons, React Router and Immer. Data is kept in localStorage. GitHub Actions runs the tests, builds the site and publishes it to GitHub Pages on every push to the main branch. All calculations live in plain TypeScript modules with unit tests, separate from the screens.</p>

      <h2 className="mt-10 text-xl font-semibold">Changelog</h2>
      <div className="mt-3 space-y-4">{CHANGES.map((c) => <div key={c.v} className="border-l-2 border-brand-500 pl-4"><div className="font-semibold">{c.v} <span className="text-sm font-normal text-zinc-500">· {c.date}</span></div><ul className="mt-1 list-disc pl-5 text-sm text-zinc-600 dark:text-zinc-300">{c.items.map((i) => <li key={i}>{i}</li>)}</ul></div>)}</div>

      <h2 className="mt-10 text-xl font-semibold">Roadmap</h2>
      <ul className="mt-2 list-disc pl-5 text-zinc-600 dark:text-zinc-300">{NEXT.map((n) => <li key={n}>{n}</li>)}</ul>

      <h2 className="mt-10 text-xl font-semibold">Limits</h2>
      <ul className="mt-2 list-disc pl-5 text-zinc-600 dark:text-zinc-300"><li>One person editing at a time. For a team working together, use a shared tool such as Jira, Plane or OpenProject.</li><li>Weekends are skipped, but public holidays aren't.</li><li>The simulation treats delays as unrelated, so real projects can vary more.</li></ul>

      <h2 className="mt-10 text-xl font-semibold">Contributing</h2>
      <p className="mt-2 text-zinc-600 dark:text-zinc-300">Ideas and fixes are welcome. Open an issue first to discuss a change, then send a pull request with tests for any new calculation. See CONTRIBUTING.md in the repository.</p>

      <h2 className="mt-10 text-xl font-semibold">Credits</h2>
      <p className="mt-2 text-zinc-600 dark:text-zinc-300">Before building this, I looked at how established open-source tools handle the same jobs: <a className="link" href="https://github.com/makeplane/plane">Plane</a>, <a className="link" href="https://github.com/opf/openproject">OpenProject</a> and <a className="link" href="https://taiga.io">Taiga</a>. The ideas are widely used, and the code here is original. The RICE method comes from Intercom.</p>
    </div>
  );
}
