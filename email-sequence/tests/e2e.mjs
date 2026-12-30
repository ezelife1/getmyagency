// Local end-to-end test. Bulko is MOCKED: no network calls, no email is sent.
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { createHash } from "node:crypto";
import worker, { runDue, subscriberId, unsubscribeToken } from "../worker/worker.js";
import currentSequence from "../worker/sequence.js";
import { CONSENT_TEXT } from "../worker/worker.js";

const db = new DatabaseSync(":memory:");
db.exec(fs.readFileSync(new URL("../worker/schema.sql", import.meta.url), "utf8"));
function stmt(sql, args = []) {
  return {
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => db.prepare(sql).run(...args),
  };
}
const env = {
  DB: { prepare: (sql) => stmt(sql) },
  SEND_MODE: "test",
  TEST_RECIPIENTS: "hello@getmyagency.co.uk",
  SEQUENCE_ENABLED: "true",
  PUBLIC_BASE_URL: "https://sample.test",
  ALLOWED_ORIGINS: "https://getmyagency.co.uk",
  BULKO_API_KEY: "mock",
  TOKEN_SECRET: "test-secret",
  DEBUG_RETURN_CONFIRM_URL: "true",
};

// ---- mock Bulko ----
const calls = [];
const suppressed = new Set();
const idem = new Map();
let campaignId = 90000;
let clock = Math.floor(Date.now() / 1000);
Date.now = () => clock * 1000;
globalThis.fetch = async (url, opts = {}) => {
  const u = new URL(url);
  if (u.hostname !== "bulko.io") throw new Error("unexpected network " + url);
  const body = opts.body ? JSON.parse(opts.body) : null;
  calls.push({ method: opts.method, path: u.pathname + u.search, body, idem: opts.headers?.["Idempotency-Key"] });
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  if (u.pathname === "/api/v1/campaigns/launch") {
    const k = opts.headers["Idempotency-Key"];
    if (k && idem.has(k)) return J({ success: true, id: idem.get(k), idempotent_replay: true });
    const rcpt = body.recipients.map(r => r.email);
    const sup = rcpt.filter(e => suppressed.has(e)).length;
    const id = ++campaignId; if (k) idem.set(k, id);
    return J({ success: true, id, status: "pending", recipients: rcpt.length - sup, suppressed: sup }, 202);
  }
  if (u.pathname === "/api/v1/suppressions/check") return J({ success: true, suppressed: suppressed.has(u.searchParams.get("email")) });
  if (u.pathname === "/api/v1/suppressions/add") { suppressed.add(body.email); return J({ success: true }); }
  return J({ success: false }, 404);
};

const ctx = { waitUntil: p => p };
const results = [];
function check(name, cond, info = "") { results.push({ name, pass: !!cond, info }); console.log((cond ? "PASS" : "FAIL") + " " + name + (info ? " :: " + info : "")); }
const post = (data, origin = "https://getmyagency.co.uk") => worker.fetch(new Request("https://sample.test/subscribe", { method: "POST", headers: { "Content-Type": "application/json", Origin: origin, "CF-Connecting-IP": "1.2.3.4" }, body: JSON.stringify(data) }), env, ctx);
const launches = () => calls.filter(c => c.path === "/api/v1/campaigns/launch");

// 1. CORS preflight
let r = await worker.fetch(new Request("https://sample.test/subscribe", { method: "OPTIONS", headers: { Origin: "https://getmyagency.co.uk" } }), env, ctx);
check("CORS preflight allows shop origin", r.headers.get("Access-Control-Allow-Origin") === "https://getmyagency.co.uk");
r = await worker.fetch(new Request("https://sample.test/subscribe", { method: "OPTIONS", headers: { Origin: "https://evil.example" } }), env, ctx);
check("CORS preflight refuses other origins", !r.headers.get("Access-Control-Allow-Origin"));

