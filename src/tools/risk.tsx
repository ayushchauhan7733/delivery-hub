// Risks, and the rest of the RAID log: issues, assumptions and dependencies.
import { useState } from "react";
import * as L from "../lib/logic";
import { freshId } from "../lib/format";
import { edit } from "../store/store";
import { Badge, Button, Note, Remove, Row, Section, Select, Stat, Stats, Table, Td, Text, Tr, DateIn, cx } from "../components/ui";
import { useFacts, Spreadsheet } from "./common";
import type { Risk, Issue, Assumption, Dependency, Project } from "../lib/types";

const ONE_TO_FIVE = [1, 2, 3, 4, 5].map((n) => [n, String(n)] as [number, string]);
type ListKey = "risks" | "issues" | "assumptions" | "dependencies";
function setter<T extends { id: string }>(list: ListKey, item: T, key: keyof T) {
  return (v: unknown) => edit((d) => { ((d[list] as unknown as T[]).find((x) => x.id === item.id)! as Record<string, unknown>)[key as string] = v; });
}
const removeFrom = (list: ListKey, item: { id: string; name: string }) => edit((d) => { (d as unknown as Record<ListKey, { id: string }[]>)[list] = (d[list] as { id: string }[]).filter((x) => x.id !== item.id); }, `Deleted "${item.name}"`);
const owners = (p: Project) => [["", "Nobody"] as [string, string], ...p.people.map((x) => [x.id, x.name] as [string, string])];

