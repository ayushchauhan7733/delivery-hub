// Small building blocks that every tool uses, so the whole app looks and behaves the same.
import { useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from "react";
import { X } from "lucide-react";
import type { Level } from "../lib/types";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export { cx };

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "default" | "ghost" | "danger"; size?: "sm" | "md"; icon?: ReactNode };
export function Button({ variant = "default", size = "md", icon, className, children, ...rest }: BtnProps) {
  return (
    <button type="button" {...rest} className={cx(
      "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40",
      size === "sm" ? "h-7 px-2.5 text-xs" : "h-9 px-3.5 text-sm",
      variant === "primary" && "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
      variant === "default" && "border border-zinc-200 bg-white text-zinc-800 shadow-xs hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800",
      variant === "ghost" && "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
      variant === "danger" && "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40",
      className)}>{icon}{children}</button>
  );
}

const LEVEL: Record<string, string> = {
  Red: "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-500/30",
  Amber: "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30",
  Green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30",
  Grey: "bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-600/30",
  Blue: "bg-brand-50 text-brand-700 ring-brand-600/20 dark:bg-brand-500/10 dark:text-brand-400 dark:ring-brand-500/30",
};
export const levelWord: Record<Level, string> = { Red: "Act now", Amber: "Watch", Green: "On track" };
export function Badge({ level = "Grey", children }: { level?: Level | "Grey" | "Blue"; children?: ReactNode }) {
  return <span className={cx("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", LEVEL[level])}>
    {(level === "Red" || level === "Amber" || level === "Green") && <span className={cx("size-1.5 rounded-full", level === "Red" ? "bg-red-500" : level === "Amber" ? "bg-amber-500" : "bg-emerald-500")} />}
    {children ?? (level in levelWord ? levelWord[level as Level] : level)}
  </span>;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("card", className)}>{children}</div>;
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: Level }) {
  return (
    <div className="card flex flex-col gap-1">
      <span className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</span>
      <span className={cx("text-xl font-semibold tracking-tight", tone === "Red" && "text-red-600 dark:text-red-400", tone === "Amber" && "text-amber-600 dark:text-amber-400")}>{value}</span>
      {note && <span className="text-xs text-zinc-500 dark:text-zinc-400">{note}</span>}
    </div>
  );
}
export const Stats = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;

export function Section({ title, aside, children, className }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("mt-8", className)}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2"><h2 className="text-base font-semibold tracking-tight">{title}</h2>{aside}</div>
      {children}
    </section>
  );
}

export const Row = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cx("mt-3 flex flex-wrap items-center gap-2", className)}>{children}</div>;
export const Note = ({ children }: { children: ReactNode }) => <p className="mt-3 max-w-3xl text-sm text-zinc-500 dark:text-zinc-400">{children}</p>;
export const Empty = ({ children }: { children: ReactNode }) => <div className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">{children}</div>;