// 2. validation
r = await post({ email: "not-an-email", consent: true }); check("rejects invalid email", r.status === 400);
r = await post({ email: "hello@getmyagency.co.uk", consent: false }); check("rejects missing consent", r.status === 400);
r = await post({ email: "bot@example.com", consent: true, website: "spam" }); check("honeypot silently ignored", r.status === 200 && !(await env.DB.prepare("SELECT * FROM subscribers WHERE email = ?").bind("bot@example.com").first()));

// 3. off mode stores a subscribed person without sending
env.SEND_MODE = "off";
r = await post({ email: "offmode@example.com", consent: true });
let d = await r.json();
check("SEND_MODE=off sends nothing", launches().length === 0);
check("signup returns no confirmation link", r.status === 200 && !d.debug_confirm_url);
db.prepare("DELETE FROM subscribers WHERE email='offmode@example.com'").run();

// 4. valid signup -> immediate email 1
env.SEND_MODE = "test";
r = await post({ email: "Hello@GetMyAgency.co.uk", first_name: "Kieran", consent: true });
d = await r.json();
const direct = await env.DB.prepare("SELECT * FROM subscribers WHERE email=?").bind("hello@getmyagency.co.uk").first();
check("signup stored as confirmed immediately", direct?.status === "confirmed" && direct.confirmed_at === clock && direct.created_at === clock);
check("email 1 launched immediately on signup", r.status === 200 && launches().length === 1 && launches()[0].body.name.startsWith("GMA sample email 1"));
check("email 2 scheduled two days after signup", direct?.next_step === 2 && direct?.next_send_at === clock + 2 * 86400);
check("email 1 goes only to hello@", launches()[0]?.body.recipients[0].email === "hello@getmyagency.co.uk");
check("consent recorded exactly", direct?.consent_text === CONSENT_TEXT);

// 5. repeat signup doesn't resend
await post({ email: "hello@getmyagency.co.uk", consent: true });
check("repeat signup does not resend", launches().length === 1);

// 7. time travel through the sequence
const advance = async (days) => { clock += days * 86400; return runDue(env); };
await advance(1); check("nothing sent on day 1", launches().length === 1);
await advance(1); check("email 2 sent on day 2", launches().length === 2 && launches()[1].body.name.includes("email 2"));
await advance(2); check("email 3 sent on day 4", launches().length === 3 && launches()[2].body.name.includes("email 3"));
await runDue(env); check("cron rerun does not duplicate", launches().length === 3);
await advance(3); check("email 4 sent on day 7", launches().length === 4 && launches()[3].body.name.includes("email 4"));
await advance(2); check("email 5 sent on day 9", launches().length === 5 && launches()[4].body.name.includes("email 5"));
const st = await env.DB.prepare("SELECT status, next_send_at FROM subscribers WHERE email = ?").bind("hello@getmyagency.co.uk").first();
check("sequence completed after email 5", st.status === "completed" && st.next_send_at === null, JSON.stringify(st));
await advance(5); check("nothing after completion", launches().length === 5);

// 8. test mode blocks other recipients
env.SEND_MODE = "test";
r = await post({ email: "someone@example.com", first_name: "Sam", consent: true }); d = await r.json();
await advance(10);
check("test mode never emails anyone except TEST_RECIPIENTS", launches().every(c => c.body.recipients.every(x => x.email === "hello@getmyagency.co.uk")), "launches=" + launches().length);

// 9. unsubscribe via own link
const id = await subscriberId("someone@example.com");
await env.DB.prepare("UPDATE subscribers SET status='confirmed', next_step=2, next_send_at=? WHERE id=?").bind(clock, id).run();
r = await worker.fetch(new Request(`https://sample.test/unsubscribe?s=${id}&t=bad`), env, ctx);
check("bad unsubscribe token rejected", r.status === 400);
r = await worker.fetch(new Request(`https://sample.test/unsubscribe?s=${id}&t=${await unsubscribeToken(env, id)}`), env, ctx);
const s2 = await env.DB.prepare("SELECT status FROM subscribers WHERE id=?").bind(id).first();
check("unsubscribe link stops the sequence", r.status === 200 && s2.status === "unsubscribed" && suppressed.has("someone@example.com"));

