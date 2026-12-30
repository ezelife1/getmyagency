// GetMyAgency free-sample list + 5-email sequence.
// Separate Cloudflare Worker (new name: getmyagency-sample-list). It does NOT use or change
// GetMyCRM, its workers, tokens or automations. Bulko is only called to launch NEW campaigns
// named "GMA sample ..." and to read the suppression list.
//
// Safety switches (wrangler vars):
//   SEND_MODE = "off"      -> nothing is sent; signups are stored only (default)
//   SEND_MODE = "test"     -> emails only go to addresses in TEST_RECIPIENTS (e.g. hello@getmyagency.co.uk)
//   SEND_MODE = "live"     -> normal sending
//   SEQUENCE_ENABLED=false -> email 1 only, no follow-ups scheduled

import sequence from "./sequence.js";
import { renderHtml, renderText, personalise, escapeHtml } from "./render.js";

const BULKO = "https://bulko.io/api/v1";
const DAY = 86400;
const CONFIRM_TTL = 3 * DAY;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const CONSENT_TEXT =
  "Yes, email me the free Demo Checklist, the free Blueprint samples and the short series of emails from GetMyAgency about the Blueprint. I can unsubscribe at any time using the link in any email.";

// ---------- helpers ----------
const now = () => Math.floor(Date.now() / 1000);

function b64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg))));
}
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export async function subscriberId(email) {
  return (await sha256(email.trim().toLowerCase())).slice(0, 32);
}
export async function unsubscribeToken(env, id) {
  return (await hmac(env.TOKEN_SECRET, "unsub:" + id)).slice(0, 32);
}

function allowedOrigins(env) {
  return (env.ALLOWED_ORIGINS || "https://getmyagency.co.uk,https://www.getmyagency.co.uk").split(",").map(s => s.trim()).filter(Boolean);
}
function corsHeaders(req, env) {
  const origin = req.headers.get("Origin") || "";
  const h = { Vary: "Origin" };
  if (allowedOrigins(env).includes(origin)) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "Content-Type";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}
function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra } });
}
function page(title, message, status = 200, checklist = false) {
  const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)} | GetMyAgency</title>
