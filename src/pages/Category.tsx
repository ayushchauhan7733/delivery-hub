import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { CATEGORIES, toolsIn, toolPath } from "../tools/registry";
import { GUIDES } from "../content/guides";
import { Badge } from "../components/ui";
import NotFound from "./NotFound";

export default function Category() {
  const { id } = useParams(), c = CATEGORIES.find((x) => x.id === id);
  useEffect(() => { if (c) document.title = `${c.name} | Delivery Hub`; }, [c]);
  if (!c) return <NotFound />;
  return (
    <div className="mx-auto max-w-5xl animate-rise">
      <h1 className="text-2xl font-semibold tracking-tight">{c.name}</h1>
      <p className="mt-1 text-zinc-500">{c.blurb}</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {toolsIn(c.id).map((t) => (
          <Link key={t.id} to={toolPath(t.id)} className="card group transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
            <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"><t.icon className="size-5" /></span>
              <div><div className="flex items-center gap-2 font-semibold">{t.name}{t.isNew && <Badge level="Blue">New</Badge>}</div><div className="text-sm text-zinc-500">{t.question}</div></div></div>
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">{t.summary}</p>
            {GUIDES[t.id] && <p className="mt-2 text-xs text-zinc-500"><strong>When to use it:</strong> {GUIDES[t.id].when}</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}
