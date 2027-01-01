// Planning: breakdown, schedule, milestones, budget and people.
import { useMemo, useState } from "react";
import { Area as AreaLine, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine, BarChart, Bar } from "recharts";
import { X } from "lucide-react";
import * as L from "../lib/logic";
import { money, compact, date, shortDate, lastDay, dayOf, freshId, personName } from "../lib/format";
import { edit } from "../store/store";
import { Badge, Button, Card, Empty, Field, Note, Num, Progress, Remove, Row, Section, Select, Stat, Stats, Table, Td, Text, Tr, DateIn, cx } from "../components/ui";
import { useFacts, Spreadsheet, ToolLink, C, axis, tooltipStyle } from "./common";
import type { Task, Person } from "../lib/types";

const setTask = (t: Task, key: keyof Task) => (v: unknown) => edit((d) => { (d.tasks.find((x) => x.id === t.id)! as Record<string, unknown>)[key] = v; });

// ---------- Work breakdown ----------

export function Wbs() {
  const { p } = useFacts(), groups = L.breakdown(p), all = groups.reduce((s, g) => s + g.cost, 0);
  if (!p.tasks.length) return <Empty>Add tasks on <ToolLink to="schedule">Schedule & Gantt</ToolLink> first.</Empty>;
  return (
    <>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {groups.map((g, i) => <Card key={g.phase}>
          <div className="text-xs font-medium text-zinc-500">{i + 1}. {g.phase.replace(/^\d+\.\s*/, "")}</div>
          <div className="mt-1 text-lg font-semibold">{compact(p, g.cost)}</div>
          <div className="mb-2 text-xs text-zinc-500">{g.tasks.length} tasks · {g.days.toFixed(0)} person-days</div>
          <Progress value={g.progress} tone={g.progress >= 99.9 ? "green" : "brand"} /><div className="mt-1 text-xs text-zinc-500">{Math.round(g.progress)}% done</div>
        </Card>)}
      </div>
      <Table rows={p.tasks.length} heads={["No.", "Work", "Phase", "Owner", "#Person-days", "#Cost", "#Share of cost", "#Done"]}>
        {groups.flatMap((g, i) => [
          <tr key={g.phase} className="bg-zinc-50 font-semibold dark:bg-zinc-900/70"><Td>{i + 1}</Td><Td>{g.phase}</Td><Td /><Td /><Td num>{g.days.toFixed(1)}</Td><Td num>{money(p, g.cost)}</Td><Td num>{all ? `${Math.round(100 * g.cost / all)}%` : ""}</Td><Td num>{Math.round(g.progress)}%</Td></tr>,
          ...g.tasks.map((t, j) => <Tr key={t.id}><Td className="pl-6 text-zinc-500">{i + 1}.{j + 1}</Td>
            <Td><Text cell label="Task" className="min-w-56" value={t.name} onChange={setTask(t, "name")} /></Td>
            <Td><Text cell label="Phase" className="min-w-32" value={t.phase} onChange={setTask(t, "phase")} /></Td>
            <Td className="text-zinc-500">{personName(p, t.owner)}</Td>
            <Td num>{(t.days * t.share / 100).toFixed(1)}</Td><Td num>{money(p, L.taskCost(t, p.people))}</Td><Td num /><Td num>{t.progress}%</Td></Tr>),
        ])}
      </Table>
      <Note>Person-days are the task's length × the share of time its owner gives it. Change a task's phase to move it. Number phases ("1. Discover") to keep them in order.</Note>
    </>
  );
}

// ---------- Schedule ----------

