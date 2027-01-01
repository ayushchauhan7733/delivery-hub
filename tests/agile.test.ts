// @ts-nocheck -- ported from the plain JavaScript tests
import { test } from "vitest";
import assert from "node:assert/strict";
import * as A from "../src/lib/agile";

const sprints = [
  { id: "n1", start: "2026-08-03", end: "2026-08-07" }, { id: "n2", start: "2026-08-10", end: "2026-08-14" }, { id: "n3", start: "2026-08-17", end: "2026-08-21" },
];
const story = (points, sprint = "", doneOn = "", task = "") => ({ points, sprint, doneOn, task, status: doneOn ? "Done" : "To do" });

test("burndown drops as stories finish, and leaves future days blank", () => {
  const b = A.burndown([story(5, "n1", "2026-08-04"), story(5, "n1")], sprints[0], "2026-08-05");
  assert.deepEqual(b.days.map((d) => d.left), [10, 10, 5, 5, null, null]);
  assert.deepEqual(b.days.map((d) => d.ideal), [10, 8, 6, 4, 2, 0]);
});

test("velocity ignores the running sprint and work finished late", () => {
  const stories = [story(5, "n1", "2026-08-07"), story(3, "n1", "2026-08-10"), story(8, "n2", "2026-08-12"), story(2, "n3", "2026-08-18")];
  assert.deepEqual(A.velocity(stories, sprints, "2026-08-18").map((v) => v.points), [5, 8]);
});

test("forecast counts the running sprint as the first one", () => {
  const stories = [story(4, "n1", "2026-08-07"), story(6, "n2", "2026-08-14"), story(2, "n3", "2026-08-18"), story(3, "n3"), story(5)];
  const f = A.forecast(stories, sprints, "2026-08-18");
  // 8 points are left and 2 are done in this sprint. 10 points at 5 a sprint is 2 sprints
  assert.equal(f.average, 5); assert.equal(f.left, 8);
  assert.deepEqual(f.likely, { sprints: 2, date: "2026-08-28" });
  assert.deepEqual(f.worst, { sprints: 3, date: "2026-09-04" });
});

test("forecast says nothing without a finished sprint, or at zero speed", () => {
  assert.equal(A.forecast([story(5)], sprints, "2026-08-04"), null);
  assert.equal(A.forecast([story(5)], sprints, "2026-08-07").likely, null);
});

test("the next sprint follows the last one and has the same length", () => {
  const next = A.nextSprint("n4", sprints, "2026-08-18");
  assert.deepEqual([next.start, next.end], ["2026-08-24", "2026-08-28"]);
  assert.equal(A.nextSprint("n1", [], "2026-08-08").start, "2026-08-10");
});

test("story progress for a plan task", () => {
  const stories = [story(3, "", "2026-08-07", "t1"), story(1, "", "", "t1")];
  assert.equal(A.storyProgress(stories, "t1"), 75);
  assert.equal(A.storyProgress(stories, "t2"), null);
});
