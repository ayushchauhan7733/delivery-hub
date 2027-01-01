// The frame around every page: menu, top bar, search and messages.
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Home, LayoutDashboard, Sparkles, Search, Moon, Sun, Undo2, Menu, X, FileDown, GraduationCap, Info, BookOpen } from "lucide-react";
import { CATEGORIES, toolsIn, toolPath } from "../tools/registry";
import { useToasts, useCanUndo, undo, usePrefs, setTheme } from "../store/store";
import { ProjectMenu } from "./ProjectMenu";
import { CommandPalette } from "./CommandPalette";
import { cx, Github } from "./ui";

const link = ({ isActive }: { isActive: boolean }) => cx(
  "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition",
  isActive ? "bg-brand-50 font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100");

function Nav({ onPick }: { onPick: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-5 p-3 text-sm" onClick={(e) => (e.target as HTMLElement).closest("a") && onPick()}>
      <div className="flex flex-col gap-0.5">
        <NavLink to="/" end className={link}><Home className="size-4" />Home</NavLink>
        <NavLink to="/command-center" className={link}><LayoutDashboard className="size-4" />Command Center</NavLink>
        <NavLink to="/copilot" className={link}><Sparkles className="size-4" />PM Copilot</NavLink>
      </div>
      {CATEGORIES.map((c) => (
        <div key={c.id}>
          <NavLink to={`/category/${c.id}`} className="mb-1 block px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-300">{c.name}</NavLink>
          <div className="flex flex-col gap-0.5">
            {toolsIn(c.id).map((t) => <NavLink key={t.id} to={toolPath(t.id)} className={link}><t.icon className="size-4 shrink-0" /><span className="truncate">{t.name}</span></NavLink>)}
          </div>
        </div>
      ))}
      <div>
        <div className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">Resources</div>
        <div className="flex flex-col gap-0.5">
          <NavLink to="/templates" className={link}><FileDown className="size-4" />Templates</NavLink>
          <NavLink to="/learn" className={link}><GraduationCap className="size-4" />Learning Hub</NavLink>
          <NavLink to="/tools/glossary" className={link}><BookOpen className="size-4" />Glossary</NavLink>
          <NavLink to="/about" className={link}><Info className="size-4" />About</NavLink>
        </div>
      </div>
    </nav>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false), [search, setSearch] = useState(false);
  const toasts = useToasts(), canUndo = useCanUndo(), prefs = usePrefs(), { pathname } = useLocation();
  const dark = prefs.theme ? prefs.theme === "dark" : document.documentElement.classList.contains("dark");

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea, select, [contenteditable]");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); }
      else if (e.key === "/" && !typing) { e.preventDefault(); setSearch(true); }
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing && canUndo) { e.preventDefault(); undo(); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [canUndo]);
  useEffect(() => { setDrawer(false); }, [pathname]);

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:shadow">Skip to content</a>
      <header className="noprint sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-zinc-200 bg-white/80 px-3 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/80 lg:px-4">
        <button className="grid size-9 place-items-center rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}><Menu className="size-5" /></button>
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-sm"><LayoutDashboard className="size-4" /></span>
          <span className="hidden sm:inline">Delivery Hub</span>
        </Link>
        <div className="ml-2 min-w-0"><ProjectMenu /></div>
        <button onClick={() => setSearch(true)} className="ml-auto flex h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-500 transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 md:w-64">
          <Search className="size-4 shrink-0" /><span className="hidden truncate whitespace-nowrap md:inline">Search tools and terms</span><span className="kbd ml-auto hidden whitespace-nowrap md:inline">Ctrl K</span>
        </button>
        <button disabled={!canUndo} onClick={undo} title="Undo the last change (Ctrl Z)" aria-label="Undo" className="grid size-9 place-items-center rounded-md text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800"><Undo2 className="size-4" /></button>
        <button onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Use light mode" : "Use dark mode"} title={dark ? "Light mode" : "Dark mode"} className="grid size-9 place-items-center rounded-md text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800">{dark ? <Sun className="size-4" /> : <Moon className="size-4" />}</button>
        <a href="https://github.com/ayushchauhan7733/delivery-hub" aria-label="Code on GitHub" title="Code on GitHub" className="hidden size-9 place-items-center rounded-md text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 sm:grid"><Github className="size-4" /></a>
      </header>

      <aside className="noprint fixed bottom-0 left-0 top-14 hidden w-64 overflow-y-auto border-r border-zinc-200 dark:border-zinc-800 lg:block"><Nav onPick={() => {}} /></aside>
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-zinc-950/50" onClick={() => setDrawer(false)} />
          <aside className="absolute bottom-0 left-0 top-0 w-72 overflow-y-auto bg-white shadow-xl dark:bg-zinc-950">
            <div className="flex h-14 items-center justify-between border-b border-zinc-200 px-3 dark:border-zinc-800"><span className="font-semibold">Menu</span>
              <button className="grid size-9 place-items-center rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close menu" onClick={() => setDrawer(false)}><X className="size-5" /></button></div>
            <Nav onPick={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <main id="main" className="px-4 pb-24 pt-6 lg:ml-64 lg:px-8">{children}</main>
      <CommandPalette open={search} onClose={() => setSearch(false)} />
      <div role="status" aria-live="polite" className="noprint fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
        {toasts.map((t) => <div key={t.id} className="animate-rise rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">{t.words}</div>)}
      </div>
    </div>
  );
}
