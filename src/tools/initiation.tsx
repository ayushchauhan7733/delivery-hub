// Starting a project: charter and business case, stakeholders, and who does what.
import * as L from "../lib/logic";
import { money, date, shortDate, lastDay, plural, freshId } from "../lib/format";
import { edit } from "../store/store";
import { Area, Badge, Button, Card, Empty, Field, Note, Num, Remove, Row, Section, Select, Stat, Stats, Table, Td, Text, Tr, cx } from "../components/ui";
import { useFacts, ToolLink } from "./common";
import type { Charter as CharterT, Stakeholder } from "../lib/types";

export function Charter() {
  const { p, f } = useFacts(), c = p.charter, { ev } = f.health, cost = ev.forecast ?? ev.budget, b = L.businessCase(c, cost);
  const top = p.risks.filter((r) => r.status === "Open").sort((x, y) => L.riskScore(y) - L.riskScore(x)).slice(0, 3);
  const set = (key: keyof CharterT) => (v: string | number) => edit((d) => { (d.charter as Record<string, unknown>)[key] = v; });
  const box = (label: string, key: keyof CharterT, placeholder = "") => <Field label={label} wide><Area label={label} value={String(c[key])} onChange={set(key)} placeholder={placeholder} rows={4} /></Field>;
  const filled = ["purpose", "objectives", "success", "inScope", "outScope", "constraints", "sponsor", "manager"].filter((k) => String(c[k as keyof CharterT]).trim()).length;
  return (
    <>
      <Card className="mb-6 flex flex-wrap items-center gap-4">
        <div className="flex-1"><div className="text-sm font-medium">Charter completeness</div><div className="text-xs text-zinc-500">{filled} of 8 sections written. The rest of the page fills in from the plan.</div></div>
        <div className="h-2 w-48 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-full bg-brand-500" style={{ width: `${filled / 8 * 100}%` }} /></div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        {box("Why are we doing this?", "purpose", "The problem in one or two sentences")}
        {box("Objectives (one per line)", "objectives", "Things someone could check")}
        {box("How will we know it worked?", "success", "A measurable result and when")}
        {box("Constraints (one per line)", "constraints", "Fixed dates, budget, rules")}
        {box("Included", "inScope")}
        {box("Not included", "outScope", "Saying this prevents scope creep")}
      </div>
      <Row>
        <Field label="Sponsor" wide><Text label="Sponsor" value={c.sponsor} onChange={set("sponsor")} /></Field>
        <Field label="Project manager" wide><Text label="Project manager" value={c.manager} onChange={set("manager")} /></Field>
      </Row>
      <Section title="Filled in from the other tools">
        <Stats>
          <Stat label="Dates" value={`${shortDate(p.start)} – ${shortDate(lastDay(p, f.length))}`} note={p.deadline ? `Deadline ${date(p.deadline)}` : "No deadline set"} />
          <Stat label="Forecast cost" value={money(p, cost)} note={`Limit ${money(p, p.limit)}`} tone={p.limit && cost > p.limit ? "Red" : undefined} />
          <Stat label="Team" value={plural(p.people.length, "person", "people")} note={p.people.map((x) => x.name).join(", ") || "Add people on Capacity & Workload"} />
          <Stat label="Tasks" value={plural(p.tasks.length, "task")} note={`${L.breakdown(p).length} phases in the breakdown`} />
        </Stats>
        {top.length > 0 && <Note>Biggest risks: {top.map((r) => r.name).join("; ")}. <ToolLink to="risks">Open the register</ToolLink></Note>}
      </Section>
      <Section title="Is it worth it?">
        <Row className="mt-0">
          <Field label="Benefit per year"><Num label="Benefit per year" className="w-36" value={c.benefit} onChange={set("benefit")} /></Field>
          <Field label="Running cost per year"><Num label="Running cost per year" className="w-36" value={c.running} onChange={set("running")} /></Field>
          <Field label="Years it will be used"><Num label="Years" value={c.years} min={1} max={20} whole onChange={set("years")} /></Field>
          <Field label="Discount rate %"><Num label="Discount rate" value={c.discount} max={100} onChange={set("discount")} /></Field>
        </Row>
        <div className="mt-4"><Stats>
          <Stat label="Value today (NPV)" value={money(p, b.value)} tone={b.value > 0 ? undefined : "Red"} note={b.value > 0 ? "Above zero: it earns more than it costs" : "Not above zero: it doesn't earn back its cost"} />
          <Stat label="Return (ROI)" value={b.roi === null ? "n/a" : `${Math.round(100 * b.roi)}%`} note="Total gain ÷ cost, before discounting" />
          <Stat label="Pays back in" value={b.payback === null ? "Never" : `${b.payback.toFixed(1)} years`} note="Cost ÷ yearly gain, from launch" />
          <Stat label="Gain per year" value={money(p, b.yearly)} note="Benefit minus running cost" />
        </Stats></div>
        <Note>The cost is the forecast from Budget & Earned Value, so the business case updates as the project runs. Money in later years counts for a little less, by the discount rate.</Note>
      </Section>
    </>
  );
}

const LEVEL = ["High", "Low"] as const, VIEWS = ["Supports it", "Neutral", "Against it"] as const;

