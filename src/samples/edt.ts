// "Enterprise Digital Transformation": an invented programme that shows every tool working on the same data.
import { clean, makeBaseline } from "../lib/logic";
import type { Project } from "../lib/types";

type StoryRow = [name: string, points: number, sprint: string, task: string, doneOn?: string, status?: string];

export function edt(): Project {
  const stories: StoryRow[] = [
    ["Map the current order-to-cash process", 5, "n1", "t2", "2026-10-09"], ["List every system that holds customer data", 3, "n1", "t2", "2026-10-13"],
    ["Agree the target data model for customers", 8, "n1", "t4", "2026-10-15"], ["Sign in with company accounts (single sign-on)", 5, "n2", "t5", "2026-10-22"],
    ["Customer record screen", 5, "n2", "t5", "2026-10-26"], ["Search customers by name, code or city", 3, "n2", "t5", "2026-10-29"],
    ["Create an order from a quote", 8, "n3", "t5", "2026-11-05"], ["Approval rules for large discounts", 5, "n3", "t5", "2026-11-10"],
    ["Nightly export to the finance system", 5, "n3", "t6", "2026-11-12"], ["Invoice status from the finance system", 5, "n4", "t6", "2026-11-18"],
    ["Cleanse duplicate customer records", 8, "n4", "t7", "2026-11-23"], ["Load five years of order history", 8, "n4", "t7", "", "Doing"],
    ["Dashboard of orders by region", 5, "n5", "t5", "2026-12-08"], ["Audit trail of every change to an order", 5, "n5", "t5", "2026-12-10"],
    ["Role-based access for sales and finance", 5, "n5", "t5", "", "Doing"], ["Migrate open orders on go-live weekend", 8, "n5", "t7"],
    ["Reconcile migrated balances with finance", 5, "", "t7"], ["Performance test with 300 users", 5, "", "t8"],
    ["Fix defects from user acceptance testing", 8, "", "t8"], ["Train-the-trainer pack for regional leads", 3, "", "t9"],
    ["In-app help and short videos", 3, "", "t9"], ["Go-live runbook and rollback plan", 3, "", "t10"],
    ["Hypercare rota for the first four weeks", 2, "", "t10"], ["Switch off the old order system", 5, "", "t11"],
  ];
  const project = clean({
    id: "sample-edt", name: "Enterprise Digital Transformation", start: "2026-09-07", statusDate: "2026-12-18", deadline: "2027-04-30",
    currency: "INR", limit: 22000000, capacity: 30,
    ideas: [
      { id: "i1", name: "One customer record across sales and finance", reach: 4000, impact: 3, confidence: 80, effort: 8, stage: "Now" },
      { id: "i2", name: "Orders created from quotes in one click", reach: 2500, impact: 2, confidence: 90, effort: 5, stage: "Now" },
      { id: "i3", name: "Live order dashboard for regional heads", reach: 300, impact: 3, confidence: 80, effort: 3, stage: "Now" },
      { id: "i4", name: "Mobile app for field sales", reach: 900, impact: 2, confidence: 50, effort: 9, stage: "Next" },
      { id: "i5", name: "Chat assistant for order questions", reach: 2000, impact: 1, confidence: 30, effort: 10, stage: "Later" },
      { id: "i6", name: "Supplier portal", reach: 400, impact: 2, confidence: 40, effort: 12, stage: "Idea" },
    ],
    people: [
      { id: "p1", name: "Meera", role: "Programme lead", available: 100, rate: 24000 },
      { id: "p2", name: "Arjun", role: "Architect", available: 80, rate: 26000 },
      { id: "p3", name: "Kavya", role: "Business analyst", available: 100, rate: 15000 },
      { id: "p4", name: "Rohan", role: "Developer", available: 100, rate: 17000 },
      { id: "p5", name: "Sara", role: "Developer", available: 100, rate: 17000 },
      { id: "p6", name: "Imran", role: "Data engineer", available: 100, rate: 18000 },
      { id: "p7", name: "Lena", role: "Tester", available: 100, rate: 12000 },
      { id: "p8", name: "Tanvi", role: "Change manager", available: 60, rate: 16000 },
    ],
    tasks: [
      { id: "t1", name: "Agree charter and funding", phase: "1. Discover", owner: "p1", share: 50, best: 8, days: 10, worst: 15, after: [] },
      { id: "t2", name: "Map current processes and systems", phase: "1. Discover", owner: "p3", share: 100, best: 15, days: 20, worst: 30, after: ["t1"] },
      { id: "t3", name: "Choose the platform", phase: "2. Design", owner: "p2", share: 80, best: 10, days: 15, worst: 25, after: ["t1"], other: 600000 },
      { id: "t4", name: "Design the target solution", phase: "2. Design", owner: "p2", share: 80, best: 15, days: 20, worst: 30, after: ["t2", "t3"] },
      { id: "t5", name: "Build sales and order screens", phase: "3. Build", owner: "p4", share: 100, best: 40, days: 50, worst: 75, after: ["t4"], other: 2400000 },
      { id: "t6", name: "Connect the finance system", phase: "3. Build", owner: "p5", share: 100, best: 25, days: 30, worst: 50, after: ["t4"], other: 800000 },
      { id: "t7", name: "Cleanse and migrate data", phase: "4. Migrate", owner: "p6", share: 100, best: 30, days: 40, worst: 60, after: ["t4"], other: 500000 },
      { id: "t8", name: "Test with real users", phase: "4. Migrate", owner: "p7", share: 100, best: 15, days: 20, worst: 35, after: ["t5", "t6", "t7"], other: 300000 },
      { id: "t9", name: "Train 300 users", phase: "5. Adopt", owner: "p8", share: 100, best: 10, days: 15, worst: 20, after: ["t8"], other: 900000 },
      { id: "t10", name: "Go live and hypercare", phase: "5. Adopt", owner: "p1", share: 100, best: 10, days: 15, worst: 25, after: ["t8"], other: 400000 },
      { id: "t11", name: "Switch off the old system", phase: "5. Adopt", owner: "p2", share: 50, best: 5, days: 10, worst: 20, after: ["t10"] },
      { id: "t12", name: "Change and communications plan", phase: "5. Adopt", owner: "p8", share: 60, best: 15, days: 20, worst: 30, after: ["t4"] },
    ],
    risks: [
      { id: "r1", name: "Finance system vendor is slow to open its interface", probability: 4, impact: 4, action: "Escalate through the sponsor and agree a date in the contract", owner: "p1", due: "2026-12-11", status: "Open" },
      { id: "r2", name: "Old data is too messy to migrate on time", probability: 3, impact: 5, action: "Run a trial migration in January and fix the worst fields first", owner: "p6", due: "2027-01-15", status: "Open" },
      { id: "r3", name: "Regional teams resist the new way of working", probability: 3, impact: 4, action: "Name a champion in each region and show early demos", owner: "p8", due: "2027-01-29", status: "Open" },
      { id: "r4", name: "Key developer leaves mid-build", probability: 2, impact: 4, action: "Pair programming and shared code reviews", owner: "p4", due: "2027-02-12", status: "Open" },
      { id: "r5", name: "Performance is poor with 300 users", probability: 2, impact: 3, action: "Load test early with realistic data", owner: "p7", due: "2027-02-26", status: "Open" },
      { id: "r6", name: "Platform licence costs rise after year one", probability: 2, impact: 3, action: "Fix prices for three years in the contract", owner: "p2", due: "2026-10-16", status: "Closed" },
    ],
    charter: {
      purpose: "Sales, orders and invoices live in four systems that don't talk to each other. Staff retype data, customers get wrong invoices and leaders wait a week for sales figures.",
      objectives: "One customer record shared by sales and finance\nOrders created from quotes without retyping\nSales figures available the same day\nRetire the old order system",
      success: "Invoice errors fall by 80% and sales figures are ready the same day, three months after go-live.",
      inScope: "Customer records, quotes, orders, link to finance, data migration, training for 300 users",
      outScope: "Supplier portal, mobile app, payroll",
      constraints: "Go live before the financial year ends on 31 March, with a hard stop on 30 April\nBudget of INR 2.2 crore\nNo change to the finance system itself",
      sponsor: "Chief Operating Officer", manager: "Meera", benefit: 14000000, running: 2500000, years: 5, discount: 10,
    },
    stakeholders: [
      { id: "h1", name: "Chief Operating Officer", role: "Sponsor", power: "High", interest: "High", view: "Supports it", plan: "Steering meeting every two weeks and a one-page report" },
      { id: "h2", name: "Finance Director", role: "Owns the finance system", power: "High", interest: "Low", view: "Neutral", plan: "Monthly review of the finance link and its controls" },
      { id: "h3", name: "Regional sales heads", role: "Main users", power: "Low", interest: "High", view: "Against it", plan: "Early demos, a champion in each region, and their wishes on the backlog" },
      { id: "h4", name: "IT security", role: "Approves access", power: "High", interest: "Low", view: "Neutral", plan: "Share the access design in week 6 and ask for one contact" },
      { id: "h5", name: "Customer service team", role: "Answers invoice queries", power: "Low", interest: "High", view: "Supports it", plan: "Invite to user testing" },
      { id: "h6", name: "Finance system vendor", role: "Supplier", power: "High", interest: "Low", view: "Neutral", plan: "Weekly call until the interface is open" },
    ],
    raci: {
      t1: { p1: "R+A", p2: "C" }, t2: { p1: "A", p2: "C" }, t3: { p1: "A", p3: "C" }, t4: { p1: "A", p3: "C", p6: "C" }, t5: { p2: "A", p3: "C", p7: "I" },
      t6: { p2: "A", p6: "C" }, t7: { p2: "A", p3: "C" }, t8: { p1: "A", p3: "C" }, t9: { p1: "A", p3: "C" }, t10: { p8: "C" }, t11: { p1: "A" }, t12: { p1: "A", p3: "C" },
    },
    sprints: [
      { id: "n1", name: "Sprint 1", goal: "Know what we have and agree the data model", start: "2026-10-05", end: "2026-10-16" },
      { id: "n2", name: "Sprint 2", goal: "Staff can sign in and find a customer", start: "2026-10-19", end: "2026-10-30" },
      { id: "n3", name: "Sprint 3", goal: "First order created from a quote", start: "2026-11-02", end: "2026-11-13" },
      { id: "n4", name: "Sprint 4", goal: "Orders reach finance, and data is clean", start: "2026-11-16", end: "2026-11-27" },
      { id: "n5", name: "Sprint 5", goal: "Leaders see live orders, and access is safe", start: "2026-11-30", end: "2026-12-11" },
      { id: "n6", name: "Sprint 6", goal: "Ready for the trial migration", start: "2026-12-14", end: "2026-12-25" },
    ],
    stories: stories.map(([name, points, sprint, task, doneOn = "", status = doneOn ? "Done" : "To do"], i) =>
      ({ id: `s${i + 1}`, name, points, sprint, task, doneOn, status, criteria: "" })),
    issues: [
      { id: "q1", name: "Test environment is shared with another project and often down", severity: "Medium", action: "Book a second environment until go-live", owner: "p2", due: "2026-12-23", status: "Open" },
      { id: "q2", name: "Finance interface documents are out of date", severity: "High", action: "Workshop with the vendor to walk through each message", owner: "p5", due: "2026-12-16", status: "Open" },
      { id: "q3", name: "Two analysts were pulled into year-end work", severity: "Low", action: "Agreed to return on 4 January", owner: "p1", due: "2026-12-04", status: "Closed" },
    ],
    assumptions: [
      { id: "a1", name: "The finance vendor can open its interface by mid-December", action: "Confirm in writing", owner: "p1", due: "2026-12-11", status: "False" },
      { id: "a2", name: "Regions can release users for two days of training", action: "Ask each regional head", owner: "p8", due: "2027-01-22", status: "Not checked" },
      { id: "a3", name: "Five years of order history is enough for reporting", action: "Check with the Finance Director", owner: "p3", due: "2026-11-06", status: "True" },
    ],
    dependencies: [
      { id: "d1", name: "Test access to the finance interface", from: "Finance system vendor", action: "Escalated to the COO on 12 Dec", owner: "p1", due: "2026-12-11", status: "Waiting" },
      { id: "d2", name: "Security approval for single sign-on", from: "IT security", action: "", owner: "p2", due: "2026-10-16", status: "Received" },
      { id: "d3", name: "List of users by region and role", from: "HR", action: "Reminder sent", owner: "p8", due: "2027-01-08", status: "Waiting" },
    ],
    changes: [
      { id: "c1", name: "Add GST e-invoicing to the finance link", reason: "New tax rules apply from April", task: "t6", days: 8, cost: 450000, status: "Waiting" },
      { id: "c2", name: "Regional dashboards in local languages", reason: "Asked for by two regions", task: "t5", days: 10, cost: 350000, status: "Waiting" },
      { id: "c3", name: "Add the supplier portal", reason: "Procurement asked for it", task: "t5", days: 40, cost: 3000000, status: "Rejected", decided: "2026-10-20" },
    ],
    decisions: [
      { id: "e1", name: "Buy a cloud platform rather than build our own", why: "Faster to start and cheaper to run for five years", options: "Build in-house; buy platform A; buy platform B", by: "Steering group", date: "2026-10-09", status: "Agreed" },
      { id: "e2", name: "Migrate five years of history, archive the rest", why: "Reporting needs five years; older data slows the migration", options: "All history; five years; two years", by: "Finance Director", date: "2026-11-06", status: "Agreed" },
      { id: "e3", name: "Go live region by region, starting in the south", why: "Smaller first group, and the south has the strongest champion", options: "Big bang; region by region", by: "Chief Operating Officer", date: "", status: "Proposed" },
    ],
    lessons: [
      { id: "l1", name: "Demos at the end of each sprint turned sceptical users into testers", kind: "Keep doing", action: "Invite a different region to every demo" },
      { id: "l2", name: "We assumed the vendor would be ready and didn't check in writing", kind: "Do differently", action: "Put supplier dates in the contract before planning around them" },
    ],
  });
  project.baseline = makeBaseline(project);
  // What has happened since the plan was agreed
  const change = (id: string, values: object) => Object.assign(project.tasks.find((t) => t.id === id)!, values);
  change("t1", { progress: 100, spent: 118000 });
  change("t2", { progress: 100, days: 22, spent: 335000 });
  change("t3", { progress: 100, spent: 820000 });
  change("t4", { progress: 100, days: 24, spent: 505000 });
  change("t5", { progress: 55, spent: 1950000 });
  change("t6", { progress: 30, days: 38, spent: 760000 });
  change("t7", { progress: 35, spent: 520000 });
  change("t12", { progress: 20, spent: 60000 });
  return project;
}
