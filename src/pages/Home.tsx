// The home page: a project manager's profile and command center, in the style of a developer's GitHub page.
import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Search, Gamepad2, LayoutDashboard, Star, Clock, Sparkles, FileDown, GraduationCap, BookOpen, MapPin, Workflow } from "lucide-react";
import { CATEGORIES, TOOLS, toolById, toolPath, toolsIn } from "../tools/registry";
import { GLOSSARY } from "../content/glossary";
import { GUIDES } from "../content/guides";
import { TEMPLATES } from "../content/templates";
import { usePrefs, useProject, update } from "../store/store";
import { facts } from "../lib/status";
import * as L from "../lib/logic";
import { Badge, Button, Card, cx, Github } from "../components/ui";
import activity from "../generated/activity.json";

function ActivityGraph() {
  const days = activity as Record<string, number>;
  const { weeks, total, busiest } = useMemo(() => {
    const end = new Date(), start = new Date(end); start.setUTCDate(start.getUTCDate() - 7 * 26 - start.getUTCDay());
    const weeks: { date: string; n: number }[][] = [];
    for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
      const key = d.toISOString().slice(0, 10);
      if (d.getUTCDay() === 0 || !weeks.length) weeks.push([]);
      weeks.at(-1)!.push({ date: key, n: days[key] ?? 0 });
    }
    const values = Object.values(days);
    return { weeks, total: values.reduce((a, b) => a + b, 0), busiest: Math.max(1, ...values) };
  }, [days]);
  const shade = (n: number) => n === 0 ? "bg-zinc-100 dark:bg-zinc-800/70" : n / busiest < 0.25 ? "bg-brand-200 dark:bg-brand-900" : n / busiest < 0.5 ? "bg-brand-400 dark:bg-brand-700" : n / busiest < 0.75 ? "bg-brand-500" : "bg-brand-700 dark:bg-brand-400";
  return (
    <Card>
      <div className="mb-3 flex items-baseline justify-between"><h3 className="text-sm font-semibold">{total} commits to this project in the last six months</h3><a className="link text-xs" href="https://github.com/ayushchauhan7733/delivery-hub/commits">History</a></div>
      <div className="flex gap-[3px] overflow-x-auto pb-1" role="img" aria-label={`${total} commits in the last six months`}>
        {weeks.map((w, i) => <div key={i} className="flex flex-col gap-[3px]">{w.map((d) => <div key={d.date} title={`${d.n} commits on ${d.date}`} className={cx("size-[11px] rounded-[3px]", shade(d.n))} />)}</div>)}
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 text-[11px] text-zinc-500">Less{[0, 0.2, 0.4, 0.6, 0.9].map((x) => <span key={x} className={cx("size-[11px] rounded-[3px]", shade(x * busiest))} />)}More</div>
    </Card>
  );
}

function Flow() {
  const steps = [["charter", "Charter"], ["wbs", "Breakdown"], ["schedule", "Schedule"], ["people", "People"], ["budget", "Budget"], ["risks", "Risks"], ["sprints", "Sprints"], ["report", "Report"]];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {steps.map(([id, label], i) => { const t = toolById(id)!; return <span key={id} className="flex items-center gap-2">
        <Link to={toolPath(id)} className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm shadow-xs transition hover:-translate-y-0.5 hover:border-brand-300 dark:border-zinc-800 dark:bg-zinc-900"><t.icon className="size-4 text-brand-500" />{label}</Link>
        {i < steps.length - 1 && <ArrowRight className="size-4 text-zinc-300 dark:text-zinc-600" />}</span>; })}
    </div>
  );
}

