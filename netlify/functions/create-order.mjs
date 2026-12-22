// See README for setup details.
// See README for setup details.
import { json, readBody, getSession, getUser, store, PACKS } from "../lib/store.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const s = await getSession(req);
  if (!s) return json({ error: "Please log in first." }, 401);

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return json({ error: "Payment is not set up yet. Please contact the owner." }, 500);
  }

  const body = await readBody(req);
  const packId = body?.packId;
  const pack = PACKS[packId];
  if (!pack || pack.amount < 100) return json({ error: "Invalid pack" }, 400);

  const user = await getUser(s.mobile);
  if (user && (user.packs || []).includes(packId)) {
    return json({ error: "This pack is already unlocked in your account." }, 409);
  }

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Basic ${auth}` },
      body: JSON.stringify({
        amount: pack.amount,
        currency: "INR",
        receipt: `bbs_${packId}_${Date.now()}`,
        notes: { packId, packTitle: pack.title, mobile: s.mobile },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return json(
        { error: "Order could not be created. Please try again." },
        res.status === 401 ? 401 : 500
      );
    }
    await store().setJSON(`order:${data.id}`, {
      orderId: data.id,
      mobile: s.mobile,
      packId,
      amount: pack.amount,
      status: "pending",
      createdAt: new Date().toISOString(),
    });
    return json({
      order_id: data.id,
      amount: data.amount,
      currency: data.currency,
      key_id: keyId,
      pack_title: pack.title,
    });
  } catch {
    return json({ error: "Server error. Please try again." }, 500);
  }
};

export const config = { path: "/api/create-order" };
