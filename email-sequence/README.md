# GetMyAgency free-sample list + 5-email sequence (LIVE)

Live since 30 December 2026. The worker is deployed at https://getmyagency-sample-list.ezelife1.workers.dev and the signup form is on https://getmyagency.co.uk/shop/#inside.

## How it works
1. The shop page (`shop/index.html`, section `#inside`) shows a signup box under "Save all three samples".
   The samples stay readable without signing up (alongside, not gated).
2. The form posts email, optional first name and the consent tick to the separate worker
   `getmyagency-sample-list` (`POST /subscribe`).
3. The worker stores a valid signup with consent as `confirmed` in its own D1 database (single opt-in).
   Honeypot, rate limiting and suppression checks still apply.
4. Email 1 goes out straight away through Bulko, with the link to download the free Demo Checklist PDF
   at https://getmyagency.co.uk/free/demo-checklist.pdf. No separate confirmation email is sent.
   People with an old pending signup can still use an unexpired confirmation link (GET /confirm),
   which starts their sequence from that moment. They can also sign up again through the form.
5. A cron trigger every 15 minutes sends emails 2-5 when due: day 2, 4, 7 and 9 after signup.
   Before each send the worker checks Bulko's suppression list, so anyone who used Bulko's unsubscribe
   link, bounced or complained gets nothing more.
6. Unsubscribe: Bulko adds its own one-click unsubscribe to every campaign email. The worker also has
   `/unsubscribe` and can receive Bulko webhooks at `/webhooks/bulko`.

## Sender
Emails are sent from **Kieran from GetMyAgency <hello@outreach.getmywebsite.uk>**, using the sending domain already verified in Bulko.
Replies go to **hello@getmyagency.co.uk**. No additional sending domain is needed for this sequence.

## Safety switches (worker/wrangler.toml)
- `SEND_MODE = "off"` (default): store signups, send nothing.
- `SEND_MODE = "test"`: only send to `TEST_RECIPIENTS` (hello@getmyagency.co.uk).
- `SEND_MODE = "live"`: normal sending.

## Files
- `emails/sequence.json`, `emails/EMAILS.md`: the 5 emails.
- `worker/`: worker.js, render.js, sequence.js, schema.sql, wrangler.toml.
- `site/`: the form HTML/CSS/JS that was added to the shop page.
- `tests/e2e.mjs`: local end-to-end test with Bulko mocked (no email sent).
- `preview/`: rendered emails and screenshots of the form.

## Not connected to
GetMyCRM, its workers, tokens, existing Bulko campaigns, routines or GetMyWebsite prospecting.

## Branded email template
Images live at the repository root in `email-assets/`, so after merging they are served from
https://getmyagency.co.uk/email-assets/. Preview HTML files use the branch's raw.githubusercontent.com URLs.
To regenerate previews: `node tests/render-previews.mjs && node tests/shot-emails.mjs`.
The worker sends the HTML design. A plain-text version is generated and saved for each email, but Bulko's
campaign API accepts only one body, so it does not document sending HTML and plain text together.

## Data clean-up
The worker's 15-minute cron deletes old pending signups from the previous double opt-in process 30 days after the latest signup attempt, plus their send and event records, and deletes rate-limit IP hashes older than 24 hours.
