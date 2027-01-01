import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { TEMPLATES } from "../content/templates";
import { toolById, toolPath } from "../tools/registry";
import { useProject } from "../store/store";
import { Button, Card, download } from "../components/ui";

export default function Templates() {
  const p = useProject();
  useEffect(() => { document.title = "Templates | Delivery Hub"; }, []);
  const save = (id: string, filled: boolean) => {
    const t = TEMPLATES.find((x) => x.id === id)!, ext = t.format === "CSV" ? "csv" : "md";
    download(t.make(filled ? p : null), `${t.id}${filled ? "-" + p.name.replace(/[^\w]+/g, "-").toLowerCase() : "-template"}.${ext}`, t.format === "CSV" ? "text/csv" : "text/markdown");
  };
  return (
    <div className="mx-auto max-w-5xl animate-rise">
      <h1 className="text-2xl font-semibold tracking-tight">Templates</h1>
      <p className="mt-1 text-zinc-500">Download a blank template, or one filled in from <strong>{p.name}</strong>. CSV files open in Excel; Markdown opens in any editor, Notion or GitHub.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {TEMPLATES.map((t) => (
          <Card key={t.id} className="flex flex-col">
            <div className="flex items-start gap-3">{t.format === "CSV" ? <FileSpreadsheet className="size-5 text-emerald-500" /> : <FileText className="size-5 text-brand-500" />}
              <div className="flex-1"><div className="font-semibold">{t.name}</div><div className="text-xs text-zinc-500">{t.format} · works with <Link className="link" to={toolPath(t.tool)}>{toolById(t.tool)?.name}</Link></div></div></div>
            <p className="mt-2 flex-1 text-sm text-zinc-600 dark:text-zinc-300">{t.blurb}</p>
            <div className="mt-3 flex gap-2"><Button size="sm" icon={<Download className="size-3.5" />} onClick={() => save(t.id, false)}>Blank</Button><Button size="sm" variant="primary" icon={<Download className="size-3.5" />} onClick={() => save(t.id, true)}>Filled in</Button></div>
          </Card>
        ))}
      </div>
    </div>
  );
}