/** A table that scrolls sideways on a phone. Headings starting with # are right-aligned numbers. */
export function Table({ heads, children, empty = "Nothing here yet.", rows }: { heads: string[]; children: ReactNode; empty?: string; rows: number }) {
  if (!rows) return <Empty>{empty}</Empty>;
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-zinc-50 text-left text-xs font-medium uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
          <tr>{heads.map((x, i) => <th key={i} className={cx("whitespace-nowrap px-3 py-2 font-medium", x.startsWith("#") && "text-right")}>{x.replace("#", "")}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">{children}</tbody>
      </table>
    </div>
  );
}
export const Td = ({ children, className, num }: { children?: ReactNode; className?: string; num?: boolean }) =>
  <td className={cx("px-3 py-1.5 align-middle", num && "whitespace-nowrap text-right tabular-nums", className)}>{children}</td>;
export const Tr = ({ children, off }: { children: ReactNode; off?: boolean }) =>
  <tr className={cx("transition hover:bg-zinc-50/70 dark:hover:bg-zinc-900/50", off && "opacity-50")}>{children}</tr>;

// ---------- Inputs that save on change ----------

interface In<T> { value: T; onChange: (v: T) => void; label: string; className?: string; disabled?: boolean }
const bare = "table-cell-input";

/** Text that saves when you leave the box or press Enter. */
export function Text({ value, onChange, label, className, placeholder, cell }: In<string> & { placeholder?: string; cell?: boolean }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return <input aria-label={label} title={label} placeholder={placeholder} className={cx("input", cell && bare, className)} value={v}
    onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && onChange(v)} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />;
}
export function Area({ value, onChange, label, className, rows = 3, placeholder }: In<string> & { rows?: number; placeholder?: string }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return <textarea aria-label={label} rows={rows} placeholder={placeholder} className={cx("input resize-y leading-relaxed", className)} value={v}
    onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && onChange(v)} />;
}
/** A number, kept between min and max. An empty or odd entry puts the old value back. */
export function Num({ value, onChange, label, className, min = 0, max = 1e12, whole, cell }: In<number> & { min?: number; max?: number; whole?: boolean; cell?: boolean }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  const commit = () => {
    if (v.trim() === "" || !Number.isFinite(+v)) { setV(String(value)); return; }
    let n = Math.min(Math.max(+v, min), max);
    if (whole) n = Math.round(n);
    setV(String(n));
    if (n !== value) onChange(n);
  };
  return <input aria-label={label} title={label} inputMode="decimal" className={cx("input w-20 text-right tabular-nums", cell && bare, className)} value={v}
    onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />;
}
export function DateIn({ value, onChange, label, className, optional, cell }: In<string> & { optional?: boolean; cell?: boolean }) {
  return <input type="date" aria-label={label} title={label} className={cx("input w-36", cell && bare, className)} value={value}
    onChange={(e) => { if (e.target.value || optional) onChange(e.target.value); }} />;
}
export function Select<T extends string | number>({ value, onChange, label, className, options, cell }: In<T> & { options: (readonly [T, string])[] | T[]; cell?: boolean }) {
  const list = (options as unknown[]).map((o) => Array.isArray(o) ? o as [T, string] : [o as T, String(o)] as [T, string]);
  return <select aria-label={label} title={label} className={cx("input w-auto pr-7", cell && bare, className)} value={String(value)}
    onChange={(e) => { const hit = list.find(([x]) => String(x) === e.target.value); if (hit) onChange(hit[0]); }}>
    {list.map(([x, words]) => <option key={String(x)} value={String(x)}>{words}</option>)}
  </select>;
}
export const Field = ({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) =>
  <label className={cx("flex flex-col gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400", wide ? "min-w-64 flex-1" : "")}>{label}{children}</label>;

export function Remove({ name, onClick }: { name: string; onClick: () => void }) {
  return <button type="button" aria-label={`Delete ${name}`} title="Delete" onClick={onClick}
    className="grid size-7 place-items-center rounded-md text-zinc-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"><X className="size-4" /></button>;
}

export function Progress({ value, tone = "brand", className }: { value: number; tone?: "brand" | "green" | "amber" | "red"; className?: string }) {
  const c = { brand: "bg-brand-500", green: "bg-emerald-500", amber: "bg-amber-500", red: "bg-red-500" }[tone];
  return <div className={cx("h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800", className)}><div className={cx("h-full rounded-full transition-all", c)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>;
}

/** A simple dialog that closes with Escape or a click outside. */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title}
      className={cx("m-auto w-[calc(100%-2rem)] rounded-2xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-zinc-950/50 backdrop:backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100", wide ? "max-w-3xl" : "max-w-lg")}>
      {open && <div className="p-5">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{title}</h2><Button variant="ghost" size="sm" onClick={onClose} aria-label="Close"><X className="size-4" /></Button></div>
        {children}
      </div>}
    </dialog>
  );
}

/** Save a file to the visitor's computer. */
export function download(words: string, name: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([words], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** The GitHub mark, drawn here because icon sets no longer include brand logos. */
export const Github = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.42c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" /></svg>
);
