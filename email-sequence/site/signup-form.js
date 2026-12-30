/* GetMyAgency free-sample signup (draft). Set ENDPOINT to the deployed worker URL before going live. */
(function () {
  var ENDPOINT = window.GMA_SIGNUP_ENDPOINT || "https://getmyagency-sample-list.ezelife1.workers.dev/subscribe";
  var form = document.getElementById("gma-signup");
  if (!form) return;
  var status = form.querySelector(".gma-status");
  var button = form.querySelector("button[type=submit]");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { status.textContent = "Please enter a valid email address."; form.email.focus(); return; }
    if (!form.consent.checked) { status.textContent = "Please tick the box so I know you're happy to receive the emails."; form.consent.focus(); return; }
    button.disabled = true;
    status.textContent = "Sending…";
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, first_name: form.first_name.value.trim(), consent: true, website: form.website.value, source: "shop-sample" })
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (res.ok && res.d.ok) {
          form.querySelectorAll("input,button").forEach(function (el) { el.disabled = true; });
          status.textContent = "Thanks! Please check your inbox and click the confirmation link. If it's not there, look in spam or junk.";
        } else {
          button.disabled = false;
          status.textContent = res.d && res.d.error === "too_many_requests" ? "Too many tries. Please try again in a little while." : "Sorry, that didn't work. Please try again, or email hello@getmyagency.co.uk.";
        }
      }).catch(function () {
        button.disabled = false;
        status.textContent = "Sorry, that didn't work. Please try again, or email hello@getmyagency.co.uk.";
      });
  });
})();
