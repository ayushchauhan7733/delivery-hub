// All saved data: the projects, which one is open, and the visitor's preferences.
// It lives in this browser only (localStorage). Nothing is sent anywhere.
import { useRef, useSyncExternalStore } from "react";
import { produce, type Draft } from "immer";
import { clean, schedule } from "../lib/logic";
import type { Project } from "../lib/types";
import { edt } from "../samples/edt";
import { sample as inspection } from "../samples/inspection";

export interface Star { id: string; question: string; situation: string; task: string; action: string; result: string }
export interface Prefs {
  theme: "light" | "dark" | null; favorites: string[]; recent: string[]; welcomed: boolean;
  stars: Star[]; quizBest: number | null; simBest: number | null;
  copilot: { url: string; model: string; kind: "anthropic" | "openai" };
}
export interface State { projects: Record<string, Project>; order: string[]; active: string; prefs: Prefs }

const KEY = "delivery-hub-v3", OLD_KEY = "delivery-hub";
const defaultPrefs = (): Prefs => ({ theme: null, favorites: [], recent: [], welcomed: false, stars: [], quizBest: null, simBest: null,
  copilot: { url: "https://api.anthropic.com/v1/messages", model: "", kind: "anthropic" } });

function fresh(): State {
  const a = edt(), b = inspection();
  return { projects: { [a.id]: a, [b.id]: b }, order: [a.id, b.id], active: a.id, prefs: defaultPrefs() };
}

function load(): State {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) {
      const raw = JSON.parse(saved), projects: Record<string, Project> = {};
      for (const id of raw.order ?? []) { try { projects[id] = clean({ ...raw.projects[id], id }); } catch { /* skip a broken project */ } }
      const order = Object.keys(projects);
      if (order.length) return { projects, order, active: projects[raw.active] ? raw.active : order[0], prefs: { ...defaultPrefs(), ...raw.prefs, copilot: { ...defaultPrefs().copilot, ...raw.prefs?.copilot } } };
    }
    // Someone who used version 2 keeps their project, next to the new sample
    const old = localStorage.getItem(OLD_KEY);
    if (old) {
      const mine = clean(JSON.parse(old)), s = fresh();
      return { ...s, projects: { [mine.id]: mine, ...s.projects }, order: [mine.id, ...s.order], active: mine.id };
    }
  } catch { /* storage is blocked or unreadable, so start fresh */ }
  return fresh();
}

let state = load();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
function emit() {
  listeners.forEach((l) => l());
  clearTimeout(timer);
  timer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast("This browser won't save your work. Use Export in the project menu."); }
  }, 250);
}
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

export const getState = () => state;
/** Read part of the saved state. The result is kept until the state changes, so a list made here doesn't redraw forever. */
export function useStore<T>(pick: (s: State) => T): T {
  const cache = useRef<{ s: State; v: T } | null>(null);
  const get = () => { if (!cache.current || cache.current.s !== state) cache.current = { s: state, v: pick(state) }; return cache.current.v; };
  return useSyncExternalStore(subscribe, get, get);
}
export const useProject = () => useStore((s) => s.projects[s.active]);
export const usePrefs = () => useStore((s) => s.prefs);

/** Change anything in the saved state. */
export function update(recipe: (draft: Draft<State>) => void) { state = produce(state, recipe); emit(); }

// ---------- Undo, for project edits only ----------
const past: { id: string; project: Project }[] = [];
const undoListeners = new Set<() => void>();
export const useCanUndo = () => useSyncExternalStore((l) => { undoListeners.add(l); return () => undoListeners.delete(l); }, () => past.length > 0);

/**
 * Change the open project. If the change would make tasks wait for each other in a circle,
 * it is refused with a message, and nothing changes.
 */
export function edit(recipe: (p: Draft<Project>) => void, message?: string) {
  const id = state.active, before = state.projects[id];
  const next = produce(before, recipe);
  if (next === before) return;
  try { schedule(next.tasks); } catch (problem) { toast((problem as Error).message.replace("These tasks depend", "That would make tasks depend")); return; }
  past.push({ id, project: before }); if (past.length > 50) past.shift();
  undoListeners.forEach((l) => l());
  state = produce(state, (d) => { d.projects[id] = next as Draft<Project>; });
  emit();
  if (message) toast(message);
}
/** Replace the open project with a new version, for example after approving a change. */
export const replaceProject = (next: Project, message?: string) => edit(() => next as Draft<Project>, message);

export function undo() {
  const last = past.pop();
  undoListeners.forEach((l) => l());
  if (!last || !state.projects[last.id]) return;
  state = produce(state, (d) => { d.projects[last.id] = last.project as Draft<Project>; d.active = last.id; });
  emit(); toast("Undone");
}

// ---------- Projects ----------
export function addProject(p: Project, open = true) {
  let id = p.id;
  while (state.projects[id]) id = p.id + "-" + Math.random().toString(36).slice(2, 6);
  update((d) => { d.projects[id] = { ...p, id } as Draft<Project>; d.order.push(id); if (open) d.active = id; });
  return id;
}
export function removeProject(id: string) {
  update((d) => {
    delete d.projects[id]; d.order = d.order.filter((x) => x !== id);
    if (!d.order.length) { const s = edt(); d.projects[s.id] = s as Draft<Project>; d.order.push(s.id); }
    if (d.active === id) d.active = d.order[0];
  });
}
export const openProject = (id: string) => update((d) => { d.active = id; });
export const samples = { edt, inspection };

// ---------- Messages ----------
export interface Toast { id: number; words: string }
let toasts: Toast[] = [];
const toastListeners = new Set<() => void>();
export const useToasts = () => useSyncExternalStore((l) => { toastListeners.add(l); return () => toastListeners.delete(l); }, () => toasts);
export function toast(words: string) {
  const id = Date.now() + Math.random();
  toasts = [...toasts.slice(-2), { id, words }];
  toastListeners.forEach((l) => l());
  setTimeout(() => { toasts = toasts.filter((t) => t.id !== id); toastListeners.forEach((l) => l()); }, 4000);
}

/** Remember a tool as recently used, for the home page. */
export const visit = (tool: string) => { if (state.prefs.recent[0] !== tool) update((d) => { d.prefs.recent = [tool, ...d.prefs.recent.filter((x) => x !== tool)].slice(0, 8); }); };
export const toggleFavorite = (tool: string) => update((d) => { const f = d.prefs.favorites; d.prefs.favorites = f.includes(tool) ? f.filter((x) => x !== tool) : [...f, tool]; });
export function setTheme(theme: "light" | "dark") { document.documentElement.classList.toggle("dark", theme === "dark"); update((d) => { d.prefs.theme = theme; }); }
