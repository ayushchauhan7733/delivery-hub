// Career tools: STAR answers, a knowledge quiz and the glossary.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Circle, Copy, Search, XCircle } from "lucide-react";
import { GLOSSARY } from "../content/glossary";
import { QUIZ } from "../content/quiz";
import { toolById } from "./registry";
import { newId } from "../lib/logic";
import { update, usePrefs, toast, type Star as StarT } from "../store/store";
import { Area, Badge, Button, Card, Empty, Field, Note, Row, Section, Select, Stat, Stats, cx } from "../components/ui";

const QUESTIONS = [
  "Tell me about a project that was running late. What did you do?",
  "Describe a time you had to deliver bad news to a sponsor.",
  "Tell me about a conflict in your team and how you handled it.",
  "Give an example of a risk you spotted early.",
  "Tell me about a time you had to say no to a stakeholder.",
  "Describe a project where the scope kept changing.",
  "Tell me about a time you improved a process.",
  "Describe how you led a team through a difficult change.",
];

/** Simple checks that catch the usual weak spots in an interview answer. */
export function starChecks(s: Pick<StarT, "situation" | "task" | "action" | "result">) {
  const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
  const total = words(s.situation) + words(s.task) + words(s.action) + words(s.result);
  return [
    { ok: words(s.situation) > 0 && words(s.situation) <= 60, words: "The situation is short (under 60 words)" },
    { ok: words(s.task) > 0, words: "Your own task or goal is clear" },
    { ok: words(s.action) >= Math.max(20, words(s.situation)), words: "The action is the longest part" },
    { ok: /\bI\b/.test(s.action) && (s.action.match(/\bwe\b/gi)?.length ?? 0) <= (s.action.match(/\bI\b/g)?.length ?? 0), words: "The action says what you did (\"I\", not only \"we\")" },
    { ok: /\d/.test(s.result), words: "The result has a number" },
    { ok: total >= 80 && total <= 320, words: "About one to two minutes when spoken (80 to 320 words)" },
  ];
}

