// Running and governing the project: changes, decisions, the status report, stage gates and closure.
import { Link } from "react-router-dom";
import { CheckCircle2, Circle, Copy, Printer } from "lucide-react";
import * as L from "../lib/logic";
import * as A from "../lib/agile";
import { actions } from "../lib/status";
import { reportText } from "../lib/report";
import { money, compact, date, shortDate, lastDay, plural, freshId, personName } from "../lib/format";
import { edit, replaceProject, toast } from "../store/store";
import { Badge, Button, Card, Note, Remove, Row, Section, Select, Stat, Stats, Table, Td, Text, Tr, DateIn, Num, cx } from "../components/ui";
import { useFacts, ToolLink } from "./common";
import type { Change, Decision, Project, Level } from "../lib/types";

// ---------- Change control ----------

export function Changes() {
  const { p } = useFacts();
  const set = (c: Change, key: keyof Change) => (v: unknown) => edit((d) => { (d.changes.find((x) => x.id === c.id)! as Record<string, unknown>)[key] = v; });
  const decide = (c: Change, status: "Approved" | "Rejected") => {
    if (status === "Approved") {
      if (!confirm(`Approve "${c.name}"? This updates the plan, the cost and the agreed plan. You can undo it from the top bar.`)) return;
      const next = L.withChange(p, c);
      if (!next) return;
      next.changes = next.changes.map((x) => x.id === c.id ? { ...x, status, decided: p.statusDate } : x);
      replaceProject(next, "Approved, and the plan is updated");
    } else edit((d) => { Object.assign(d.changes.find((x) => x.id === c.id)!, { status, decided: d.statusDate }); }, "Rejected");
  };
  const waiting = p.changes.filter((c) => c.status === "Waiting"), impacts = waiting.map((c) => L.changeImpact(p, c)).filter(Boolean);
  const approved = p.changes.filter((c) => c.status === "Approved");
  return (
    <>
      <Stats>
        <Stat label="Waiting for a decision" value={waiting.length} tone={waiting.length ? "Amber" : undefined} note="Each one shows its effect below" />
        <Stat label="If all were approved" value={`+${impacts.reduce((s, e) => s + e!.days, 0)} days`} note={`and ${compact(p, impacts.reduce((s, e) => s + e!.cost, 0))} more`} />
        <Stat label="Approved so far" value={approved.length} note={`${compact(p, approved.reduce((s, c) => s + c.cost, 0))} of extra cost`} />
        <Stat label="Rejected" value={p.changes.filter((c) => c.status === "Rejected").length} note="Scope protected" />
      </Stats>
      <Section title="Change requests">
        <Table rows={p.changes.length} empty="No change requests." heads={["Change", "Why", "Task affected", "#Extra days", "#Extra cost", "Effect on the project", "Decision", ""]}>
          {p.changes.map((c) => {
            const lock = c.status !== "Waiting", e = lock ? null : L.changeImpact(p, c), task = p.tasks.find((t) => t.id === c.task);
            return <Tr key={c.id} off={lock}>
              <Td>{lock ? c.name : <Text cell label="Change" className="min-w-52" value={c.name} onChange={set(c, "name")} />}</Td>
              <Td>{lock ? c.reason : <Text cell label="Why" className="min-w-48" value={c.reason} onChange={set(c, "reason")} />}</Td>
              <Td>{lock ? task?.name : <Select cell label="Task affected" value={c.task} options={[["", "Choose"], ...p.tasks.filter((t) => t.progress < 100).map((t) => [t.id, t.name] as [string, string])]} onChange={set(c, "task")} />}</Td>
              <Td num>{lock ? c.days : <Num cell label="Extra days" whole max={2000} value={c.days} onChange={set(c, "days")} className="w-16" />}</Td>
              <Td num>{lock ? money(p, c.cost) : <Num cell label="Extra cost" value={c.cost} onChange={set(c, "cost")} className="w-28" />}</Td>
              <Td className="min-w-52 text-sm">{lock ? "" : e ? <><span className={e.days > 0 ? "font-medium text-red-600 dark:text-red-400" : ""}>{e.days > 0 ? `Finish ${plural(e.days, "working day")} later` : "Finish date stays the same"}</span>, {money(p, e.cost)} more</> : <span className="text-zinc-400">Choose a task</span>}</Td>
              <Td>{lock ? <span className="whitespace-nowrap"><Badge level={c.status === "Approved" ? "Green" : "Grey"}>{c.status}</Badge> <span className="text-xs text-zinc-500">{shortDate(c.decided)}</span></span>
                : <div className="flex gap-1">{e && <Button size="sm" variant="primary" onClick={() => decide(c, "Approved")}>Approve</Button>}<Button size="sm" onClick={() => decide(c, "Rejected")}>Reject</Button></div>}</Td>
              <Td><Remove name={c.name} onClick={() => edit((d) => { d.changes = d.changes.filter((x) => x.id !== c.id); })} /></Td>
            </Tr>;
          })}
        </Table>
        <Row><Button variant="primary" onClick={() => edit((d) => { d.changes.push({ id: freshId("c", d.changes), name: "New change", reason: "", task: "", days: 0, cost: 0, status: "Waiting", decided: "" }); })}>Add change request</Button></Row>
        <Note>The effect includes the extra time of the task's owner. Approving adds the time and cost to the agreed plan too, so the change itself isn't reported as a delay, but earlier delays still show.</Note>
      </Section>
    </>
  );
}

