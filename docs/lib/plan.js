// Checks a whole plan (brand + flows) and keeps the approval gate.
import { checkEmail, checkBrand, isBlocked } from "./checks.js";
export function reviewPlan(plan) {
  const brand = checkBrand(plan.brand);
  const emails = (plan.flows || []).flatMap((f) => f.emails.map((e, i) => ({ flow: f.name, step: i + 1, subject: e.subject, flags: checkEmail(e) })));
  const blocks = brand.filter((f) => f.level === "block").length + emails.reduce((n, e) => n + e.flags.filter((f) => f.level === "block").length, 0);
  const reviews = emails.reduce((n, e) => n + e.flags.filter((f) => f.level === "review").length, 0);
  return { brand, emails, blocks, reviews, state: blocks ? "blocked" : plan.approval?.by ? "approved" : "needs-approval" };
}
export function approve(plan, by, now = new Date()) {
  if (!String(by || "").trim()) throw new Error("Say who approves (name or role).");
  const r = reviewPlan(plan);
  if (r.blocks) throw new Error(`Cannot approve: ${r.blocks} thing${r.blocks > 1 ? "s" : ""} to fix first.`);
  return { ...plan, approval: { by: String(by).trim().slice(0, 60), at: now.toISOString() } };
}
export { isBlocked };
