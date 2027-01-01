// open-models.js — which newly released open-weight models go into the menu. Pure rules, no network.
export const RULES = { minIndex: 28, maxOutPerMillion: 5, minDaysBeforeExpiry: 30, cap: 8 };
const aaOf = (m) => Number(m?.benchmarks?.artificial_analysis?.intelligence_index) || 0;
const perMillion = (v) => Number(v) * 1e6;
export const makerOf = (id) => String(id).split("/")[0];

/** catalog: OpenRouter /models rows. offered: Set of ids already hard-coded in the menu and router. */
export function pickOpenModels(catalog, offered, now = Date.now(), rules = RULES) {
  const offeredBest = {};
  for (const m of catalog) if (offered.has(m.id)) offeredBest[makerOf(m.id)] = Math.max(offeredBest[makerOf(m.id)] || 0, aaOf(m));
  const best = {};
  for (const m of catalog) {
    const out = perMillion(m?.pricing?.completion), inp = perMillion(m?.pricing?.prompt), aa = aaOf(m);
    if (offered.has(m.id) || m.is_open_weight !== true || !m.hugging_face_id) continue;
    if (!/^[a-z0-9._-]+\/[a-z0-9._-]+$/i.test(m.id)) continue; // no ":free" style variants or "~latest" aliases
    if (!(m.architecture?.output_modalities || []).includes("text")) continue;
    if (aa < rules.minIndex || !(out > 0) || out > rules.maxOutPerMillion) continue;
    if (m.expiration_date && Date.parse(m.expiration_date) - now < rules.minDaysBeforeExpiry * 86400000) continue;
    const maker = makerOf(m.id);
    if (aa <= (offeredBest[maker] || 0)) continue; // the menu already has this maker's equal or better model
    const row = { id: m.id, maker, label: String(m.name || m.id).replace(/^[^:]{1,40}:\s*/, ""), aa_index: aa,
      in_price: Math.round(inp * 1000) / 1000, out_price: Math.round(out * 1000) / 1000, hf_id: m.hugging_face_id, created: Number(m.created) || 0 };
    const have = best[maker];
    if (!have || row.aa_index > have.aa_index || (row.aa_index === have.aa_index && row.created > have.created)) best[maker] = row;
  }
  return Object.values(best).sort((a, b) => b.aa_index - a.aa_index || b.created - a.created).slice(0, rules.cap);
}
