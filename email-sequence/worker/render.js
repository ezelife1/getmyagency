// GetMyAgency branded HTML email template.
// Tables and inline CSS for Gmail, Outlook (including Windows desktop) and Apple Mail.
// Bulko adds its own unsubscribe footer and List-Unsubscribe headers to campaign emails.

export const BRAND = { bg: "#0d0e10", yellow: "#ffda17", cream: "#f7f5ef" };

// Final image location once the branch is merged to the live site.
export const FINAL_ASSET_BASE = "https://getmyagency.co.uk/email-assets/";
// Branch location, usable for previews before merging.
export const PREVIEW_ASSET_BASE = "https://raw.githubusercontent.com/ezelife1/getmyagency/free-sample-email-sequence/email-assets/";

const F = "Arial,Helvetica,sans-serif";
const T = '<table role="presentation" cellpadding="0" cellspacing="0" border="0"';

export function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

let assetBase = FINAL_ASSET_BASE;
function img(block, width, extra = "") {
  return '<img class="fluid" src="' + escapeHtml(assetBase + block.file) + '" width="' + width + '" height="' + Math.round(width * block.height / block.width) +
    '" alt="' + escapeHtml(block.alt) + '" border="0" style="display:block;width:100%;max-width:' + width + 'px;height:auto;border:0;outline:none;text-decoration:none;font-family:' + F + ';font-size:16px;line-height:22px;' + extra + '">';
}
function bg(color) {
  return "background-color:" + color + ";background-image:linear-gradient(" + color + "," + color + ");";
}

function button(label, url) {
  const w = Math.min(480, Math.max(220, Math.round(label.replace(/&[a-z]+;/g, "x").length * 9.6 + 64)));
  return T + ' class="cta" width="100%" style="width:100%;border-collapse:separate;"><tr><td align="left" style="padding:0;">' +
    '<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="' + url +
    '" style="height:54px;v-text-anchor:middle;width:' + w + 'px;" arcsize="14%" strokecolor="#ffda17" fillcolor="#ffda17"><w:anchorlock/><center style="color:#0d0e10;font-family:Arial,sans-serif;font-size:17px;font-weight:bold;">' +
    label + ' &#8594;</center></v:roundrect><![endif]-->' +
    '<!--[if !mso]><!-->' +
    T + ' class="cta-inner" style="border-collapse:separate;"><tr><td class="keep-yellow" align="center" bgcolor="#ffda17" style="border-radius:8px;' + bg("#ffda17") + '">' +
    '<a href="' + url + '" target="_blank" style="display:inline-block;padding:16px 26px;font-family:' + F + ';font-size:17px;line-height:22px;font-weight:bold;mso-line-height-rule:exactly;color:#0d0e10;text-decoration:none;border-radius:8px;">' +
    '<span class="keep-dark-text" style="color:#0d0e10;text-decoration:none;">' + label + '&nbsp;&rarr;</span></a></td></tr></table>' +
    '<!--<![endif]-->' +
    '</td></tr></table>';
}

function links(text) {
  return escapeHtml(text).replace(/\[LINK:([^|\]]+)\|([^\]]+)\]/g, (_, label, url) =>
    '<a class="text-link" href="' + url + '" style="display:inline-block;padding:11px 0 8px;border-bottom:3px solid #ffda17;font-family:' + F + ';font-size:17px;line-height:24px;color:#0d0e10;font-weight:bold;text-decoration:underline;">' + label + ' &rarr;</a>'
  ).replace(/\n/g, "<br>");
}

function para(text) {
  return '<p class="body-text" style="margin:0 0 18px;font-family:' + F + ';font-size:16px;line-height:26px;mso-line-height-rule:exactly;color:#242424;">' + links(text) + "</p>";
}

function row(content, spacing = 22) {
  return '<tr><td class="px" style="padding:4px 40px ' + spacing + 'px;">' + content + "</td></tr>";
}

function buttonParts(text) {
  const m = /^\[BUTTON:([^|\]]+)\|([^\]]+)\]$/.exec(text);
  return m ? { label: escapeHtml(m[1]), url: escapeHtml(m[2]) } : null;
}

