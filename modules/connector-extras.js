/* connector-extras.js — no-API connector scaffolds:
   - Fireflies.ai: upload a transcript file -> context_documents (source "fireflies-upload").
   - Plaid subscription audit: guided flow from pasted/uploaded statements ("Plaid auto-sync coming"). */
(function (root) {
  "use strict";
  var doc = root && root.document;
  var MAX_BYTES = 1500000, MAX_CHARS = 100000;

  function el(tag, cls, text) { var n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  // ---- pure helpers (unit-testable) ----
  function cleanTranscript(raw, name) {
    var t = String(raw || "").replace(/\r/g, "");
    if (/\.vtt$/i.test(name || "") || /^WEBVTT/.test(t)) t = t.replace(/^WEBVTT.*\n/, "");
    if (/\.(vtt|srt)$/i.test(name || "") || /^WEBVTT/.test(t)) {
      t = t.replace(/^\d+\s*$/gm, "").replace(/^\d{1,2}:\d{2}:\d{2}[.,]\d{3}\s*-->.*$/gm, "");
    }
    return t.replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_CHARS);
  }
  function transcriptRow(userId, name, raw) {
    var content = cleanTranscript(raw, name);
    if (!content) return null;
    return { user_id: userId, source: "fireflies-upload", title: ("Meeting transcript: " + String(name || "untitled").replace(/\.[a-z0-9]+$/i, "")).slice(0, 200), content: content, source_url: null, message_id: null };
  }
  function subscriptionAuditPrompt(statementText) {
    return "You are auditing my subscriptions from the statement text below (provided by me; no bank link). " +
      "1) Categorize every recurring charge (streaming, software, cloud, news, fitness, other) in a table: merchant, amount, cadence, annual cost. " +
      "2) Flag duplicates, price hikes, unused-looking or overlapping services, and trials that converted. " +
      "3) Recommend what to cancel or downgrade with estimated yearly savings and a cheaper or free alternative. " +
      "4) Draft a short, polite cancellation letter for each recommended cancellation (placeholders for account details). " +
      "Cite sources for cancellation steps where possible.\n\nSTATEMENTS:\n" + String(statementText || "").slice(0, 60000);
  }

  function readFile(file) {
    return new Promise(function (res, rej) {
      if (file.size > MAX_BYTES) return rej(new Error("File too large (max 1.5 MB)."));
      var r = new root.FileReader(); r.onload = function () { res(String(r.result || "")); }; r.onerror = function () { rej(new Error("Could not read file.")); }; r.readAsText(file);
    });
  }
  function note(host, msg, kind) { host.textContent = msg; host.className = "cn-sub " + (kind === "err" ? "warn" : kind === "ok" ? "on" : ""); }

  function firefliesCard() {
    var c = el("div", "cn-card"); c.setAttribute("data-provider", "fireflies");
    var head = el("div", "cn-head"), t = el("div", "cn-titles");
    t.appendChild(el("div", "cn-title", "Fireflies.ai"));
    t.appendChild(el("div", "cn-sub", "Transcript upload (live OAuth sync coming)"));
    head.appendChild(t); c.appendChild(head);
    c.appendChild(el("div", "cn-note", "Export a transcript from Fireflies (.txt, .vtt, .srt, .md) and upload it. Then ask: \u201cWhat action items came out of the Tuesday sync?\u201d"));
    var inp = el("input"); inp.type = "file"; inp.accept = ".txt,.vtt,.srt,.md,text/plain"; inp.multiple = true; inp.setAttribute("aria-label", "Upload meeting transcripts");
    var status = el("div", "cn-sub"); status.setAttribute("role", "status");
    inp.addEventListener("change", function () {
      var files = Array.prototype.slice.call(inp.files || []);
      if (!files.length) return;
      if (typeof sb === "undefined" || typeof currentUser === "undefined" || !currentUser) return note(status, "Sign in to upload transcripts.", "err");
      note(status, "Uploading\u2026");
      Promise.all(files.map(function (f) { return readFile(f).then(function (raw) { return transcriptRow(currentUser.id, f.name, raw); }); })).then(function (rows) {
        rows = rows.filter(Boolean);
        if (!rows.length) throw new Error("No readable text found.");
        return sb.from("context_documents").insert(rows).then(function (r) {
          if (r && r.error) throw new Error(r.error.message || "Database rejected the upload.");
          note(status, rows.length + " transcript" + (rows.length > 1 ? "s" : "") + " added. Ask about your meetings in chat.", "ok");
        });
      }).catch(function (e) { note(status, e.message || "Upload failed.", "err"); });
      inp.value = "";
    });
    c.appendChild(inp); c.appendChild(status);
    return c;
  }

  function plaidCard() {
    var c = el("div", "cn-card"); c.setAttribute("data-provider", "plaid");
    var head = el("div", "cn-head"), t = el("div", "cn-titles");
    t.appendChild(el("div", "cn-title", "Subscription audit"));
    t.appendChild(el("div", "cn-sub", "Plaid auto-sync coming \u2014 works today from your statements"));
    head.appendChild(t); c.appendChild(head);
    c.appendChild(el("div", "cn-note", "Paste statement lines or upload a CSV/text export. Nothing is linked to your bank."));
    var ta = el("textarea"); ta.rows = 5; ta.placeholder = "e.g. 2026-11-03 NETFLIX.COM  15.49"; ta.setAttribute("aria-label", "Statement text"); ta.style.cssText = "width:100%;box-sizing:border-box";
    var inp = el("input"); inp.type = "file"; inp.accept = ".csv,.txt,text/plain"; inp.setAttribute("aria-label", "Upload statement");
    inp.addEventListener("change", function () { var f = inp.files && inp.files[0]; if (f) readFile(f).then(function (x) { ta.value = x.slice(0, 60000); }).catch(function (e) { note(status, e.message, "err"); }); });
    var btn = el("button", "stg-btn", "Run subscription audit"); btn.type = "button";
    var status = el("div", "cn-sub"); status.setAttribute("role", "status");
    btn.addEventListener("click", function () {
      if (!ta.value.trim()) return note(status, "Add statement text first.", "err");
      var q = subscriptionAuditPrompt(ta.value);
      if (typeof root.submitQuery === "function") { try { root.submitQuery(q); note(status, "Audit started.", "ok"); } catch (e) { note(status, "Could not start the audit.", "err"); } }
      else root.location.href = "/?prompt=" + encodeURIComponent(q.slice(0, 1500));
    });
    c.appendChild(ta); c.appendChild(inp); c.appendChild(btn); c.appendChild(status);
    return c;
  }

  function cards() { var w = el("div", "cn-extras"); w.appendChild(firefliesCard()); w.appendChild(plaidCard()); return w; }

  var api = { cards: cards, cleanTranscript: cleanTranscript, transcriptRow: transcriptRow, subscriptionAuditPrompt: subscriptionAuditPrompt };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ConnectorExtras = api;
})(typeof window !== "undefined" ? window : this);
