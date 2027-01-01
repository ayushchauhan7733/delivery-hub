// The PM Copilot: a built-in analyst that needs no internet, plus an optional AI mode with the visitor's own key.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Lightbulb, ShieldAlert, FileBarChart, Wand2, Copy, Bot, KeyRound } from "lucide-react";
import { advise, explainRisks, improveStory, summaryForAI } from "../lib/copilot";
import { reportText } from "../lib/report";
import { useProject, usePrefs, update, toast } from "../store/store";
import { Badge, Button, Card, Field, Select, cx } from "../components/ui";
import { CheckCircle2, Circle } from "lucide-react";

type Tab = "advice" | "risks" | "report" | "story" | "ai";
const TABS: [Tab, string, typeof Sparkles][] = [["advice", "Corrective actions", Lightbulb], ["risks", "Explain the risks", ShieldAlert], ["report", "Draft a report", FileBarChart], ["story", "Improve a user story", Wand2], ["ai", "Ask an AI model", Bot]];
const KEY = "delivery-hub-ai-key";

function Advice() {
  const p = useProject(), list = useMemo(() => advise(p), [p]);
  if (!list.length) return <Card>Nothing needs correcting right now. The plan, budget, people and risks all look healthy.</Card>;
  return <div className="space-y-3">{list.map((a, i) => (
    <Card key={i} className="animate-rise"><div className="flex flex-wrap items-center gap-2"><Badge level={a.level}>{a.level === "Red" ? "Act now" : "Watch"}</Badge><h3 className="font-semibold">{a.title}</h3></div>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{a.why}</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{a.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <Link to={`/tools/${a.tool}`} className="link mt-2 inline-block text-xs">Open the tool</Link></Card>))}</div>;
}

function Risks() {
  const p = useProject(), list = useMemo(() => explainRisks(p), [p]);
  if (!list.length) return <Card>No open risks. That is unusual: most projects have some. <Link className="link" to="/tools/risks">Add one</Link>.</Card>;
  return <div className="space-y-3">{list.map(({ risk, level, text }) => <Card key={risk.id}><div className="flex items-center gap-2"><Badge level={level}>{risk.probability * risk.impact}</Badge><h3 className="font-semibold">{risk.name}</h3></div><p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{text}</p></Card>)}</div>;
}

function Report() {
  const p = useProject(), text = useMemo(() => reportText(p), [p]);
  return <Card><div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Plain-text status update</h3>
    <Button size="sm" icon={<Copy className="size-3.5" />} onClick={() => navigator.clipboard.writeText(text).then(() => toast("Copied"), () => toast("Your browser blocked copying"))}>Copy</Button></div>
    <pre className="whitespace-pre-wrap rounded-lg bg-zinc-50 p-4 font-sans text-sm leading-relaxed dark:bg-zinc-950">{text}</pre>
    <p className="mt-2 text-xs text-zinc-500">Ready to paste into an email or chat. For a printable version, open the <Link className="link" to="/tools/report">Status Report</Link>.</p></Card>;
}

function Story() {
  const p = useProject(), [text, setText] = useState(p.stories.find((s) => s.status !== "Done")?.name ?? ""), r = improveStory(text);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card><Field label="Your user story"><textarea className="input" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="As a sales rep, I want to search customers by city, so that I can plan visits" /></Field>
        <Field label="Or pick one from the backlog"><Select label="Pick a story" value="" options={[["", "Choose…"], ...p.stories.filter((s) => s.status !== "Done").map((s) => [s.name, s.name] as [string, string])]} onChange={(v) => v && setText(v)} /></Field>
        <ul className="mt-4 space-y-1.5 text-sm">{r.checks.map((c) => <li key={c.words} className="flex items-center gap-2">{c.ok ? <CheckCircle2 className="size-4 text-emerald-500" /> : <Circle className="size-4 text-zinc-300" />}{c.words}</li>)}</ul></Card>
      <Card><h3 className="text-sm font-semibold">Suggested wording</h3><p className="mt-1 rounded-lg bg-brand-50 p-3 text-sm dark:bg-brand-500/10">{r.rewrite}</p>
        {r.split.length > 1 && <><h3 className="mt-4 text-sm font-semibold">It asks for more than one thing. Split it:</h3><ul className="mt-1 list-disc pl-5 text-sm">{r.split.map((s) => <li key={s}>{s}</li>)}</ul></>}
        <h3 className="mt-4 text-sm font-semibold">Draft acceptance criteria</h3><pre className="mt-1 whitespace-pre-wrap rounded-lg bg-zinc-50 p-3 font-sans text-sm dark:bg-zinc-950">{r.draftCriteria}</pre>
        <p className="mt-2 text-xs text-zinc-500">These are starting points from simple rules. Edit them with the team, then add them in the story's details on the <Link className="link" to="/tools/backlog">backlog</Link>.</p></Card>
    </div>
  );
}