// ---------- Decision log ----------

export function Decisions() {
  const { p } = useFacts();
  const set = (x: Decision, key: keyof Decision) => (v: unknown) => edit((d) => { (d.decisions.find((y) => y.id === x.id)! as Record<string, unknown>)[key] = v; });
  return (
    <>
      <Table rows={p.decisions.length} empty="No decisions recorded yet." heads={["Status", "Decision", "Options considered", "Why", "Decided by", "Date", ""]}>
        {p.decisions.map((x) => <Tr key={x.id} off={x.status === "Reversed"}>
          <Td><Select cell label="Status" value={x.status} options={["Proposed", "Agreed", "Reversed"] as const} onChange={set(x, "status")} /></Td>
          <Td><Text cell label="Decision" className="min-w-64" value={x.name} onChange={set(x, "name")} /></Td>
          <Td><Text cell label="Options" className="min-w-48" value={x.options} onChange={set(x, "options")} /></Td>
          <Td><Text cell label="Why" className="min-w-64" value={x.why} onChange={set(x, "why")} /></Td>
          <Td><Text cell label="Decided by" className="min-w-36" value={x.by} onChange={set(x, "by")} /></Td>
          <Td><DateIn cell optional label="Date" value={x.date} onChange={set(x, "date")} /></Td>
          <Td><Remove name={x.name} onClick={() => edit((d) => { d.decisions = d.decisions.filter((y) => y.id !== x.id); })} /></Td>
        </Tr>)}
      </Table>
      <Row><Button variant="primary" onClick={() => edit((d) => { d.decisions.push({ id: freshId("e", d.decisions), name: "New decision", why: "", options: "", by: "", date: d.statusDate, status: "Proposed" }); })}>Add decision</Button></Row>
      <Note>Record the reason, not only the outcome. Proposed decisions show on the status report so they don't get lost.</Note>
    </>
  );
}

// ---------- Status report ----------