// 10. Bulko suppression (e.g. clicked Bulko's own unsubscribe) stops later emails
env.SEND_MODE = "live";
r = await post({ email: "third@example.com", consent: true }); d = await r.json();
const before = launches().length;
suppressed.add("third@example.com");
await advance(3);
const s3 = await env.DB.prepare("SELECT status FROM subscribers WHERE email=?").bind("third@example.com").first();
check("address suppressed in Bulko gets no further emails", s3.status === "unsubscribed" && launches().length === before, JSON.stringify(s3));

// 11. re-signup after unsubscribe is ignored
env.SEND_MODE = "off";
await post({ email: "third@example.com", consent: true });
check("unsubscribed address is not re-added by a new signup", (await env.DB.prepare("SELECT status FROM subscribers WHERE email=?").bind("third@example.com").first()).status === "unsubscribed");

// 12. webhook signature
env.BULKO_WEBHOOK_SECRET = "whsec_test";
const raw = JSON.stringify({ id: "evt_1", type: "unsubscribed", data: { email: "hello@getmyagency.co.uk" } });
r = await worker.fetch(new Request("https://sample.test/webhooks/bulko", { method: "POST", headers: { "Bulko-Signature": "t=" + clock + ",v1=00" }, body: raw }), env, ctx);
check("webhook with bad signature rejected", r.status === 401);
const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("whsec_test"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
const mac = [...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(clock + "." + raw)))].map(b => b.toString(16).padStart(2, "0")).join("");
r = await worker.fetch(new Request("https://sample.test/webhooks/bulko", { method: "POST", headers: { "Bulko-Signature": `t=${clock},v1=${mac}` }, body: raw }), env, ctx);
check("signed unsubscribe webhook marks subscriber unsubscribed", r.status === 200 && (await env.DB.prepare("SELECT status FROM subscribers WHERE email=?").bind("hello@getmyagency.co.uk").first()).status === "unsubscribed");

// 13. rate limit
let limited = false;
for (let i = 0; i < 12; i++) { const rr = await post({ email: `rl${i}@example.com`, consent: true }); if (rr.status === 429) limited = true; }
check("rate limit kicks in", limited);

// 14. scheduled clean-up
{
  const base = clock;
  const insert = (id, status, consent, sent) => db.prepare("INSERT INTO subscribers (id,email,status,consent_text,consent_at,confirm_sent_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)")
    .run(id, id + "@example.com", status, "test", consent, sent, consent, sent);
  insert("oldpending", "pending", base - 31*86400, base - 31*86400);
  insert("newpending", "pending", base - 29*86400, base - 29*86400);
  insert("retrypending", "pending", base - 40*86400, base - 2*86400);
  insert("oldconfirmed", "confirmed", base - 40*86400, base - 40*86400);
  insert("oldunsub", "unsubscribed", base - 40*86400, base - 40*86400);
  for (const id of ["oldpending","newpending","oldconfirmed"]) {
    db.prepare("INSERT INTO sends (subscriber_id,kind,created_at) VALUES (?, 'confirm', ?)").run(id, base);
    db.prepare("INSERT INTO events (subscriber_id,event,created_at) VALUES (?, 'signup_pending', ?)").run(id, base);
  }
  db.prepare("INSERT INTO events (subscriber_id,event,detail,created_at) VALUES (NULL,'signup_attempt','old-ip-hash',?)").run(base - 2*86400);
  db.prepare("INSERT INTO events (subscriber_id,event,detail,created_at) VALUES (NULL,'signup_attempt','new-ip-hash',?)").run(base);
  db.prepare("UPDATE subscribers SET next_send_at=NULL").run();
  const waits=[];
  await worker.scheduled({}, env, {waitUntil:p=>waits.push(p)});
  await Promise.all(waits);
  const exists=id=>!!db.prepare("SELECT 1 FROM subscribers WHERE id=?").get(id);
  check("clean-up deletes unconfirmed signups older than 30 days", !exists("oldpending"));
  check("clean-up deletes related records of expired signups",
    db.prepare("SELECT COUNT(*) n FROM sends WHERE subscriber_id='oldpending'").get().n===0 &&
    db.prepare("SELECT COUNT(*) n FROM events WHERE subscriber_id='oldpending'").get().n===0);
  check("clean-up keeps recent and renewed pending signups", exists("newpending") && exists("retrypending"));
  check("clean-up keeps confirmed and unsubscribed records", exists("oldconfirmed") && exists("oldunsub") &&
    db.prepare("SELECT COUNT(*) n FROM sends WHERE subscriber_id='oldconfirmed'").get().n===1);
  check("clean-up deletes rate-limit IP hashes after 24 hours",
    db.prepare("SELECT COUNT(*) n FROM events WHERE detail='old-ip-hash'").get().n===0 &&
    db.prepare("SELECT COUNT(*) n FROM events WHERE detail='new-ip-hash'").get().n===1);
}

