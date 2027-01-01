// Helpers the tools share.
import { useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { Download, Upload } from "lucide-react";
import { facts } from "../lib/status";
import { toCsv, fromCsv, type Kind } from "../lib/csv";
import { replaceProject, toast, useProject } from "../store/store";
import { Button, download } from "../components/ui";
import { plural } from "../lib/format";

/** The open project and the numbers worked out from it, recalculated only when it changes. */
export function useFacts() {
  const p = useProject();
  return { p, f: useMemo(() => facts(p), [p]) };
}

/** Download one list as CSV for Excel, and bring it back. */
export function Spreadsheet({ kind }: { kind: Kind }) {
  const p = useProject(), file = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button icon={<Download className="size-4" />} onClick={() => download(toCsv(p, kind), `${kind}.csv`, "text/csv")}>Download CSV</Button>
      <Button icon={<Upload className="size-4" />} onClick={() => file.current?.click()}>Import CSV</Button>
      <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = "";
        if (!f) return;
        try {
          const r = fromCsv(p, kind, await f.text());
          replaceProject({ ...r.project, id: p.id }, `Added ${r.added}, updated ${r.updated}.${r.skipped ? ` ${plural(r.skipped, "cell")} couldn't be read and ${r.skipped === 1 ? "was" : "were"} left out.` : ""}`);
        } catch (problem) { toast((problem as Error).message); }
      }} />
    </>
  );
}

export const ToolLink = ({ to, children }: { to: string; children: React.ReactNode }) => <Link to={`/tools/${to}`} className="link">{children}</Link>;

/** Chart colours that read well in light and dark mode. */
export const C = { brand: "#6366f1", violet: "#8b5cf6", green: "#10b981", amber: "#f59e0b", red: "#ef4444", grey: "#a1a1aa", sky: "#0ea5e9" };
export const axis = { stroke: "currentColor", tick: { fill: "currentColor", fontSize: 11 }, tickLine: false, axisLine: false } as const;
export const tooltipStyle = { contentStyle: { background: "var(--tt-bg, #18181b)", border: "none", borderRadius: 8, color: "#fafafa", fontSize: 12 }, labelStyle: { color: "#a1a1aa" }, itemStyle: { color: "#fafafa" } };
