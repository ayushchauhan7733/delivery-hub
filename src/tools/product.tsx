// Product and portfolio: RICE ideas, the roadmap, and every project side by side.
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis, Cell } from "recharts";
import * as L from "../lib/logic";
import { facts, doneShare } from "../lib/status";
import { compact, date, lastDay, plural, freshId } from "../lib/format";
import { edit, openProject, useStore } from "../store/store";
import { Badge, Button, Card, Field, Note, Num, Progress, Remove, Row, Section, Select, Stat, Stats, Table, Td, Text, Tr, cx } from "../components/ui";
import { useFacts, C, axis, tooltipStyle } from "./common";
import type { Idea, Stage, Level } from "../lib/types";

const IMPACT: [number, string][] = [[3, "Massive"], [2, "High"], [1, "Medium"], [0.5, "Low"], [0.25, "Tiny"]];

export function Ideas() {
  const { p } = useFacts(), rows = L.rankIdeas(p.ideas, p.capacity), used = rows.filter((r) => r.fits).reduce((s, r) => s + r.idea.effort, 0);
  const set = (i: Idea, key: keyof Idea) => (v: unknown) => edit((d) => { (d.ideas.find((x) => x.id === i.id)! as Record<string, unknown>)[key] = v; });
  const chart = rows.map((r) => ({ name: r.idea.name, effort: r.idea.effort, value: Math.round(r.idea.reach * r.idea.impact * r.idea.confidence / 100), score: r.score, fits: r.fits }));
  return (
    <>
      <Stats>
        <Stat label="Ideas" value={p.ideas.length} note={`${rows.filter((r) => r.fits).length} fit the capacity`} />
        <Stat label="Capacity used" value={`${used} of ${p.capacity}`} note="Person-months, taken from the top" />
        <Stat label="Top idea" value={rows[0] ? Math.round(rows[0].score) : "n/a"} note={rows[0]?.idea.name ?? "Add an idea"} />
        <Stat label="On the roadmap" value={p.ideas.filter((x) => ["Now", "Next", "Later"].includes(x.stage)).length} note="Now, next or later" />
      </Stats>
      {chart.length > 0 && <Section title="Value against effort">
        <Card><div className="h-64 text-zinc-500"><ResponsiveContainer><ScatterChart margin={{ left: 0, right: 16, top: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} />
          <XAxis type="number" dataKey="effort" name="Effort" unit=" mo" {...axis} /><YAxis type="number" dataKey="value" name="Value" {...axis} width={50} />
          <ZAxis type="number" dataKey="score" range={[60, 400]} />
          <Tooltip {...tooltipStyle} cursor={false} content={({ payload }) => payload?.[0] ? <div className="rounded-lg bg-zinc-900 px-3 py-2 text-xs text-white">{(payload[0].payload as { name: string }).name}<br />Score {Math.round((payload[0].payload as { score: number }).score)}</div> : null} />
          <Scatter data={chart}>{chart.map((x, i) => <Cell key={i} fill={x.fits ? C.brand : C.grey} />)}</Scatter>
        </ScatterChart></ResponsiveContainer></div>
        <div className="text-xs text-zinc-500">Top left is best: high value, low effort. Value = reach × impact × confidence. Bigger dots score higher. Grey ideas don't fit the capacity.</div></Card>
      </Section>}
      <Section title="Ranked ideas" aside={<Field label="Capacity (person-months)"><Num label="Capacity" value={p.capacity} onChange={(v) => edit((d) => { d.capacity = v; })} /></Field>}>
        <Table rows={rows.length} empty="Add your first idea." heads={["Idea", "#Reach", "Impact", "#Confidence %", "#Effort (mo)", "#Score", "Fits?", "Roadmap", "", ""]}>
          {rows.map(({ idea, score, fits }) => <Tr key={idea.id} off={!fits}>
            <Td><Text cell label="Idea" className="min-w-56" value={idea.name} onChange={set(idea, "name")} /></Td>
            <Td><Num cell label="Reach" value={idea.reach} onChange={set(idea, "reach")} /></Td>
            <Td><Select cell label="Impact" value={idea.impact} options={IMPACT} onChange={set(idea, "impact")} /></Td>
            <Td><Num cell label="Confidence" max={100} value={idea.confidence} onChange={set(idea, "confidence")} className="w-16" /></Td>
            <Td><Num cell label="Effort" value={idea.effort} onChange={set(idea, "effort")} className="w-16" /></Td>
            <Td num className="font-semibold">{score.toFixed(0)}</Td>
            <Td>{fits ? <Badge level="Green">Yes</Badge> : <Badge level="Grey">No</Badge>}</Td>
            <Td><Select cell label="Roadmap stage" value={idea.stage} options={[...L.STAGES]} onChange={set(idea, "stage")} /></Td>
            <Td><Button size="sm" onClick={() => edit((d) => { d.tasks.push({ ...L.newTask(freshId("t", d.tasks)), name: idea.name }); }, `Added "${idea.name}" to the plan`)}>Make a task</Button></Td>
            <Td><Remove name={idea.name} onClick={() => edit((d) => { d.ideas = d.ideas.filter((x) => x.id !== idea.id); })} /></Td>
          </Tr>)}
        </Table>
        <Row><Button variant="primary" onClick={() => edit((d) => { d.ideas.push({ id: freshId("i", d.ideas), name: "New idea", reach: 100, impact: 1, confidence: 50, effort: 1, stage: "Idea" }); })}>Add idea</Button></Row>
        <Note>Score = people reached in a quarter × impact × confidence ÷ effort in person-months (the RICE method). "Make a task" puts the idea straight into the schedule.</Note>
      </Section>
    </>
  );
}

export function Roadmap() {
  const { p } = useFacts(), ranked = L.rankIdeas(p.ideas, p.capacity), stages: Stage[] = ["Now", "Next", "Later"];
  const [drag, setDrag] = useState<string | null>(null);
  const move = (id: string, stage: Stage) => edit((d) => { d.ideas.find((x) => x.id === id)!.stage = stage; });
  const waiting = p.ideas.filter((x) => x.stage === "Idea");
  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        {stages.map((stage) => {
          const here = ranked.filter((r) => r.idea.stage === stage), effort = here.reduce((s, r) => s + r.idea.effort, 0);
          return <div key={stage} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag) move(drag, stage); setDrag(null); }} className="min-h-48 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900/50">
            <div className="mb-3 flex items-center justify-between"><span className="font-semibold">{stage}</span><span className="text-xs text-zinc-500">{plural(effort, "person-month")}</span></div>
            <div className="space-y-2">{here.map(({ idea, score, fits }) => <div key={idea.id} draggable onDragStart={() => setDrag(idea.id)} className="cursor-grab rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-sm font-medium">{idea.name}</div>
              <div className="mt-1 flex items-center gap-2 text-xs text-zinc-500">Score {score.toFixed(0)} · {plural(idea.effort, "month")}{!fits && stage === "Now" && <Badge level="Amber">Over capacity</Badge>}</div>
              <div className="mt-2 flex gap-1">{stages.filter((s) => s !== stage).map((s) => <Button key={s} size="sm" variant="ghost" onClick={() => move(idea.id, s)}>→ {s}</Button>)}</div>
            </div>)}</div>
          </div>;
        })}
      </div>
      {waiting.length > 0 && <Section title="Not on the roadmap yet">
        <div className="flex flex-wrap gap-2">{waiting.map((x) => <span key={x.id} className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm dark:border-zinc-800">{x.name}<Button size="sm" variant="ghost" onClick={() => move(x.id, "Later")}>Add to Later</Button></span>)}</div>
      </Section>}
      <Note>No dates, because later items will change. Drag cards between columns. Order within a column follows the RICE score.</Note>
    </>
  );
}