<style>body{margin:0;background:#0d0e10;color:#fff;font:17px/1.55 Arial,Helvetica,sans-serif}main{max-width:560px;margin:0 auto;padding:56px 22px}.brand{font-weight:bold;letter-spacing:1px;margin-bottom:28px}.brand span{color:#ffda17}h1{font-size:30px;line-height:1.15;margin:0 0 16px}a.btn{display:inline-block;margin-top:14px;background:#ffda17;color:#111;font-weight:bold;text-decoration:none;padding:13px 20px;border-radius:6px}p{color:#e6e4dc}a.btn.secondary{background:transparent;border:1px solid #ffda17;color:#ffda17}</style></head>
<body><main><div class="brand">GETMY<span>AGENCY</span></div><h1>${escapeHtml(title)}</h1><p>${message}</p>${checklist ? '<a class="btn" href="https://getmyagency.co.uk/free/demo-checklist.pdf">Download the Demo Checklist (PDF) &rarr;</a><br><a class="btn secondary" href="https://getmyagency.co.uk/shop/#inside">Read the free samples &rarr;</a>' : '<a class="btn" href="https://getmyagency.co.uk/shop/#inside">Read the free samples &rarr;</a>'}</main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

// ---------- storage (D1) ----------
async function getSub(env, id) {
  return env.DB.prepare("SELECT * FROM subscribers WHERE id = ?").bind(id).first();
}
async function logEvent(env, id, event, detail = null) {
  await env.DB.prepare("INSERT INTO events (subscriber_id, event, detail, created_at) VALUES (?, ?, ?, ?)").bind(id, event, detail, now()).run();
}

// ---------- Bulko ----------
function sendMode(env) {
  return ["off", "test", "live"].includes(env.SEND_MODE) ? env.SEND_MODE : "off";
}
function mayEmail(env, email) {
  const mode = sendMode(env);
  if (mode === "off") return false;
  if (mode === "live") return true;
  const allow = (env.TEST_RECIPIENTS || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  return allow.includes(email.toLowerCase());
}
async function bulko(env, method, path, body, headers = {}) {
  const res = await fetch(BULKO + path, {
    method,
    headers: { Authorization: "Bearer " + env.BULKO_API_KEY, "Content-Type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  return { status: res.status, ok: res.ok, data };
}
async function isSuppressed(env, email) {
  const r = await bulko(env, "GET", "/suppressions/check?email=" + encodeURIComponent(email));
  if (!r.ok) return null; // unknown
  return !!r.data?.suppressed;
}

function fillLinks(html, vars) {
  return personalise(html, vars);
}

async function launchEmail(env, sub, email, kind, idemKey) {
  if (!mayEmail(env, sub.email)) {
    await logEvent(env, sub.id, "send_skipped_mode_" + sendMode(env), kind);
    return { skipped: true };
  }
  const id = sub.id;
  const unsub = `${env.PUBLIC_BASE_URL}/unsubscribe?s=${id}&t=${await unsubscribeToken(env, id)}`;
  const vars = { first_name: sub.first_name || "", unsubscribe_url: unsub };
  const body = fillLinks(renderHtml(email, sequence.footer_note, { assetBase: env.EMAIL_ASSET_BASE || undefined }), { ...vars, first_name: escapeHtml(vars.first_name) });
  const payload = {
    name: ("GMA sample " + kind).slice(0, 100),
    subject: personalise(email.subject, vars),
    body,
    recipients: [{ email: sub.email }],
    from_email: sequence.sender.from_email,
    sender_name: sequence.sender.sender_name,
    reply_to: sequence.sender.reply_to,
    language: "en",
    enable_tracking: false,
  };
  const r = await bulko(env, "POST", "/campaigns/launch", payload, { "Idempotency-Key": idemKey });
  await env.DB.prepare("INSERT OR REPLACE INTO sends (subscriber_id, kind, campaign_id, status, http_status, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(id, kind, r.data?.id ?? null, r.ok ? (r.data?.status ?? "queued") : "error", r.status, now()).run();
  if (!r.ok) await logEvent(env, id, "send_error", kind + " http " + r.status + " " + (r.data?.error?.code || ""));
  return r;
}

// ---------- routes ----------
async function subscribe(req, env) {
  const cors = corsHeaders(req, env);
  let data = {};
  const ct = req.headers.get("Content-Type") || "";
  try {
    if (ct.includes("application/json")) data = await req.json();
    else { const f = await req.formData(); data = Object.fromEntries(f.entries()); }
  } catch { return json({ ok: false, error: "bad_request" }, 400, cors); }

  // Honeypot: bots fill the hidden "website" field. Pretend success, store nothing.
  if (data.website) return json({ ok: true, message: "check_email" }, 200, cors);

  const email = String(data.email || "").trim().toLowerCase();
  const first = String(data.first_name || "").trim().slice(0, 60).replace(/[<>{}]/g, "");
  const consent = data.consent === true || data.consent === "true" || data.consent === "on" || data.consent === "yes";
  if (!EMAIL_RE.test(email) || email.length > 254) return json({ ok: false, error: "invalid_email" }, 400, cors);
  if (!consent) return json({ ok: false, error: "consent_required" }, 400, cors);

  const ip = req.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = (await sha256("ip:" + ip + ":" + (env.TOKEN_SECRET || ""))).slice(0, 24);
  const t = now();
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM events WHERE event = 'signup_attempt' AND detail = ? AND created_at > ?").bind(ipHash, t - 3600).first();
  if ((recent?.n || 0) >= 8) return json({ ok: false, error: "too_many_requests" }, 429, cors);
  await logEvent(env, null, "signup_attempt", ipHash);

  const id = await subscriberId(email);
  const existing = await getSub(env, id);
  const generic = json({ ok: true, message: "check_email" }, 200, cors);

  if (existing && ["confirmed", "completed"].includes(existing.status)) return generic; // already on the list: no duplicate, no email
  if (existing && existing.status === "unsubscribed") { await logEvent(env, id, "signup_ignored_unsubscribed"); return generic; }
  if (existing && existing.status === "bounced") { await logEvent(env, id, "signup_ignored_bounced"); return generic; }

  // Stop suppressed addresses before starting a new sequence.
  if (sendMode(env) !== "off" && mayEmail(env, email)) {
    const sup = await isSuppressed(env, email);
    if (sup === true) {
      await logEvent(env, id, "signup_ignored_suppressed");
      return generic;
    }
  }

  // Single opt-in: the consented signup starts the sequence immediately.
  // Only a new or old pending record can be written, so concurrent requests cannot restart it.
  const written = await env.DB.prepare(`INSERT INTO subscribers (id, email, first_name, status, consent_text, consent_at, consent_source, confirm_token_hash, confirm_expires_at, confirm_sent_at, confirmed_at, next_step, next_send_at, created_at, updated_at)
    VALUES (?, ?, ?, 'confirmed', ?, ?, ?, NULL, NULL, NULL, ?, 1, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET first_name = excluded.first_name, status = 'confirmed', consent_text = excluded.consent_text, consent_at = excluded.consent_at,
    consent_source = excluded.consent_source, confirm_token_hash = NULL, confirm_expires_at = NULL, confirm_sent_at = NULL,
    confirmed_at = excluded.confirmed_at, next_step = 1, next_send_at = excluded.next_send_at, updated_at = excluded.updated_at
    WHERE subscribers.status = 'pending'`)
    .bind(id, email, first || null, CONSENT_TEXT, t, String(data.source || "shop-sample").slice(0, 60), t, t, t, t).run();
  if ((written?.meta?.changes ?? written?.changes ?? 0) === 0) return generic;
  await logEvent(env, id, "signup_confirmed");
  await runDue(env, id);
  return generic;
}

async function confirm(req, env, url) {
  const id = url.searchParams.get("s") || "";
  const token = url.searchParams.get("t") || "";
  if (!/^[0-9a-f]{32}$/.test(id) || !token) return page("That link isn't valid", "Please use the link in your confirmation email, or sign up again from the shop page.", 400);
  const sub = await getSub(env, id);
  if (!sub) return page("That link isn't valid", "Please sign up again from the shop page.", 404);
  if (["confirmed", "completed"].includes(sub.status)) return page("You're already signed up", "Download your free Demo Checklist below. The free samples are still available to read.", 200, true);
  if (sub.status === "unsubscribed") return page("You're unsubscribed", "This address has been removed from the list. Sign up again from the shop page if that was a mistake.", 410);
  const hash = await sha256(token);
  if (!sub.confirm_token_hash || !safeEqual(hash, sub.confirm_token_hash)) return page("That link isn't valid", "Please use the latest confirmation email, or sign up again from the shop page.", 400);
  const t = now();
  if (sub.confirm_expires_at && t > sub.confirm_expires_at) return page("That link has expired", "Confirmation links last 3 days. Please sign up again from the shop page.", 410);

  const confirmed = await env.DB.prepare("UPDATE subscribers SET status = 'confirmed', confirmed_at = ?, confirm_token_hash = NULL, next_step = 1, next_send_at = ?, updated_at = ? WHERE id = ? AND status = ? AND confirm_token_hash = ?").bind(t, t, t, id, sub.status, hash).run();
  if ((confirmed?.meta?.changes ?? confirmed?.changes ?? 0) === 0) return page("This link is no longer available", "Please check your inbox, or sign up again from the shop page.", 409);
  await logEvent(env, id, "confirmed");
  await runDue(env, id);
  return page("Thanks, you're confirmed", "Your free Demo Checklist and Blueprint samples are on their way to your inbox. You can download the checklist now.", 200, true);
}

async function unsubscribe(env, url) {
  const id = url.searchParams.get("s") || "";
  const tok = url.searchParams.get("t") || "";
  if (!/^[0-9a-f]{32}$/.test(id) || !safeEqual(tok, await unsubscribeToken(env, id))) return page("That link isn't valid", "To unsubscribe, use the link in any of our emails or reply with the word unsubscribe.", 400);
  const sub = await getSub(env, id);
  if (sub && sub.status !== "unsubscribed") {
    await env.DB.prepare("UPDATE subscribers SET status = 'unsubscribed', unsubscribed_at = ?, next_send_at = NULL, updated_at = ? WHERE id = ?").bind(now(), now(), id).run();
    await logEvent(env, id, "unsubscribed_via_link");
    if (sendMode(env) !== "off") await bulko(env, "POST", "/suppressions/add", { email: sub.email, stream: "marketing" });
  }
  return page("You're unsubscribed", "You won't get any more emails from this list.");
}

// Bulko webhook: keeps our list in step with Bulko unsubscribes, bounces and complaints.
async function bulkoWebhook(req, env) {
  const raw = await req.text();
  const sig = req.headers.get("Bulko-Signature") || "";
  if (env.BULKO_WEBHOOK_SECRET) {
    const parts = Object.fromEntries(sig.split(",").map(p => p.trim().split("=", 2)));
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.BULKO_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const mac = [...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(parts.t + "." + raw)))].map(b => b.toString(16).padStart(2, "0")).join("");
    const fresh = Math.abs(now() - Number(parts.t)) < 3600;
    if (!fresh || !safeEqual(mac, parts.v1 || "")) return json({ ok: false }, 401);
  } else return json({ ok: false, error: "webhook_not_configured" }, 404);
  let evt;
  try { evt = JSON.parse(raw); } catch { return json({ ok: false }, 400); }
  const email = String(evt?.data?.email || "").toLowerCase();
  if (email && ["unsubscribed", "bounced", "complained"].includes(evt.type)) {
    if (evt.type === "bounced" && evt.data?.bounce_type && evt.data.bounce_type !== "hard") return json({ ok: true });
    const id = await subscriberId(email);
    const status = evt.type === "unsubscribed" ? "unsubscribed" : "bounced";
    await env.DB.prepare("UPDATE subscribers SET status = ?, next_send_at = NULL, unsubscribed_at = ?, updated_at = ? WHERE id = ? AND status != 'unsubscribed'").bind(status, now(), now(), id).run();
    await logEvent(env, id, "bulko_" + evt.type, evt.id || null);
  }
  return json({ ok: true });
}

// ---------- scheduler ----------
export async function runDue(env, onlyId = null) {
  const t = now();
  const seqOn = String(env.SEQUENCE_ENABLED ?? "true") !== "false";
  const q = onlyId
    ? env.DB.prepare("SELECT * FROM subscribers WHERE id = ? AND status = 'confirmed' AND next_send_at IS NOT NULL AND next_send_at <= ?").bind(onlyId, t)
    : env.DB.prepare("SELECT * FROM subscribers WHERE status = 'confirmed' AND next_send_at IS NOT NULL AND next_send_at <= ? ORDER BY next_send_at LIMIT 50").bind(t);
  const { results } = await q.all();
  const summary = { due: results.length, sent: 0, stopped: 0, skipped: 0, errors: 0 };
  for (const sub of results) {
    const step = sub.next_step || 1;
    const email = sequence.emails.find(e => e.step === step);
    if (!email) { await env.DB.prepare("UPDATE subscribers SET status = 'completed', next_send_at = NULL, updated_at = ? WHERE id = ?").bind(t, sub.id).run(); continue; }
    if (step > 1 && !seqOn) { summary.skipped++; continue; }

    if (sendMode(env) !== "off" && mayEmail(env, sub.email)) {
      const sup = await isSuppressed(env, sub.email);
      if (sup === true) {
        await env.DB.prepare("UPDATE subscribers SET status = 'unsubscribed', unsubscribed_at = ?, next_send_at = NULL, updated_at = ? WHERE id = ?").bind(t, t, sub.id).run();
        await logEvent(env, sub.id, "stopped_suppressed_in_bulko", "step " + step);
        summary.stopped++;
        continue;
      }
    }
    const r = await launchEmail(env, sub, email, "email " + step + " " + sub.id.slice(0, 8), `gma-sample-s${step}-${sub.id}-${sub.confirmed_at}`);
    if (r.skipped) { summary.skipped++; continue; }
    if (!r.ok) { summary.errors++; continue; } // retry next cron run; Idempotency-Key prevents duplicates

    const next = sequence.emails.find(e => e.step === step + 1);
    if (next && seqOn) {
      await env.DB.prepare("UPDATE subscribers SET next_step = ?, next_send_at = ?, updated_at = ? WHERE id = ?").bind(next.step, sub.confirmed_at + next.day * DAY, t, sub.id).run();
    } else {
      await env.DB.prepare("UPDATE subscribers SET status = 'completed', next_step = ?, next_send_at = NULL, updated_at = ? WHERE id = ?").bind(step + 1, t, sub.id).run();
    }
    await logEvent(env, sub.id, "sent_step_" + step, r.data?.id ? "campaign " + r.data.id : null);
    summary.sent++;
  }
  return summary;
}

// Delete unconfirmed signups 30 days after their latest signup attempt,
// together with their related send and event records. Rate-limit IP hashes are kept for 1 day.
export async function cleanupExpired(env) {
  const t = now();
  const cutoff = t - 30 * DAY;
  const stale = "SELECT id FROM subscribers WHERE status = 'pending' AND COALESCE(confirm_sent_at, updated_at, created_at) < ?";
  await env.DB.prepare("DELETE FROM sends WHERE subscriber_id IN (" + stale + ")").bind(cutoff).run();
  await env.DB.prepare("DELETE FROM events WHERE subscriber_id IN (" + stale + ")").bind(cutoff).run();
  const res = await env.DB.prepare("DELETE FROM subscribers WHERE status = 'pending' AND COALESCE(confirm_sent_at, updated_at, created_at) < ?").bind(cutoff).run();
  await env.DB.prepare("DELETE FROM events WHERE event = 'signup_attempt' AND created_at < ?").bind(t - DAY).run();
  return { deletedPending: res?.meta?.changes ?? res?.changes ?? 0 };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req, env) });
    if (url.pathname === "/subscribe" && req.method === "POST") return subscribe(req, env);
    if (url.pathname === "/confirm" && req.method === "GET") return confirm(req, env, url);
    if (url.pathname === "/unsubscribe" && req.method === "GET") return unsubscribe(env, url);
    if (url.pathname === "/webhooks/bulko" && req.method === "POST") return bulkoWebhook(req, env);
    if (url.pathname === "/health") return json({ ok: true, send_mode: sendMode(env) });
    return json({ ok: false, error: "not_found" }, 404);
  },
  async scheduled(event, env, ctx) {
    const cleanup = cleanupExpired(env)
      .then(s => console.log("cleanupExpired", JSON.stringify(s)))
      .catch(e => console.error("cleanupExpired failed", String(e)));
    const sending = runDue(env).then(s => console.log("runDue", JSON.stringify(s)));
    ctx.waitUntil(Promise.all([cleanup, sending]));
  },
};
