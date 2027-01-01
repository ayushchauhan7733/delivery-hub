// The header, help panel and "connected to" chips that every tool shares.
import { Suspense, useEffect, useState, type ComponentType } from "react";
import { Link } from "react-router-dom";
import { Star, BookOpen, ChevronDown, Link2 } from "lucide-react";
import type { Tool } from "../tools/registry";
import { CATEGORIES } from "../tools/registry";
import { GUIDES } from "../content/guides";
import { usePrefs, toggleFavorite, visit } from "../store/store";
import { Badge, cx } from "./ui";

export function Guide({ id }: { id: string }) {
  const g = GUIDES[id];
  if (!g) return null;
  const list = (title: string, items: string[], ordered = false) => items.length > 0 && (
    <div><h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">{title}</h4>
      {ordered ? <ol className="list-decimal space-y-1 pl-5">{items.map((s) => <li key={s}>{s}</li>)}</ol> : <ul className="list-disc space-y-1 pl-5">{items.map((s) => <li key={s}>{s}</li>)}</ul>}</div>);
  return (
    <div className="grid gap-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 md:grid-cols-2">
      <div className="space-y-3">
        <p><strong className="text-zinc-900 dark:text-zinc-100">What it is. </strong>{g.what}</p>
        <p><strong className="text-zinc-900 dark:text-zinc-100">Why it matters. </strong>{g.why}</p>
        <p><strong className="text-zinc-900 dark:text-zinc-100">When to use it. </strong>{g.when}</p>
        <p><strong className="text-zinc-900 dark:text-zinc-100">Example. </strong>{g.example}</p>
      </div>
      <div className="space-y-4">{list("Step by step", g.steps, true)}{list("Common mistakes", g.mistakes)}{list("Pro tips", g.tips)}</div>
    </div>
  );
}

export function ToolPage({ tool, Body }: { tool: Tool; Body: ComponentType }) {
  const prefs = usePrefs(), fav = prefs.favorites.includes(tool.id);
  const [help, setHelp] = useState(false);
  useEffect(() => { visit(tool.id); document.title = `${tool.name} | Delivery Hub`; setHelp(false); }, [tool.id]);
  const cat = CATEGORIES.find((c) => c.id === tool.category)!;
  return (
    <div className="mx-auto max-w-7xl animate-rise">
      <div className="noprint mb-1 text-xs text-zinc-500"><Link to={`/category/${cat.id}`} className="hover:underline">{cat.name}</Link></div>
      <div className="flex flex-wrap items-start gap-3">
        <span className="noprint grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"><tool.icon className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">{tool.name}{tool.isNew && <Badge level="Blue">New</Badge>}</h1>
          <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">{tool.question}</p>
        </div>
        <div className="noprint flex items-center gap-1">
          <button onClick={() => setHelp(!help)} aria-expanded={help} className="flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 px-3 text-sm hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900">
            <BookOpen className="size-4" />How it works<ChevronDown className={cx("size-4 transition", help && "rotate-180")} /></button>
          <button onClick={() => toggleFavorite(tool.id)} aria-pressed={fav} aria-label={fav ? "Remove from favourites" : "Add to favourites"} title="Favourite"
            className="grid size-9 place-items-center rounded-lg border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900">
            <Star className={cx("size-4", fav ? "fill-amber-400 text-amber-400" : "text-zinc-400")} /></button>
        </div>
      </div>
      {tool.uses.length > 0 && <div className="noprint mt-3 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500"><Link2 className="size-3.5" />Uses live data from
        {tool.uses.map((u) => <span key={u} className="rounded-full bg-zinc-100 px-2 py-0.5 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{u}</span>)}</div>}
      {help && <div className="noprint card mt-4 animate-rise"><Guide id={tool.id} /></div>}
      <div className="mt-6"><Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />}><Body /></Suspense></div>
    </div>
  );
}
