// Renders the GetMyAgency free-sample emails (HTML + plain text) for Bulko.
// Placeholders left for Bulko / the worker: {{first_name|there}}, {{confirm_url}}.
// Bulko adds its own unsubscribe footer and List-Unsubscribe headers to campaign emails.

export const BRAND = { bg: "#0d0e10", yellow: "#ffda17", cream: "#f7f5ef" };

export function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function inline(text) {
  let out = escapeHtml(text);
  out = out.replace(/\[BUTTON:([^|\]]+)\|([^\]]+)\]/g, (_, label, url) =>
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0"><tr><td style="background:' + BRAND.yellow + ';border-radius:6px">' +
    '<a href="' + url + '" style="display:inline-block;padding:13px 22px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#111111;text-decoration:none">' + label + ' &rarr;</a>' +
    "</td></tr></table>");
  out = out.replace(/\[LINK:([^|\]]+)\|([^\]]+)\]/g, (_, label, url) =>
    '<a href="' + url + '" style="color:#111111;font-weight:bold;text-decoration:underline">' + label + ' &rarr;</a>');
  out = out.replace(/\n/g, "<br>");
  return out;
}

function inlineText(text) {
  return text
    .replace(/\[BUTTON:([^|\]]+)\|([^\]]+)\]/g, (_, label, url) => label + ": " + url)
    .replace(/\[LINK:([^|\]]+)\|([^\]]+)\]/g, (_, label, url) => label + ": " + url);
}

export function renderHtml(email, footerNote) {
  const paras = email.body.map(p => {
    const isBlock = /^\[BUTTON:/.test(p);
    return isBlock ? inline(p) : '<p style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;color:#1b1b1b">' + inline(p) + "</p>";
  }).join("\n");
  const privacy = '<a href="https://getmyagency.co.uk/privacy/" style="color:#ffda17">https://getmyagency.co.uk/privacy/</a>';
  return `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(email.subject)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.cream}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(email.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:10px;overflow:hidden">
<tr><td style="background:${BRAND.bg};padding:18px 28px;font-family:Arial,Helvetica,sans-serif;font-size:18px;font-weight:bold;letter-spacing:1px;color:#ffffff">GETMY<span style="color:${BRAND.yellow}">AGENCY</span></td></tr>
<tr><td style="height:5px;background:${BRAND.yellow};font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:28px">
${paras}
</td></tr>
<tr><td style="background:${BRAND.bg};padding:18px 28px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#c1c1c3">
${escapeHtml(footerNote).replace("https://getmyagency.co.uk/privacy/", privacy)}<br>
<span style="color:#8a8a8c">GETMYAGENCY &middot; getmyagency.co.uk</span>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

export function renderText(email, footerNote) {
  return email.body.map(inlineText).join("\n\n") + "\n\n--\n" + footerNote + "\n";
}

export function personalise(str, vars) {
  return str.replace(/\{\{\s*([a-z_]+)\s*(?:\|([^}]*))?\}\}/gi, (m, key, fallback) => {
    const v = vars[key];
    return v !== undefined && v !== null && String(v).trim() !== "" ? String(v) : (fallback ?? m);
  });
}
