// Plays one contact's timeline against the flows and explains every email that is sent, moved or skipped.
// Times are hours since the start of the simulation. Hour 0 is midnight.
const inQuiet = (h, [from, to]) => { const x = ((h % 24) + 24) % 24; return from > to ? x >= from || x < to : x >= from && x < to; };
const nextOpen = (h, quiet) => { let t = h; while (inQuiet(t, quiet)) t = Math.floor(t) + 1; return t; };

export function clock(h) { const d = Math.floor(h / 24) + 1, x = h % 24, hh = Math.floor(x), mm = Math.round((x - hh) * 60); return `Day ${d}, ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`; }

export function simulate(contact, flows, { quietHours = [21, 8], maxPerWeek = 3 } = {}) {
  const events = [...(contact.events || [])].sort((a, b) => a.at - b.at);
  const queue = [];
  for (const ev of events) for (const flow of flows) if (flow.trigger === ev.type) {
    flow.emails.forEach((email, i) => queue.push({ flow, email, step: i + 1, start: ev.at, due: ev.at + email.delayHours, priority: flow.priority ?? 9 }));
  }
  const log = [], sent = [];
  // Quiet hours first, so that the order below is the order in which emails would really go out.
  for (const q of queue) q.when = nextOpen(q.due, quietHours);
  queue.sort((a, b) => a.when - b.when || a.priority - b.priority || a.step - b.step);
  for (const q of queue) {
    const base = { flow: q.flow.name, step: q.step, subject: q.email.subject, due: q.due };
    const skip = (reason) => log.push({ ...base, at: q.when, status: "skipped", reason });
    const left = events.find((e) => e.type === "unsubscribed" && e.at <= q.when);
    if (left && q.flow.kind !== "service") { skip("Unsubscribed. Only service emails are allowed."); continue; }
    if (q.flow.kind !== "service" && !contact.consent) { skip("No marketing consent. Only service emails are allowed."); continue; }
    const exit = events.find((e) => (q.flow.exitOn || []).includes(e.type) && e.at >= q.start && e.at <= q.when);
    if (exit) { skip(`Left this flow: ${exit.type.replace(/_/g, " ")} on ${clock(exit.at)}.`); continue; }
    if (q.flow.kind !== "service") {
      const recent = sent.filter((s) => s.marketing && q.when - s.at < 168);
      if (recent.length >= maxPerWeek) { skip(`Weekly limit reached: ${maxPerWeek} marketing emails in 7 days.`); continue; }
      const near = recent.find((s) => q.when - s.at < 20);
      if (near) { skip("Another marketing email went out less than 20 hours before."); continue; }
    }
    sent.push({ at: q.when, marketing: q.flow.kind !== "service" });
    log.push({ ...base, at: q.when, status: "sent", reason: q.when !== q.due ? `Moved from ${clock(q.due)} because of quiet hours.` : "Sent on time." });
  }
  return { log, sent: sent.length, skipped: log.length - sent.length };
}
