// Agile: backlog, sprints, board and planning poker. All read and write the same stories.
import { useMemo, useState, useSyncExternalStore } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDown, ArrowUp, CheckCircle2, Circle, GripVertical, ListChecks } from "lucide-react";
import * as A from "../lib/agile";
import * as L from "../lib/logic";
import { date, shortDate, plural, freshId } from "../lib/format";
import { edit } from "../store/store";
import { Area as TextArea, Badge, Button, Card, Empty, Field, Modal, Note, Remove, Row, Section, Select, Stat, Stats, Table, Td, Text, Tr, DateIn, cx } from "../components/ui";
import { useFacts, Spreadsheet, ToolLink, C, axis, tooltipStyle } from "./common";
import type { Story, Project } from "../lib/types";

// ---------- The sprint picked on the sprints page, shared with the board ----------
let chosen: string | null = null;
const subs = new Set<() => void>();
const useChosen = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, () => chosen);
const choose = (id: string | null) => { chosen = id; subs.forEach((l) => l()); };
function useSprint(p: Project) {
  const id = useChosen();
  return p.sprints.find((s) => s.id === id) ?? A.currentSprint(p.sprints, p.statusDate);
}
function SprintPicker({ p }: { p: Project }) {
  const s = useSprint(p);
  return <Field label="Sprint"><Select label="Sprint" value={s?.id ?? ""} options={A.inOrder(p.sprints).map((x) => [x.id, x.name] as [string, string])} onChange={choose} /></Field>;
}
const addSprint = (p: Project) => { const next = A.nextSprint(freshId("n", p.sprints), p.sprints, p.statusDate); edit((d) => { d.sprints.push(next); }); choose(next.id); };
const setStory = (s: Story, key: keyof Story) => (v: unknown) => edit((d) => { (d.stories.find((x) => x.id === s.id)! as Record<string, unknown>)[key] = v; });

/** What a story still needs before the team should start it (a short definition of ready). */
export function readiness(s: Story) {
  return [
    { ok: s.name.trim().split(/\s+/).length >= 4, words: "Says clearly what is wanted (four words or more)" },
    { ok: /^as an? /i.test(s.name.trim()) || s.name.includes(" so that "), words: "Says who it is for or why (\"As a…\" or \"so that…\")" },
    { ok: s.criteria.trim().length > 0, words: "Has acceptance criteria" },
    { ok: s.points > 0 && s.points <= 8, words: "Small enough for one sprint (8 points or fewer)" },
  ];
}

function StoryDetails({ s, onClose }: { s: Story | null; onClose: () => void }) {
  const [who, setWho] = useState(""), [want, setWant] = useState(""), [why, setWhy] = useState("");
  if (!s) return <Modal open={false} onClose={onClose} title="">{null}</Modal>;
  const checks = readiness(s);
  return (
    <Modal open onClose={onClose} title="Story details" wide>
      <div className="space-y-4">
        <Field label="Story"><Text label="Story" value={s.name} onChange={setStory(s, "name")} /></Field>
        <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/50">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">User story builder</div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input className="input" placeholder="As a… (who)" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Who" />
            <input className="input" placeholder="I want… (what)" value={want} onChange={(e) => setWant(e.target.value)} aria-label="What" />
            <input className="input" placeholder="So that… (why)" value={why} onChange={(e) => setWhy(e.target.value)} aria-label="Why" />
          </div>
          <Button size="sm" className="mt-2" disabled={!who || !want} onClick={() => setStory(s, "name")(`As a ${who.trim()}, I want ${want.trim()}${why.trim() ? `, so that ${why.trim()}` : ""}`)}>Use this wording</Button>
        </div>
        <Field label="Acceptance criteria (one per line)"><TextArea label="Acceptance criteria" rows={5} value={s.criteria} onChange={setStory(s, "criteria")}
          placeholder={"Given a customer with an open order\nWhen I search by their code\nThen the order shows first"} /></Field>
        <div><div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Ready to start?</div>
          <ul className="space-y-1 text-sm">{checks.map((c) => <li key={c.words} className="flex items-center gap-2">{c.ok ? <CheckCircle2 className="size-4 text-emerald-500" /> : <Circle className="size-4 text-zinc-300" />}{c.words}</li>)}</ul></div>
      </div>
    </Modal>
  );
}