// Checklist delivery
{
 const pdf = "https://getmyagency.co.uk/free/demo-checklist.pdf";
 const first = launches().find(c => c.body.name.includes("email 1")).body;
 check("email 1 contains checklist download button", first.body.includes('href="' + pdf + '"') && first.body.includes("Download the Demo Checklist"));
 check("checklist PDF exists", fs.existsSync(new URL("../repo/free/demo-checklist.pdf", import.meta.url)) || fs.existsSync(new URL("../../free/demo-checklist.pdf", import.meta.url)));
 const form = fs.readFileSync(new URL("../site/signup-form.html", import.meta.url), "utf8");
 check("stored consent matches form wording", form.includes(CONSENT_TEXT) && CONSENT_TEXT.includes("Demo Checklist"));
 check("no confirmation emails sent", launches().every(c => !c.body.name.includes("confirm")) && !currentSequence.confirm);
 const again = await worker.fetch(new Request("https://sample.test/confirm?s=" + await subscriberId("hellothird@example.com") + "&t=none"), env, ctx);
 check("confirmation page for unknown address gives no checklist", !(await again.text()).includes(pdf));

 const id = await subscriberId("hello@getmyagency.co.uk");
 db.prepare("UPDATE subscribers SET status='confirmed' WHERE id=?").run(id);
 const conf = await worker.fetch(new Request("https://sample.test/confirm?s=" + id + "&t=already-confirmed"), env, ctx);
 const html = await conf.text();
 check("confirmation page shows checklist download", conf.status === 200 && html.includes(pdf));
}

