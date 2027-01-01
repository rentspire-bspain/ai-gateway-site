// The rules for which new open-weight models reach the menu. Run: node qa/open-models.test.mjs
import assert from "node:assert";
import { pickOpenModels } from "../supabase/functions/_shared/open-models.js";
const now = Date.parse("2027-01-01T00:00:00Z");
const m = (id, aa, extra = {}) => ({ id, name: "Maker: " + id.split("/")[1], is_open_weight: true, hugging_face_id: "hf/" + id, created: 1, architecture: { output_modalities: ["text"] },
  pricing: { prompt: "0.000001", completion: "0.000002" }, benchmarks: { artificial_analysis: { intelligence_index: aa } }, ...extra });
const catalog = [
  m("a/offered", 32), m("a/newer", 37), m("a/older", 31), m("b/big", 40), m("b/small", 34), m("c/weak", 20),
  m("d/closed", 60, { is_open_weight: false }), m("e/noweights", 60, { hugging_face_id: "" }), m("f/pricey", 50, { pricing: { prompt: "0.00001", completion: "0.00006" } }),
  m("g/expiring", 45, { expiration_date: "2027-01-04" }), m("h/free:free", 45), m("~i/latest", 45), m("j/image", 45, { architecture: { output_modalities: ["image"] } }),
];
const picks = pickOpenModels(catalog, new Set(["a/offered"]), now);
assert.deepStrictEqual(picks.map((p) => p.id), ["b/big", "a/newer"]);
assert.strictEqual(picks[0].label, "big"); assert.strictEqual(picks[0].out_price, 2);
assert.strictEqual(pickOpenModels(catalog, new Set(["a/offered"]), now, { minIndex: 28, maxOutPerMillion: 5, minDaysBeforeExpiry: 30, cap: 1 }).length, 1);
console.log("open-models: PASS (4 assertions)");