export function Stakeholders() {
  const { p } = useFacts();
  const set = (s: Stakeholder, key: keyof Stakeholder) => (v: string) => edit((d) => { (d.stakeholders.find((x) => x.id === s.id)! as Record<string, unknown>)[key] = v; });
  const square = (power: "High" | "Low", interest: "High" | "Low") => {
    const here = p.stakeholders.filter((s) => s.power === power && s.interest === interest);
    return (
      <div className={cx("min-h-36 rounded-xl border p-3", power === "High" && interest === "High" ? "border-brand-300 bg-brand-50/60 dark:border-brand-500/30 dark:bg-brand-500/5" : "border-zinc-200 dark:border-zinc-800")}>
        <div className="text-sm font-semibold">{L.approach({ power, interest })}</div>
        <div className="mb-2 text-xs text-zinc-500">{power} power, {interest.toLowerCase()} interest</div>
        <div className="flex flex-wrap gap-1.5">{here.map((s) => <span key={s.id} className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900">{s.name}
          <span className={cx("ml-1.5", s.view === "Against it" ? "text-red-500" : s.view === "Supports it" ? "text-emerald-500" : "text-zinc-400")}>●</span></span>)}</div>
      </div>
    );
  };
  const against = p.stakeholders.filter((s) => s.view === "Against it" && s.power === "High");
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 -mb-1 text-xs text-zinc-500">↑ Power · Interest →</div>
        {square("High", "Low")}{square("High", "High")}{square("Low", "Low")}{square("Low", "High")}
      </div>
      <Note><span className="text-emerald-500">●</span> supports it <span className="ml-2 text-zinc-400">●</span> neutral <span className="ml-2 text-red-500">●</span> against it.
        {against.length > 0 && ` ${against.map((s) => s.name).join(", ")} can stop the project and ${against.length === 1 ? "is" : "are"} against it. Start there.`}</Note>
      <Section title="Stakeholder register">
        <Table rows={p.stakeholders.length} empty="Add the first person or group." heads={["Name", "Role", "Power", "Interest", "View", "What we do", ""]}>
          {p.stakeholders.map((s) => <Tr key={s.id}>
            <Td><Text cell label="Stakeholder" className="min-w-44" value={s.name} onChange={set(s, "name")} /></Td>
            <Td><Text cell label="Role" className="min-w-32" value={s.role} onChange={set(s, "role")} /></Td>
            <Td><Select cell label="Power" value={s.power} options={[...LEVEL]} onChange={set(s, "power")} /></Td>
            <Td><Select cell label="Interest" value={s.interest} options={[...LEVEL]} onChange={set(s, "interest")} /></Td>
            <Td><Select cell label="View" value={s.view} options={[...VIEWS]} onChange={set(s, "view")} /></Td>
            <Td><Text cell label="What we do" className="min-w-64" value={s.plan} onChange={set(s, "plan")} /></Td>
            <Td><Remove name={s.name} onClick={() => edit((d) => { d.stakeholders = d.stakeholders.filter((x) => x.id !== s.id); }, `Deleted "${s.name}"`)} /></Td>
          </Tr>)}
        </Table>
        <Row><Button variant="primary" onClick={() => edit((d) => { d.stakeholders.push({ id: freshId("h", d.stakeholders), name: "New stakeholder", role: "", power: "High", interest: "High", view: "Neutral", plan: "" }); })}>Add stakeholder</Button></Row>
      </Section>
    </>
  );
}

export function Raci() {
  const { p } = useFacts(), gaps = L.raciGaps(p);
  if (!p.people.length || !p.tasks.length) return <Empty>Add people on <ToolLink to="people">Capacity & Workload</ToolLink> and tasks on <ToolLink to="schedule">Schedule</ToolLink> first.</Empty>;
  const colour = (x: string) => x.includes("A") ? "bg-brand-600 text-white" : x.includes("R") ? "bg-brand-100 text-brand-800 dark:bg-brand-500/20 dark:text-brand-200" : x ? "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" : "";
  return (
    <>
      <Table rows={p.tasks.length} heads={["Task", ...p.people.map((x) => x.name)]}>
        {p.tasks.map((t) => <Tr key={t.id}><Td className="min-w-48 font-medium">{t.name}</Td>
          {p.people.map((person) => {
            const now = L.raciOf(p, t, person.id), owns = t.owner === person.id;
            return <Td key={person.id}><select aria-label={`${person.name} on ${t.name}`} value={now} className={cx("h-8 w-16 cursor-pointer rounded-md border border-zinc-200 text-center text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900", colour(now))}
              onChange={(e) => edit((d) => { const row = { ...d.raci[t.id], [person.id]: e.target.value }; if (!e.target.value) delete row[person.id]; d.raci[t.id] = row; })}>
              {(owns ? ["R", "R+A"] : L.LETTERS).map((x) => <option key={x} value={x}>{x || "–"}</option>)}
            </select></Td>;
          })}
        </Tr>)}
      </Table>
      <Note>R does the work, A answers for it, C is asked first, I is told. The task owner from the schedule always has the R.</Note>
      <Section title="Gaps">
        {gaps.length ? <ul className="space-y-2">{gaps.map((g) => <li key={g} className="flex items-center gap-2 text-sm"><Badge level="Amber">Fix</Badge>{g}</li>)}</ul>
          : <Card className="text-sm">Every task has someone doing it and one person answering for it.</Card>}
      </Section>
    </>
  );
}
