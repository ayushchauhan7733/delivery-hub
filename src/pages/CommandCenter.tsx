// The Project Command Center: the whole project on one screen.
import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";
import { ArrowRight, CalendarClock } from "lucide-react";
import * as L from "../lib/logic";
import * as A from "../lib/agile";
import { actions, doneShare, upcoming } from "../lib/status";
import { compact, date, shortDate, lastDay, dayOf, plural } from "../lib/format";
import { useProject, edit } from "../store/store";
import { useFacts, C, axis, tooltipStyle } from "../tools/common";
import { Badge, Button, Card, Field, Progress, Text, DateIn, cx, Num } from "../components/ui";
import type { Level } from "../lib/types";

const tone: Record<Level, string> = { Red: C.red, Amber: C.amber, Green: C.green };

function Light({ label, level, text, to }: { label: string; level: Level; text: string; to: string }) {
  return (
    <Link to={to} className="card group flex flex-col gap-2 transition hover:border-brand-300">
      <div className="flex items-center justify-between"><span className="text-sm font-medium text-zinc-500">{label}</span><Badge level={level} /></div>
      <span className="text-sm">{text}</span>
      <span className="mt-auto flex items-center gap-1 text-xs text-brand-600 opacity-0 transition group-hover:opacity-100 dark:text-brand-400">Open <ArrowRight className="size-3" /></span>
    </Link>
  );
}

