/* thread-sync.js — how local history meets the server. It only ever adds. The local copy can be trimmed to fit browser
   storage, so it is never treated as the full record, and nothing on the server is deleted to match it. */
(function (root) {
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  // Threads the server does not have at all. If that cannot be checked, none are reported.
  async function localOnly(sb, threads) {
    var cand = threads.filter(function (t) { return !t.incognito && t.messages && t.messages.length; });
    var ids = cand.map(function (t) { return String(t.id); }).filter(function (i) { return UUID.test(i); });
    var have = new Set();
    for (var i = 0; i < ids.length; i += 100) {
      var r = await sb.from("threads").select("id").in("id", ids.slice(i, i + 100));
      if (r.error) return [];
      (r.data || []).forEach(function (x) { have.add(x.id); });
    }
    return cand.filter(function (t) { return !have.has(t.id); });
  }

  // Returns how many turns the server was missing.
  async function pushMessages(sb, t) {
    var rows = t.messages.map(function (m) { return { role: m.role, content: m.content, sources: m.sources || null, related: m.related || null }; });
    var added = 0;
    for (var i = 0; i < rows.length; i += 20) {
      var r = await sb.rpc("thread_sync", { p_thread: t.id, p_rows: rows.slice(i, i + 20) });
      if (r.error) break;
      added += r.data || 0;
    }
    return added;
  }

  // The server's copy of a thread, for when the local one may be partial. Null keeps the local copy.
  async function fullMessages(sb, t) {
    if (t.messages.length > 4 && !t.partial) return null;
    var r = await sb.from("thread_messages").select("role,content,sources,related").eq("thread_id", t.id).order("created_at", { ascending: true });
    if (r.error || !r.data || r.data.length < t.messages.length || !r.data.length) return null;
    return r.data.map(function (m) { return { role: m.role, content: m.content, sources: m.sources, related: m.related }; });
  }

  root.ThreadSync = { localOnly: localOnly, pushMessages: pushMessages, fullMessages: fullMessages };
})(typeof window !== "undefined" ? window : globalThis);
