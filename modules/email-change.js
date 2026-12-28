/* Landing page for the two email-change confirmation links mailed by auth-email-relay. The token rides in the URL
   fragment (never sent to a server) and is spent only when the button is pressed, so a mail scanner that opens the
   link cannot use it up. */
(function () {
  "use strict";
  if (!/[?&]emailchange=1/.test(location.search)) return;
  var token = decodeURIComponent((location.hash.match(/token_hash=([^&]+)/) || [])[1] || "");
  history.replaceState(null, "", "/?emailchange=1");
  // the second link can arrive in this same tab, where only the fragment changes and nothing reloads on its own
  window.addEventListener("hashchange", function () { if (/token_hash=/.test(location.hash)) location.reload(); });

  function add(parent, tag, css, text) {
    var n = document.createElement(tag);
    n.style.cssText = css;
    if (text) n.textContent = text;
    parent.appendChild(n);
    return n;
  }
  var back = add(document.body, "div", "position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);padding:20px");
  back.id = "emailChange";
  var card = add(back, "div", "max-width:400px;width:100%;box-sizing:border-box;padding:28px;border-radius:16px;text-align:center;background:var(--bg,#FAFAF9);color:var(--text,#0F1111)");
  add(card, "h2", "margin:0 0 10px;font-size:20px", "Confirm your new email");
  var note = add(card, "p", "margin:0 0 18px;font-size:14px;line-height:1.5", "Press the button to confirm the change from this address.");
  note.id = "emailChangeNote";
  var go = add(card, "button", "width:100%;padding:12px;border:0;border-radius:10px;cursor:pointer;font-weight:700;background:#14646B;color:#fff", "Confirm email change");
  go.id = "emailChangeGo";

  function finish(text) {
    note.textContent = text;
    go.textContent = "Continue";
    go.disabled = false;
    go.onclick = function () { location.replace("/"); };
  }
  if (!token) return finish("This link is incomplete. Open it again from the email, or request a new one in Settings.");
  go.onclick = function () {
    go.disabled = true;
    sb.auth.verifyOtp({ token_hash: token, type: "email_change" }).then(function (r) {
      if (r.error) return finish("This link has expired or was already used. Request a new one in Settings, under Account.");
      finish(r.data && r.data.session ? "Your email is changed. Use the new address to sign in from now on."
        : "Confirmed. Now open the link sent to your other address to finish the change.");
    }).catch(function () { finish("Could not confirm — check your connection and open the link again."); });
  };
})();