export function Report() {
  const { p, f } = useFacts(), { ev } = f.health, list = actions(p, f);
  const now = p.tasks.filter((t) => t.progress > 0 && t.progress < 100), next = p.tasks.filter((t) => t.progress === 0).sort((a, b) => f.plan[a.id].start - f.plan[b.id].start).slice(0, 3);
  const sprint = A.currentSprint(p.sprints, p.statusDate), burn = sprint && A.burndown(p.stories, sprint, p.statusDate);
  const lights = ["Schedule", "Budget", "People", "Risks"] as const;
  return (
    <div className="mx-auto max-w-4xl">
      <Row className="noprint mt-0">
        <Button variant="primary" icon={<Printer className="size-4" />} onClick={() => print()}>Print or save as PDF</Button>
        <Button icon={<Copy className="size-4" />} onClick={() => navigator.clipboard.writeText(reportText(p)).then(() => toast("Copied as plain text"), () => toast("Your browser blocked copying"))}>Copy as text</Button>
      </Row>
      <Card className="mt-4 p-6 print:border-0 print:p-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div><h2 className="text-xl font-semibold">{p.name}</h2><div className="text-sm text-zinc-500">Status report · {date(p.statusDate)}</div></div>
          <Badge level={L.overall(f.health)} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {lights.map((k) => <div key={k} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"><div className="text-xs text-zinc-500">{k}</div><div className="mt-1"><Badge level={f.health[k]} /></div></div>)}
        </div>
        <p className="mt-4 text-sm">Forecast finish <strong>{date(lastDay(p, f.length))}</strong>{p.baseline && <> against an agreed {date(lastDay(p, p.baseline.length))}</>}. Forecast cost <strong>{money(p, ev.forecast ?? ev.budget)}</strong> against a limit of {money(p, p.limit)}.</p>
        <h3 className="mt-6 font-semibold">Needs attention</h3>
        {list.length ? <ul className="mt-2 space-y-1.5 text-sm">{list.map((a, i) => <li key={i} className="flex gap-2"><Badge level={a.level} />{a.words}</li>)}</ul> : <p className="text-sm">Nothing.</p>}
        <h3 className="mt-6 font-semibold">In progress and next</h3>
        <table className="mt-2 w-full text-sm"><tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">{[...now, ...next].map((t) => <tr key={t.id}><td className="py-1.5">{t.name}</td><td className="text-zinc-500">{personName(p, t.owner)}</td><td className="text-right tabular-nums">{t.progress}%</td><td className="text-right text-zinc-500">{shortDate(lastDay(p, f.plan[t.id].finish))}</td></tr>)}</tbody></table>
        <h3 className="mt-6 font-semibold">Money</h3>
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">{[["Budget", ev.budget], ["Spent", ev.spent], ["Forecast", ev.forecast ?? ev.budget], ["Limit", p.limit]].map(([k, v]) => <div key={k as string}><div className="text-xs text-zinc-500">{k}</div><div className="font-medium">{money(p, v as number)}</div></div>)}</div>
        <h3 className="mt-6 font-semibold">Top risks</h3>
        <ul className="mt-2 space-y-1.5 text-sm">{p.risks.filter((r) => r.status === "Open").sort((a, b) => L.riskScore(b) - L.riskScore(a)).slice(0, 5).map((r) => <li key={r.id} className="flex gap-2"><Badge level={L.riskLevel(L.riskScore(r))}>{L.riskScore(r)}</Badge><span>{r.name}. <span className="text-zinc-500">{r.action} ({personName(p, r.owner)})</span></span></li>)}</ul>
        {sprint && burn && <><h3 className="mt-6 font-semibold">{sprint.name}</h3><p className="text-sm">{burn.done} of {burn.committed} points finished{sprint.goal ? `. Goal: ${sprint.goal}` : ""}</p></>}
        {(p.changes.some((c) => c.status === "Waiting") || p.decisions.some((d) => d.status === "Proposed")) && <>
          <h3 className="mt-6 font-semibold">Decisions needed</h3>
          <ul className="mt-2 space-y-1.5 text-sm">
            {p.changes.filter((c) => c.status === "Waiting").map((c) => { const e = L.changeImpact(p, c); return <li key={c.id}>Change: {c.name}{e && <span className="text-zinc-500"> ({plural(e.days, "working day")} later, {money(p, e.cost)} more)</span>}</li>; })}
            {p.decisions.filter((d) => d.status === "Proposed").map((d) => <li key={d.id}>Decision: {d.name}{d.by && <span className="text-zinc-500"> ({d.by})</span>}</li>)}
          </ul></>}
      </Card>
    </div>
  );
}

// ---------- Stage gates ----------

interface Check { ok: boolean; words: string; tool: string }
export function gates(p: Project, f: ReturnType<typeof useFacts>["f"]): { name: string; when: string; checks: Check[] }[] {
  const c = p.charter, b = L.businessCase(c, f.health.ev.forecast ?? f.health.ev.budget), red = p.risks.filter((r) => r.status === "Open" && L.riskLevel(L.riskScore(r)) === "Red");
  const closure = L.closureChecks(p);
  return [
    { name: "Gate 1: Ready to plan", when: "End of initiation", checks: [
      { ok: !!c.purpose.trim(), words: "The charter says why the project exists", tool: "charter" },
      { ok: !!c.objectives.trim() && !!c.success.trim(), words: "Objectives and a measurable success test are written", tool: "charter" },
      { ok: !!c.inScope.trim() && !!c.outScope.trim(), words: "What is included and not included is written", tool: "charter" },
      { ok: !!c.sponsor.trim(), words: "A sponsor is named", tool: "charter" },
      { ok: c.benefit > 0 && b.value > 0, words: "The business case shows a value above zero", tool: "charter" },
      { ok: p.stakeholders.length >= 3, words: "At least three stakeholders are mapped", tool: "stakeholders" },
    ] },
    { name: "Gate 2: Ready to build", when: "End of planning", checks: [
      { ok: p.tasks.length > 0 && p.tasks.every((t) => p.people.some((x) => x.id === t.owner)), words: "Every task has an owner", tool: "schedule" },
      { ok: !!p.baseline, words: "The plan is saved as the agreed baseline", tool: "schedule" },
      { ok: L.raciGaps(p).length === 0, words: "The RACI has no gaps", tool: "raci" },
      { ok: !!p.deadline, words: "A deadline is set", tool: "schedule" },
      { ok: red.every((r) => r.owner && r.action), words: "Every red risk has an owner and a response", tool: "risks" },
      { ok: !p.limit || (f.health.ev.forecast ?? f.health.ev.budget) <= p.limit, words: "The cost is within the spending limit", tool: "budget" },
    ] },
    { name: "Gate 3: Ready to launch", when: "Before go-live", checks: [
      { ok: !p.issues.some((x) => x.status === "Open" && x.severity === "High"), words: "No serious issues are open", tool: "raid" },
      { ok: !p.dependencies.some((x) => x.status === "Waiting" && x.due && x.due < p.statusDate), words: "Nothing needed from others is overdue", tool: "raid" },
      { ok: !p.changes.some((x) => x.status === "Waiting"), words: "Every change request is decided", tool: "changes" },
      { ok: f.health.People !== "Red", words: "No overload without cover", tool: "people" },
      { ok: f.health.ev.slip <= 10, words: "The finish is within 10 working days of the agreed date", tool: "schedule" },
      { ok: !p.assumptions.some((x) => x.status === "Not checked" && x.due && x.due < p.statusDate), words: "No assumption is past its check date", tool: "raid" },
    ] },
    { name: "Gate 4: Ready to close", when: "End of the project", checks: [
      ...closure.map((x) => ({ ok: x.left === 0, words: x.name, tool: x.tool })),
      { ok: Object.values(p.closing).every(Boolean), words: "The manual closure checks are ticked", tool: "close" },
      { ok: p.lessons.length > 0, words: "Lessons are written down", tool: "close" },
    ] },
  ];
}

export function Gates() {
  const { p, f } = useFacts(), all = gates(p, f);
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        {all.map((g) => {
          const passed = g.checks.filter((c) => c.ok).length, level: Level = passed === g.checks.length ? "Green" : passed >= g.checks.length - 2 ? "Amber" : "Red";
          return <Card key={g.name}>
            <div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{g.name}</h3><div className="text-xs text-zinc-500">{g.when}</div></div>
              <Badge level={level}>{passed === g.checks.length ? "Ready" : `${passed} of ${g.checks.length}`}</Badge></div>
            <ul className="mt-3 space-y-1.5 text-sm">{g.checks.map((c) => <li key={c.words} className="flex items-start gap-2">
              {c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" /> : <Circle className="mt-0.5 size-4 shrink-0 text-zinc-300" />}
              <span className={cx("flex-1", c.ok && "text-zinc-500")}>{c.words}</span>{!c.ok && <Link to={`/tools/${c.tool}`} className="link text-xs">Fix</Link>}</li>)}</ul>
            <Row><Button size="sm" onClick={() => edit((d) => { d.decisions.push({ id: freshId("e", d.decisions), name: `${g.name.split(":")[0]}: ${passed === g.checks.length ? "go" : "go with conditions"}`, why: `${passed} of ${g.checks.length} checks passed`, options: "Go; go with conditions; stop", by: d.charter.sponsor, date: d.statusDate, status: "Proposed" }); }, "Added to the decision log")}>Record the gate decision</Button></Row>
          </Card>;
        })}
      </div>
      <Note>Every check reads the project's own data, so nobody fills in a form. The gate decision goes to the <ToolLink to="decisions">decision log</ToolLink> as proposed, for the sponsor to agree.</Note>
    </>
  );
}

// ---------- Closure ----------

export function Close() {
  const { p } = useFacts(), checks = L.closureChecks(p), left = checks.filter((c) => c.left).length + Object.values(p.closing).filter((x) => !x).length;
  return (
    <>
      <Stats><Stat label="Ready to close?" value={left ? "Not yet" : "Yes"} tone={left ? "Amber" : undefined} note={left ? `${plural(left, "thing")} left` : "Everything is done"} /></Stats>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card><h3 className="mb-3 font-semibold">Checked by the app</h3>
          <ul className="space-y-2 text-sm">{checks.map((c) => <li key={c.name} className="flex items-center gap-2"><Badge level={c.left ? "Amber" : "Green"}>{c.left ? `${c.left} left` : "Done"}</Badge><span className="flex-1">{c.name}</span>{c.left > 0 && <Link className="link text-xs" to={`/tools/${c.tool}`}>Open</Link>}</li>)}</ul></Card>
        <Card><h3 className="mb-3 font-semibold">Checked by you</h3>
          <ul className="space-y-2 text-sm">{Object.entries(L.CLOSING).map(([key, words]) => <li key={key}><label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" className="size-4 accent-brand-600" checked={p.closing[key]} onChange={(e) => edit((d) => { d.closing[key] = e.target.checked; })} />{words}</label></li>)}</ul></Card>
      </div>
      <Section title="Lessons learned">
        <Table rows={p.lessons.length} empty="Write lessons down as they happen, not at the end." heads={["Type", "What happened", "What to do next time", ""]}>
          {p.lessons.map((x) => <Tr key={x.id}>
            <Td><Select cell label="Type" value={x.kind} options={["Keep doing", "Do differently"] as const} onChange={(v) => edit((d) => { d.lessons.find((y) => y.id === x.id)!.kind = v; })} /></Td>
            <Td><Text cell label="What happened" className="min-w-72" value={x.name} onChange={(v) => edit((d) => { d.lessons.find((y) => y.id === x.id)!.name = v; })} /></Td>
            <Td><Text cell label="What to do next time" className="min-w-72" value={x.action} onChange={(v) => edit((d) => { d.lessons.find((y) => y.id === x.id)!.action = v; })} /></Td>
            <Td><Remove name={x.name} onClick={() => edit((d) => { d.lessons = d.lessons.filter((y) => y.id !== x.id); })} /></Td>
          </Tr>)}
        </Table>
        <Row><Button variant="primary" onClick={() => edit((d) => { d.lessons.push({ id: freshId("l", d.lessons), name: "New lesson", kind: "Do differently", action: "" }); })}>Add lesson</Button></Row>
      </Section>
    </>
  );
}
