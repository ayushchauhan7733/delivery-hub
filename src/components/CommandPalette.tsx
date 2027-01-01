// Ctrl+K search across tools, pages, glossary terms, projects and quick actions.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ArrowRight, BookOpen, FolderOpen, Zap } from "lucide-react";
import { TOOLS, CATEGORIES, toolPath } from "../tools/registry";
import { GLOSSARY } from "../content/glossary";
import { useStore, openProject, setTheme, addProject, samples } from "../store/store";
import { cx } from "./ui";

interface Hit { key: string; title: string; sub: string; group: string; go: () => void; icon?: React.ReactNode }

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState(""), [at, setAt] = useState(0);
  const nav = useNavigate(), input = useRef<HTMLInputElement>(null), dialog = useRef<HTMLDialogElement>(null);
  const projects = useStore((s) => s.order.map((id) => s.projects[id]));
  useEffect(() => {
    const d = dialog.current; if (!d) return;
    if (open && !d.open) { d.showModal(); setQ(""); setAt(0); setTimeout(() => input.current?.focus()); }
    if (!open && d.open) d.close();
  }, [open]);

  const hits = useMemo<Hit[]>(() => {
    const go = (path: string) => () => { nav(path); onClose(); };
    const all: Hit[] = [
      ...TOOLS.map((t) => ({ key: "t" + t.id, title: t.name, sub: t.question, group: "Tools", go: go(toolPath(t.id)), icon: <t.icon className="size-4" />, words: `${t.name} ${t.keywords} ${t.question}` })),
      ...[["Home", "/"], ["Command Center", "/command-center"], ["PM Copilot", "/copilot"], ["Templates", "/templates"], ["Learning Hub", "/learn"], ["About and changelog", "/about"]]
        .map(([title, path]) => ({ key: "p" + path, title, sub: "Page", group: "Pages", go: go(path), icon: <ArrowRight className="size-4" />, words: title })),
      ...CATEGORIES.map((c) => ({ key: "c" + c.id, title: c.name, sub: c.blurb, group: "Pages", go: go(`/category/${c.id}`), icon: <ArrowRight className="size-4" />, words: c.name })),
      ...projects.map((p) => ({ key: "o" + p.id, title: p.name, sub: "Switch to this project", group: "Projects", go: () => { openProject(p.id); onClose(); }, icon: <FolderOpen className="size-4" />, words: p.name })),
      ...GLOSSARY.map((g) => ({ key: "g" + g.term, title: g.term, sub: g.meaning, group: "Glossary", go: go(g.tool ? toolPath(g.tool) : "/tools/glossary"), icon: <BookOpen className="size-4" />, words: g.term + " " + g.meaning })),
      { key: "a1", title: "Dark mode", sub: "Quick action", group: "Actions", go: () => { setTheme("dark"); onClose(); }, icon: <Zap className="size-4" />, words: "dark mode theme" },
      { key: "a2", title: "Light mode", sub: "Quick action", group: "Actions", go: () => { setTheme("light"); onClose(); }, icon: <Zap className="size-4" />, words: "light mode theme" },
      { key: "a3", title: "Add the sample programme", sub: "Enterprise Digital Transformation", group: "Actions", go: () => { addProject(samples.edt()); onClose(); }, icon: <Zap className="size-4" />, words: "sample example demo project" },
    ].map((h) => h as Hit & { words: string });
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return all.filter((h) => h.group === "Tools" || h.group === "Pages").slice(0, 12);
    return (all as (Hit & { words: string })[]).map((h) => {
      const text = h.words.toLowerCase(), title = h.title.toLowerCase();
      if (!words.every((w) => text.includes(w))) return null;
      return { h, score: (title.startsWith(words[0]) ? 0 : title.includes(words[0]) ? 1 : 2) + (h.group === "Glossary" ? 0.5 : 0) };
    }).filter(Boolean).sort((a, b) => a!.score - b!.score).slice(0, 14).map((x) => x!.h);
  }, [q, projects, nav, onClose]);

  useEffect(() => setAt(0), [q]);
  return (
    <dialog ref={dialog} onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()} aria-label="Search"
      className="mx-auto mt-[12vh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-zinc-950/50 backdrop:backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
      <div className="flex items-center gap-2 border-b border-zinc-200 px-4 dark:border-zinc-800">
        <Search className="size-4 text-zinc-400" />
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tools, terms, projects…" aria-label="Search"
          className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-400"
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setAt((a) => Math.min(a + 1, hits.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setAt((a) => Math.max(a - 1, 0)); }
            if (e.key === "Enter" && hits[at]) { e.preventDefault(); hits[at].go(); }
          }} />
        <span className="kbd">Esc</span>
      </div>
      <ul className="max-h-[55vh] overflow-y-auto p-2" role="listbox" aria-label="Results">
        {hits.length === 0 && <li className="p-6 text-center text-sm text-zinc-500">Nothing matches "{q}".</li>}
        {hits.map((h, i) => (
          <li key={h.key} role="option" aria-selected={i === at}>
            {(i === 0 || hits[i - 1].group !== h.group) && <div className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{h.group}</div>}
            <button onMouseEnter={() => setAt(i)} onClick={h.go} className={cx("flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left", i === at && "bg-brand-50 dark:bg-brand-500/10")}>
              <span className="grid size-8 shrink-0 place-items-center rounded-md border border-zinc-200 text-zinc-500 dark:border-zinc-700">{h.icon}</span>
              <span className="min-w-0"><span className="block truncate text-sm font-medium">{h.title}</span><span className="block truncate text-xs text-zinc-500">{h.sub}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
