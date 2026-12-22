// Checks the fictional plan and plays the four example contacts. No accounts or keys needed.
import { readFileSync } from "node:fs";
import { reviewPlan } from "../src/plan.js";
import { simulate, clock } from "../src/journey.js";
import { planTest } from "../src/abtest.js";
const plan = JSON.parse(readFileSync(new URL("../examples/kettle-plan.json", import.meta.url), "utf8"));
const r = reviewPlan(plan);
console.log(`Plan: ${r.emails.length} emails, ${r.blocks} to fix, ${r.reviews} to review. Status: ${r.state}\n`);
for (const c of plan.contacts) {
  const s = simulate(c, plan.flows, plan.settings);
  console.log(`${c.name}: ${c.story}\n  ${s.sent} sent, ${s.skipped} skipped`);
  for (const l of s.log) console.log(`  ${l.status === "sent" ? "SENT   " : "skipped"}  ${clock(l.at)}  ${l.flow} ${l.step}: ${l.subject}\n             ${l.reason}`);
  console.log("");
}
console.log(planTest({ listSize: 8000, baseline: 0.03, uplift: 0.2 }).message);