function Ai() {
  const p = useProject(), prefs = usePrefs(), c = prefs.copilot;
  const [key, setKey] = useState(() => sessionStorage.getItem(KEY) ?? ""), [q, setQ] = useState("What are the three most important things I should do this week, and why?");
  const [answer, setAnswer] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const setC = (k: "url" | "model" | "kind", v: string) => update((d) => { (d.prefs.copilot as Record<string, string>)[k] = v; });
  const ask = async () => {
    setBusy(true); setError(""); setAnswer("");
    const system = "You are an experienced project manager helping a colleague. Use only the project data given. Answer in plain English, in short paragraphs or a short numbered list. Say when the data doesn't show something.";
    const user = `Project data (JSON):\n${summaryForAI(p)}\n\nQuestion: ${q}`;
    try {
      const anthropic = c.kind === "anthropic";
      const res = await fetch(c.url, { method: "POST",
        headers: anthropic ? { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" } : { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify(anthropic ? { model: c.model, max_tokens: 1200, system, messages: [{ role: "user", content: user }] } : { model: c.model, messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? `The service answered ${res.status}`);
      setAnswer(anthropic ? (data.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("\n") : data.choices?.[0]?.message?.content ?? "");
    } catch (e) { setError((e as Error).message || "The request failed"); }
    setBusy(false);
  };
  const ready = key && c.model && c.url.startsWith("https://");
  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <Card className="space-y-3">
        <div className="flex items-center gap-2 font-semibold"><KeyRound className="size-4" />Your AI service</div>
        <p className="text-xs text-zinc-500">Optional. This is off until you add your own key. A summary of the open project (names, dates, numbers and risks) is sent straight from your browser to the service you choose, and nowhere else. The key is kept only until you close this tab.</p>
        <Field label="Type of service"><Select label="Type of service" value={c.kind} options={[["anthropic", "Anthropic Messages API"], ["openai", "OpenAI-compatible chat API"]]} onChange={(v) => { setC("kind", v); setC("url", v === "anthropic" ? "https://api.anthropic.com/v1/messages" : "https://api.openai.com/v1/chat/completions"); }} /></Field>
        <Field label="Address"><input className="input" value={c.url} onChange={(e) => setC("url", e.target.value.trim())} /></Field>
        <Field label="Model name"><input className="input" value={c.model} placeholder="From your provider's documentation" onChange={(e) => setC("model", e.target.value.trim())} /></Field>
        <Field label="API key"><input className="input" type="password" autoComplete="off" value={key} onChange={(e) => { setKey(e.target.value.trim()); sessionStorage.setItem(KEY, e.target.value.trim()); }} /></Field>
        {key && <Button size="sm" variant="ghost" onClick={() => { setKey(""); sessionStorage.removeItem(KEY); }}>Forget the key</Button>}
      </Card>
      <Card>
        <Field label="Your question"><textarea className="input" rows={3} value={q} onChange={(e) => setQ(e.target.value)} /></Field>
        <div className="mt-2 flex flex-wrap gap-2">{["Write a steering committee summary in five bullet points", "Which risk worries you most, and what would you do?", "Suggest how to recover the schedule without adding budget"].map((s) => <button key={s} onClick={() => setQ(s)} className="rounded-full border border-zinc-200 px-3 py-1 text-xs hover:border-brand-300 dark:border-zinc-700">{s}</button>)}</div>
        <Button className="mt-3" variant="primary" disabled={!ready || busy || !q.trim()} onClick={ask} icon={<Sparkles className="size-4" />}>{busy ? "Thinking…" : "Ask"}</Button>
        {!ready && <p className="mt-2 text-xs text-zinc-500">Add an https address, a model name and a key to ask.</p>}
        {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
        {answer && <div className="mt-4 whitespace-pre-wrap rounded-lg bg-zinc-50 p-4 text-sm leading-relaxed dark:bg-zinc-950">{answer}</div>}
        {answer && <p className="mt-2 text-xs text-zinc-500">AI answers can be wrong. Check them against the tools before acting.</p>}
      </Card>
    </div>
  );
}

export default function Copilot() {
  const [tab, setTab] = useState<Tab>("advice"), p = useProject();
  useEffect(() => { document.title = "PM Copilot | Delivery Hub"; }, []);
  return (
    <div className="mx-auto max-w-6xl animate-rise">
      <div className="flex items-start gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white"><Sparkles className="size-5" /></span>
        <div><h1 className="text-2xl font-semibold tracking-tight">PM Copilot</h1><p className="text-zinc-500">Advice on <strong>{p.name}</strong>, worked out on your device from the project's own numbers. An AI model is optional.</p></div>
      </div>
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-zinc-200 dark:border-zinc-800" role="tablist">
        {TABS.map(([id, label, Icon]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
          className={cx("flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm transition", tab === id ? "border-brand-600 font-medium text-brand-700 dark:text-brand-300" : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200")}><Icon className="size-4" />{label}</button>)}
      </div>
      <div className="mt-6">{tab === "advice" ? <Advice /> : tab === "risks" ? <Risks /> : tab === "report" ? <Report /> : tab === "story" ? <Story /> : <Ai />}</div>
    </div>
  );
}
