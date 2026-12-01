/* Dedicated Skills page: own overlay (dv-root pattern) listing the user's skills with
   create / enable / disable / delete. Enabled state is per-device (localStorage). Loaded after skills.js. */
(function (root) {
  "use strict";
  if (typeof document === "undefined") return;
  var KEY = "ai_skills_disabled";
  var el = null, skills = [], st = { loading: true, error: "", editing: null, notice: "" }, lastFocus = null;

  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML; }
  function disabled() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function setDisabled(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function isOn(id) { return disabled().indexOf(id) === -1; }
  function toggle(id) {
    var a = disabled(), i = a.indexOf(id);
    if (i === -1) a.push(id); else a.splice(i, 1);
    setDisabled(a);
  }
  function css() {
    if (document.querySelector('link[href*="skills-page.css"]')) return;
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/modules/skills-page.css"; document.head.appendChild(l);
  }
  function load() {
    st.loading = true; st.error = ""; render();
    var V = root.SkillsV1;
    if (!V) { st.loading = false; st.error = "Skills are unavailable right now."; return render(); }
    V.list().then(function (l) { skills = l; st.loading = false; render(); })
      .catch(function (e) { st.loading = false; st.error = (e && e.message) || "Could not load skills."; render(); });
  }
  function form() {
    var s = st.editing;
    return '<div class="sp-card"><div class="sp-fields">' +
      '<label>Name<input data-f="name" maxlength="80" value="' + esc(s.name) + '"></label>' +
      '<label>Description<input data-f="description" value="' + esc(s.description) + '"></label>' +
      '<label>Instructions<textarea data-f="instructions" rows="6">' + esc(s.instructions) + '</textarea></label></div>' +
      (st.error ? '<div class="sp-err" role="alert">' + esc(st.error) + '</div>' : '') +
      '<div class="sp-row"><button class="sp-btn sp-pri" data-act="save">Save skill</button><button class="sp-btn" data-act="cancel">Cancel</button></div></div>';
  }
  function view() {
    if (st.editing) return form();
    var h = '<div class="sp-row"><button class="sp-btn sp-pri" data-act="new">New skill</button></div>';
    if (st.notice) h += '<div class="sp-note">' + esc(st.notice) + '</div>';
    if (st.loading) return h + '<div class="sp-skel"></div><div class="sp-skel"></div><div class="sp-skel"></div>';
    if (st.error) return h + '<div class="sp-err" role="alert">' + esc(st.error) + ' <button class="sp-btn" data-act="retry">Retry</button></div>';
    if (!skills.length) return h + '<div class="sp-empty">No skills yet. Create one to reuse instructions across chats.</div>';
    return h + skills.map(function (s) {
      var on = isOn(s.id);
      return '<div class="sp-card" data-id="' + esc(s.id) + '"><div class="sp-row"><div class="sp-grow"><div class="sp-name">' + esc(s.name) + '</div>' +
        '<div class="sp-desc">' + esc(s.description) + '</div></div>' +
        '<label class="sp-sw"><input type="checkbox" data-act="toggle"' + (on ? " checked" : "") + ' aria-label="Enable ' + esc(s.name) + '"><span>' + (on ? "Enabled" : "Disabled") + '</span></label></div>' +
        '<div class="sp-row"><button class="sp-btn" data-act="use"' + (on ? "" : " disabled") + '>Use in chat</button><button class="sp-btn" data-act="edit">Edit</button><button class="sp-btn" data-act="del">Delete</button></div></div>';
    }).join("");
  }
  function render() { if (el) el.querySelector(".sp-body").innerHTML = view(); }
  function find(id) { for (var i = 0; i < skills.length; i++) if (skills[i].id === id) return skills[i]; return null; }
  function onClick(ev) {
    var t = ev.target.closest("[data-act],.sp-x"); if (!t) return;
    if (t.classList.contains("sp-x")) return close();
    var card = t.closest("[data-id]"), id = card && card.getAttribute("data-id"), a = t.dataset.act, V = root.SkillsV1;
    if (a === "new") { st.editing = { name: "", description: "", instructions: "" }; st.error = ""; render(); }
    else if (a === "cancel") { st.editing = null; st.error = ""; render(); }
    else if (a === "retry") load();
    else if (a === "edit") { st.editing = Object.assign({ id: id }, find(id)); st.error = ""; render(); }
    else if (a === "toggle") { toggle(id); render(); }
    else if (a === "use") { var s = find(id); if (s && V) { close(); V.useInChat(s); } }
    else if (a === "del") {
      if (!root.confirm("Delete this skill?")) return;
      V.remove(id).then(function () { st.notice = "Skill deleted."; load(); }).catch(function (e) { st.notice = e.message; render(); });
    } else if (a === "save") {
      var v = {}; el.querySelectorAll("[data-f]").forEach(function (i) { v[i.dataset.f] = i.value; });
      var chk = V.validateSkillInput(v);
      if (!chk.ok) { st.error = chk.error; return render(); }
      var cur = st.editing;
      V.save(Object.assign({}, cur, v), cur.id).then(function () { st.editing = null; st.error = ""; st.notice = "Skill saved."; load(); })
        .catch(function (e) { st.error = e.message; render(); });
    }
  }
  function onKey(e) { if (e.key === "Escape" && el) close(); }
  function open() {
    if (el) return;
    lastFocus = document.activeElement; css();
    el = document.createElement("div"); el.className = "sp-root";
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Skills");
    el.innerHTML = '<div class="sp-head"><div class="sp-grow"><h2>Skills</h2><div class="sp-desc">Reusable instructions you can enable and use in chat</div></div><button class="sp-x" aria-label="Close">×</button></div><div class="sp-body"></div>';
    (document.getElementById("moduleRoot") || document.body).appendChild(el);
    el.addEventListener("click", onClick); document.addEventListener("keydown", onKey);
    st = { loading: true, error: "", editing: null, notice: "" };
    el.querySelector(".sp-x").focus(); load();
  }
  function close() {
    if (!el) return;
    document.removeEventListener("keydown", onKey); el.remove(); el = null;
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) { try { lastFocus.focus(); } catch (e) {} }
  }
  root.SkillsUI = { open: open, close: close };
  root.SkillsPage = { open: open, close: close, isEnabled: isOn };
})(typeof window !== "undefined" ? window : globalThis);
