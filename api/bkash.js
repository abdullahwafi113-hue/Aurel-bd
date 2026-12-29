export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { action = "create", amount, orderId, paymentID } = req.body || {};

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
      return res.status(502).json({ error: "Failed to get bKash token", details: grantData });
    }

    const authHeaders = {
      "Content-Type": "application/json",
      Authorization: grantData.id_token,
      "X-APP-Key": appKey
    };

    if (action === "create") {
      const numericAmount = Number(amount);
      if (!numericAmount || numericAmount <= 0) {
        return res.status(400).json({ error: "Valid amount is required" });
      }

      const origin = req.headers.origin || `https://${req.headers.host}`;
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
        return res.status(502).json({ error: "Failed to create bKash payment", details: createData });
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
    return res.status(500).json({ error: "Server error", details: err.message });
  }
}