// ---------- Backlog ----------

export function Backlog() {
  const { p } = useFacts(), today = p.statusDate, f = A.forecast(p.stories, p.sprints, today);
  const [open_, setOpen] = useState<string | null>(null);
  const open = p.stories.filter((s) => s.status !== "Done"), done = p.stories.filter((s) => s.status === "Done");
  const move = (s: Story, step: number) => edit((d) => {
    const other = open[open.indexOf(s) + step], a = d.stories.findIndex((x) => x.id === s.id), b = d.stories.findIndex((x) => x.id === other.id);
    [d.stories[a], d.stories[b]] = [d.stories[b], d.stories[a]];
  });
  const sprints = [["", "Not planned"] as [string, string], ...A.inOrder(p.sprints).filter((s) => s.end > today).map((s) => [s.id, s.name] as [string, string])];
  const ready = open.filter((s) => readiness(s).every((c) => c.ok)).length;
  return (
    <>
      <Stats>
        <Stat label="Left to do" value={plural(open.reduce((n, s) => n + s.points, 0), "point")} note={`${open.length} open, ${done.length} finished`} />
        <Stat label="Likely finished by" value={f ? (f.likely ? date(f.likely.date) : "Can't tell yet") : "Finish a sprint first"} note={f ? `At ${f.average.toFixed(1)} points a sprint` : "The forecast needs the team's real speed"} />
        <Stat label="Range" value={f ? `${shortDate(f.best?.date ?? today)} – ${f.worst ? shortDate(f.worst.date) : "unknown"}` : "n/a"} note="Fastest and slowest of the last three sprints" />
        <Stat label="Ready to start" value={`${ready} of ${open.length}`} note="Pass every check in the story details" tone={open.length && ready / open.length < 0.3 ? "Amber" : undefined} />
      </Stats>
      <Section title="Open stories, most important first">
        <Table rows={open.length} empty="Nothing left to build." heads={["#", "", "Story", "Points", "Sprint", "Plan task", "Ready", ""]}>
          {open.map((s, i) => {
            const checks = readiness(s), passed = checks.filter((c) => c.ok).length;
            const current = sprints.some(([id]) => id === s.sprint) ? sprints : [...sprints, [s.sprint, (p.sprints.find((x) => x.id === s.sprint)?.name ?? "") + " (ended)"] as [string, string]];
            return <Tr key={s.id}>
              <Td num className="text-zinc-400">{i + 1}</Td>
              <Td><div className="flex"><button disabled={i === 0} aria-label={`Move ${s.name} up`} className="rounded p-1 hover:bg-zinc-100 disabled:opacity-20 dark:hover:bg-zinc-800" onClick={() => move(s, -1)}><ArrowUp className="size-3.5" /></button>
                <button disabled={i === open.length - 1} aria-label={`Move ${s.name} down`} className="rounded p-1 hover:bg-zinc-100 disabled:opacity-20 dark:hover:bg-zinc-800" onClick={() => move(s, 1)}><ArrowDown className="size-3.5" /></button></div></Td>
              <Td><Text cell label="Story" className="min-w-72" value={s.name} onChange={setStory(s, "name")} /></Td>
              <Td><Select cell label="Points" value={s.points} options={[...new Set([...L.POINTS, s.points])].sort((a, b) => a - b)} onChange={setStory(s, "points")} /></Td>
              <Td><Select cell label="Sprint" value={s.sprint} options={current} onChange={setStory(s, "sprint")} /></Td>
              <Td><Select cell label="Plan task" value={s.task} options={[["", "None"], ...p.tasks.map((t) => [t.id, t.name] as [string, string])]} onChange={setStory(s, "task")} /></Td>
              <Td><button onClick={() => setOpen(s.id)} className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800" title="Open details, criteria and checks">
                <ListChecks className={cx("size-4", passed === 4 ? "text-emerald-500" : "text-zinc-400")} />{passed}/4</button></Td>
              <Td><Remove name={s.name} onClick={() => edit((d) => { d.stories = d.stories.filter((x) => x.id !== s.id); }, `Deleted "${s.name}"`)} /></Td>
            </Tr>;
          })}
        </Table>
        <Row><Button variant="primary" onClick={() => edit((d) => { d.stories.push({ id: freshId("s", d.stories), name: "New story", points: 3, sprint: "", task: "", status: "To do", doneOn: "", criteria: "" }); })}>Add story</Button>
          <Spreadsheet kind="stories" /><ToolLink to="poker">Size stories with planning poker</ToolLink></Row>
        <Note>Linking a story to a plan task lets the board suggest that task's progress. The "Ready" checks are a short definition of ready: press them to open the story, write criteria and use the user story builder.</Note>
      </Section>
      <StoryDetails s={p.stories.find((x) => x.id === open_) ?? null} onClose={() => setOpen(null)} />
    </>
  );
}

