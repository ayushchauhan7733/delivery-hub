import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { CATEGORIES, toolsIn, toolPath, toolById } from "../tools/registry";
import { GUIDES } from "../content/guides";
import { Guide } from "../components/ToolPage";
import { Card, cx } from "../components/ui";

const PATH = [["charter", "Agree why the project exists and what it includes"], ["stakeholders", "Map who can help or stop you"], ["wbs", "List all the work by phase"], ["schedule", "Estimate, link tasks and find the critical path"],
  ["people", "Check nobody is overloaded"], ["raci", "Make ownership clear"], ["budget", "Price the plan and save a baseline"], ["risks", "Name what could go wrong"], ["sprints", "Deliver in short cycles"], ["changes", "Control change"], ["report", "Report status honestly"], ["close", "Close and keep the lessons"]];

export default function Learn() {
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { document.title = "Learning Hub | Delivery Hub"; }, []);
  return (
    <div className="mx-auto max-w-5xl animate-rise">
      <h1 className="text-2xl font-semibold tracking-tight">Learning Hub</h1>
      <p className="mt-1 text-zinc-500">Every idea in plain English: what it is, why it matters, when to use it, and what to avoid. Then open the tool and try it on the sample project.</p>
      <h2 className="mt-8 text-base font-semibold">Your first project in 12 steps</h2>
      <ol className="mt-3 grid gap-2 md:grid-cols-2">{PATH.map(([id, words], i) => <li key={id}><Link to={toolPath(id)} className="card flex items-center gap-3 py-3 transition hover:border-brand-300">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">{i + 1}</span><span className="text-sm"><strong>{toolById(id)?.name}.</strong> {words}</span></Link></li>)}</ol>
      {CATEGORIES.map((c) => (
        <section key={c.id} className="mt-10">
          <h2 className="text-base font-semibold">{c.name}</h2>
          <div className="mt-3 space-y-2">{toolsIn(c.id).filter((t) => GUIDES[t.id]).map((t) => (
            <Card key={t.id} className="p-0">
              <button onClick={() => setOpen(open === t.id ? null : t.id)} aria-expanded={open === t.id} className="flex w-full items-center gap-3 p-4 text-left">
                <t.icon className="size-5 text-brand-500" /><span className="flex-1"><span className="font-medium">{t.name}</span><span className="block text-sm text-zinc-500">{GUIDES[t.id].what}</span></span>
                <ChevronDown className={cx("size-4 shrink-0 transition", open === t.id && "rotate-180")} /></button>
              {open === t.id && <div className="border-t border-zinc-100 p-4 dark:border-zinc-800"><Guide id={t.id} /><Link to={toolPath(t.id)} className="link mt-4 inline-block text-sm">Open {t.name}</Link></div>}
            </Card>))}</div>
        </section>
      ))}
    </div>
  );
}
