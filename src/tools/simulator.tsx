// The practice project: run it week by week and see the real numbers move.
import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";
import { Play, RotateCcw, Trophy, Zap } from "lucide-react";
import * as S from "../lib/simulator";
import { compact, date, lastDay } from "../lib/format";
import { update, usePrefs } from "../store/store";
import { Badge, Button, Card, Note, Progress, Section, Stat, Stats, cx } from "../components/ui";
import { C, axis, tooltipStyle } from "./common";

interface Point { week: number; chance: number; late: number; cost: number }

export default function Simulator() {
  const prefs = usePrefs();
  const [sim, setSim] = useState<S.Sim | null>(null), [history, setHistory] = useState<Point[]>([]), [seedText, setSeedText] = useState("");
  const r = useMemo(() => sim ? S.readout(sim) : null, [sim]);
  const begin = (seed?: number) => { const s = S.start(seed); const x = S.readout(s); setSim(s); setHistory([{ week: 0, chance: Math.round(100 * x.chance), late: x.late, cost: Math.round(100 * x.forecast / x.limit) }]); };
  const step = () => {
    if (!sim) return;
    const next = S.advance(sim), x = S.readout(next);
    setSim(next); setHistory((h) => [...h, { week: next.week, chance: Math.round(100 * x.chance), late: x.late, cost: Math.round(100 * x.forecast / x.limit) }]);
    if (next.finished) { const sc = S.score(next).total; if (prefs.simBest === null || sc > prefs.simBest) update((d) => { d.prefs.simBest = sc; }); }
  };

  if (!sim || !r) return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <div className="mb-3 grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"><Zap className="size-6" /></div>
        <h2 className="text-xl font-semibold">Can you bring it home?</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">You are the project manager of a new site inspection app. The deadline and budget leave little room. Each week something may go wrong: a late supplier, sick leave, a sponsor who wants more. You choose what to do, and the same schedule, budget and workload calculations as the real tools show the result.</p>
        <ul className="mt-4 space-y-1 text-sm text-zinc-600 dark:text-zinc-300"><li>• 40 points for finishing on time</li><li>• 30 points for staying within budget</li><li>• 15 points for team morale and 15 for sponsor trust</li></ul>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Button variant="primary" icon={<Play className="size-4" />} onClick={() => begin()}>Start a new run</Button>
          <input className="input h-9 w-32" inputMode="numeric" placeholder="Seed (optional)" value={seedText} onChange={(e) => setSeedText(e.target.value.replace(/\D/g, ""))} aria-label="Seed" />
          <Button disabled={!seedText} onClick={() => begin(+seedText)}>Replay a seed</Button>
        </div>
        {prefs.simBest !== null && <p className="mt-4 text-sm text-zinc-500"><Trophy className="mr-1 inline size-4 text-amber-500" />Your best score in this browser: {prefs.simBest} out of 100.</p>}
      </Card>
      <Card className="p-6"><h3 className="font-semibold">How it works</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-zinc-600 dark:text-zinc-300">
          <li>Press "Next week". The team works on whatever the critical path method schedules, at a speed that depends on morale.</li>
          <li>Money is spent from each owner's day rate and the tasks' other costs.</li>
          <li>When an event happens, pick a response. Each option says what it costs.</li>
          <li>The finish date, the chance of the deadline (from 300 simulated runs) and the forecast cost update every week.</li>
        </ol>
        <Note>A seed makes the events repeatable, so you can replay the same project with a different strategy and compare.</Note></Card>
    </div>
  );

  const result = sim.finished ? S.score(sim) : null;
  return (
    <>
      <Stats>
        <Stat label={`Week ${sim.week}`} value={`${Math.round(r.done)}% done`} note={<Progress value={r.done} className="mt-1" />} />
        <Stat label="Forecast finish" value={date(lastDay(sim.project, r.length))} note={r.late ? `${r.late} working days after the deadline` : `Deadline ${date(sim.project.deadline)}`} tone={r.late > 10 ? "Red" : r.late > 0 ? "Amber" : undefined} />
        <Stat label="Chance of the deadline" value={`${Math.round(100 * r.chance)}%`} note="From 300 simulated runs" tone={r.chance < 0.5 ? "Red" : r.chance < 0.8 ? "Amber" : undefined} />
        <Stat label="Forecast cost" value={compact(sim.project, r.forecast)} note={`Limit ${compact(sim.project, r.limit)}`} tone={r.forecast > r.limit ? "Red" : undefined} />
      </Stats>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Card><div className="flex justify-between text-sm"><span>Team morale</span><span className="tabular-nums">{sim.morale}</span></div><Progress className="mt-2" value={sim.morale} tone={sim.morale < 50 ? "red" : sim.morale < 70 ? "amber" : "green"} /></Card>
        <Card><div className="flex justify-between text-sm"><span>Sponsor trust</span><span className="tabular-nums">{sim.trust}</span></div><Progress className="mt-2" value={sim.trust} tone={sim.trust < 50 ? "red" : sim.trust < 70 ? "amber" : "green"} /></Card>
      </div>

      {result ? (
        <Card className="mt-6 animate-rise p-6 text-center">
          <Trophy className="mx-auto size-10 text-amber-500" />
          <div className="mt-2 text-5xl font-bold tabular-nums">{result.total}<span className="text-xl text-zinc-400"> / 100</span></div>
          <p className="mt-2 text-sm text-zinc-500">{result.total >= 80 ? "Excellent. Sponsors ask for managers like you." : result.total >= 60 ? "Solid. A few trade-offs cost you." : "Tough run. Try the same seed with a different approach."}</p>
          <div className="mx-auto mt-4 grid max-w-lg grid-cols-4 gap-2 text-sm">{[["Time", result.time, 40], ["Money", result.money, 30], ["Team", result.team, 15], ["Sponsor", result.sponsor, 15]].map(([k, v, m]) => <div key={k as string} className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-800"><div className="text-xs text-zinc-500">{k}</div><div className="font-semibold">{v} / {m}</div></div>)}</div>
          <div className="mt-6 flex justify-center gap-2"><Button variant="primary" icon={<RotateCcw className="size-4" />} onClick={() => begin()}>New run</Button><Button onClick={() => begin(sim.seed)}>Replay seed {sim.seed}</Button></div>
        </Card>
      ) : sim.event ? (
        <Card className="mt-6 animate-rise border-brand-300 p-6 dark:border-brand-500/40">
          <Badge level="Blue">Week {sim.week}</Badge>
          <h2 className="mt-2 text-xl font-semibold">{sim.event.title}</h2>
          <p className="mt-1 text-zinc-600 dark:text-zinc-300">{sim.event.story}</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">{sim.event.options.map((o, i) => (
            <button key={o.label} onClick={() => setSim(S.choose(sim, i))} className="rounded-xl border border-zinc-200 p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-md dark:border-zinc-800">
              <div className="font-medium">{o.label}</div><div className="mt-1 text-sm text-zinc-500">{o.detail}</div></button>
          ))}</div>
        </Card>
      ) : (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button variant="primary" icon={<Play className="size-4" />} onClick={step}>{sim.week === 0 ? "Start week 1" : "Next week"}</Button>
          <Button variant="ghost" onClick={() => { if (confirm("Abandon this run?")) setSim(null); }}>Abandon run</Button>
          <span className="text-xs text-zinc-500">Seed {sim.seed}</span>
        </div>
      )}

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        {history.length > 1 && <Card><h3 className="mb-2 text-sm font-semibold">Chance of the deadline, week by week</h3>
          <div className="h-52 text-zinc-500"><ResponsiveContainer><LineChart data={history} margin={{ left: -20, right: 8, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} vertical={false} /><XAxis dataKey="week" {...axis} /><YAxis {...axis} unit="%" domain={[0, 100]} />
            <Tooltip {...tooltipStyle} /><ReferenceLine y={80} stroke={C.green} strokeDasharray="4 4" />
            <Line dataKey="chance" name="Chance %" stroke={C.brand} strokeWidth={2.5} dot={false} /><Line dataKey="cost" name="Cost vs limit %" stroke={C.red} strokeWidth={2} dot={false} />
          </LineChart></ResponsiveContainer></div></Card>}
        <Section title="What happened" className="mt-0">
          {sim.log.length ? <ul className="space-y-2">{sim.log.map((l, i) => <li key={i} className={cx("card text-sm", i === 0 && "animate-rise")}>
            <div className="flex justify-between gap-2"><span className="font-medium">{l.title}</span><span className="text-xs text-zinc-500">Week {l.week}</span></div>
            <div className="text-zinc-500">You chose: {l.choice}. {l.effect}.</div></li>)}</ul> : <Note>Nothing yet. Press "Next week" to begin.</Note>}
        </Section>
      </div>
    </>
  );
}
