// Turns one email into simple, table-based HTML that email apps can read. Everything is escaped.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const fill = (s, contact = {}) => String(s ?? "").replace(/\{\{\s*([\w.]+)\s*(?:\|\s*default\s*:\s*["“]?([^"”}]*)["”]?)?\s*\}\}/g, (_, k, d) => contact[k] || (d || "").trim());
const safeUrl = (u) => (/^https:\/\//i.test(u || "") ? esc(u) : "#");

export function toHtml(email, brand, contact = {}) {
  const f = (k) => esc(fill(email[k], contact));
  const color = /^#[0-9a-f]{6}$/i.test(brand.color || "") ? brand.color : "#1f5c3f";
  const body = fill(email.body, contact).split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px;font:16px/1.55 Arial,sans-serif;color:#26302b">${esc(p)}</p>`).join("");
  return `<!doctype html><html lang="${esc(brand.language || "en")}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${f("subject")}</title></head><body style="margin:0;background:#f1f3ee">
<div style="display:none;max-height:0;overflow:hidden">${f("preview")}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff"><tr><td style="padding:22px 28px;background:${color};color:#ffffff;font:bold 20px Georgia,serif">${esc(brand.name)}</td></tr>
<tr><td style="padding:30px 28px 10px"><h1 style="margin:0 0 16px;font:bold 27px/1.2 Georgia,serif;color:#17201b">${f("heading") || f("subject")}</h1>${body}
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${color}"><a href="${safeUrl(email.link)}" style="display:inline-block;padding:13px 22px;font:bold 16px Arial,sans-serif;color:#ffffff;text-decoration:none">${f("cta")}</a></td></tr></table></td></tr>
<tr><td style="padding:22px 28px;font:12px/1.5 Arial,sans-serif;color:#5d6861">${esc(brand.name)}, ${esc(brand.postalAddress)}<br><a href="${safeUrl(brand.unsubscribeUrl)}" style="color:#5d6861">Unsubscribe</a></td></tr></table></td></tr></table></body></html>`;
}