function Gantt() {
  const { p, f } = useFacts();
  const end = Math.max(f.length, p.baseline?.length ?? 0, f.today, 5), at = (x: number) => `${100 * x / end}%`;
  const step = 5 * Math.max(1, Math.ceil(end / 5 / 10)), deadline = p.deadline ? L.workdaysBetween(p.start, p.deadline) : null;
  const order = L.sortTasks(p.tasks).sort((a, b) => f.plan[a.id].start - f.plan[b.id].start || f.plan[a.id].finish - f.plan[b.id].finish);
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
      <div className="min-w-[760px] p-3">
        <div className="grid grid-cols-[200px_1fr] gap-3">
          <div />
          <div className="relative h-5 text-[11px] text-zinc-500">{Array.from({ length: Math.ceil(end / step) }, (_, i) => <span key={i} className="absolute -translate-x-1/2" style={{ left: at(i * step) }}>{shortDate(dayOf(p, i * step))}</span>)}</div>
        </div>
        {order.map((t) => {
          const r = f.plan[t.id], b = p.baseline?.tasks[t.id];
          const tone = t.progress >= 100 ? "bg-zinc-300 dark:bg-zinc-700" : r.critical ? "bg-red-500" : "bg-brand-400";
          return (
            <div key={t.id} className="group grid grid-cols-[200px_1fr] items-center gap-3 py-1" title={`${t.name}: ${date(dayOf(p, r.start))} to ${date(lastDay(p, r.finish))}, ${r.slack > 0 ? `${Math.round(r.slack)} days slack` : "no slack"}`}>
              <div className="truncate text-sm">{t.name}</div>
              <div className="relative h-6 rounded bg-zinc-50 dark:bg-zinc-900">
                {Array.from({ length: Math.ceil(end / step) }, (_, i) => <span key={i} className="absolute bottom-0 top-0 w-px bg-zinc-200/70 dark:bg-zinc-800" style={{ left: at(i * step) }} />)}
                <div className={cx("absolute top-1 h-4 overflow-hidden rounded", tone)} style={{ left: at(r.start), width: at(Math.max(r.finish - r.start, 0.3)) }}>
                  {t.progress > 0 && t.progress < 100 && <div className="h-full bg-black/20" style={{ width: `${t.progress}%` }} />}
                </div>
                {b && <div className="absolute bottom-0 h-0.5 rounded bg-zinc-500" style={{ left: at(b.start), width: at(b.finish - b.start) }} />}
                {f.today > 0 && <div className="absolute -bottom-1 -top-1 w-0.5 bg-zinc-900 dark:bg-zinc-100" style={{ left: at(Math.min(f.today, end)) }} />}
                {deadline !== null && deadline <= end && <div className="absolute -bottom-1 -top-1 w-0.5 bg-amber-500" style={{ left: at(deadline) }} />}
              </div>
            </div>
          );
        })}
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-zinc-500">
          {[["bg-red-500", "Critical path: sets the finish date"], ["bg-brand-400", "Has slack"], ["bg-zinc-300 dark:bg-zinc-700", "Finished"], ["bg-zinc-500 h-0.5", "Agreed plan"], ["bg-zinc-900 dark:bg-zinc-100 w-0.5", "Status date"], ["bg-amber-500 w-0.5", "Deadline"]]
            .map(([c, w]) => <span key={w} className="flex items-center gap-1.5"><i className={cx("inline-block h-2.5 w-3 rounded-sm", c)} />{w}</span>)}
        </div>
      </div>
    </div>
  );
}