export function Risks() {
  const { p } = useFacts(), [picked, setPicked] = useState<string | null>(null);
  const open = p.risks.filter((r) => r.status === "Open");
  const rows = p.risks.filter((r) => !picked || (r.status === "Open" && `${r.probability}x${r.impact}` === picked))
    .sort((a, b) => a.status === b.status ? L.riskScore(b) - L.riskScore(a) : a.status === "Open" ? -1 : 1);
  const set = (r: Risk, key: keyof Risk) => setter("risks", r, key);
  const happened = (r: Risk) => edit((d) => {
    d.issues.push({ id: freshId("q", d.issues), name: r.name, severity: ({ Red: "High", Amber: "Medium", Green: "Low" } as const)[L.riskLevel(L.riskScore(r))], action: r.action, owner: r.owner, due: r.due, status: "Open" });
    d.risks.find((x) => x.id === r.id)!.status = "Closed";
  }, "Moved to the RAID log as an issue");
  const exposure = open.reduce((s, r) => s + L.riskScore(r), 0);
  return (
    <>
      <Stats>
        <Stat label="Open risks" value={open.length} note={`${p.risks.length - open.length} closed`} />
        <Stat label="Red" value={open.filter((r) => L.riskLevel(L.riskScore(r)) === "Red").length} note="Score 15 or more" tone={open.some((r) => L.riskLevel(L.riskScore(r)) === "Red") ? "Red" : undefined} />
        <Stat label="Overdue actions" value={open.filter((r) => r.due && r.due < p.statusDate).length} note="Due before the status date" tone={open.some((r) => r.due && r.due < p.statusDate) ? "Amber" : undefined} />
        <Stat label="Total exposure" value={exposure} note="Sum of open scores. Watch the trend" />
      </Stats>
      <div className="mt-6 grid gap-6 lg:grid-cols-[auto_1fr]">
        <div>
          <div className="flex">
            <div className="flex w-6 items-center justify-center"><span className="-rotate-90 whitespace-nowrap text-xs text-zinc-500">Probability →</span></div>
            <div className="grid grid-cols-5 gap-1">
              {[5, 4, 3, 2, 1].flatMap((pr) => [1, 2, 3, 4, 5].map((im) => {
                const key = `${pr}x${im}`, n = open.filter((r) => r.probability === pr && r.impact === im).length, lvl = L.riskLevel(pr * im);
                return <button key={key} aria-pressed={picked === key} aria-label={`Probability ${pr}, impact ${im}: ${n} risks`} onClick={() => setPicked(picked === key ? null : key)}
                  className={cx("grid size-12 place-items-center rounded-lg text-sm font-semibold transition sm:size-14",
                    lvl === "Red" ? "bg-red-500/15 text-red-700 dark:text-red-300" : lvl === "Amber" ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                    n > 0 && (lvl === "Red" ? "!bg-red-500 !text-white" : lvl === "Amber" ? "!bg-amber-500 !text-white" : "!bg-emerald-500 !text-white"),
                    picked === key && "ring-2 ring-zinc-900 ring-offset-2 dark:ring-white dark:ring-offset-zinc-950")}>{n || ""}</button>;
              }))}
            </div>
          </div>
          <div className="ml-6 mt-1 text-center text-xs text-zinc-500">Impact →</div>
        </div>
        <div className="text-sm text-zinc-600 dark:text-zinc-400">
          <p>Score = probability × impact, each from 1 to 5. 15 or more is red, 8 or more is amber.</p>
          <p className="mt-2">{picked ? "Showing the risks in one square." : "Numbers are open risks. Press a square to see only those risks."}</p>
          {picked && <Button className="mt-3" size="sm" onClick={() => setPicked(null)}>Show all risks</Button>}
        </div>
      </div>
      <Section title="Risk register">
        <Table rows={rows.length} empty={picked ? "No open risks in this square." : "Add your first risk."} heads={["Score", "Risk", "Prob.", "Impact", "Response", "Owner", "Due", "Status", "", ""]}>
          {rows.map((r) => <Tr key={r.id} off={r.status === "Closed"}>
            <Td><Badge level={L.riskLevel(L.riskScore(r))}>{L.riskScore(r)}</Badge></Td>
            <Td><Text cell label="Risk" className="min-w-64" value={r.name} onChange={set(r, "name")} /></Td>
            <Td><Select cell label="Probability" value={r.probability} options={ONE_TO_FIVE} onChange={set(r, "probability")} /></Td>
            <Td><Select cell label="Impact" value={r.impact} options={ONE_TO_FIVE} onChange={set(r, "impact")} /></Td>
            <Td><Text cell label="Response" className="min-w-64" value={r.action} onChange={set(r, "action")} /></Td>
            <Td><Select cell label="Owner" value={r.owner} options={owners(p)} onChange={set(r, "owner")} /></Td>
            <Td><DateIn cell optional label="Due" value={r.due} onChange={set(r, "due")} className={r.status === "Open" && r.due && r.due < p.statusDate ? "!text-red-600" : ""} /></Td>
            <Td><Select cell label="Status" value={r.status} options={["Open", "Closed"] as const} onChange={set(r, "status")} /></Td>
            <Td>{r.status === "Open" && <Button size="sm" onClick={() => happened(r)}>It happened</Button>}</Td>
            <Td><Remove name={r.name} onClick={() => removeFrom("risks", r)} /></Td>
          </Tr>)}
        </Table>
        <Row><Button variant="primary" onClick={() => { setPicked(null); edit((d) => { d.risks.push({ id: freshId("r", d.risks), name: "New risk", probability: 3, impact: 3, action: "", owner: "", due: "", status: "Open" }); }); }}>Add risk</Button><Spreadsheet kind="risks" /></Row>
        <Note>Write risks as cause and effect: "the vendor is late, so testing starts late". A risk that happens becomes an issue in the RAID log.</Note>
      </Section>
    </>
  );
}

