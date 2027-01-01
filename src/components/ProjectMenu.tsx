// Switch between projects, and add, copy, rename, export, import or delete them.
import { useEffect, useRef, useState } from "react";
import { ChevronsUpDown, Check, Plus, Copy, Pencil, Download, Upload, Trash2, FlaskConical } from "lucide-react";
import { clean, newId, overall, health } from "../lib/logic";
import { useStore, getState, openProject, addProject, removeProject, update, samples, toast } from "../store/store";
import { Modal, Button, download, cx } from "./ui";
import type { Project } from "../lib/types";

const dot = { Red: "bg-red-500", Amber: "bg-amber-500", Green: "bg-emerald-500" };

export function ProjectMenu() {
  const projects = useStore((s) => s.order.map((id) => s.projects[id])), active = useStore((s) => s.active);
  const [open, setOpen] = useState(false), [renaming, setRenaming] = useState(false), [name, setName] = useState("");
  const box = useRef<HTMLDivElement>(null), file = useRef<HTMLInputElement>(null);
  const current = projects.find((p) => p.id === active)!;
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("mousedown", close); addEventListener("keydown", esc);
    return () => { removeEventListener("mousedown", close); removeEventListener("keydown", esc); };
  }, [open]);
  const act = (f: () => void) => () => { f(); setOpen(false); };
  const light = (p: Project) => { try { return overall(health(p)); } catch { return "Amber" as const; } };
  const item = "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800";

  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}
        className="flex h-9 max-w-[52vw] items-center gap-2 rounded-lg px-2 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 sm:max-w-72">
        <span className={cx("size-2 shrink-0 rounded-full", dot[light(current)])} />
        <span className="truncate">{current.name}</span><ChevronsUpDown className="size-3.5 shrink-0 text-zinc-400" />
      </button>
      {open && (
        <div role="menu" className="absolute left-0 top-11 z-50 w-72 animate-rise rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
          <div className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Your projects</div>
          {projects.map((p) => (
            <button key={p.id} role="menuitem" className={item} onClick={act(() => openProject(p.id))}>
              <span className={cx("size-2 shrink-0 rounded-full", dot[light(p)])} /><span className="flex-1 truncate">{p.name}</span>
              {p.id === active && <Check className="size-4 text-brand-600" />}
            </button>
          ))}
          <div className="my-1.5 border-t border-zinc-100 dark:border-zinc-800" />
          <button role="menuitem" className={item} onClick={act(() => { addProject(clean({ id: newId(), name: "New project", tasks: [] })); toast("Started an empty project"); })}><Plus className="size-4" />New empty project</button>
          <button role="menuitem" className={item} onClick={act(() => { addProject(samples.edt()); toast("Added the sample programme"); })}><FlaskConical className="size-4" />Add sample: Digital Transformation</button>
          <button role="menuitem" className={item} onClick={act(() => { addProject(samples.inspection()); toast("Added the sample app project"); })}><FlaskConical className="size-4" />Add sample: Site inspection app</button>
          <button role="menuitem" className={item} onClick={act(() => { addProject({ ...structuredClone(current), id: newId(), name: current.name + " (copy)" }); toast("Copied"); })}><Copy className="size-4" />Make a copy</button>
          <button role="menuitem" className={item} onClick={act(() => { setName(current.name); setRenaming(true); })}><Pencil className="size-4" />Rename</button>
          <div className="my-1.5 border-t border-zinc-100 dark:border-zinc-800" />
          <button role="menuitem" className={item} onClick={act(() => download(JSON.stringify(current, null, 2), (current.name.replace(/[^\w -]/g, "") || "project") + ".json", "application/json"))}><Download className="size-4" />Export to a file</button>
          <button role="menuitem" className={item} onClick={() => file.current?.click()}><Upload className="size-4" />Open a file</button>
          <button role="menuitem" className={cx(item, "text-red-600 dark:text-red-400")} onClick={act(() => {
            if (confirm(`Delete "${current.name}" from this browser? Export it first if you want to keep it.`)) { removeProject(current.id); toast("Deleted"); }
          })}><Trash2 className="size-4" />Delete this project</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={async (e) => {
            const f = e.target.files?.[0]; e.target.value = ""; setOpen(false);
            if (!f) return;
            try { const p = clean(JSON.parse(await f.text())); if (getState().projects[p.id]) p.id = newId(); addProject(p); toast("Opened " + p.name); }
            catch (problem) { toast(problem instanceof SyntaxError ? "That file can't be read" : (problem as Error).message); }
          }} />
        </div>
      )}
      <Modal open={renaming} onClose={() => setRenaming(false)} title="Rename project">
        <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) update((d) => { d.projects[d.active].name = name.trim().slice(0, 120); }); setRenaming(false); }}>
          <input autoFocus className="input" value={name} onChange={(e) => setName(e.target.value)} aria-label="Project name" />
          <div className="mt-4 flex justify-end gap-2"><Button onClick={() => setRenaming(false)}>Cancel</Button><Button variant="primary" type="submit">Save</Button></div>
        </form>
      </Modal>
    </div>
  );
}