function After({ t }: { t: Task }) {
  const { p } = useFacts(), names = Object.fromEntries(p.tasks.map((x) => [x.id, x.name]));
  return (
    <div className="flex min-w-44 flex-col gap-1">
      {t.after.filter((d) => names[d]).map((d) => <span key={d} className="inline-flex w-fit items-center gap-1 rounded-md bg-zinc-100 py-0.5 pl-2 pr-1 text-xs dark:bg-zinc-800">{names[d]}
        <button aria-label={`Stop waiting for ${names[d]}`} className="rounded hover:bg-zinc-200 dark:hover:bg-zinc-700" onClick={setTask(t, "after").bind(null, t.after.filter((x) => x !== d))}><X className="size-3" /></button></span>)}
      <select aria-label="Add a task to wait for" value="" className="input table-cell-input h-7 w-auto py-0 text-xs" onChange={(e) => setTask(t, "after")([...t.after, e.target.value])}>
        <option value="">+ Waits for…</option>{p.tasks.filter((x) => x.id !== t.id && !t.after.includes(x.id)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
    </div>
  );
}

export function Schedule() {
  const { p, f } = useFacts();
  const runs = useMemo(() => p.tasks.length ? L.simulate(p.tasks, f.today) : [], [p.tasks, f.today]);
  const limit = p.deadline ? L.workdaysBetween(p.start, p.deadline) : null;
  const chance = limit !== null && runs.length ? runs.filter((x) => x <= limit + 1e-9).length / runs.length : null;
  const spread = useMemo(() => {
    if (!runs.length) return [];
    const lo = runs[0], hi = runs.at(-1)!, width = Math.max(1, Math.ceil((hi - lo) / 24));
    const bins: { day: number; label: string; runs: number; late: boolean }[] = [];
    for (let d = Math.floor(lo); d <= hi; d += width) bins.push({ day: d, label: shortDate(lastDay(p, d + width)), runs: runs.filter((x) => x >= d && x < d + width).length, late: limit !== null && d + width > limit + 1e-9 });
    return bins;
  }, [runs, p, limit]);
  return (
    <>
      {p.tasks.length > 0 && <Stats>
        <Stat label="Forecast finish" value={date(lastDay(p, f.length))} note={p.baseline ? `Agreed: ${date(lastDay(p, p.baseline.length))}` : "No agreed plan saved yet"} tone={p.baseline && f.length > p.baseline.length + 10 ? "Red" : p.baseline && f.length > p.baseline.length ? "Amber" : undefined} />
        <Stat label="80% sure by" value={date(lastDay(p, L.percentile(runs, 0.8)))} note="From 2,000 simulated runs" />
        <Stat label="Chance of the deadline" value={chance === null ? "Set a deadline" : `${Math.round(100 * chance)}%`} note={p.deadline ? `Deadline ${date(p.deadline)}` : "Set one below"} tone={chance !== null && chance < 0.5 ? "Red" : chance !== null && chance < 0.8 ? "Amber" : undefined} />
        <Stat label="Critical tasks" value={p.tasks.filter((t) => f.plan[t.id].critical).length} note="Any delay here moves the finish" />
      </Stats>}
      <Row>
        <Field label="Start"><DateIn label="Start" value={p.start} onChange={(v) => edit((d) => { d.start = v; })} /></Field>
        <Field label="Status date"><DateIn label="Status date" value={p.statusDate} onChange={(v) => edit((d) => { d.statusDate = v; })} /></Field>
        <Field label="Deadline"><DateIn label="Deadline" optional value={p.deadline} onChange={(v) => edit((d) => { d.deadline = v; })} /></Field>
      </Row>
      {p.tasks.length > 0 && <Section title="Timeline"><Gantt /></Section>}
      {spread.length > 1 && <Section title="How likely is each finish date?">
        <Card><div className="h-48 text-zinc-500"><ResponsiveContainer><BarChart data={spread} margin={{ left: -20, right: 8, top: 8 }}>
          <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={24} /><YAxis {...axis} />
          <Tooltip {...tooltipStyle} formatter={(v) => [`${v} of 2,000 runs`, "Finish here"]} />
          <Bar dataKey="runs" radius={[3, 3, 0, 0]} shape={(props: unknown) => { const x = props as { x: number; y: number; width: number; height: number; payload: { late: boolean } }; return <rect x={x.x} y={x.y} width={x.width} height={x.height} rx={3} fill={x.payload.late ? C.red : C.brand} />; }} />
        </BarChart></ResponsiveContainer></div>
        <div className="mt-2 text-xs text-zinc-500">Each bar counts simulated runs finishing in that week. Red bars finish after the deadline.</div></Card>
      </Section>}
      <Section title="Tasks" aside={<span className="text-xs text-zinc-500">Lengths are working days. Weekends are skipped.</span>}>
        <Table rows={p.tasks.length} empty="Add your first task, or make one from an idea." heads={["Task", "Owner", "#Share %", "#Best", "#Likely", "#Worst", "Starts after", "#Done %", "Forecast finish", "#Slack", ""]}>
          {p.tasks.map((t) => <Tr key={t.id}>
            <Td><Text cell label="Task" className="min-w-52" value={t.name} onChange={setTask(t, "name")} /></Td>
            <Td><Select cell label="Owner" value={t.owner} options={[["", "Nobody"], ...p.people.map((x) => [x.id, x.name] as [string, string])]} onChange={setTask(t, "owner")} /></Td>
            <Td><Num cell label="Share of time" max={100} value={t.share} onChange={setTask(t, "share")} className="w-16" /></Td>
            <Td><Num cell label="Best days" value={t.best} max={2000} onChange={setTask(t, "best")} className="w-16" /></Td>
            <Td><Num cell label="Likely days" whole value={t.days} max={2000} onChange={setTask(t, "days")} className="w-16" /></Td>
            <Td><Num cell label="Worst days" value={t.worst} max={2000} onChange={setTask(t, "worst")} className="w-16" /></Td>
            <Td><After t={t} /></Td>
            <Td><Num cell label="Done %" max={100} value={t.progress} onChange={setTask(t, "progress")} className="w-16" /></Td>
            <Td className="whitespace-nowrap">{shortDate(lastDay(p, f.plan[t.id].finish))}{f.plan[t.id].critical && <span className="ml-1.5 text-xs text-red-500">critical</span>}</Td>
            <Td num>{t.progress >= 100 ? "" : Math.round(f.plan[t.id].slack)}</Td>
            <Td><Remove name={t.name} onClick={() => edit((d) => { d.tasks = d.tasks.filter((x) => x.id !== t.id); d.tasks.forEach((x) => { x.after = x.after.filter((a) => a !== t.id); }); }, `Deleted "${t.name}"`)} /></Td>
          </Tr>)}
        </Table>
        <Row>
          <Button variant="primary" onClick={() => edit((d) => { d.tasks.push(L.newTask(freshId("t", d.tasks))); })}>Add task</Button>
          <Button onClick={() => {
            if (p.baseline && !confirm("Replace the agreed plan? Delays and costs will be measured from today's plan instead.")) return;
            edit((d) => { d.baseline = L.makeBaseline(d); }, "Saved. Delay and cost are now measured against this plan");
          }}>{p.baseline ? "Replace the agreed plan" : "Save as the agreed plan"}</Button>
          <Spreadsheet kind="tasks" />
        </Row>
        <Note>Unfinished work is moved forward from the status date, so a late task can't look on time. The chance of the deadline comes from running the plan 2,000 times with lengths between best and worst.</Note>
      </Section>
    </>
  );
}

// ---------- Milestones ----------

export function Milestones() {
  const { p } = useFacts(), list = L.milestones(p);
  if (!p.tasks.length) return <Empty>Add tasks with phases on <ToolLink to="schedule">Schedule & Gantt</ToolLink> first.</Empty>;
  return (
    <>
      <ol className="relative ml-3 border-l-2 border-zinc-200 dark:border-zinc-800">
        {list.map((m) => (
          <li key={m.phase} className="mb-6 ml-6">
            <span className={cx("absolute -left-[9px] mt-1 size-4 rounded-full border-2 border-white dark:border-zinc-950", m.done ? "bg-emerald-500" : m.late > 10 ? "bg-red-500" : m.late > 0 ? "bg-amber-500" : "bg-brand-500")} />
            <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{m.phase} finished</span>
              {m.done ? <Badge level="Green">Done</Badge> : m.agreed === null ? <Badge level="Grey">No agreed date</Badge> : m.late > 0 ? <Badge level={m.late > 10 ? "Red" : "Amber"}>{Math.round(m.late)} working days late</Badge> : <Badge level="Green">On time</Badge>}
            </div>
            <div className="mt-0.5 text-sm text-zinc-500">Forecast {date(lastDay(p, m.finish))}{m.agreed !== null && ` · agreed ${date(lastDay(p, m.agreed))}`}</div>
          </li>
        ))}
      </ol>
      {!p.baseline && <Note>Save the agreed plan on <ToolLink to="schedule">Schedule & Gantt</ToolLink> to see which milestones are slipping.</Note>}
    </>
  );
}

// ---------- Budget ----------

export function Budget() {
  const { p, f } = useFacts(), ev = f.health.ev, base = p.baseline?.tasks ?? {};
  const curve = useMemo(() => {
    const c = L.valueCurve(p), today = f.today;
    const spentNow = ev.spent, earnedNow = ev.earned;
    return c.map((x) => ({ ...x, label: shortDate(dayOf(p, x.day)), planned: Math.round(x.planned),
      earned: x.day <= today ? Math.round(earnedNow * Math.min(1, x.day / Math.max(1, today))) : undefined,
      spent: x.day <= today ? Math.round(spentNow * Math.min(1, x.day / Math.max(1, today))) : undefined }));
  }, [p, f.today, ev.spent, ev.earned]);
  return (
    <>
      <Stats>
        <Stat label="Budget" value={compact(p, ev.budget)} note={p.baseline ? "From the agreed plan" : "From the current plan"} />
        <Stat label="Spent" value={compact(p, ev.spent)} note={`Work finished is worth ${compact(p, ev.earned)}`} />
        <Stat label="Forecast at the end" value={compact(p, ev.forecast ?? ev.budget)} note={`Limit ${compact(p, p.limit)}`} tone={p.limit && (ev.forecast ?? 0) > p.limit ? "Red" : undefined} />
        <Stat label="CPI · SPI" value={`${ev.cpi === null ? "n/a" : ev.cpi.toFixed(2)} · ${ev.spi === null ? "n/a" : ev.spi.toFixed(2)}`} note="Below 1 means over cost · behind plan" tone={(ev.cpi ?? 1) < 0.85 || (ev.spi ?? 1) < 0.85 ? "Red" : (ev.cpi ?? 1) < 0.95 || (ev.spi ?? 1) < 0.95 ? "Amber" : undefined} />
      </Stats>
      <Section title="S-curve: planned value against work done and money spent">
        <Card><div className="h-64 text-zinc-500"><ResponsiveContainer><AreaChart data={curve} margin={{ left: 8, right: 12, top: 8 }}>
          <defs><linearGradient id="pv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.brand} stopOpacity={0.25} /><stop offset="100%" stopColor={C.brand} stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} vertical={false} />
          <XAxis dataKey="label" {...axis} minTickGap={28} /><YAxis {...axis} width={70} tickFormatter={(v) => compact(p, v)} />
          <Tooltip {...tooltipStyle} formatter={(v, n) => [money(p, Number(v)), n === "planned" ? "Planned value" : n === "earned" ? "Earned value" : "Spent"]} />
          <AreaLine type="monotone" dataKey="planned" stroke={C.brand} strokeWidth={2} fill="url(#pv)" />
          <Line type="monotone" dataKey="earned" stroke={C.green} strokeWidth={2.5} dot={false} connectNulls />
          <Line type="monotone" dataKey="spent" stroke={C.red} strokeWidth={2.5} dot={false} connectNulls />
          {p.limit > 0 && <ReferenceLine y={p.limit} stroke={C.amber} strokeDasharray="4 4" label={{ value: "Limit", fill: C.amber, fontSize: 11, position: "insideTopRight" }} />}
        </AreaChart></ResponsiveContainer></div>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-zinc-500"><span><i className="mr-1 inline-block h-2 w-3 rounded-sm" style={{ background: C.brand }} />Planned value</span><span><i className="mr-1 inline-block h-2 w-3 rounded-sm" style={{ background: C.green }} />Earned value (work done)</span><span><i className="mr-1 inline-block h-2 w-3 rounded-sm" style={{ background: C.red }} />Spent</span></div>
        <div className="mt-1 text-xs text-zinc-500">Earned and spent are drawn as a straight line up to the status date, because only today's totals are recorded.</div></Card>
      </Section>
      <Section title="Cost by task">
        <Table rows={p.tasks.length} empty="Add tasks on Schedule & Gantt first." heads={["Task", "#People cost", "#Other costs", "#Planned total", "#Agreed budget", "#Spent", "#Spent vs work done"]}>
          {p.tasks.map((t) => {
            const total = L.taskCost(t, p.people), agreed = base[t.id]?.cost ?? total, gap = t.spent - agreed * t.progress / 100;
            return <Tr key={t.id}><Td className="min-w-48">{t.name}</Td><Td num>{money(p, total - t.other)}</Td>
              <Td><Num cell label="Other costs" className="w-28" value={t.other} onChange={setTask(t, "other")} /></Td>
              <Td num>{money(p, total)}</Td><Td num>{money(p, agreed)}</Td>
              <Td><Num cell label="Spent" className="w-28" value={t.spent} onChange={setTask(t, "spent")} /></Td>
              <Td num className={gap > 0.5 ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"}>{t.spent || t.progress ? `${gap > 0 ? "+" : ""}${Math.round(gap).toLocaleString("en-IN")}` : ""}</Td></Tr>;
          })}
        </Table>
        <Row>
          <Field label="Spending limit"><Num label="Spending limit" className="w-36" value={p.limit} onChange={(v) => edit((d) => { d.limit = v; })} /></Field>
          <Field label="Currency"><Text label="Currency" className="w-24" value={p.currency} onChange={(v) => edit((d) => { d.currency = v.trim().slice(0, 5) || "INR"; })} /></Field>
        </Row>
        <Note>People cost is length × share of time × cost per day. A positive "spent vs work done" means more has been spent than the finished work was budgeted at.</Note>
      </Section>
    </>
  );
}

// ---------- People ----------

export function People() {
  const { p, f } = useFacts(), w = f.people;
  const [weeks, setWeeks] = useState(12);
  const names = Array.from({ length: w.weeks }, (_, i) => shortDate(L.workday(p.start, i * 5)));
  const first = Math.max(0, Math.min(Math.floor(f.today / 5) - 2, w.weeks - weeks)), shown = names.slice(first, first + weeks);
  const setPerson = (x: Person, key: keyof Person) => (v: unknown) => edit((d) => { (d.people.find((y) => y.id === x.id)! as Record<string, unknown>)[key] = v; });
  const chart = p.people.map((x) => ({ name: x.name, load: Math.round(100 * w.load[x.id].slice(first, first + weeks).reduce((a, b) => a + b, 0) / Math.max(0.01, w.limit(x) * shown.length)) }));
  return (
    <>
      {p.people.length > 0 && <>
        <div className="mb-2 flex items-center justify-between"><h2 className="text-base font-semibold">Weekly load, as a share of available time</h2>
          <Select label="Weeks shown" value={weeks} options={[[8, "8 weeks"], [12, "12 weeks"], [26, "26 weeks"], [52, "52 weeks"]]} onChange={setWeeks} /></div>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full border-collapse text-xs">
            <thead><tr><th className="sticky left-0 bg-white px-3 py-2 text-left font-medium text-zinc-500 dark:bg-zinc-950">Week of</th>{shown.map((n) => <th key={n} className="whitespace-nowrap px-1 py-2 font-medium text-zinc-500">{n}</th>)}</tr></thead>
            <tbody>{p.people.map((x) => <tr key={x.id}>
              <td className="sticky left-0 whitespace-nowrap bg-white px-3 py-1 font-medium dark:bg-zinc-950">{x.name} <span className="font-normal text-zinc-400">{x.role}</span></td>
              {w.load[x.id].slice(first, first + weeks).map((d, i) => {
                const full = w.limit(x), share = full > 0 ? d / full : d > 0 ? 9.99 : 0;
                return <td key={i} className="p-0.5"><div title={`${x.name}, week of ${shown[i]}: ${d.toFixed(1)} of ${full.toFixed(1)} days`} className={cx("grid h-8 min-w-11 place-items-center rounded tabular-nums",
                  share > 1.002 ? "bg-red-500 font-semibold text-white" : share >= 0.8 ? "bg-brand-500/70 text-white" : share >= 0.01 ? "bg-brand-500/20 text-brand-900 dark:text-brand-100" : "bg-zinc-50 text-zinc-300 dark:bg-zinc-900 dark:text-zinc-700")}>{d ? `${Math.round(100 * share)}%` : ""}</div></td>;
              })}
            </tr>)}</tbody>
          </table>
        </div>
        <Section title="Average load over these weeks">
          <Card><div className="h-56 text-zinc-500"><ResponsiveContainer><BarChart data={chart} margin={{ left: -16, right: 8, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} vertical={false} /><XAxis dataKey="name" {...axis} /><YAxis {...axis} unit="%" />
            <Tooltip {...tooltipStyle} formatter={(v) => [`${v}%`, "Load"]} /><ReferenceLine y={100} stroke={C.red} strokeDasharray="4 4" />
            <Bar dataKey="load" fill={C.brand} radius={[4, 4, 0, 0]} />
          </BarChart></ResponsiveContainer></div></Card>
        </Section>
      </>}
      <Section title="Conflicts">
        {w.overloads.length ? <ul className="space-y-2">{w.overloads.map((o, i) => {
          const room = o.helpers.reduce((s, x) => s + x.room, 0), ok = room >= o.over - 0.01;
          return <li key={i} className="card flex flex-wrap items-start gap-2 text-sm"><Badge level={ok ? "Amber" : "Red"}>{ok ? "Can move" : "No cover"}</Badge>
            <span className="flex-1"><strong>{o.person.name}</strong>, week of {names[o.week]}: {o.over.toFixed(1)} days over. {o.helpers.length ? o.helpers.map((x) => `${x.name} has ${x.room.toFixed(1)} days free`).join(", ") : `No other ${o.person.role || "person in this role"} has room`}. Busy with {o.tasks.join(" and ")}.</span></li>;
        })}</ul> : <Card className="text-sm">Nobody is overloaded.</Card>}
      </Section>
      <Section title="Team">
        <Table rows={p.people.length} empty="Add your team." heads={["Name", "Role", "#Available %", "#Cost per day", "#Tasks", ""]}>
          {p.people.map((x) => <Tr key={x.id}>
            <Td><Text cell label="Name" className="min-w-36" value={x.name} onChange={setPerson(x, "name")} /></Td>
            <Td><Text cell label="Role" className="min-w-36" value={x.role} onChange={setPerson(x, "role")} /></Td>
            <Td><Num cell label="Available %" max={100} value={x.available} onChange={setPerson(x, "available")} /></Td>
            <Td><Num cell label="Cost per day" className="w-28" value={x.rate} onChange={setPerson(x, "rate")} /></Td>
            <Td num>{p.tasks.filter((t) => t.owner === x.id).length}</Td>
            <Td><Remove name={x.name} onClick={() => edit((d) => { d.people = d.people.filter((y) => y.id !== x.id); }, `Deleted "${x.name}". Their tasks now have no owner`)} /></Td>
          </Tr>)}
        </Table>
        <Row><Button variant="primary" onClick={() => edit((d) => { d.people.push({ id: freshId("p", d.people), name: "New person", role: "", available: 100, rate: 0 }); })}>Add person</Button><Spreadsheet kind="people" /></Row>
        {p.people.some((x) => !p.tasks.some((t) => t.owner === x.id)) && <Note>{p.people.filter((x) => !p.tasks.some((t) => t.owner === x.id)).map((x) => x.name).join(", ")} {p.people.filter((x) => !p.tasks.some((t) => t.owner === x.id)).length === 1 ? "owns" : "own"} no tasks yet.</Note>}
      </Section>
    </>
  );
}
