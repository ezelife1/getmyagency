import fs from "node:fs";
import seq from "../worker/sequence.js";
import { renderHtml, renderText, personalise, PREVIEW_ASSET_BASE } from "../worker/render.js";
const out = new URL("../preview/", import.meta.url);
const all = [{ key: "00-confirm", day: null, ...seq.confirm }, ...seq.emails.map(e => ({ key: "0" + e.step + "-day" + e.day, ...e }))];
const md = ["# GetMyAgency free sample: confirmation email + 5-email sequence (DRAFT, not live)", "", "Sender: " + seq.sender.sender_name + " <" + seq.sender.from_email + ">, reply-to " + seq.sender.reply_to, "", "Timing: confirmation email straight after signup; email 1 straight after the confirmation click; emails 2–5 on days 2, 4, 7 and 9 after confirmation.", ""];
const vars = { first_name: "Kieran", confirm_url: "https://getmyagency-sample-list.example.workers.dev/confirm?s=EXAMPLE&t=EXAMPLE", unsubscribe_url: "https://getmyagency-sample-list.example.workers.dev/unsubscribe?s=EXAMPLE&t=EXAMPLE" };
for (const e of all) {
  const em = { ...e, subject: personalise(e.subject, vars), body: e.body.map(p => personalise(p, vars)) };
  fs.writeFileSync(new URL(e.key + ".html", out), personalise(renderHtml(em, seq.footer_note, { assetBase: PREVIEW_ASSET_BASE }), vars));
  fs.writeFileSync(new URL(e.key + ".txt", out), "Subject: " + em.subject + "\nPreview text: " + em.preheader + "\n\n" + personalise(renderText(em, seq.footer_note), vars));
  const plain = s => s.replace(/\[BUTTON:([^|\]]+)\|([^\]]+)\]/g, "[$1]($2)").replace(/\[LINK:([^|\]]+)\|([^\]]+)\]/g, "[$1]($2)");
  const title = e.key.startsWith("00") ? "Confirmation email (double opt-in)" : "Email " + e.step + " (day " + e.day + ")";
  const headline = e.design ? e.design.headline.map(h => typeof h === "string" ? h : h.accent).join(" ") : "";
  md.push("## " + title, "", "**Subject:** " + e.subject + "  ", "**Preview text:** " + e.preheader + "  ", "**Headline:** " + headline, "", ...e.body.flatMap(p => [plain(p), ""]), "_" + seq.footer_note + "_", "", "---", "");
}
fs.writeFileSync(new URL("../emails/EMAILS.md", import.meta.url), md.join("\n"));
console.log("rendered", all.length);