// ---------- Sprints ----------

export function Sprints() {
  const { p } = useFacts(), s = useSprint(p), today = p.statusDate;
  const flow = useMemo(() => A.flow(p.stories, p.sprints, today).map((x) => ({ ...x, label: shortDate(x.date) })), [p.stories, p.sprints, today]);
  if (!s) return <><Empty>No sprints yet. The first one will be two weeks long.</Empty><Row><Button variant="primary" onClick={() => addSprint(p)}>Add sprint</Button></Row></>;
  const b = A.burndown(p.stories, s, today), speed = A.velocity(p.stories, p.sprints, today), f = A.forecast(p.stories, p.sprints, today);
  const ended = s.end <= today, now = b.days.filter((d) => d.left !== null).at(-1)!, gap = (now.left ?? 0) - now.ideal;
  const unfinished = p.stories.filter((x) => x.sprint === s.id && x.status !== "Done"), after = A.inOrder(p.sprints).find((x) => x.start > s.end);
  const set = (key: "name" | "goal" | "start" | "end") => (v: string) => edit((d) => { d.sprints.find((x) => x.id === s.id)![key] = v; });
  const burn = b.days.map((d) => ({ label: shortDate(d.date), ideal: +d.ideal.toFixed(1), left: d.left, done: d.left === null ? null : b.committed - d.left }));
  return (
    <>
      <Row className="mt-0">
        <SprintPicker p={p} />
        <Field label="Name"><Text label="Sprint name" value={s.name} onChange={set("name")} /></Field>
        <Field label="Goal" wide><Text label="Sprint goal" value={s.goal} onChange={set("goal")} /></Field>
        <Field label="Start"><DateIn label="Start" value={s.start} onChange={set("start")} /></Field>
        <Field label="End"><DateIn label="End" value={s.end} onChange={set("end")} /></Field>
      </Row>
      <div className="mt-4"><Stats>
        <Stat label="Finished" value={`${b.done} of ${b.committed} points`} note={`${date(s.start)} to ${date(s.end)}`} />
        <Stat label="Status" value={s.start > today ? "Not started" : ended ? "Ended" : gap <= 0.5 ? "On track" : `${Math.round(gap)} points behind`}
          tone={!ended && s.start <= today && gap > 0.5 ? (gap <= b.committed * 0.2 ? "Amber" : "Red") : undefined} note={ended ? `${plural(unfinished.length, "story", "stories")} left over` : "Compared with a steady pace"} />
        <Stat label="Usual speed" value={f ? `${f.average.toFixed(1)} points` : "Not known yet"} note={f ? (!ended && b.committed > f.average * 1.1 ? "This sprint holds more than the team usually finishes" : "Average of the last three sprints") : "Finish a sprint to find out"} tone={f && !ended && b.committed > f.average * 1.1 ? "Amber" : undefined} />
        <Stat label="Capacity check" value={f ? `${Math.round(100 * b.committed / Math.max(1, f.average))}%` : "n/a"} note="Points planned ÷ usual speed" />
      </Stats></div>
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card><h3 className="mb-2 text-sm font-semibold">Burndown</h3>
          {b.committed ? <div className="h-60 text-zinc-500"><ResponsiveContainer><LineChart data={burn} margin={{ left: -20, right: 8, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} vertical={false} /><XAxis dataKey="label" {...axis} minTickGap={20} /><YAxis {...axis} />
            <Tooltip {...tooltipStyle} /><Line dataKey="ideal" name="Steady pace" stroke={C.grey} strokeDasharray="5 5" dot={false} /><Line dataKey="left" name="Points left" stroke={C.brand} strokeWidth={2.5} connectNulls={false} />
          </LineChart></ResponsiveContainer></div> : <Empty>No stories in this sprint. Plan some on the <ToolLink to="backlog">backlog</ToolLink>.</Empty>}</Card>
        <Card><h3 className="mb-2 text-sm font-semibold">Burnup</h3>
          {b.committed ? <div className="h-60 text-zinc-500"><ResponsiveContainer><LineChart data={burn} margin={{ left: -20, right: 8, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} vertical={false} /><XAxis dataKey="label" {...axis} minTickGap={20} /><YAxis {...axis} domain={[0, b.committed]} />
            <Tooltip {...tooltipStyle} /><Line dataKey="done" name="Points done" stroke={C.green} strokeWidth={2.5} connectNulls={false} />
            <Line dataKey={() => b.committed} name="Scope" stroke={C.grey} strokeDasharray="5 5" dot={false} />
          </LineChart></ResponsiveContainer></div> : <Empty>Nothing to show yet.</Empty>}</Card>
        {speed.length > 0 && <Card><h3 className="mb-2 text-sm font-semibold">Velocity: points finished each sprint</h3>
          <div className="h-56 text-zinc-500"><ResponsiveContainer><BarChart data={speed.map((v) => ({ name: v.sprint.name, points: v.points }))} margin={{ left: -20, right: 8, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} vertical={false} /><XAxis dataKey="name" {...axis} /><YAxis {...axis} />
            <Tooltip {...tooltipStyle} /><Bar dataKey="points" fill={C.violet} radius={[4, 4, 0, 0]} />
          </BarChart></ResponsiveContainer></div></Card>}
        {flow.length > 1 && <Card><h3 className="mb-2 text-sm font-semibold">Cumulative flow</h3>
          <div className="h-56 text-zinc-500"><ResponsiveContainer><AreaChart data={flow} margin={{ left: -20, right: 8, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} vertical={false} /><XAxis dataKey="label" {...axis} minTickGap={20} /><YAxis {...axis} />
            <Tooltip {...tooltipStyle} /><Area dataKey="done" name="Done" stackId="1" stroke={C.green} fill={C.green} fillOpacity={0.5} /><Area dataKey="open" name="Not done" stackId="1" stroke={C.grey} fill={C.grey} fillOpacity={0.25} />
          </AreaChart></ResponsiveContainer></div><div className="text-xs text-zinc-500">Points done and not done over time, across the whole backlog.</div></Card>}
      </div>
      <Row>
        <Button variant="primary" onClick={() => addSprint(p)}>Add sprint</Button>
        {ended && unfinished.length > 0 && <Button onClick={() => edit((d) => { d.stories.forEach((x) => { if (x.sprint === s.id && x.status !== "Done") x.sprint = after?.id ?? ""; }); }, `Moved ${unfinished.length}`)}>
          {after ? `Move unfinished stories to ${after.name}` : "Move unfinished stories to the backlog"}</Button>}
        <Button variant="danger" onClick={() => { if (!confirm(`Delete ${s.name}? Its stories go back to the backlog.`)) return; edit((d) => { d.stories.forEach((x) => { if (x.sprint === s.id) x.sprint = ""; }); d.sprints = d.sprints.filter((x) => x.id !== s.id); }); choose(null); }}>Delete this sprint</Button>
      </Row>
    </>
  );
}

// ---------- Board ----------

const COLUMNS = ["To do", "Doing", "Done"] as const;

export function Board() {
  const { p } = useFacts(), s = useSprint(p), [drag, setDrag] = useState<string | null>(null), [over, setOver] = useState<string | null>(null);
  if (!s) return <><Empty>Add a sprint first.</Empty><Row><Button variant="primary" onClick={() => addSprint(p)}>Add sprint</Button></Row></>;
  const mine = p.stories.filter((x) => x.sprint === s.id);
  const move = (id: string, status: Story["status"]) => edit((d) => { const x = d.stories.find((y) => y.id === id)!; x.status = status; x.doneOn = status === "Done" ? d.statusDate : ""; });
  const behind = p.tasks.map((t) => ({ t, now: A.storyProgress(p.stories, t.id) })).filter(({ t, now }) => now !== null && now !== Math.round(t.progress));
  const doing = mine.filter((x) => x.status === "Doing").length;
  return (
    <>
      <Row className="mt-0"><SprintPicker p={p} />{s.goal && <span className="text-sm text-zinc-500">Goal: {s.goal}</span>}</Row>
      {doing > 3 && <Note>{doing} stories are in progress at once. Finishing before starting more usually gets more done.</Note>}
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {COLUMNS.map((c) => {
          const cards = mine.filter((x) => x.status === c);
          return (
            <div key={c} onDragOver={(e) => { e.preventDefault(); setOver(c); }} onDragLeave={() => setOver(null)} onDrop={() => { if (drag) move(drag, c); setDrag(null); setOver(null); }}
              className={cx("min-h-48 rounded-xl border-2 border-dashed p-2 transition", over === c ? "border-brand-400 bg-brand-50/50 dark:bg-brand-500/5" : "border-transparent bg-zinc-50 dark:bg-zinc-900/50")}>
              <div className="mb-2 flex items-center justify-between px-1"><span className="text-sm font-semibold">{c}</span><span className="text-xs text-zinc-500">{plural(cards.reduce((n, x) => n + x.points, 0), "point")}</span></div>
              <div className="space-y-2">{cards.map((x) => (
                <div key={x.id} draggable onDragStart={() => setDrag(x.id)} onDragEnd={() => setDrag(null)}
                  className={cx("group cursor-grab rounded-lg border border-zinc-200 bg-white p-3 shadow-xs active:cursor-grabbing dark:border-zinc-800 dark:bg-zinc-900", drag === x.id && "opacity-40")}>
                  <div className="flex gap-2"><GripVertical className="mt-0.5 size-4 shrink-0 text-zinc-300" /><span className="text-sm">{x.name}</span></div>
                  <div className="mt-2 flex items-center gap-2 pl-6 text-xs text-zinc-500"><Badge level="Blue">{x.points}</Badge><span className="truncate">{p.tasks.find((t) => t.id === x.task)?.name}</span></div>
                  <div className="mt-2 flex gap-1 pl-6 md:hidden md:group-hover:flex md:group-focus-within:flex">{COLUMNS.filter((o) => o !== c).map((o) => <Button key={o} size="sm" variant="ghost" onClick={() => move(x.id, o)}>→ {o}</Button>)}</div>
                </div>
              ))}</div>
            </div>
          );
        })}
      </div>
      <Note>Drag cards between columns, or use the buttons on each card. Moving a card updates the burndown and the backlog forecast.</Note>
      {behind.length > 0 && <Section title="Does the plan match?">
        <p className="mb-3 text-sm text-zinc-500">Finished points suggest different progress for these plan tasks. The plan only changes if you agree, because points don't cover everything.</p>
        <ul className="space-y-2">{behind.map(({ t, now }) => <li key={t.id} className="card flex flex-wrap items-center gap-3 text-sm"><span className="flex-1">{t.name}: the plan says {Math.round(t.progress)}%, the stories say {now}%</span>
          <Button size="sm" onClick={() => edit((d) => { d.tasks.find((x) => x.id === t.id)!.progress = now!; }, "Plan updated")}>Use {now}%</Button></li>)}</ul>
      </Section>}
    </>
  );
}

// ---------- Planning poker ----------

const DECK = [1, 2, 3, 5, 8, 13, 21];

export function Poker() {
  const { p } = useFacts();
  const open = p.stories.filter((s) => s.status !== "Done");
  const [story, setStoryId] = useState(open[0]?.id ?? ""), [players, setPlayers] = useState(() => p.people.slice(0, 4).map((x) => x.name));
  const [votes, setVotes] = useState<Record<string, number | null>>({}), [shown, setShown] = useState(false), [round, setRound] = useState(1), [name, setName] = useState("");
  const s = p.stories.find((x) => x.id === story);
  if (!open.length) return <Empty>Add stories on the <ToolLink to="backlog">backlog</ToolLink> first.</Empty>;
  const cast = players.map((n) => votes[n]).filter((v): v is number => typeof v === "number");
  const all = players.length > 0 && cast.length === players.length, lo = Math.min(...cast), hi = Math.max(...cast);
  const counts = DECK.map((v) => ({ v, n: cast.filter((x) => x === v).length })), top = [...counts].sort((a, b) => b.n - a.n)[0];
  const agreed = all && DECK.indexOf(hi) - DECK.indexOf(lo) <= 1;
  const reset = () => { setVotes({}); setShown(false); };
  return (
    <>
      <Row className="mt-0">
        <Field label="Story to size" wide><Select label="Story" className="w-full" value={story} options={open.map((x) => [x.id, `${x.name} (now ${x.points})`] as [string, string])} onChange={(v) => { setStoryId(v); reset(); setRound(1); }} /></Field>
      </Row>
      {s?.criteria && <Card className="mt-3 whitespace-pre-line text-sm text-zinc-600 dark:text-zinc-300"><strong className="block text-xs uppercase tracking-wide text-zinc-500">Acceptance criteria</strong>{s.criteria}</Card>}
      <Section title={`Round ${round}: everyone picks a card`} aside={<form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim() && !players.includes(name.trim())) setPlayers([...players, name.trim()]); setName(""); }}>
        <input className="input h-8 w-36" placeholder="Add a player" value={name} onChange={(e) => setName(e.target.value)} aria-label="Player name" /><Button size="sm" type="submit">Add</Button></form>}>
        <div className="space-y-3">
          {players.map((n) => (
            <div key={n} className="card flex flex-wrap items-center gap-2">
              <span className="w-28 truncate text-sm font-medium">{n}</span>
              {DECK.map((v) => <button key={v} onClick={() => setVotes({ ...votes, [n]: v })} aria-pressed={votes[n] === v} aria-label={`${n} picks ${v}`}
                className={cx("h-12 w-9 rounded-lg border text-sm font-semibold transition",
                  votes[n] === v ? (shown ? "border-brand-600 bg-brand-600 text-white" : "border-brand-600 bg-brand-600 text-transparent") : "border-zinc-200 hover:-translate-y-0.5 hover:border-brand-400 dark:border-zinc-700")}>
                {shown || votes[n] !== v ? v : "•"}</button>)}
              <span className="ml-auto text-xs text-zinc-500">{typeof votes[n] === "number" ? (shown ? `Picked ${votes[n]}` : "Ready") : "Thinking…"}</span>
              <button className="text-xs text-zinc-400 hover:text-red-500" onClick={() => { setPlayers(players.filter((x) => x !== n)); const v = { ...votes }; delete v[n]; setVotes(v); }}>Remove</button>
            </div>
          ))}
        </div>
        <Row>
          <Button variant="primary" disabled={!all || shown} onClick={() => setShown(true)}>Show the cards</Button>
          <Button onClick={() => { reset(); setRound(round + 1); }}>Vote again</Button>
        </Row>
      </Section>
      {shown && all && (
        <Card className="mt-6 animate-rise">
          <div className="flex flex-wrap items-center gap-4">
            <div className="text-4xl font-bold tabular-nums">{top.v}</div>
            <div className="flex-1 text-sm">
              {agreed ? <p><Badge level="Green">Agreed</Badge> The votes are close. {top.n} of {players.length} picked {top.v}.</p>
                : <p><Badge level="Amber">Talk first</Badge> Votes range from {lo} to {hi}. Ask whoever picked {lo} and whoever picked {hi} to explain, then vote again.</p>}
              {hi >= 13 && <p className="mt-1 text-zinc-500">A 13 or more usually means the story should be split.</p>}
            </div>
            {s && <Button variant="primary" onClick={() => { edit((d) => { d.stories.find((x) => x.id === s.id)!.points = top.v; }, `Saved ${top.v} points on the story`); }}>Save {top.v} points to the story</Button>}
          </div>
        </Card>
      )}
    </>
  );
}
