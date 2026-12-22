// Usage: node scripts/check.js plan.json [--approve "Name"] [--ai flowId] [--out plan.json]
import { readFileSync, writeFileSync } from "node:fs";
import { reviewPlan, approve } from "../src/plan.js";
import { draftFlow } from "../src/ai.js";
import { loadDotEnv, getConfig } from "../src/config.js";
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(`--${n}`); return i === -1 ? null : args.splice(i, 2)[1]; };
const by = opt("approve"), ai = opt("ai"), out = opt("out");
if (!args[0]) { console.error('Usage: node scripts/check.js plan.json [--approve "Name"] [--ai flowId] [--out plan.json]'); process.exit(1); }
let plan = JSON.parse(readFileSync(args[0], "utf8"));
if (ai) {
  loadDotEnv(); const c = getConfig();
  if (!plan.flows.some((f) => f.id === ai)) { console.error(`No flow called "${ai}".`); process.exit(1); }
  plan = { ...plan, approval: undefined, flows: await Promise.all(plan.flows.map((f) => (f.id === ai ? draftFlow(plan.brand, f, { apiKey: c.anthropicKey, model: c.model }) : f))) };
}
if (by) { try { plan = approve(plan, by); } catch (e) { console.error(e.message); process.exitCode = 1; } }
const r = reviewPlan(plan);
for (const f of r.brand) console.log(`[${f.level}] footer: ${f.why} ${f.fix}`);
for (const e of r.emails) for (const f of e.flags) console.log(`[${f.level}] ${e.flow} ${e.step}, ${f.where}: ${f.why} ${f.fix}`);
console.log(`Status: ${r.state}. ${r.blocks} to fix, ${r.reviews} to review. Nothing was sent.`);
if (out) writeFileSync(out, JSON.stringify(plan, null, 1));
