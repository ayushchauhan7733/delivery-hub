// An invented project, so the app has something to show when it first opens.
import { clean, makeBaseline } from "./logic.js";

export function sample() {
  const project = clean({
    name: "Site inspection app", start: "2026-08-03", statusDate: "2026-10-16", deadline: "2026-12-18",
    currency: "INR", limit: 2600000, capacity: 14,
    ideas: [
      { id: "i1", name: "Work offline on site", reach: 900, impact: 3, confidence: 80, effort: 5, stage: "Now" },
      { id: "i2", name: "Photo upload with notes", reach: 1000, impact: 2, confidence: 90, effort: 3, stage: "Now" },
      { id: "i3", name: "Automatic report", reach: 600, impact: 2, confidence: 80, effort: 4, stage: "Now" },
      { id: "i4", name: "Voice notes", reach: 500, impact: 1, confidence: 50, effort: 3, stage: "Next" },
      { id: "i5", name: "Find damage in photos", reach: 800, impact: 3, confidence: 30, effort: 12, stage: "Later" },
      { id: "i6", name: "Dark mode", reach: 400, impact: 0.25, confidence: 90, effort: 1, stage: "Later" },
    ],
    people: [
      { id: "p1", name: "Asha", role: "Product", available: 100, rate: 18000 },
      { id: "p2", name: "Dev", role: "Engineer", available: 100, rate: 16000 },
      { id: "p3", name: "Elena", role: "Engineer", available: 100, rate: 16000 },
      { id: "p4", name: "Farah", role: "Designer", available: 60, rate: 14000 },
      { id: "p5", name: "Bilal", role: "Tester", available: 100, rate: 11000 },
    ],
    tasks: [
      { id: "t1", name: "Interview site teams", owner: "p1", share: 100, best: 8, days: 10, worst: 15, after: [] },
      { id: "t2", name: "Design screens", owner: "p4", share: 60, best: 12, days: 15, worst: 25, after: ["t1"] },
      { id: "t3", name: "Offline storage", owner: "p2", share: 100, best: 18, days: 25, worst: 45, after: ["t1"] },
      { id: "t4", name: "Photo upload", owner: "p3", share: 100, best: 10, days: 15, worst: 24, after: ["t2"] },
      { id: "t5", name: "Automatic report", owner: "p3", share: 50, best: 12, days: 15, worst: 25, after: ["t4"] },
      { id: "t6", name: "Connect to office system", owner: "p3", share: 60, best: 8, days: 10, worst: 20, after: ["t3", "t4"], other: 250000 },
      { id: "t7", name: "Test on real sites", owner: "p5", share: 100, best: 10, days: 15, worst: 25, after: ["t5", "t6"], other: 400000 },
      { id: "t8", name: "Train users and launch", owner: "p1", share: 80, best: 6, days: 8, worst: 14, after: ["t7"], other: 150000 },
    ],
    risks: [
      { id: "r1", name: "Office system access is delayed by IT", probability: 4, impact: 4, action: "Get a test account before coding starts", owner: "p1", due: "2026-10-09", status: "Open" },
      { id: "r2", name: "Poor phone signal hides sync faults", probability: 3, impact: 4, action: "Test on two remote sites first", owner: "p5", due: "2026-10-30", status: "Open" },
      { id: "r3", name: "Site teams are too busy to test", probability: 2, impact: 4, action: "Book dates with site managers", owner: "p1", due: "2026-10-23", status: "Open" },
      { id: "r4", name: "Design changes after sign-off", probability: 2, impact: 3, action: "Freeze screens after review", owner: "p4", due: "2026-09-11", status: "Closed" },
    ],
  });
  project.baseline = makeBaseline(project);
  // What has happened since the plan was agreed
  const change = (id, values) => Object.assign(project.tasks.find((t) => t.id === id), values);
  change("t1", { progress: 100, spent: 185000 });
  change("t2", { progress: 100, spent: 130000 });
  change("t3", { progress: 90, days: 34, spent: 430000 });
  change("t4", { progress: 100, days: 18, spent: 265000 });
  change("t5", { progress: 30, spent: 40000 });
  return project;
}