function stats(b) {
  const n = b.items.length;
  const darkBox = b.tone !== "yellow";
  const base = darkBox ? "#0d0e10" : "#ffda17";
  const num = darkBox ? "#ffda17" : "#0d0e10";
  const lab = darkBox ? "#ffffff" : "#0d0e10";
  const nc = darkBox ? "keep-yellow-text" : "keep-dark-text";
  const lc = darkBox ? "keep-white-text" : "keep-dark-text";
  const cls = darkBox ? "keep-dark" : "keep-yellow";
  let cells = "";
  b.items.forEach((it, i) => {
    cells += '<td class="stat" width="' + Math.floor(100 / n) + '%" align="center" valign="top" style="padding:6px 8px;' +
      (i > 0 ? "border-left:1px solid " + (darkBox ? "#3a3a3d" : "#c9ad10") + ";" : "") + '">' +
      '<div class="' + nc + ' stat-num" style="font-family:' + F + ';font-size:34px;line-height:40px;font-weight:bold;letter-spacing:-1px;color:' + num + ';mso-line-height-rule:exactly;">' + escapeHtml(it.value) + "</div>" +
      '<div class="' + lc + '" style="padding-top:6px;font-family:' + F + ';font-size:13px;line-height:18px;color:' + lab + ';mso-line-height-rule:exactly;">' + escapeHtml(it.label) + "</div></td>";
  });
  return T + ' width="100%" style="width:100%;border-collapse:separate;"><tr><td class="' + cls + '" bgcolor="' + base + '" style="' + bg(base) + 'border-radius:10px;padding:24px 12px;">' +
    (b.title ? '<div class="' + lc + '" align="center" style="padding:0 8px 16px;text-align:center;font-family:' + F + ';font-size:12px;line-height:16px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:' + lab + ';">' + escapeHtml(b.title) + "</div>" : "") +
    T + ' width="100%" style="width:100%;"><tr>' + cells + "</tr></table>" +
    (b.note ? '<div class="' + lc + '" align="center" style="padding:14px 8px 0;text-align:center;font-family:' + F + ';font-size:12px;line-height:18px;color:' + lab + ';">' + escapeHtml(b.note) + "</div>" : "") +
    "</td></tr></table>";
}

function demo(b) {
  let im = img(b, 518, "border-radius:9px 9px 0 0;");
  if (b.href) im = '<a href="' + escapeHtml(b.href) + '" target="_blank" style="text-decoration:none;">' + im + "</a>";
  return T + ' width="100%" style="width:100%;border-collapse:separate;"><tr><td class="panel" bgcolor="#f7f5ef" style="background-color:#f7f5ef;border-radius:10px;border:1px solid #e6e3d8;">' +
    im +
    T + ' width="100%"><tr><td class="panel-text" style="padding:12px 16px;font-family:' + F + ';font-size:13px;line-height:19px;color:#3d3c38;"><strong style="letter-spacing:1px;font-size:11px;text-transform:uppercase;">Demo website</strong>&nbsp;&nbsp; ' + escapeHtml(b.caption) + "</td></tr></table>" +
    "</td></tr></table>";
}

function product(b, btn) {
  return T + ' width="100%" style="width:100%;border-collapse:separate;">' +
    '<tr><td class="keep-dark" bgcolor="#0d0e10" style="' + bg("#0d0e10") + 'border-radius:12px 12px 0 0;font-size:0;line-height:0;">' + img(b, 520, "border-radius:12px 12px 0 0;") + "</td></tr>" +
    '<tr><td class="product-body keep-dark" bgcolor="#0d0e10" style="' + bg("#0d0e10") + 'border-radius:0 0 12px 12px;padding:24px 26px 26px;">' +
    T + ' width="100%"><tr>' +
    '<td valign="middle" style="font-family:' + F + ';"><div class="keep-white-text" style="font-size:22px;line-height:27px;font-weight:bold;color:#ffffff;">AI Website Agency Blueprint</div>' +
    '<div class="keep-white-text" style="padding-top:5px;font-size:14px;line-height:20px;color:#e6e4dc;">Eight-part digital guide</div></td>' +
    '<td valign="middle" align="right" width="90" style="font-family:' + F + ';padding-left:12px;"><div class="keep-yellow-text" style="font-size:38px;line-height:42px;font-weight:bold;color:#ffda17;">&#163;27</div></td>' +
    "</tr></table>" +
    '<div style="height:20px;line-height:20px;font-size:0;">&nbsp;</div>' +
    button(btn.label, btn.url) +
    "</td></tr></table>";
}

function signoff(prompt) {
  return T + ' width="100%" style="width:100%;border-collapse:separate;"><tr>' +
    '<td class="keep-yellow" width="6" bgcolor="#ffda17" style="width:6px;' + bg("#ffda17") + 'font-size:0;line-height:0;">&nbsp;</td>' +
    '<td class="panel" bgcolor="#f7f5ef" style="background-color:#f7f5ef;padding:22px 24px;">' +
    T + '><tr>' +
    '<td class="keep-dark keep-yellow-text" width="46" height="46" align="center" valign="middle" bgcolor="#0d0e10" style="width:46px;height:46px;border-radius:23px;' + bg("#0d0e10") + 'font-family:' + F + ';font-size:20px;line-height:46px;font-weight:bold;color:#ffda17;text-align:center;">K</td>' +
    '<td valign="middle" style="padding-left:14px;font-family:' + F + ';"><div class="panel-text" style="font-size:18px;line-height:22px;font-weight:bold;color:#0d0e10;">Kieran</div><div class="panel-text" style="padding-top:2px;font-size:14px;line-height:19px;color:#4a4944;">GetMyAgency</div></td>' +
    "</tr></table>" +
    '<div class="panel-text" style="margin-top:16px;padding-top:14px;border-top:1px solid #dfdcd0;font-family:' + F + ';font-size:15px;line-height:23px;color:#242424;">' +
    escapeHtml(prompt || DEFAULT_REPLY) +
    "</div></td></tr></table>";
}