// Single opt-in edge cases and legacy confirmation links
{
 const ipPost = (email, ip, extra = {}) => worker.fetch(new Request("https://sample.test/subscribe", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://getmyagency.co.uk", "CF-Connecting-IP": ip }, body: JSON.stringify({ email, consent: true, ...extra }) }), env, ctx);
 const to = email => launches().filter(c => c.body.recipients.some(x => x.email === email));
 const row = email => db.prepare("SELECT * FROM subscribers WHERE email=?").get(email);
 const addPending = async (email, expires = clock + 3 * 86400) => {
   const id = await subscriberId(email);
   const hash = createHash("sha256").update("legacy-token").digest("hex");
   db.prepare("INSERT INTO subscribers (id,email,status,consent_text,consent_at,confirm_token_hash,confirm_expires_at,confirm_sent_at,created_at,updated_at) VALUES (?,?, 'pending','old consent',?,?,?,?,?,?)")
     .run(id,email,clock,hash,expires,clock,clock,clock);
   return "https://sample.test/confirm?s=" + id + "&t=legacy-token";
 };
 env.SEND_MODE = "live";
 suppressed.add("blocked@example.com");
 r = await ipPost("blocked@example.com","9.9.9.1");
 check("suppressed new signup gets no email", r.status === 200 && to("blocked@example.com").length === 0 && !row("blocked@example.com"));

 await Promise.all([ipPost("concurrent@example.com","9.9.9.2"),ipPost("concurrent@example.com","9.9.9.2")]);
 check("concurrent duplicate signups send only one email", to("concurrent@example.com").length === 1);
 const began = row("concurrent@example.com").confirmed_at;
 for (const [day, step] of [[2,2],[4,3],[7,4],[9,5]]) {
   check("email " + step + " scheduled from signup day " + day, row("concurrent@example.com").next_step === step && row("concurrent@example.com").next_send_at === began + day * 86400);
   clock = began + day * 86400 - 1;
   await runDue(env, await subscriberId("concurrent@example.com"));
   check("email " + step + " not sent early", to("concurrent@example.com").length === step - 1);
   clock++;
   await runDue(env, await subscriberId("concurrent@example.com"));
   check("email " + step + " sent on schedule", to("concurrent@example.com").length === step);
 }

 const legacy = await addPending("legacy@example.com");
 r = await worker.fetch(new Request(legacy.replace("legacy-token","wrong")),env,ctx);
 check("wrong legacy confirm token rejected", r.status === 400 && to("legacy@example.com").length === 0);
 r = await worker.fetch(new Request(legacy),env,ctx);
 const initialConfirmationHtml = await r.text();
 fs.writeFileSync(new URL("../preview/confirmation-page.html",import.meta.url),initialConfirmationHtml);
 check("legacy confirm starts sequence immediately", r.status === 200 && initialConfirmationHtml.includes("https://getmyagency.co.uk/free/demo-checklist.pdf") && to("legacy@example.com").length === 1 && row("legacy@example.com").next_send_at === clock + 2 * 86400);
 await worker.fetch(new Request(legacy),env,ctx);
 check("repeat legacy confirm does not resend", to("legacy@example.com").length === 1);

 const expired = await addPending("expired@example.com",clock-1);
 r = await worker.fetch(new Request(expired),env,ctx);
 check("expired legacy link rejected",r.status === 410 && to("expired@example.com").length === 0);

 suppressed.add("legacyblocked@example.com");
 const blockedLegacy = await addPending("legacyblocked@example.com");
 await worker.fetch(new Request(blockedLegacy),env,ctx);
 check("legacy confirmation respects suppression",to("legacyblocked@example.com").length === 0 && row("legacyblocked@example.com").status === "unsubscribed");

 const pending = await addPending("pendingagain@example.com");
 await ipPost("pendingagain@example.com","9.9.9.3");
 check("old pending subscriber can sign up directly",to("pendingagain@example.com").length === 1 && row("pendingagain@example.com").status === "confirmed" && row("pendingagain@example.com").confirm_token_hash === null);
 await worker.fetch(new Request(pending),env,ctx);
 check("old link after direct signup does not resend",to("pendingagain@example.com").length === 1);

 const js=fs.readFileSync(new URL("../site/signup-form.js",import.meta.url),"utf8");
 check("form shows direct signup success message",js.includes("Done! Your Demo Checklist is on its way, check your inbox (and spam)."));
}

// payload checks
const sample = launches().find(c => c.body.name.includes("email 1")).body;
fs.writeFileSync(new URL("../preview/sent-email-1-payload.json", import.meta.url), JSON.stringify({ ...sample, recipients: sample.recipients }, null, 2));
check("all emails come from Kieran from GetMyAgency <hello@outreach.getmywebsite.uk>", launches().every(c => c.body.from_email === "hello@outreach.getmywebsite.uk" && c.body.sender_name === "Kieran from GetMyAgency"));
check("all replies go to hello@getmyagency.co.uk", launches().every(c => c.body.reply_to === "hello@getmyagency.co.uk"));
check("placeholders filled", !/\{\{first_name/.test(sample.body) && sample.body.includes("Hi Kieran,"));

const sends = db.prepare("SELECT s.email, x.kind, x.campaign_id, x.status, x.http_status FROM sends x JOIN subscribers s ON s.id = x.subscriber_id ORDER BY x.created_at").all();
console.log("\nMock sends:", JSON.stringify(sends));
console.log("Bulko calls:", calls.length, "launches:", launches().length);
const failed = results.filter(x => !x.pass).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
fs.writeFileSync(new URL("./e2e-results.json", import.meta.url), JSON.stringify({ results, sends }, null, 2));
process.exit(failed ? 1 : 0);
