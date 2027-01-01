// Calculations for sprints: burndown, velocity and when the backlog will be finished.
import { toDate, toText, workday, workdaysBetween } from "./logic";
import type { Sprint, Story } from "./types";

const total = (stories: Story[]) => stories.reduce((sum, s) => sum + s.points, 0);
const dayAfter = (date: string) => toText(new Date(+toDate(date) + 86400000));

/** Sprints in date order. */
export const inOrder = (sprints: Sprint[]) => [...sprints].sort((a, b) => a.start < b.start ? -1 : a.start > b.start ? 1 : 0);

/** The sprint running on the status date, or the nearest one after or before it. */
export function currentSprint(sprints: Sprint[], today: string): Sprint | null {
  const ordered = inOrder(sprints);
  return ordered.find((s) => s.end >= today) ?? ordered.at(-1) ?? null;
}

/** Points left at the end of each working day. `left` is null for days that haven't happened yet. */
export function burndown(stories: Story[], sprint: Sprint, today: string) {
  const mine = stories.filter((s) => s.sprint === sprint.id), committed = total(mine);
  const length = workdaysBetween(sprint.start, sprint.end);
  const days: { date: string; ideal: number; left: number | null }[] = [{ date: sprint.start, ideal: committed, left: committed }];
  for (let i = 1; i <= length; i++) {
    const date = workday(sprint.start, i - 1);
    const done = total(mine.filter((s) => s.status === "Done" && s.doneOn <= date));
    days.push({ date, ideal: committed * (length - i) / length, left: date <= today ? committed - done : null });
  }
  return { committed, done: total(mine.filter((s) => s.status === "Done")), days };
}

/** Points finished in each sprint that has ended. Work finished after the sprint doesn't count. */
export function velocity(stories: Story[], sprints: Sprint[], today: string) {
  return inOrder(sprints).filter((s) => s.end <= today).map((sprint) => ({
    sprint, points: total(stories.filter((s) => s.sprint === sprint.id && s.status === "Done" && s.doneOn <= sprint.end)),
  }));
}

/**
 * When the backlog will be finished, using the last three sprints: average, best and worst.
 * The sprint that is running now counts as the first one.
 */
export function forecast(stories: Story[], sprints: Sprint[], today: string) {
  const recent = velocity(stories, sprints, today).slice(-3);
  if (!recent.length) return null;
  const speeds = recent.map((v) => v.points);
  const average = speeds.reduce((a, b) => a + b, 0) / speeds.length;
  const running = sprints.find((s) => s.start <= today && s.end > today);
  const left = total(stories.filter((s) => s.status !== "Done"));
  const work = left + (running ? total(stories.filter((s) => s.sprint === running.id && s.status === "Done")) : 0);
  const last = recent.at(-1)!.sprint, length = Math.max(1, workdaysBetween(last.start, last.end));
  const from = running ? running.start : dayAfter(today);
  const finish = (speed: number) => {
    if (!left) return { sprints: 0, date: today };
    if (speed <= 0) return null;
    const needed = Math.ceil(work / speed - 1e-9);
    return { sprints: needed, date: workday(from, needed * length - 1) };
  };
  return { average, left, likely: finish(average), best: finish(Math.max(...speeds)), worst: finish(Math.min(...speeds)) };
}

/** The next sprint: starts straight after the last one and is just as long. */
export function nextSprint(id: string, sprints: Sprint[], today: string): Sprint {
  const last = inOrder(sprints).at(-1);
  const start = workday(last ? dayAfter(last.end) : today, 0);
  const length = last ? Math.max(1, workdaysBetween(last.start, last.end)) : 10;
  return { id, name: `Sprint ${sprints.length + 1}`, goal: "", start, end: workday(start, length - 1) };
}

/** Progress of a plan task, from the stories linked to it. Null if it has none. */
export function storyProgress(stories: Story[], taskId: string) {
  const mine = stories.filter((s) => s.task === taskId), points = total(mine);
  return points ? Math.round(100 * total(mine.filter((s) => s.status === "Done")) / points) : null;
}

/** Stories finished each week, for the cumulative flow chart. */
export function flow(stories: Story[], sprints: Sprint[], today: string) {
  const first = inOrder(sprints)[0]?.start;
  if (!first) return [];
  const out: { date: string; done: number; open: number }[] = [];
  for (let d = first; d <= today; d = workday(d, 5)) {
    const done = total(stories.filter((s) => s.status === "Done" && s.doneOn && s.doneOn <= d));
    out.push({ date: d, done, open: total(stories) - done });
  }
  return out;
}
