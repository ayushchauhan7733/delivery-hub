// An invented project, so the app has something to show when it first opens.
import { clean, makeBaseline } from "../lib/logic";
import type { Project } from "../lib/types";

export function sample(): Project {
  const project = clean({
    id: "sample-inspection", name: "Site inspection app", start: "2026-08-03", statusDate: "2026-10-16", deadline: "2026-12-18",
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
      { id: "t1", name: "Interview site teams", phase: "Discover", owner: "p1", share: 100, best: 8, days: 10, worst: 15, after: [] },
      { id: "t2", name: "Design screens", phase: "Discover", owner: "p4", share: 60, best: 12, days: 15, worst: 25, after: ["t1"] },
      { id: "t3", name: "Offline storage", phase: "Build", owner: "p2", share: 100, best: 18, days: 25, worst: 45, after: ["t1"] },
      { id: "t4", name: "Photo upload", phase: "Build", owner: "p3", share: 100, best: 10, days: 15, worst: 24, after: ["t2"] },
      { id: "t5", name: "Automatic report", phase: "Build", owner: "p3", share: 50, best: 12, days: 15, worst: 25, after: ["t4"] },
      { id: "t6", name: "Connect to office system", phase: "Build", owner: "p3", share: 60, best: 8, days: 10, worst: 20, after: ["t3", "t4"], other: 250000 },
      { id: "t7", name: "Test on real sites", phase: "Launch", owner: "p5", share: 100, best: 10, days: 15, worst: 25, after: ["t5", "t6"], other: 400000 },
      { id: "t8", name: "Train users and launch", phase: "Launch", owner: "p1", share: 80, best: 6, days: 8, worst: 14, after: ["t7"], other: 150000 },
    ],
    risks: [
      { id: "r1", name: "Office system access is delayed by IT", probability: 4, impact: 4, action: "Get a test account before coding starts", owner: "p1", due: "2026-10-09", status: "Open" },
      { id: "r2", name: "Poor phone signal hides sync faults", probability: 3, impact: 4, action: "Test on two remote sites first", owner: "p5", due: "2026-10-30", status: "Open" },
      { id: "r3", name: "Site teams are too busy to test", probability: 2, impact: 4, action: "Book dates with site managers", owner: "p1", due: "2026-10-23", status: "Open" },
      { id: "r4", name: "Design changes after sign-off", probability: 2, impact: 3, action: "Freeze screens after review", owner: "p4", due: "2026-09-11", status: "Closed" },
    ],
    charter: {
      purpose: "Site inspectors write notes on paper and type them up later. An app would save that time and stop notes going missing.",
      success: "Nine in ten inspections are filed on the same day, three months after launch.",
      inScope: "Offline notes, photos, automatic report, link to the office system",
      outScope: "Voice notes, finding damage from photos",
      sponsor: "Head of Site Operations", manager: "Asha", benefit: 1900000, running: 300000, years: 3, discount: 10,
    },
    stakeholders: [
      { id: "h1", name: "Head of Site Operations", role: "Sponsor", power: "High", interest: "High", view: "Supports it", plan: "Status report every two weeks" },
      { id: "h2", name: "IT security", role: "Approves access", power: "High", interest: "Low", view: "Neutral", plan: "Share the access design early and ask for one named contact" },
      { id: "h3", name: "Site inspectors", role: "Users", power: "Low", interest: "High", view: "Supports it", plan: "Demo at the end of each sprint" },
      { id: "h4", name: "Finance", role: "Pays the invoices", power: "Low", interest: "Low", view: "Neutral", plan: "Monthly cost summary" },
    ],
    raci: {
      t1: { p1: "R+A", p4: "C", p2: "I" }, t2: { p1: "A", p2: "C", p3: "C" }, t3: { p1: "A", p3: "C", p5: "I" }, t4: { p1: "A", p4: "C" },
      t5: { p1: "A" }, t6: { p1: "A", p2: "C" }, t7: { p1: "A", p2: "C", p3: "C" }, t8: { p1: "R+A", p5: "C" },
    },
    sprints: [
      { id: "n1", name: "Sprint 1", goal: "Notes can be saved without a signal", start: "2026-08-31", end: "2026-09-11" },
      { id: "n2", name: "Sprint 2", goal: "Notes sync when the signal returns", start: "2026-09-14", end: "2026-09-25" },
      { id: "n3", name: "Sprint 3", goal: "Photos can be added to notes", start: "2026-09-28", end: "2026-10-09" },
      { id: "n4", name: "Sprint 4", goal: "First automatic report", start: "2026-10-12", end: "2026-10-23" },
    ],
    stories: [
      ["Save a note on the phone", 5, "n1", "t3", "2026-09-04"], ["List my saved notes", 3, "n1", "t3", "2026-09-08"], ["Edit and delete a note", 3, "n1", "t3", "2026-09-11"],
      ["Sync notes when back online", 8, "n2", "t3", "2026-09-22"], ["Show what hasn't synced yet", 3, "n2", "t3", "2026-09-24"], ["Warn when two people edit one note", 5, "n2", "t3", "2026-09-25"],
      ["Take a photo in the app", 5, "n3", "t4", "2026-10-01"], ["Attach a photo to a note", 3, "n3", "t4", "2026-10-05"], ["Shrink photos before upload", 5, "n3", "t4", "2026-10-08"],
      ["Choose a report template", 3, "n4", "t5", "2026-10-14"], ["Fill the report from notes", 5, "n4", "t5", "2026-10-16"], ["Recover notes after a crash", 3, "n4", "t3", "", "Doing"],
      ["Add photos to the report", 5, "n4", "t5"], ["Send the report by email", 3, "n4", "t5"],
      ["Sign in with a work account", 5, "", "t6"], ["Send inspections to the office system", 8, "", "t6"], ["Retry when the office system is down", 3, "", "t6"],
      ["Fix faults found on site", 8, "", "t7"], ["Short help screens", 2, "", "t8"],
    ].map(([name, points, sprint, task, doneOn = "", status = doneOn ? "Done" : "To do"]: (string | number)[], i: number) => ({ id: `s${i + 1}`, name, points, sprint, task, doneOn, status })),
    issues: [
      { id: "q1", name: "Older phones run out of storage", severity: "Medium", action: "Delete photos from the phone after upload", owner: "p2", due: "2026-10-21", status: "Open" },
      { id: "q2", name: "Test phones arrived late", severity: "Low", action: "Borrow two phones from the site team", owner: "p5", due: "2026-09-18", status: "Closed" },
    ],
    assumptions: [
      { id: "a1", name: "Every inspector has a work phone", action: "Ask site managers for a list", owner: "p1", due: "2026-08-14", status: "True" },
      { id: "a2", name: "The office system can take 500 reports a day", action: "Run a load test", owner: "p3", due: "2026-10-28", status: "Not checked" },
    ],
    dependencies: [
      { id: "d1", name: "Test account for the office system", from: "IT security", action: "Ask again, and copy in the sponsor", owner: "p1", due: "2026-10-09", status: "Waiting" },
      { id: "d2", name: "Brand colours and logo", from: "Marketing", action: "", owner: "p4", due: "2026-08-21", status: "Received" },
    ],
    changes: [
      { id: "c1", name: "Add a second language", reason: "A third of inspectors prefer Hindi", task: "t5", days: 4, cost: 60000, status: "Waiting" },
      { id: "c2", name: "Support tablets too", reason: "Asked for by one site", task: "t2", days: 10, cost: 120000, status: "Rejected", decided: "2026-09-02" },
    ],
    lessons: [
      { id: "l1", name: "Visiting a site showed needs that the interviews missed", kind: "Keep doing", action: "Plan one site visit before design starts" },
      { id: "l2", name: "We asked for IT access too late", kind: "Do differently", action: "Ask for access in the first week" },
    ],
  });
  project.baseline = makeBaseline(project);
  // What has happened since the plan was agreed
  const change = (id: string, values: object) => Object.assign(project.tasks.find((t) => t.id === id)!, values);
  change("t1", { progress: 100, spent: 185000 });
  change("t2", { progress: 100, spent: 130000 });
  change("t3", { progress: 90, days: 34, spent: 430000 });
  change("t4", { progress: 100, days: 18, spent: 265000 });
  change("t5", { progress: 30, spent: 40000 });
  return project;
}
