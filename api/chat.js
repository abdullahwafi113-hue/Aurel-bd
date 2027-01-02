/* Optional AI answers for the shop assistant.
   Off until ANTHROPIC_API_KEY is added in Vercel > Settings > Environment Variables.
   The key stays on the server and is never sent to the browser. */
const hits = new Map(); // per-server-instance rate limit (best effort)
function tooMany(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 3600000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 40 || recent.filter(t => now - t < 60000).length > 8;
}
function sameSite(req) {
  try { return new URL(req.headers.origin).host === req.headers.host; } catch (_) { return false; }
}
const SYSTEM = `You are the shopping assistant of Aurel BD, an online store in Bashabo, Dhaka.
Facts: delivery is free over 1,000 taka, otherwise 60 taka inside Dhaka and 120 outside. Payment is bKash Send Money or Cash on Delivery. 7-day return policy. Coupon AUREL10 gives 10% off.
Categories: clothing (shirts, panjabi, T-shirts, saree, salwar kameez, tops), bags, jewellery, electronics, home decor.
Rules: answer only about this store and shopping from it. Reply in English in under 70 words, plain text. Never invent products, prices, stock, delivery times or discounts. Never ask for a PIN, OTP, password or card number. If you are not sure, say so and send the customer to https://m.me/aurelbdstore.`;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!sameSite(req)) return res.status(403).json({ error: "Forbidden" });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(503).json({ error: "AI is not set up" });
  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim();
  if (tooMany(ip)) return res.status(429).json({ error: "Too many messages. Please wait a minute." });

  const { message, history } = req.body || {};
  if (typeof message !== "string" || !message.trim() || message.length > 300) return res.status(400).json({ error: "Invalid message" });
  const past = (Array.isArray(history) ? history.slice(-6) : [])
    .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map(m => ({ role: m.role, content: m.content.slice(0, 500) }));
  while (past.length && past[0].role !== "user") past.shift();

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.CHAT_MODEL || "claude-haiku-5-5", max_tokens: 300, system: SYSTEM, messages: [...past, { role: "user", content: message }] })
    });
    const data = await r.json();
    const reply = data?.content?.find(b => b.type === "text")?.text;
    if (!r.ok || !reply) { console.error("chat upstream", r.status, data?.error?.type); return res.status(502).json({ error: "AI is unavailable" }); }
    return res.status(200).json({ reply });
  } catch (err) {
    console.error("chat", err.message);
    return res.status(500).json({ error: "Server error" });
  }
}
