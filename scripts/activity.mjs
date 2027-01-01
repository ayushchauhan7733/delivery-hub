// Counts commits per day from git history, for the activity graph on the home page.
import { execSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
let days = {};
try {
  for (const d of execSync("git log --date=short --format=%ad", { encoding: "utf8" }).split("\n").filter(Boolean)) days[d] = (days[d] ?? 0) + 1;
} catch { days = {}; }
mkdirSync("src/generated", { recursive: true });
writeFileSync("src/generated/activity.json", JSON.stringify(days));
console.log(`activity: ${Object.keys(days).length} days with commits`);