export function Raid() {
  const { p } = useFacts();
  const todo = <T extends Issue | Assumption | Dependency>(list: ListKey, x: T) => <>
    <Td><Text cell label="Action" className="min-w-56" value={x.action} onChange={setter(list, x, "action")} /></Td>
    <Td><Select cell label="Owner" value={x.owner} options={owners(p)} onChange={setter(list, x, "owner")} /></Td>
    <Td><DateIn cell optional label="Due" value={x.due} onChange={setter(list, x, "due")} className={x.due && x.due < p.statusDate && (x.status === "Open" || x.status === "Waiting" || x.status === "Not checked") ? "!text-red-600" : ""} /></Td>
  </>;
  const openRisks = p.risks.filter((r) => r.status === "Open").length;
  return (
    <>
      <Stats>
        <Stat label="Risks" value={openRisks} note="Open, on the risk register" />
        <Stat label="Assumptions" value={p.assumptions.filter((x) => x.status === "Not checked").length} note="Not checked yet" tone={p.assumptions.some((x) => x.status === "False") ? "Amber" : undefined} />
        <Stat label="Issues" value={p.issues.filter((x) => x.status === "Open").length} note={`${p.issues.filter((x) => x.status === "Open" && x.severity === "High").length} serious`} tone={p.issues.some((x) => x.status === "Open" && x.severity === "High") ? "Red" : undefined} />
        <Stat label="Dependencies" value={p.dependencies.filter((x) => x.status === "Waiting").length} note={`${p.dependencies.filter((x) => x.status === "Waiting" && x.due && x.due < p.statusDate).length} overdue`} tone={p.dependencies.some((x) => x.status === "Waiting" && x.due && x.due < p.statusDate) ? "Red" : undefined} />
      </Stats>
      <Section title="Issues: problems happening now">
        <Table rows={p.issues.length} empty="No issues." heads={["Severity", "Issue", "Action", "Owner", "Due", "Status", ""]}>
          {p.issues.map((x) => <Tr key={x.id} off={x.status === "Closed"}>
            <Td><Select cell label="Severity" value={x.severity} options={["High", "Medium", "Low"] as const} onChange={setter("issues", x, "severity")} /></Td>
            <Td><Text cell label="Issue" className="min-w-64" value={x.name} onChange={setter("issues", x, "name")} /></Td>{todo("issues", x)}
            <Td><Select cell label="Status" value={x.status} options={["Open", "Closed"] as const} onChange={setter("issues", x, "status")} /></Td>
            <Td><Remove name={x.name} onClick={() => removeFrom("issues", x)} /></Td></Tr>)}
        </Table>
        <Row><Button variant="primary" onClick={() => edit((d) => { d.issues.push({ id: freshId("q", d.issues), name: "New issue", severity: "Medium", action: "", owner: "", due: "", status: "Open" }); })}>Add issue</Button><Spreadsheet kind="issues" /></Row>
      </Section>
      <Section title="Assumptions: things we take as true">
        <Table rows={p.assumptions.length} empty="No assumptions written down." heads={["Is it true?", "We assume that", "How to check", "Owner", "Check by", "", ""]}>
          {p.assumptions.map((x) => <Tr key={x.id}>
            <Td><Select cell label="Is it true?" value={x.status} options={["Not checked", "True", "False"] as const} onChange={setter("assumptions", x, "status")} /></Td>
            <Td><Text cell label="Assumption" className="min-w-64" value={x.name} onChange={setter("assumptions", x, "name")} /></Td>{todo("assumptions", x)}
            <Td>{x.status === "False" && !p.risks.some((r) => r.name === `Not true: ${x.name}`) && <Button size="sm" onClick={() => edit((d) => {
              d.risks.push({ id: freshId("r", d.risks), name: `Not true: ${x.name}`, probability: 4, impact: 3, action: x.action, owner: x.owner, due: x.due, status: "Open" });
            }, "Added to the risk register. Check its score")}>Make it a risk</Button>}</Td>
            <Td><Remove name={x.name} onClick={() => removeFrom("assumptions", x)} /></Td></Tr>)}
        </Table>
        <Row><Button variant="primary" onClick={() => edit((d) => { d.assumptions.push({ id: freshId("a", d.assumptions), name: "New assumption", action: "", owner: "", due: "", status: "Not checked" }); })}>Add assumption</Button></Row>
      </Section>
      <Section title="Dependencies: what we need from others">
        <Table rows={p.dependencies.length} empty="Not waiting for anyone." heads={["Status", "What we need", "From", "Action", "Owner", "Needed by", ""]}>
          {p.dependencies.map((x) => <Tr key={x.id} off={x.status === "Received"}>
            <Td><Select cell label="Status" value={x.status} options={["Waiting", "Received"] as const} onChange={setter("dependencies", x, "status")} /></Td>
            <Td><Text cell label="What we need" className="min-w-56" value={x.name} onChange={setter("dependencies", x, "name")} /></Td>
            <Td><Text cell label="From" className="min-w-36" value={x.from} onChange={setter("dependencies", x, "from")} /></Td>{todo("dependencies", x)}
            <Td><Remove name={x.name} onClick={() => removeFrom("dependencies", x)} /></Td></Tr>)}
        </Table>
        <Row><Button variant="primary" onClick={() => edit((d) => { d.dependencies.push({ id: freshId("d", d.dependencies), name: "New dependency", from: "", action: "", owner: "", due: "", status: "Waiting" }); })}>Add dependency</Button></Row>
        <Note>Overdue dates show in red, and appear on the Command Center. Risks live on the risk register, so together these make the RAID log.</Note>
      </Section>
    </>
  );
}