export function Star() {
  const prefs = usePrefs(), stars = prefs.stars;
  const [id, setId] = useState<string | null>(stars[0]?.id ?? null), s = stars.find((x) => x.id === id);
  const set = (key: keyof StarT) => (v: string) => update((d) => { const x = d.prefs.stars.find((y) => y.id === id); if (x) x[key] = v; });
  const add = () => { const nid = newId(); update((d) => { d.prefs.stars.unshift({ id: nid, question: QUESTIONS[d.prefs.stars.length % QUESTIONS.length], situation: "", task: "", action: "", result: "" }); }); setId(nid); };
  if (!s) return <><Empty>Build your first answer. Each one is saved in this browser only.</Empty><Row><Button variant="primary" onClick={add}>Start an answer</Button></Row></>;
  const checks = starChecks(s), full = [s.situation, s.task, s.action, s.result].filter((x) => x.trim()).join(" ");
  const part = (label: string, key: "situation" | "task" | "action" | "result", hint: string) => <Field label={label} wide><Area label={label} rows={key === "action" ? 6 : 3} value={s[key]} onChange={set(key)} placeholder={hint} /></Field>;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Row className="mt-0">
          <Select label="Your answers" value={s.id} options={stars.map((x, i) => [x.id, `${i + 1}. ${x.question.slice(0, 60)}`] as [string, string])} onChange={setId} />
          <Button onClick={add}>New answer</Button>
          <Button variant="danger" onClick={() => { if (confirm("Delete this answer?")) { update((d) => { d.prefs.stars = d.prefs.stars.filter((x) => x.id !== s.id); }); setId(stars.find((x) => x.id !== s.id)?.id ?? null); } }}>Delete</Button>
        </Row>
        <Field label="Question"><Select label="Question" className="w-full" value={s.question} options={[...new Set([s.question, ...QUESTIONS])]} onChange={set("question")} /></Field>
        {part("Situation: where and when", "situation", "One or two sentences of background")}
        {part("Task: what you had to achieve", "task", "Your goal or responsibility")}
        {part("Action: what you did", "action", "The steps you took, in the first person")}
        {part("Result: what changed", "result", "The outcome, with a number if you can")}
      </div>
      <div className="space-y-4">
        <Card><h3 className="mb-2 text-sm font-semibold">Checks</h3>
          <ul className="space-y-1.5 text-sm">{checks.map((c) => <li key={c.words} className="flex items-start gap-2">{c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" /> : <Circle className="mt-0.5 size-4 shrink-0 text-zinc-300" />}{c.words}</li>)}</ul>
          <div className="mt-3 text-xs text-zinc-500">{checks.filter((c) => c.ok).length} of {checks.length} passed</div></Card>
        <Card><h3 className="mb-2 text-sm font-semibold">Full answer</h3><p className="whitespace-pre-line text-sm text-zinc-600 dark:text-zinc-300">{full || "Start writing to see it here."}</p>
          <Button size="sm" className="mt-3" icon={<Copy className="size-3.5" />} disabled={!full} onClick={() => navigator.clipboard.writeText(`${s.question}\n\n${full}`).then(() => toast("Copied"))}>Copy</Button></Card>
      </div>
    </div>
  );
}

export function Quiz() {
  const prefs = usePrefs(), [picks, setPicks] = useState<Record<number, number>>({}), [done, setDone] = useState(false);
  const score = QUIZ.filter((q, i) => picks[i] === q.answer).length, answered = Object.keys(picks).length;
  const finish = () => { setDone(true); if (prefs.quizBest === null || score > prefs.quizBest) update((d) => { d.prefs.quizBest = score; }); scrollTo({ top: 0, behavior: "smooth" }); };
  return (
    <>
      <Stats>
        <Stat label="Answered" value={`${answered} of ${QUIZ.length}`} />
        <Stat label={done ? "Your score" : "Score so far"} value={done ? `${score} of ${QUIZ.length}` : "Hidden until you finish"} tone={done && score < 12 ? "Amber" : undefined} />
        <Stat label="Best in this browser" value={prefs.quizBest === null ? "None yet" : `${prefs.quizBest} of ${QUIZ.length}`} />
        <Stat label="Pass mark" value="15 of 20" note="A rough guide, not an official exam" />
      </Stats>
      <div className="mt-6 space-y-4">
        {QUIZ.map((q, i) => {
          const pick = picks[i], right = pick === q.answer;
          return <Card key={i}>
            <div className="mb-3 font-medium">{i + 1}. {q.q}</div>
            <div className="grid gap-2 sm:grid-cols-2">{q.choices.map((c, j) => <button key={j} disabled={done} onClick={() => setPicks({ ...picks, [i]: j })}
              className={cx("flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition",
                done && j === q.answer ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10" : done && pick === j ? "border-red-400 bg-red-50 dark:bg-red-500/10" : pick === j ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10" : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700")}>
              {done && j === q.answer ? <CheckCircle2 className="size-4 shrink-0 text-emerald-500" /> : done && pick === j ? <XCircle className="size-4 shrink-0 text-red-500" /> : <Circle className={cx("size-4 shrink-0", pick === j ? "text-brand-500" : "text-zinc-300")} />}{c}</button>)}</div>
            {done && <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">{right ? <Badge level="Green">Right</Badge> : <Badge level="Red">{pick === undefined ? "Not answered" : "Not quite"}</Badge>} {q.why} <Link to={`/tools/${q.tool}`} className="link">See it in {toolById(q.tool)?.name}</Link></p>}
          </Card>;
        })}
      </div>
      <Row>{done ? <Button variant="primary" onClick={() => { setPicks({}); setDone(false); scrollTo({ top: 0 }); }}>Try again</Button> : <Button variant="primary" disabled={answered < QUIZ.length} onClick={finish}>{answered < QUIZ.length ? `Answer all ${QUIZ.length} to see your score` : "See my score"}</Button>}</Row>
    </>
  );
}

export function Glossary() {
  const [q, setQ] = useState("");
  const list = useMemo(() => GLOSSARY.filter((g) => (g.term + g.meaning).toLowerCase().includes(q.toLowerCase())), [q]);
  const letters = [...new Set(list.map((g) => g.term[0].toUpperCase()))];
  return (
    <>
      <div className="relative max-w-md"><Search className="absolute left-3 top-2.5 size-4 text-zinc-400" /><input className="input h-10 pl-9" placeholder={`Search ${GLOSSARY.length} terms`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the glossary" /></div>
      {letters.map((l) => <Section key={l} title={l}>
        <dl className="grid gap-3 md:grid-cols-2">{list.filter((g) => g.term[0].toUpperCase() === l).map((g) => <Card key={g.term}>
          <dt className="font-semibold">{g.term}</dt><dd className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{g.meaning}</dd>
          {g.tool && <Link to={`/tools/${g.tool}`} className="link mt-2 inline-block text-xs">Used in {toolById(g.tool)?.name}</Link>}</Card>)}</dl>
      </Section>)}
      {!list.length && <Note>No term matches "{q}".</Note>}
    </>
  );
}
