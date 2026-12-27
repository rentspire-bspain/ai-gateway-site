// support@boundview.com -> the owner's mailbox. Resend inbound webhook (event email.received).
// The webhook signature is verified, the stored message is read back from Resend (never trusted from the payload),
// and re-sent from support@boundview.com, to support@ with a hidden copy to the owner, Reply-To the original sender.
const enc = new TextEncoder();
const API = "https://api.resend.com";
const FROM_ADDR = "support@boundview.com";

async function validSignature(secret: string, h: Headers, raw: string): Promise<boolean> {
  const id = h.get("svix-id") || "", ts = h.get("svix-timestamp") || "", sigs = h.get("svix-signature") || "";
  if (!secret || !id || !ts || !sigs || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const keyBytes = Uint8Array.from(atob(secret.replace(/^whsec_/, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  for (const part of sigs.split(" ")) {
    const [v, b64] = part.split(",");
    if (v !== "v1" || !b64) continue;
    try {
      if (await crypto.subtle.verify("HMAC", key, Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), enc.encode(`${id}.${ts}.${raw}`))) return true;
    } catch (_e) { /* malformed signature */ }
  }
  return false;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const addrOf = (s: string) => (s.match(/<([^<>]+)>/)?.[1] ?? s).trim().toLowerCase();

// Settings live in gateway_config (service-role only, row-level security with no policies); env vars override.
let cfgCache: Record<string, string> | null = null;
async function config(): Promise<Record<string, string>> {
  if (cfgCache) return cfgCache;
  const url = Deno.env.get("SUPABASE_URL"), k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const r = await fetch(`${url}/rest/v1/gateway_config?key=in.(support_inbound_secret,support_forward_to,support_inbound_key)&select=key,value`, { headers: { apikey: k, Authorization: `Bearer ${k}` }, signal: AbortSignal.timeout(8_000) });
  if (!r.ok) throw new Error(`config read ${r.status}`);
  const out = Object.fromEntries((await r.json()).map((x: any) => [x.key, x.value]));
  if (out.support_inbound_secret && out.support_forward_to) cfgCache = out;
  return out;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  const raw = await req.text();
  if (!req.headers.get("svix-signature")) return new Response("bad signature", { status: 401 });
  let cfg: Record<string, string>;
  try { cfg = await config(); } catch (e) { console.warn("support-inbound", String(e).slice(0, 120)); return new Response("not configured", { status: 500 }); }
  if (!(await validSignature(Deno.env.get("RESEND_INBOUND_SECRET") || cfg.support_inbound_secret || "", req.headers, raw))) return new Response("bad signature", { status: 401 });
  let ev: any; try { ev = JSON.parse(raw); } catch (_e) { return new Response("bad json", { status: 400 }); }
  if (ev?.type !== "email.received") return new Response("ignored", { status: 200 });
  const id = String(ev?.data?.email_id || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("bad id", { status: 400 });
  const forwardTo = Deno.env.get("SUPPORT_FORWARD_TO") || cfg.support_forward_to || "";
  const key = Deno.env.get("RESEND_INBOUND_KEY") || cfg.support_inbound_key || Deno.env.get("RESEND_API_KEY") || ""; // reading inbound mail needs a full-access key
  if (!forwardTo || !key) return new Response("not configured", { status: 500 });
  const auth = { Authorization: `Bearer ${key}` };

  const mr = await fetch(`${API}/emails/receiving/${id}`, { headers: auth, signal: AbortSignal.timeout(20_000) });
  if (!mr.ok) { console.warn("support-inbound read failed", mr.status); return new Response("read failed", { status: 500 }); } // Resend retries
  const m = await mr.json();
  const rcpts = [...(m.to || []), ...(m.cc || []), ...(m.bcc || []), ...(m.received_for || [])].map((s: string) => addrOf(String(s)));
  // only the published address; anything else sent to the domain is dropped
  if (!rcpts.includes(FROM_ADDR)) return new Response("not for support", { status: 200 });
  const sender = String(m.headers?.from || m.from || "unknown");
  if (addrOf(sender) === FROM_ADDR) return new Response("loop guard", { status: 200 });
  const replyTo = (Array.isArray(m.reply_to) && m.reply_to.length ? m.reply_to : [addrOf(String(m.from || sender))]);
  const name = sender.split("<")[0].replace(/["<>]/g, "").trim() || addrOf(sender);

  let attachments: any[] = [];
  if (Array.isArray(m.attachments) && m.attachments.length) {
    const ar = await fetch(`${API}/emails/receiving/${id}/attachments`, { headers: auth, signal: AbortSignal.timeout(20_000) });
    if (!ar.ok) return new Response("attachment list failed", { status: 500 });
    attachments = ((await ar.json()).data || []).map((a: any) => ({ filename: a.filename || "attachment", path: a.download_url, content_type: a.content_type }));
  }
  const auth3 = m.authentication ? `SPF ${m.authentication.spf}, DKIM ${m.authentication.dkim}, DMARC ${m.authentication.dmarc}` : "not checked";
  const note = `Sent to ${FROM_ADDR} by ${sender} (sender checks: ${auth3})`;
  const send = (att: any[], extra: string) => fetch(`${API}/emails`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json", "Idempotency-Key": `support-fwd-${id}${att.length ? "" : "-na"}` },
    body: JSON.stringify({
      from: `${name.slice(0, 60).replace(/[,;]/g, " ")} via BoundView Support <${FROM_ADDR}>`,
      // Addressed to support@ with the owner as a hidden copy: Gmail replies "from the address the mail was sent to",
      // so the customer never sees the owner's own address. The self-delivery is dropped by the loop guard above.
      to: [FROM_ADDR], bcc: [forwardTo], reply_to: replyTo, subject: m.subject || "(no subject)",
      text: `${note}${extra}\n\n${m.text || (m.html ? "(see the HTML version)" : "(empty message)")}`,
      ...(m.html ? { html: `<p style="color:#666;font-size:12px">${esc(note + extra)}</p><hr>${m.html}` } : {}),
      ...(att.length ? { attachments: att } : {}),
    }),
    signal: AbortSignal.timeout(30_000),
  });
  let sr = await send(attachments, "");
  if (!sr.ok && attachments.length) sr = await send([], ` — ${attachments.length} attachment(s) could not be forwarded; open the message in Resend`);
  if (!sr.ok) { console.warn("support-inbound send failed", sr.status, (await sr.text()).slice(0, 200)); return new Response("send failed", { status: 500 }); }
  return new Response("forwarded", { status: 200 });
});
