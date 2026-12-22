// See README for setup details.
import {
  json, readBody, getSession, getUser, saveUser, store, PACKS,
} from "../lib/store.mjs";

export default async (req) => {
  const s = await getSession(req);
  if (!s || s.role !== "owner") return json({ error: "Not found." }, 404);
  const st = store();

  if (req.method === "POST") {
    const body = await readBody(req);
    if (body?.action === "grant") {
      const user = await getUser(String(body.email || ""));
      if (!user) return json({ error: "Student not found." }, 404);
      if (!PACKS[body.packId]) return json({ error: "Invalid pack" }, 400);
      user.packs = [...new Set([...(user.packs || []), body.packId])];
      await saveUser(user);
      return json({ ok: true });
    }
    return json({ error: "Invalid request" }, 400);
  }

  const orderKeys = (await st.list({ prefix: "order:" })).blobs.map((b) => b.key);
  const orders = [];
  for (const k of orderKeys) {
    const o = await st.get(k, { type: "json" });
    if (o) orders.push(o);
  }
  orders.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  const userKeys = (await st.list({ prefix: "user:" })).blobs.map((b) => b.key);
  const students = [];
  for (const k of userKeys) {
    const u = await st.get(k, { type: "json" });
    if (u) students.push({ name: u.name, email: u.email, packs: u.packs || [] });
  }

  const revenuePaise = orders
    .filter((o) => o.status === "paid")
    .reduce((sum, o) => sum + (o.amount || 0), 0);

  return json({
    setup: {
      razorpay: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      emailOtp: Boolean(process.env.RESEND_API_KEY),
    },
    revenue: revenuePaise / 100,
    orders,
    students,
  });
};

export const config = { path: "/api/admin" };
