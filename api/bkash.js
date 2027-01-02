/* simple protection against abuse (best effort, per server instance) */
const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 60000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 6;
}
function sameSite(req) {
  try { return new URL(req.headers.origin).host === req.headers.host; } catch (_) { return false; }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!sameSite(req)) return res.status(403).json({ error: "Forbidden" });
  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim();
  if (tooMany(ip)) return res.status(429).json({ error: "Too many requests. Please wait a minute." });

  try {
    const body = req.body || {};
    const { action = "create", amount } = body;
    const safe = (v, max) => typeof v === "string" && v.length <= max && /^[A-Za-z0-9_-]+$/.test(v) ? v : "";
    const orderId = safe(body.orderId, 40);
    const paymentID = safe(body.paymentID, 80);

    const baseUrl =
      process.env.BKASH_BASE_URL ||
      "https://tokenized.sandbox.bka.sh/v1.2.0-beta";
    const appKey = process.env.BKASH_APP_KEY;
    const appSecret = process.env.BKASH_APP_SECRET;
    const username = process.env.BKASH_USERNAME;
    const password = process.env.BKASH_PASSWORD;

    if (!appKey || !appSecret || !username || !password) {
      return res.status(400).json({
        error: "bKash PGW credentials are not configured in Vercel Environment Variables."
      });
    }

    const grantRes = await fetch(`${baseUrl}/tokenized/checkout/token/grant`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        username,
        password
      },
      body: JSON.stringify({
        app_key: appKey,
        app_secret: appSecret
      })
    });

    const grantData = await grantRes.json();
    if (!grantData?.id_token) {
      return res.status(502).json({ error: "Failed to get bKash token" });
    }

    const authHeaders = {
      "Content-Type": "application/json",
      Authorization: grantData.id_token,
      "X-APP-Key": appKey
    };

    if (action === "create") {
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0 || numericAmount > 100000) {
        return res.status(400).json({ error: "Valid amount is required" });
      }

      const origin = `https://${req.headers.host}`;
      const createRes = await fetch(`${baseUrl}/tokenized/checkout/create`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          mode: "0011",
          payerReference: orderId || "AUREL-BD",
          callbackURL: `${origin}/?bkash_callback=1&orderId=${encodeURIComponent(orderId || "")}`,
          amount: numericAmount.toFixed(2),
          currency: "BDT",
          intent: "sale",
          merchantInvoiceNumber: orderId || `AB-${Date.now()}`
        })
      });

      const createData = await createRes.json();
      if (!createData?.bkashURL) {
        return res.status(502).json({ error: "Failed to create bKash payment" });
      }

      return res.status(200).json({
        paymentID: createData.paymentID,
        bkashURL: createData.bkashURL
      });
    }

    if (action === "execute") {
      if (!paymentID) {
        return res.status(400).json({ error: "paymentID is required" });
      }

      const execRes = await fetch(`${baseUrl}/tokenized/checkout/execute`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ paymentID })
      });

      const execData = await execRes.json();
      return res.status(200).json(execData);
    }

    return res.status(400).json({ error: "Unsupported action" });
  } catch (err) {
    console.error("bkash", err.message);
    return res.status(500).json({ error: "Server error" });
  }
}