function blocksFor(email, after) {
  let out = "";
  for (const b of (email.design && email.design.blocks) || []) {
    if (b.after !== after || b.type === "product") continue;
    if (b.type === "stats") out += row(stats(b), 26);
    if (b.type === "demo") out += row(demo(b), 26);
  }
  return out;
}

const DEFAULT_REPLY = "Have a question? Just reply to this email.";

function splitReply(email) {
  const body = email.body;
  const last = body.length - 1;
  if (body[last] !== "Kieran\nGetMyAgency") return { signed: false, promptIndex: -1 };
  const prev = body[last - 1] || "";
  return { signed: true, promptIndex: /reply/i.test(prev) ? last - 1 : -1 };
}

export function renderHtml(email, footerNote, options = {}) {
  assetBase = options.assetBase || FINAL_ASSET_BASE;
  const design = email.design || {};
  const headline = (design.headline || [email.subject]).map(h =>
    typeof h === "string"
      ? '<span class="keep-white-text" style="color:#ffffff;">' + escapeHtml(h) + "</span>"
      : '<span class="keep-yellow-text" style="color:#ffda17;">' + escapeHtml(h.accent) + "</span>"
  ).join("<br>");
  const productBlock = (design.blocks || []).find(b => b.type === "product");
  const so = splitReply(email);
  let content = blocksFor(email, -1);

  email.body.forEach((p, i) => {
    if (so.signed && i === email.body.length - 1) {
      content += row('<div style="height:10px;line-height:10px;font-size:0;">&nbsp;</div>' + signoff(so.promptIndex >= 0 ? email.body[so.promptIndex] : null), 36);
      return;
    }
    if (i !== so.promptIndex) {
      const btn = buttonParts(p);
      if (btn && productBlock && productBlock.at === i) content += row(product(productBlock, btn), 26);
      else if (btn) content += row(button(btn.label, btn.url), 26);
      else content += '<tr><td class="px" style="padding:0 40px;">' + para(p) + "</td></tr>";
    }
    content += blocksFor(email, i);
  });

  const sep = '<span style="color:#8f8e88;">&nbsp;&nbsp;|&nbsp;&nbsp;</span>';
  const fl = (href, label) => '<a class="keep-yellow-text" href="' + href + '" style="color:#ffda17;text-decoration:underline;">' + label + "</a>";
  const footerLinks = fl("https://getmyagency.co.uk/privacy/", "Privacy policy") + sep + fl("{{unsubscribe_url}}", "Unsubscribe") + sep + fl("mailto:hello@getmyagency.co.uk", "Contact");

  const html = `<!doctype html>
<html lang="en-GB" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,address=no,email=no,date=no">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(email.subject)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><style>table,td,div,p,a,h1{font-family:Arial,sans-serif!important;}</style><![endif]-->
<style>
html,body{margin:0!important;padding:0!important;width:100%!important;}
table{border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;}
img{-ms-interpolation-mode:bicubic;}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important;}
@media only screen and (max-width:620px){
.outer{padding:0!important;}
.container{width:100%!important;max-width:100%!important;}
.px{padding-left:22px!important;padding-right:22px!important;}
.hero{padding-top:16px!important;padding-bottom:30px!important;}
.headline{font-size:33px!important;line-height:38px!important;letter-spacing:-.6px!important;}
.logo{width:164px!important;height:auto!important;}
.fluid{width:100%!important;height:auto!important;}
.stat{padding-left:3px!important;padding-right:3px!important;}
.stat-num{font-size:27px!important;line-height:34px!important;letter-spacing:-.5px!important;}
.cta-inner,.cta-inner tbody,.cta-inner tr,.cta-inner td{width:100%!important;}
.cta-inner td a{display:block!important;text-align:center!important;}
.product-body{padding:20px 18px!important;}
.footer{padding-left:22px!important;padding-right:22px!important;}
}
@media (prefers-color-scheme:dark){
.page,.outer{background-color:#1b1b1d!important;}
.content{background-color:#242426!important;}
.body-text,.panel-text,.text-link{color:#f7f5ef!important;}
.panel{background-color:#303032!important;border-color:#454548!important;}
}
[data-ogsc] .keep-white-text{color:#ffffff!important;}
[data-ogsc] .keep-yellow-text{color:#ffda17!important;}
[data-ogsc] .keep-dark-text{color:#0d0e10!important;}
[data-ogsb] .keep-dark{background-color:#0d0e10!important;}
[data-ogsb] .keep-yellow{background-color:#ffda17!important;}
</style>
</head>
<body class="page" style="margin:0;padding:0;width:100%;background-color:#f7f5ef;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:#f7f5ef;">${escapeHtml(email.preheader)}${"&#847;&zwnj;&nbsp;".repeat(30)}</div>
${T} class="page" width="100%" bgcolor="#f7f5ef" style="width:100%;background-color:#f7f5ef;"><tr><td class="outer" align="center" style="padding:28px 12px;">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td><![endif]-->
${T} class="container" width="600" align="center" style="width:100%;max-width:600px;">
<tr><td class="px keep-dark" bgcolor="#0d0e10" style="${bg("#0d0e10")}padding:24px 40px 20px;">
${T} width="100%"><tr>
<td valign="middle" align="left"><a href="https://getmyagency.co.uk/shop/" style="text-decoration:none;"><img class="logo" src="${escapeHtml(assetBase + "getmyagency-logo.png")}" width="198" height="40" alt="GetMyAgency" border="0" style="display:block;width:198px;height:40px;border:0;outline:none;color:#ffffff;font-family:${F};font-size:18px;font-weight:bold;"></a></td>
<td valign="middle" align="right" class="keep-yellow-text" style="font-family:${F};font-size:11px;line-height:16px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;color:#ffda17;">${escapeHtml(design.label || "")}</td>
</tr></table>
</td></tr>
<tr><td class="px hero keep-dark" bgcolor="#0d0e10" style="${bg("#0d0e10")}padding:22px 40px 40px;">
<div class="keep-yellow" style="width:48px;height:5px;line-height:5px;font-size:0;${bg("#ffda17")}">&nbsp;</div>
<h1 class="headline" style="margin:20px 0 0;font-family:${F};font-size:42px;line-height:47px;mso-line-height-rule:exactly;letter-spacing:-1.2px;font-weight:bold;color:#ffffff;">${headline}</h1>
</td></tr>
<tr><td class="keep-yellow" bgcolor="#ffda17" height="6" style="height:6px;font-size:0;line-height:0;${bg("#ffda17")}">&nbsp;</td></tr>
<tr><td class="content" bgcolor="#ffffff" style="background-color:#ffffff;padding:0;">
${T} width="100%" style="width:100%;">
<tr><td height="34" style="height:34px;font-size:0;line-height:0;">&nbsp;</td></tr>
${content}
${so.signed ? "" : '<tr><td height="14" style="height:14px;font-size:0;line-height:0;">&nbsp;</td></tr>'}
</table>
</td></tr>
<tr><td class="footer keep-dark" bgcolor="#0d0e10" style="${bg("#0d0e10")}padding:28px 40px;">
<div class="keep-white-text" style="font-family:${F};font-size:15px;line-height:20px;font-weight:bold;letter-spacing:.3px;color:#ffffff;padding-bottom:14px;">GETMY<span class="keep-yellow-text" style="color:#ffda17;">AGENCY</span></div>
<div class="keep-white-text" style="font-family:${F};font-size:12px;line-height:19px;color:#c9c8c2;padding-bottom:16px;">${escapeHtml(footerNote.replace(" Privacy: https://getmyagency.co.uk/privacy/ .", ""))}</div>
<div style="border-top:1px solid #38383b;padding-top:16px;font-family:${F};font-size:13px;line-height:20px;">${footerLinks}</div>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;
  return html.split("\n").map(l => l.trim()).filter(Boolean).join("\n");
}

function inlineText(text) {
  return text
    .replace(/\[BUTTON:([^|\]]+)\|([^\]]+)\]/g, (_, label, url) => label + ": " + url)
    .replace(/\[LINK:([^|\]]+)\|([^\]]+)\]/g, (_, label, url) => label + ": " + url);
}

export function renderText(email, footerNote) {
  const headline = email.design && email.design.headline
    ? email.design.headline.map(h => typeof h === "string" ? h : h.accent).join(" ") + "\n\n"
    : "";
  const body = [...email.body];
  const so = splitReply(email);
  if (so.signed && so.promptIndex < 0) body.push(DEFAULT_REPLY);
  return headline + body.map(inlineText).join("\n\n") +
    "\n\n--\n" + footerNote + "\nUnsubscribe: {{unsubscribe_url}}\n";
}

export function personalise(str, vars) {
  return str.replace(/\{\{\s*([a-z_]+)\s*(?:\|([^}]*))?\}\}/gi, (m, key, fallback) => {
    const v = vars[key];
    return v !== undefined && v !== null && String(v).trim() !== "" ? String(v) : (fallback ?? m);
  });
}
