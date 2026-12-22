// Checks one email before a person approves it. "block" must be fixed, "review" needs a human look.
const RULES = [
  { id: "fake reply", level: "block", in: ["subject"], re: /^\s*(re|fwd?|rv)\s*:/i, why: "The subject pretends to be a reply or a forward.", fix: "Say what the email is about." },
  { id: "health claim", level: "block", in: ["subject", "preview", "heading", "body"], re: /\b(cures?|heals?|treats? (acne|anxiety|pain|eczema|insomnia)|detox\w*|lose weight|burns? fat|boosts? (your )?immun\w+)\b/i, why: "A health claim needs evidence and legal review.", fix: "Describe the product or the ritual instead." },
  { id: "guarantee", level: "block", in: ["subject", "preview", "heading", "body"], re: /\b(guaranteed|100% (effective|safe)|risk[- ]free)\b/i, why: "A promise the brand may not be able to keep.", fix: "State the real returns policy." },
  { id: "urgency", level: "review", in: ["subject", "preview", "heading", "body"], re: /\b(last chance|act now|only today|hurry|ends (tonight|today)|almost gone)\b/i, why: "Only use urgency if the deadline or the stock level is real.", fix: "Give the real date, or remove it." },
  { id: "superlative", level: "review", in: ["subject", "preview", "heading", "body"], re: /\b(the best|number one|#1|world['’]s (best|finest))\b/i, why: "A superlative needs proof.", fix: "Say something specific instead." },
];
const TAG = /\{\{\s*([^}]+?)\s*\}\}/g;
export const FIELDS = ["subject", "preview", "heading", "body", "cta"];

export function checkEmail(e) {
  const out = [];
  const add = (level, rule, where, why, fix) => out.push({ level, rule, where, why, fix });
  for (const f of ["subject", "body", "cta"]) if (!String(e[f] || "").trim()) add("block", "missing", f, `The email has no ${f === "cta" ? "button text" : f}.`, "Write it.");
  for (const r of RULES) for (const f of r.in) { const m = String(e[f] || "").match(r.re); if (m) { add(r.level, r.id, f, `“${m[0].trim()}”: ${r.why}`, r.fix); break; } }
  if (String(e.subject || "").length > 50) add("review", "length", "subject", `${e.subject.length} characters. Many phones cut the subject before that.`, "Put the point in the first 40 characters.");
  if (!String(e.preview || "").trim()) add("review", "preview", "preview", "No preview text, so the inbox shows whatever comes first in the email.", "Add one line that continues the subject.");
  const letters = String(e.subject || "").replace(/[^\p{L}]/gu, "");
  if (letters.length > 5 && letters === letters.toUpperCase()) add("review", "capitals", "subject", "The whole subject is in capitals.", "Use normal sentence case.");
  for (const f of FIELDS) for (const m of String(e[f] || "").matchAll(TAG)) if (!/\|\s*default\s*:\s*\S+/.test(m[1])) add("block", "merge tag", f, `{{ ${m[1]} }} has no fallback. A contact without that field sees a gap.`, `Write {{ ${m[1].split("|")[0].trim()} | default: "there" }}.`);
  let url = null;
  try { url = new URL(e.link); } catch { add("block", "link", "link", "The button link is missing or broken.", "Add a full https:// address."); }
  if (url && url.protocol !== "https:") add("block", "link", "link", "The button link is not https.", "Use https://.");
  if (url && !["utm_source", "utm_medium", "utm_campaign"].every((k) => url.searchParams.get(k))) add("review", "tracking", "link", "The link has no full set of UTM tags, so sales will not be credited to this email.", "Add utm_source, utm_medium and utm_campaign.");
  return out;
}

// Checks that belong to the sender, not to one email.
export function checkBrand(b) {
  const out = [];
  if (!String(b?.postalAddress || "").trim()) out.push({ level: "block", rule: "sender", where: "footer", why: "No postal address in the footer.", fix: "Add the company's address." });
  if (!String(b?.unsubscribeUrl || "").startsWith("https://")) out.push({ level: "block", rule: "unsubscribe", where: "footer", why: "No working unsubscribe link.", fix: "Add an https:// unsubscribe link." });
  return out;
}
export const isBlocked = (flags) => flags.some((f) => f.level === "block");