export default function CommandCenter() {
  const { p, f } = useFacts(), { ev } = f.health, list = actions(p, f), next = upcoming(p, f);
  useEffect(() => { document.title = "Command Center | Delivery Hub"; }, []);
  const done = doneShare(p), light = L.overall(f.health), open = (xs: { status: string }[]) => xs.filter((x) => x.status === "Open").length;
  const sprint = A.currentSprint(p.sprints, p.statusDate), burn = sprint ? A.burndown(p.stories, sprint, p.statusDate) : null;
  const elapsedShare = f.length ? Math.min(100, 100 * f.today / f.length) : 0;
  const phases = L.breakdown(p), miles = L.milestones(p);
  const budgetData = [{ name: "Spent", value: Math.round(ev.spent), fill: C.red }, { name: "Left in budget", value: Math.max(0, Math.round(ev.budget - ev.spent)), fill: C.brand }];
  const riskBands = (["Red", "Amber", "Green"] as Level[]).map((l) => ({ name: l, value: p.risks.filter((r) => r.status === "Open" && L.riskLevel(L.riskScore(r)) === l).length }));
  const load = useMemo(() => p.people.map((x) => {
    const week = Math.min(Math.floor(f.today / 5), f.people.weeks - 1), next4 = f.people.load[x.id].slice(Math.max(0, week), week + 4);
    return { name: x.name, load: Math.round(100 * next4.reduce((a, b) => a + b, 0) / Math.max(0.01, f.people.limit(x) * Math.max(1, next4.length))) };
  }), [p, f]);
  const burnData = burn?.days.map((d) => ({ label: shortDate(d.date), ideal: +d.ideal.toFixed(1), left: d.left }));
  return (
    <div className="mx-auto max-w-7xl animate-rise">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="text-xs font-medium uppercase tracking-wider text-zinc-500">Command Center</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{p.name}</h1>
          <p className="text-zinc-500">Status at {date(p.statusDate)} · {Math.round(done)}% of the work done</p></div>
        <div className="flex items-center gap-2"><Badge level={light}>{light === "Green" ? "Healthy" : light === "Amber" ? "Needs watching" : "Needs action"}</Badge>
          <Link to="/tools/report"><Button>Status report</Button></Link><Link to="/copilot"><Button variant="primary">Ask the Copilot</Button></Link></div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Light label="Schedule" level={f.health.Schedule} to="/tools/schedule" text={`Finish ${date(lastDay(p, f.length))}, ${ev.slip > 0 ? plural(ev.slip, "working day") + " late" : "on or ahead of plan"}`} />
        <Light label="Budget" level={f.health.Budget} to="/tools/budget" text={`Forecast ${compact(p, ev.forecast ?? ev.budget)} against a limit of ${compact(p, p.limit)}`} />
        <Light label="People" level={f.health.People} to="/tools/people" text={f.people.overloads.length ? plural(f.people.overloads.length, "overloaded week") : "Nobody is overloaded"} />
        <Light label="Risks and issues" level={f.health.Risks} to="/tools/risks" text={`${plural(open(p.risks), "open risk")}, ${plural(open(p.issues), "open issue")}`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">What needs attention</h2><span className="text-xs text-zinc-500">{list.length} items, most serious first</span></div>
          {list.length ? <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">{list.slice(0, 8).map((a, i) => <li key={i} className="flex items-center gap-3 py-2 text-sm">
            <Badge level={a.level}>{a.level === "Red" ? "Act" : "Watch"}</Badge><span className="flex-1">{a.words}</span><Link to={`/tools/${a.tool}`} className="link shrink-0 text-xs">Open</Link></li>)}</ul>
            : <p className="text-sm text-zinc-500">Nothing needs attention.</p>}
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Timeline</h2>
          <div className="text-sm"><div className="flex justify-between text-zinc-500"><span>{shortDate(p.start)}</span><span>{shortDate(lastDay(p, f.length))}</span></div>
            <div className="relative mt-2 h-3 rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-full rounded-full bg-brand-500/30" style={{ width: `${elapsedShare}%` }} /><div className="absolute top-0 h-full rounded-full bg-brand-600" style={{ width: `${done * elapsedShare / Math.max(1, elapsedShare)}%`, maxWidth: "100%" }} /></div>
            <div className="mt-2 flex justify-between text-xs text-zinc-500"><span>{Math.round(elapsedShare)}% of the time used</span><span>{Math.round(done)}% of the work done</span></div></div>
          <div className="mt-5 space-y-2">{miles.slice(0, 5).map((m) => <div key={m.phase} className="flex items-center gap-2 text-sm">
            <span className={cx("size-2.5 rounded-full", m.done ? "bg-emerald-500" : m.late > 10 ? "bg-red-500" : m.late > 0 ? "bg-amber-500" : "bg-brand-500")} />
            <span className="flex-1 truncate">{m.phase}</span><span className="text-xs text-zinc-500">{m.done ? "Done" : shortDate(lastDay(p, m.finish))}</span></div>)}</div>
          <Link to="/tools/milestones" className="link mt-3 inline-block text-xs">All milestones</Link>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card><h3 className="mb-1 text-sm font-semibold">Budget used</h3>
          <div className="relative h-40"><ResponsiveContainer><PieChart><Pie data={budgetData} dataKey="value" innerRadius={48} outerRadius={64} startAngle={90} endAngle={-270} stroke="none">{budgetData.map((d) => <Cell key={d.name} fill={d.fill} />)}</Pie><Tooltip {...tooltipStyle} formatter={(v) => compact(p, Number(v))} /></PieChart></ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center"><div><div className="text-lg font-semibold">{ev.budget ? Math.round(100 * ev.spent / ev.budget) : 0}%</div><div className="text-[11px] text-zinc-500">spent</div></div></div></div>
          <div className="text-center text-xs text-zinc-500">CPI {ev.cpi?.toFixed(2) ?? "n/a"} · SPI {ev.spi?.toFixed(2) ?? "n/a"}</div></Card>
        <Card><h3 className="mb-1 text-sm font-semibold">Open risks by level</h3>
          <div className="h-40 text-zinc-500"><ResponsiveContainer><BarChart data={riskBands} margin={{ left: -28, right: 4, top: 8 }}><XAxis dataKey="name" {...axis} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tooltipStyle} /><Bar dataKey="value" name="Risks" radius={[4, 4, 0, 0]}>{riskBands.map((d) => <Cell key={d.name} fill={tone[d.name as Level]} />)}</Bar></BarChart></ResponsiveContainer></div>
          <Link to="/tools/risks" className="link text-xs">Heatmap</Link></Card>
        <Card><h3 className="mb-1 text-sm font-semibold">Team load, next four weeks</h3>
          <div className="text-zinc-500" style={{ height: Math.max(160, 26 * load.length + 30) }}><ResponsiveContainer><BarChart data={load} layout="vertical" margin={{ left: 0, right: 8 }}><XAxis type="number" {...axis} unit="%" domain={[0, (max: number) => Math.max(120, max)]} /><YAxis type="category" dataKey="name" {...axis} width={56} interval={0} /><Tooltip {...tooltipStyle} formatter={(v) => `${v}%`} /><ReferenceLine x={100} stroke={C.red} strokeDasharray="3 3" /><Bar dataKey="load" name="Load" radius={[0, 4, 4, 0]}>{load.map((d) => <Cell key={d.name} fill={d.load > 100 ? C.red : C.brand} />)}</Bar></BarChart></ResponsiveContainer></div></Card>
        <Card><h3 className="mb-1 text-sm font-semibold">{sprint ? `${sprint.name} burndown` : "Sprint"}</h3>
          {burnData && burn!.committed ? <div className="h-40 text-zinc-500"><ResponsiveContainer><LineChart data={burnData} margin={{ left: -28, right: 4, top: 8 }}><CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.1} vertical={false} /><XAxis dataKey="label" {...axis} minTickGap={24} /><YAxis {...axis} /><Tooltip {...tooltipStyle} />
            <Line dataKey="ideal" stroke={C.grey} strokeDasharray="4 4" dot={false} name="Steady pace" /><Line dataKey="left" stroke={C.violet} strokeWidth={2.5} dot={false} name="Points left" connectNulls={false} /></LineChart></ResponsiveContainer></div>
            : <p className="text-sm text-zinc-500">No sprint with stories yet.</p>}
          {burn && <div className="text-xs text-zinc-500">{burn.done} of {burn.committed} points finished</div>}</Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card><h2 className="mb-3 font-semibold">Deliverables by phase</h2>
          <div className="space-y-3">{phases.map((g) => <div key={g.phase}><div className="mb-1 flex justify-between text-sm"><span>{g.phase}</span><span className="text-zinc-500">{Math.round(g.progress)}%</span></div><Progress value={g.progress} tone={g.progress >= 99.9 ? "green" : "brand"} /></div>)}</div></Card>
        <Card><h2 className="mb-3 flex items-center gap-2 font-semibold"><CalendarClock className="size-4" />Coming up in the next four weeks</h2>
          {next.length ? <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">{next.slice(0, 8).map((x, i) => <li key={i} className="flex items-center gap-3 py-2 text-sm">
            <span className="w-14 shrink-0 text-xs font-medium text-zinc-500">{shortDate(x.date)}</span><Badge level="Grey">{x.kind}</Badge><Link to={`/tools/${x.tool}`} className="flex-1 truncate hover:text-brand-600">{x.what}</Link></li>)}</ul>
            : <p className="text-sm text-zinc-500">Nothing dated in the next four weeks.</p>}</Card>
      </div>

      <ProjectDetails />
    </div>
  );
}

