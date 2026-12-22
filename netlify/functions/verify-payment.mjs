// See README for setup details.
// See README for setup details.
import crypto from "node:crypto";
import { json, readBody, getSession, getUser, saveUser, store } from "../lib/store.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const s = await getSession(req);
  if (!s) return json({ error: "Please log in first." }, 401);

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) return json({ error: "Payment is not set up yet." }, 500);

  const body = await readBody(req);
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body || {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return json({ error: "Payment details are incomplete." }, 400);
  }

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");
  const ok =
    expected.length === String(razorpay_signature).length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(razorpay_signature)));
  if (!ok) return json({ verified: false, error: "Payment could not be verified." }, 400);

  const st = store();
  const order = await st.get(`order:${razorpay_order_id}`, { type: "json" });
  if (!order || order.mobile !== s.mobile) {
    return json({ verified: false, error: "Order not found." }, 404);
  }

  order.status = "paid";
  order.paymentId = razorpay_payment_id;
  order.paidAt = new Date().toISOString();
  await st.setJSON(`order:${razorpay_order_id}`, order);

  const user = await getUser(s.mobile);
  if (user) {
    user.packs = [...new Set([...(user.packs || []), order.packId])];
    await saveUser(user);
  }
  return json({ verified: true, packId: order.packId, packs: user?.packs || [] });
};

export const config = { path: "/api/verify-payment" };
