// How many contacts an A/B test needs, so nobody calls a winner on noise.
// Standard two-proportion sample size, 95% confidence (two-sided) and 80% power.
const Z = 1.959964 + 0.841621;
export function sampleSize(baseline, uplift) {
  const p1 = Number(baseline), p2 = p1 * (1 + Number(uplift));
  if (!(p1 > 0 && p1 < 1) || !(p2 > 0 && p2 < 1) || p1 === p2) return null;
  return Math.ceil((Z * Z * (p1 * (1 - p1) + p2 * (1 - p2))) / ((p1 - p2) ** 2));
}
export function planTest({ listSize, baseline, uplift }) {
  const perVersion = sampleSize(baseline, uplift);
  if (perVersion === null) return { ok: false, perVersion: null, message: "Check the numbers: the rates must stay between 0% and 100%." };
  const needed = perVersion * 2, ok = listSize >= needed;
  let smallest = null;
  if (!ok) for (let u = 0.01; u <= 5; u += 0.01) { const n = sampleSize(baseline, u); if (n && n * 2 <= listSize) { smallest = u; break; } }
  return { ok, perVersion, needed, smallest, message: ok
    ? `Enough people. Send each version to ${perVersion.toLocaleString("en-GB")} contacts.`
    : `Too few people. This test needs ${needed.toLocaleString("en-GB")} contacts and the list has ${Number(listSize).toLocaleString("en-GB")}.${smallest ? ` With this list you can only detect a change of about ${Math.round(smallest * 100)}% or more.` : ""}` };
}