export default function Home() {
  const prefs = usePrefs(), p = useProject();
  const f = useMemo(() => facts(p), [p]);
  useEffect(() => { document.title = "Delivery Hub | Project management, simplified"; }, []);
  const open = () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
  const recent = prefs.recent.map(toolById).filter(Boolean).slice(0, 6), favs = prefs.favorites.map(toolById).filter(Boolean);
  const light = L.overall(f.health);
  return (
    <div className="mx-auto max-w-6xl">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-gradient-to-br from-white via-brand-50/40 to-violet-50/60 px-6 py-12 dark:border-zinc-800 dark:from-zinc-950 dark:via-brand-950/30 dark:to-violet-950/30 sm:px-10">
        <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="relative max-w-3xl animate-rise">
          <div className="mb-4 flex flex-wrap gap-2"><Badge level="Blue">Open source</Badge><Badge level="Grey">Free, no account</Badge><Badge level="Grey">Saved in your browser only</Badge></div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">Project management, <span className="bg-gradient-to-r from-brand-600 to-violet-600 bg-clip-text text-transparent">simplified.</span></h1>
          <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-300">One connected system for a whole project. Write the charter once, and the breakdown, schedule, workload, budget, risks, sprints and status report all build on it. Change one thing and everything that depends on it updates.</p>
          <button onClick={open} className="mt-6 flex h-12 w-full max-w-xl items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 text-left text-zinc-500 shadow-sm transition hover:border-brand-300 dark:border-zinc-800 dark:bg-zinc-900">
            <Search className="size-5" /><span className="flex-1">Search {TOOLS.length} tools and {GLOSSARY.length} terms…</span><span className="kbd">Ctrl K</span></button>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/command-center"><Button variant="primary" icon={<LayoutDashboard className="size-4" />}>Open the Command Center</Button></Link>
            <Link to="/tools/simulator"><Button icon={<Gamepad2 className="size-4" />}>Try the simulator</Button></Link>
            <Link to="/copilot"><Button icon={<Sparkles className="size-4" />}>Ask the PM Copilot</Button></Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[[TOOLS.length, "working tools"], [TEMPLATES.length, "templates"], [Object.keys(GUIDES).length, "plain-English guides"], [GLOSSARY.length, "glossary terms"]].map(([n, w]) => (
          <Card key={w as string} className="text-center"><div className="text-3xl font-bold tracking-tight">{n}</div><div className="text-sm text-zinc-500">{w}</div></Card>))}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Profile, like the left column of a GitHub profile */}
        <aside className="space-y-4">
          <Card>
            <div className="grid size-20 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-violet-600 text-2xl font-bold text-white">AC</div>
            <h2 className="mt-3 text-xl font-semibold">Ayush Chauhan</h2>
            <p className="text-zinc-500">Engineering projects and the people behind them</p>
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">I lead engineering projects and the people who deliver them: an 18-member team on offshore wind turbines, with colleagues in India and Denmark. More than 10 years across wind energy and bridge design.</p>
            <div className="mt-3 space-y-1 text-sm text-zinc-500"><div className="flex items-center gap-2"><MapPin className="size-4" />Bengaluru, India</div>
              <a className="flex items-center gap-2 hover:text-brand-600" href="https://github.com/ayushchauhan7733"><Github className="size-4" />ayushchauhan7733</a></div>
            <div className="mt-4 flex flex-wrap gap-1.5">{["Planning", "Critical path", "RAID", "Agile / Scrum", "Jira", "Power BI", "Python", "Stakeholders"].map((s) => <span key={s} className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{s}</span>)}</div>
            <Link to="/about" className="link mt-4 inline-block text-sm">About this project</Link>
          </Card>
          <Card>
            <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Open project</h3><Badge level={light} /></div>
            <div className="font-medium">{p.name}</div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-zinc-500">{(["Schedule", "Budget", "People", "Risks"] as const).map((k) => <div key={k} className="flex items-center gap-1.5"><span className={cx("size-2 rounded-full", f.health[k] === "Red" ? "bg-red-500" : f.health[k] === "Amber" ? "bg-amber-500" : "bg-emerald-500")} />{k}</div>)}</div>
            <Link to="/command-center" className="link mt-3 inline-block text-sm">See the dashboard</Link>
          </Card>
          {(favs.length > 0 || recent.length > 0) && <Card>
            {favs.length > 0 && <><h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Star className="size-4 text-amber-400" />Favourites</h3>
              <div className="mb-4 flex flex-col gap-1">{favs.map((t) => <Link key={t!.id} to={toolPath(t!.id)} className="text-sm hover:text-brand-600">{t!.name}</Link>)}</div></>}
            {recent.length > 0 && <><h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Clock className="size-4" />Recently used</h3>
              <div className="flex flex-col gap-1">{recent.map((t) => <Link key={t!.id} to={toolPath(t!.id)} className="text-sm hover:text-brand-600">{t!.name}</Link>)}</div></>}
          </Card>}
        </aside>

        <div className="min-w-0 space-y-6">
          {!prefs.welcomed && <Card className="border-brand-200 bg-brand-50/50 dark:border-brand-500/30 dark:bg-brand-500/5">
            <h3 className="font-semibold">Quick start: three minutes</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-zinc-600 dark:text-zinc-300">
              <li>A sample programme, <strong>{p.name}</strong>, is already open. See it on the <Link className="link" to="/command-center">Command Center</Link>.</li>
              <li>Open <Link className="link" to="/tools/changes">Change Control</Link> and see what one request does to the finish date and cost.</li>
              <li>Drag a card on the <Link className="link" to="/tools/board">Scrum Board</Link>. The burndown and forecast move.</li>
              <li>Start your own project from the project menu at the top. Everything is saved in your browser only.</li>
            </ol>
            <Button size="sm" className="mt-3" onClick={() => update((d) => { d.prefs.welcomed = true; })}>Got it, hide this</Button>
          </Card>}

          <section><h2 className="mb-3 flex items-center gap-2 text-base font-semibold"><Workflow className="size-4" />How it connects</h2>
            <Card><p className="mb-3 text-sm text-zinc-600 dark:text-zinc-300">Nothing is typed twice. Each step reads the one before it, and the dashboard reads them all.</p><Flow /></Card></section>

          <section><h2 className="mb-3 text-base font-semibold">Featured tools</h2>
            <div className="grid gap-3 sm:grid-cols-2">{TOOLS.filter((t) => t.featured).map((t) => (
              <Link key={t.id} to={toolPath(t.id)} className="card group flex gap-3 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"><t.icon className="size-5" /></span>
                <span className="min-w-0"><span className="flex items-center gap-2 font-medium">{t.name}{t.isNew && <Badge level="Blue">New</Badge>}</span><span className="mt-0.5 block text-sm text-zinc-500">{t.question}</span></span>
              </Link>))}</div></section>

          <ActivityGraph />

          <section><h2 className="mb-3 text-base font-semibold">The toolkit</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{CATEGORIES.map((c) => (
              <Link key={c.id} to={`/category/${c.id}`} className="card transition hover:border-brand-300">
                <div className="flex items-center justify-between"><span className="font-medium">{c.name}</span><span className="text-xs text-zinc-500">{toolsIn(c.id).length}</span></div>
                <p className="mt-1 text-sm text-zinc-500">{c.blurb}</p>
                <div className="mt-3 flex -space-x-1">{toolsIn(c.id).map((t) => <span key={t.id} title={t.name} className="grid size-7 place-items-center rounded-full border-2 border-white bg-zinc-100 text-zinc-600 dark:border-zinc-900 dark:bg-zinc-800 dark:text-zinc-300"><t.icon className="size-3.5" /></span>)}</div>
              </Link>))}</div></section>

          <section><h2 className="mb-3 text-base font-semibold">New in version 3</h2>
            <div className="grid gap-3 sm:grid-cols-2">{TOOLS.filter((t) => t.isNew).map((t) => <Link key={t.id} to={toolPath(t.id)} className="flex items-center gap-3 rounded-lg border border-zinc-200 px-3 py-2 text-sm hover:border-brand-300 dark:border-zinc-800"><t.icon className="size-4 text-brand-500" /><span className="font-medium">{t.name}</span><span className="truncate text-zinc-500">{t.question}</span></Link>)}</div></section>

          <section className="grid gap-3 sm:grid-cols-3">
            {[["/learn", GraduationCap, "Learning Hub", "Every concept in plain English, with an example and common mistakes."], ["/templates", FileDown, "Templates", "Download a charter, risk register, RAID log and more, blank or filled in."], ["/tools/glossary", BookOpen, "Glossary", `${GLOSSARY.length} terms without the jargon.`]]
              .map(([to, Icon, title, text]) => { const I = Icon as typeof BookOpen; return <Link key={to as string} to={to as string} className="card transition hover:border-brand-300"><I className="size-5 text-brand-500" /><div className="mt-2 font-medium">{title as string}</div><p className="mt-1 text-sm text-zinc-500">{text as string}</p></Link>; })}
          </section>
        </div>
      </div>
    </div>
  );
}