function ProjectDetails() {
  const p = useProject();
  return (
    <Card className="mt-4">
      <h2 className="mb-3 font-semibold">Project details</h2>
      <div className="flex flex-wrap gap-3">
        <Field label="Project name" wide><Text label="Project name" value={p.name} onChange={(v) => edit((d) => { d.name = v.trim() || "My project"; })} /></Field>
        <Field label="Start"><DateIn label="Start" value={p.start} onChange={(v) => edit((d) => { d.start = v; })} /></Field>
        <Field label="Status date"><DateIn label="Status date" value={p.statusDate} onChange={(v) => edit((d) => { d.statusDate = v; })} /></Field>
        <Field label="Deadline"><DateIn label="Deadline" optional value={p.deadline} onChange={(v) => edit((d) => { d.deadline = v; })} /></Field>
        <Field label="Spending limit"><Num label="Spending limit" className="w-36" value={p.limit} onChange={(v) => edit((d) => { d.limit = v; })} /></Field>
        <Field label="Currency"><Text label="Currency" className="w-24" value={p.currency} onChange={(v) => edit((d) => { d.currency = v.trim().slice(0, 5) || "INR"; })} /></Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" onClick={() => edit((d) => { d.statusDate = L.toText(new Date()); }, "Status date set to today")}>Set status date to today</Button>
        <span className="self-center text-xs text-zinc-500">Everything is forecast from the status date. Week starting {shortDate(dayOf(p, Math.floor(L.elapsed(p) / 5) * 5))}.</span></div>
    </Card>
  );
}