const rank: Record<Level, number> = { Red: 0, Amber: 1, Green: 2 };

export function Portfolio() {
  const projects = useStore((s) => s.order.map((id) => s.projects[id])), active = useStore((s) => s.active), nav = useNavigate();
  const [sort, setSort] = useState<"health" | "finish" | "cost">("health");
  const rows = useMemo(() => projects.map((p) => {
    const f = facts(p), ev = f.health.ev, risk = p.risks.filter((r) => r.status === "Open").reduce((s, r) => s + L.riskScore(r), 0);
    return { p, f, light: L.overall(f.health), done: doneShare(p), forecast: ev.forecast ?? ev.budget, over: p.limit ? (ev.forecast ?? ev.budget) - p.limit : 0, risk, slip: ev.slip };
  }), [projects]);
  const sorted = [...rows].sort((a, b) => sort === "health" ? rank[a.light] - rank[b.light] || b.risk - a.risk : sort === "finish" ? b.slip - a.slip : b.forecast - a.forecast);
  const total = rows.reduce((s, r) => s + r.forecast, 0), people = new Set(rows.flatMap((r) => r.p.people.map((x) => x.name))).size;
  return (
    <>
      <Stats>
        <Stat label="Projects" value={rows.length} note={`${rows.filter((r) => r.light === "Red").length} red, ${rows.filter((r) => r.light === "Amber").length} amber, ${rows.filter((r) => r.light === "Green").length} green`} />
        <Stat label="Forecast spend" value={rows.length === 1 ? compact(rows[0].p, total) : `${Math.round(total).toLocaleString("en-IN")}`} note={rows.length > 1 ? "Across all projects (mixed currencies are added as numbers)" : "One project"} />
        <Stat label="People involved" value={people} note="Counted by name across projects" />
        <Stat label="Open risk exposure" value={rows.reduce((s, r) => s + r.risk, 0)} note="Sum of open risk scores" />
      </Stats>
      <Section title="All projects" aside={<Select label="Sort by" value={sort} options={[["health", "Sort by health"], ["finish", "Sort by delay"], ["cost", "Sort by cost"]]} onChange={setSort} />}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map(({ p, f, light, done, forecast, over, risk, slip }) => (
            <Card key={p.id} className={cx("flex flex-col gap-3", p.id === active && "ring-2 ring-brand-500/40")}>
              <div className="flex items-start justify-between gap-2"><div className="font-semibold">{p.name}</div><Badge level={light} /></div>
              <div><Progress value={done} tone={light === "Red" ? "red" : light === "Amber" ? "amber" : "green"} /><div className="mt-1 text-xs text-zinc-500">{Math.round(done)}% of the work done</div></div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><div className="text-xs text-zinc-500">Finish</div>{date(lastDay(p, f.length))}{slip > 0 && <div className="text-xs text-red-500">{slip} days late</div>}</div>
                <div><div className="text-xs text-zinc-500">Forecast cost</div>{compact(p, forecast)}{over > 0 && <div className="text-xs text-red-500">{compact(p, over)} over</div>}</div>
                <div><div className="text-xs text-zinc-500">Open risks</div>{p.risks.filter((r) => r.status === "Open").length} (exposure {risk})</div>
                <div><div className="text-xs text-zinc-500">Team</div>{plural(p.people.length, "person", "people")}</div>
              </div>
              <div className="flex gap-1.5">{(["Schedule", "Budget", "People", "Risks"] as const).map((k) => <span key={k} title={`${k}: ${f.health[k]}`} className={cx("h-1.5 flex-1 rounded-full", f.health[k] === "Red" ? "bg-red-500" : f.health[k] === "Amber" ? "bg-amber-500" : "bg-emerald-500")} />)}</div>
              <Button className="mt-auto" onClick={() => { openProject(p.id); nav("/command-center"); }}>{p.id === active ? "Open its dashboard" : "Switch to this project"}</Button>
            </Card>
          ))}
        </div>
        <Note>The four thin bars are schedule, budget, people and risks. Add, import or copy projects from the project menu at the top.</Note>
      </Section>
    </>
  );
}
