// @ts-nocheck -- ported from the plain JavaScript tests
import { test } from "vitest";
import assert from "node:assert/strict";
import * as C from "../src/lib/csv";
import { sample } from "../src/samples/inspection";

test("every list survives a trip out and back", () => {
  for (const kind of ["tasks", "people", "risks", "issues", "stories"]) {
    const before = sample(), r = C.fromCsv(before, kind, C.toCsv(before, kind));
    assert.deepEqual(r.project, before, kind);
    assert.deepEqual([r.added, r.updated, r.skipped], [0, before[kind].length, 0]);
  }
});

test("quotes, new lines and semicolon files are read properly", () => {
  assert.deepEqual(C.parse('\uFEFFa,b\r\n"x, ""y""","1\n2"\r\n'), [["a", "b"], ['x, "y"', "1\n2"]]);
  assert.deepEqual(C.parse("a;b\n1;2"), [["a", "b"], ["1", "2"]]);
});

test("dates changed by a spreadsheet still work, day first", () => {
  assert.equal(C.readDate("09/10/2026"), "2026-10-09");
  assert.equal(C.readDate("9-1-2026"), "2026-01-09");
  assert.equal(C.readDate("31/02/2026"), null);
});

test("new rows are added, and unknown values are counted, not guessed", () => {
  const r = C.fromCsv(sample(), "risks", "Risk,Probability,Owner,Due\nNew one,4,Asha,09/10/2026\nOther,lots,Nobody here,soon");
  const [a, b] = r.project.risks.slice(-2);
  assert.deepEqual([a.probability, a.owner, a.due], [4, "p1", "2026-10-09"]);
  assert.deepEqual([r.added, r.skipped, b.owner], [2, 3, ""]);
});

test("a task can refer to one further down, but not in a circle", () => {
  const r = C.fromCsv(sample(), "tasks", "Task,Starts after\nFirst,Second\nSecond,");
  const [first, second] = r.project.tasks.slice(-2);
  assert.deepEqual(first.after, [second.id]);
  assert.throws(() => C.fromCsv(sample(), "tasks", "Task,Starts after\nFirst,Second\nSecond,First"), /circle/);
});

test("text that looks like a formula can't run in a spreadsheet", () => {
  const p = sample(); p.people[0].name = "=1+1";
  const out = C.toCsv(p, "people");
  assert.match(out, /'=1\+1/);
  assert.equal(C.fromCsv(p, "people", out).project.people[0].name, "=1+1");
});

test("a file without the main column is refused", () => assert.throws(() => C.fromCsv(sample(), "people", "x,y\n1,2"), /column called "Name"/));
