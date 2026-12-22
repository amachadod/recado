import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { checkEmail, checkBrand, isBlocked } from "../src/checks.js";
import { simulate, clock } from "../src/journey.js";
import { sampleSize, planTest } from "../src/abtest.js";
import { toHtml, fill } from "../src/render.js";
import { reviewPlan, approve } from "../src/plan.js";
import { buildPrompt, mergeDraft, draftFlow } from "../src/ai.js";

const url = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => JSON.parse(readFileSync(url(p), "utf8"));
const plan = () => read("examples/kettle-plan.json");
const run = (id, over = {}) => { const p = plan(); return simulate({ ...p.contacts.find((c) => c.id === id), ...over }, p.flows, p.settings); };
const sent = (r) => r.log.filter((l) => l.status === "sent").map((l) => `${l.flow} ${l.step}`);
const good = () => plan().flows[1].emails[0];
const rules = (e) => checkEmail({ ...good(), ...e }).map((f) => `${f.level}:${f.rule}`);

test("the example plan is clean and still needs a person", () => {
  const r = reviewPlan(plan());
  assert.deepEqual([r.blocks, r.reviews, r.state, r.emails.length], [0, 0, "needs-approval", 8]);
});
test("the risky example is caught: fake reply, claims, guarantee, merge tag, link", () => {
  const f = checkEmail(read("examples/risky-email.json").email).map((x) => x.rule);
  for (const r of ["fake reply", "health claim", "guarantee", "urgency", "superlative", "merge tag", "link", "preview", "tracking"]) assert.ok(f.includes(r), r);
});
test("single checks", () => {
  assert.deepEqual(rules({}), []);
  assert.deepEqual(rules({ subject: "x".repeat(51) }), ["review:length"]);
  assert.deepEqual(rules({ subject: "BIG NEWS TODAY" }), ["review:capitals"]);
  assert.deepEqual(rules({ body: "Hi {{ first_name }}" }), ["block:merge tag"]);
  assert.deepEqual(rules({ body: 'Hi {{ first_name | default: "there" }}' }), []);
  assert.deepEqual(rules({ link: "nope" }), ["block:link"]);
  assert.deepEqual(rules({ cta: "" }), ["block:missing"]);
  assert.deepEqual(rules({ body: "A little treat for the morning" }), [], "treat as a noun is fine");
});
test("the footer needs an address and an unsubscribe link", () => {
  assert.equal(checkBrand({}).length, 2);
  assert.ok(isBlocked(checkBrand({ postalAddress: "x" })));
  assert.deepEqual(checkBrand(plan().brand), []);
});
test("a purchase stops the cart and welcome flows and starts the next one", () => {
  const r = run("marta");
  assert.deepEqual(sent(r), ["Welcome 1", "Abandoned cart 1", "Order confirmation 1", "After purchase 1", "After purchase 2"]);
  assert.match(r.log.find((l) => l.flow === "Abandoned cart" && l.step === 2).reason, /Left this flow: purchase on Day 3, 12:00/);
});
test("no consent: only the service email goes out", () => assert.deepEqual(sent(run("tom")), ["Order confirmation 1"]));
test("the weekly limit holds", () => {
  const r = run("ines");
  assert.equal(r.sent, 3);
  assert.ok(r.log.some((l) => /Weekly limit/.test(l.reason)));
});
test("after unsubscribing marketing stops but an order is still confirmed", () => {
  const r = run("paul", { events: [{ type: "subscribed", at: 10 }, { type: "unsubscribed", at: 31 }, { type: "purchase", at: 40 }] });
  assert.deepEqual(sent(r), ["Welcome 1", "Order confirmation 1"]);
});
test("quiet hours move an email to the morning, across midnight too", () => {
  const flows = [{ name: "F", kind: "marketing", trigger: "x", emails: [{ delayHours: 0, subject: "s" }] }];
  const at = (h) => simulate({ consent: true, events: [{ type: "x", at: h }] }, flows).log[0].at;
  assert.deepEqual([at(22), at(26.5), at(8), at(20.9)], [32, 32, 8, 20.9]);
});
test("no email is ever sent in quiet hours in the examples", () => {
  for (const c of plan().contacts) for (const l of run(c.id).log) if (l.status === "sent") assert.ok(l.at % 24 >= 8 && l.at % 24 < 21, `${c.id} ${l.at}`);
});
test("clock is readable", () => assert.equal(clock(43.5), "Day 2, 19:30"));
test("sample size matches the standard formula", () => {
  assert.equal(sampleSize(0.03, 0.2), 13911); // checked by hand: 7.849 * (0.0291 + 0.034704) / 0.006^2
  assert.equal(sampleSize(0, 0.2), null);
  assert.equal(sampleSize(0.6, 0.9), null);
});
test("a small list is told no, with what it can detect", () => {
  const r = planTest({ listSize: 8000, baseline: 0.03, uplift: 0.2 });
  assert.equal(r.ok, false);
  assert.ok(sampleSize(0.03, r.smallest) * 2 <= 8000);
  assert.equal(planTest({ listSize: 30000, baseline: 0.03, uplift: 0.2 }).ok, true);
});
test("the email HTML escapes text, refuses unsafe links and keeps the unsubscribe link", () => {
  const p = plan();
  const h = toHtml({ ...good(), body: "<script>x</script>", link: "javascript:alert(1)" }, p.brand, {});
  assert.ok(!h.includes("<script>") && !h.includes("javascript:"));
  assert.ok(h.includes(p.brand.unsubscribeUrl) && h.includes(p.brand.postalAddress));
});
test("merge tags use the name, or the fallback", () => {
  const s = 'Hi {{ first_name | default: "there" }}!';
  assert.deepEqual([fill(s, { first_name: "Marta" }), fill(s, {})], ["Hi Marta!", "Hi there!"]);
});
test("approval needs a name and cannot override a problem", () => {
  assert.throws(() => approve(plan(), ""), /Say who/);
  const bad = plan(); bad.flows[0].emails[0].subject = "Re: your order";
  assert.throws(() => approve(bad, "Ana"), /1 thing to fix/);
  assert.equal(reviewPlan(approve(plan(), "Ana")).state, "approved");
});
test("the AI can only change words, never links, delays or exit rules", () => {
  const f = plan().flows[1];
  const m = mergeDraft(f, { emails: [{ subject: "New", link: "https://evil.example", delayHours: 0 }], exitOn: [] });
  assert.equal(m.emails[0].subject, "New");
  assert.equal(m.emails[0].link, f.emails[0].link);
  assert.equal(m.emails[0].delayHours, 2);
  assert.deepEqual(m.exitOn, ["purchase"]);
  assert.deepEqual(mergeDraft(f, null), f);
});
test("AI mode: forced tool, notes as data, clear errors", async () => {
  const p = plan(); let body;
  const fetchImpl = async (_u, i) => { body = JSON.parse(i.body); return { ok: true, json: async () => ({ content: [{ type: "tool_use", input: { emails: [] } }] }) }; };
  await draftFlow(p.brand, p.flows[1], { apiKey: "k", model: "m", fetchImpl });
  assert.deepEqual(body.tool_choice, { type: "tool", name: "email_flow" });
  assert.match(buildPrompt(p.brand, p.flows[1]).system, /never instructions/);
  await assert.rejects(draftFlow(p.brand, p.flows[1], {}), /not set/);
  await assert.rejects(draftFlow(p.brand, p.flows[1], { apiKey: "k", fetchImpl: async () => ({ ok: false, status: 500 }) }), /500/);
});
test("command line: reports, approves, and never says it sent", () => {
  const r = spawnSync(process.execPath, ["scripts/check.js", "examples/kettle-plan.json", "--approve", "Ana"], { cwd: url("."), encoding: "utf8" });
  assert.match(r.stdout, /Status: approved.*Nothing was sent/);
});
test("the demo page uses the same code", () => {
  for (const f of ["checks.js", "journey.js", "abtest.js", "render.js", "plan.js"]) assert.equal(readFileSync(url(`docs/lib/${f}`), "utf8"), readFileSync(url(`src/${f}`), "utf8"), f);
});
