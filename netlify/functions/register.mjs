// See README for setup details.
import {
  json, readBody, validMobile, getUser, saveUser, store, sha256,
  hashPassword, createSession,
} from "../lib/store.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await readBody(req);
  const name = String(body?.name || "").trim();
  const mobile = String(body?.mobile || "").trim();
  const otp = String(body?.otp || "").trim();
  const password = String(body?.password || "");

  if (name.length < 2) return json({ error: "Enter your name." }, 400);
  if (!validMobile(mobile)) return json({ error: "Enter a valid 10-digit mobile number." }, 400);
  if (password.length < 6) return json({ error: "Your password must be at least 6 characters." }, 400);
  if (await getUser(mobile)) {
    return json({ error: "An account already exists with this number. Please log in." }, 409);
  }

  const s = store();
  const rec = await s.get(`otp:${mobile}`, { type: "json" });
  if (!rec || rec.expiresAt < Date.now()) {
    return json({ error: "OTP has expired. Please request a new OTP." }, 400);
  }
  if (rec.attempts >= 5) {
    return json({ error: "Too many incorrect OTP attempts. Please request a new OTP." }, 429);
  }
  if (sha256(`${mobile}:${otp}`) !== rec.hash) {
    rec.attempts += 1;
    await s.setJSON(`otp:${mobile}`, rec);
    return json({ error: "Incorrect OTP." }, 400);
  }

  await s.delete(`otp:${mobile}`);
  const user = {
    name,
    mobile,
    passHash: hashPassword(password),
    packs: [],
    createdAt: new Date().toISOString(),
  };
  await saveUser(user);
  const token = await createSession(mobile);
  return json({ ok: true, token, user: { name, mobile, packs: [] } });
};

export const config = { path: "/api/register" };
