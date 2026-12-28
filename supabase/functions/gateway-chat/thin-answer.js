// What replaces a missing writer draft. A short answer ("391") is an answer and stays. Search snippets are not an
// answer, so they are served only when there is no live-search answer and the backup model produced nothing.
export async function rescueDraft(draft, { minLen, live, digest, model }) {
  const cur = String(draft || "").trim();
  if (cur.length >= minLen) return null;
  const text = String(live || "").trim();
  if (text.length > cur.length && !/\d/.test(cur.replace(/\[\d+\]/g, ""))) return { text, source: "live_search_text" };
  if (cur) return null;
  const rewritten = await model();
  if (rewritten) return { text: rewritten, source: "reliable_model" };
  return digest ? { text: digest, source: "findings_digest" } : null;
}
