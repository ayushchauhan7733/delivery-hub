import test from "node:test";
import assert from "node:assert/strict";
import * as L from "../logic.js";
import { sample } from "../sample.js";

const task = (id, days, after = [], more = {}) => ({ ...L.newTask(id), id, name: id, days, best: days, worst: days, after, ...more });
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not close to ${b}`);

test("working days skip weekends", () => {
  assert.equal(L.workday("2026-08-07", 1), "2026-08-10"); // Friday to Monday
  assert.equal(L.workday("2026-08-08", 0), "2026-08-10"); // a Saturday start moves to Monday
  assert.equal(L.workdaysBetween("2026-08-03", "2026-08-10"), 6);
  assert.equal(L.workdaysBetween("2026-08-10", "2026-08-03"), 0);
});

test("RICE score and the capacity line", () => {
  const idea = (name, reach, effort, stage = "Idea") => ({ name, reach, impact: 1, confidence: 50, effort, stage });
  assert.equal(L.rice(idea("a", 100, 5)), 10);
  assert.equal(L.rice(idea("a", 100, 0)), 0);
  const rows = L.rankIdeas([idea("small", 50, 1), idea("big", 1000, 8), idea("top", 900, 3), idea("no", 9000, 1, "Rejected")], 5);
  assert.deepEqual(rows.map((r) => [r.idea.name, r.fits]), [["no", false], ["top", true], ["big", false], ["small", true]]);
});

test("critical path and slack", () => {
  const { plan, length } = L.schedule([task("D", 1, ["B", "C"]), task("A", 3), task("B", 5, ["A"]), task("C", 2, ["A"])]);
  assert.equal(length, 9);
  assert.equal(plan.C.slack, 3);
  assert.deepEqual(Object.keys(plan).filter((k) => plan[k].critical).sort(), ["A", "B", "D"]);
});

test("unfinished work can't be scheduled in the past", () => {
  const tasks = [task("A", 5, [], { progress: 100 }), task("B", 4, ["A"]), task("C", 2, ["B"])];
  const { plan, length } = L.schedule(tasks, 8);
  assert.deepEqual([plan.A.finish, plan.B.start, plan.B.finish, length], [5, 8, 12, 14]);
  assert.equal(plan.A.critical, false); // finished, so it can't delay anything now
  assert.equal(L.schedule([task("A", 10, [], { progress: 50 })], 8).length, 13);
});

test("circular plans are refused, and deleted dependencies are ignored", () => {
  assert.throws(() => L.schedule([task("A", 1, ["B"]), task("B", 1, ["A"])]), /circle/);
  assert.equal(L.schedule([task("A", 2, ["gone"])]).length, 2);
  assert.equal(L.schedule([]).length, 0);
});

test("simulation matches the triangular average and is repeatable", () => {
  const runs = L.simulate([task("A", 5, [], { best: 2, worst: 11 })], 0, 20000);
  near(runs.reduce((a, b) => a + b) / runs.length, 6, 0.05); // (2 + 5 + 11) / 3
  assert.ok(runs[0] >= 2 && runs.at(-1) <= 11);
  assert.deepEqual(L.simulate(sample().tasks, 0, 50), L.simulate(sample().tasks, 0, 50));
});

test("finished tasks no longer vary", () => {
  assert.deepEqual(new Set(L.simulate([task("A", 5, [], { best: 1, worst: 20, progress: 100 })], 0, 20)), new Set([5]));
});

test("overload names helpers with the same role only", () => {
  const people = [["a", "x"], ["b", "x"], ["c", "y"]].map(([id, role]) => ({ id, name: id, role, available: 100, rate: 0 }));
  const tasks = [task("1", 5, [], { owner: "a" }), task("2", 5, [], { owner: "a", share: 40 }), task("3", 5, [], { owner: "b", share: 80 })];
  const { overloads } = L.workload(people, tasks, L.schedule(tasks).plan);
  assert.equal(overloads.length, 1);
  near(overloads[0].over, 2);
  assert.deepEqual(overloads[0].helpers.map((h) => h.name), ["b"]);
  near(overloads[0].helpers[0].room, 1);
});

test("earned value by hand", () => {
  const people = [{ id: "a", name: "a", role: "", available: 100, rate: 100 }];
  // Ten days at 100 a day. After five days it is 40% done and 500 is spent.
  const project = { start: "2026-08-03", statusDate: "2026-08-07", people, tasks: [task("A", 10, [], { owner: "a", progress: 40, spent: 500 })], risks: [], limit: 1e9 };
  project.baseline = L.makeBaseline(project);
  const ev = L.earnedValue(project);
  assert.equal(ev.budget, 1000);
  assert.equal(ev.planned, 500);
  near(ev.spi, 0.8); near(ev.cpi, 0.8); near(ev.forecast, 1250);
  // Six days of work are left on day five, so a ten-day task ends on day eleven
  assert.equal(ev.slip, 1);
  project.tasks[0].days = 20;
  assert.equal(L.earnedValue(project).slip, 7);
  assert.equal(L.earnedValue(project).budget, 1000); // the agreed budget doesn't move
});

test("a project that hasn't started has no indexes and is green", () => {
  const project = L.clean({ tasks: [task("A", 5)], start: "2026-08-10", statusDate: "2026-08-03" });
  const h = L.health(project);
  assert.equal(h.ev.spi, null);
  assert.equal(h.Schedule, "Green");
});

test("opening a file fills gaps and refuses bad ones", () => {
  const p = L.clean({ tasks: [{ name: "Only a name", progress: 900, days: "x" }], risks: [{ probability: 99 }] });
  assert.equal(p.tasks[0].progress, 100);
  assert.equal(p.tasks[0].days, 1);
  assert.equal(p.risks[0].probability, 5);
  assert.throws(() => L.clean({ hello: 1 }), /isn't a Delivery Hub project/);
  assert.throws(() => L.clean({ tasks: [{ id: "a" }, { id: "a" }] }), /same id/);
  assert.deepEqual(L.clean(JSON.parse(JSON.stringify(sample()))), sample());
});
