// Student registration: name + email + password, verified by email OTP.
import {
  json, readBody, validEmail, normalizeEmail, getUser, saveUser,
  hashPassword, createSession, store, sha256,
} from "../lib/store.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await readBody(req);
  const name = String(body?.name || "").trim();
  const email = normalizeEmail(body?.email);
  const password = String(body?.password || "");
  const otp = String(body?.otp || "").trim();

  if (name.length < 2) return json({ error: "Enter your name." }, 400);
  if (!validEmail(email)) return json({ error: "Enter a valid email address." }, 400);
  if (password.length < 6) return json({ error: "Your password must be at least 6 characters." }, 400);
  if (!/^\d{6}$/.test(otp)) return json({ error: "Enter the 6-digit OTP sent to your email." }, 400);
  if (email === normalizeEmail(process.env.OWNER_EMAIL) || await getUser(email)) {
    return json({ error: "An account already exists with this email. Please log in." }, 409);
  }

  const s = store();
  const rec = await s.get(`otp:${email}`, { type: "json" });
  if (!rec || rec.expiresAt < Date.now()) {
    return json({ error: "OTP has expired. Please request a new OTP." }, 400);
  }
  if ((rec.attempts || 0) >= 5) {
    return json({ error: "Too many wrong attempts. Please request a new OTP." }, 429);
  }
  if (sha256(`${email}:${otp}`) !== rec.hash) {
    rec.attempts = (rec.attempts || 0) + 1;
    await s.setJSON(`otp:${email}`, rec);
    return json({ error: "Incorrect OTP. Please check your email and try again." }, 400);
  }
  await s.delete(`otp:${email}`);

  const user = {
    name,
    email,
    passHash: hashPassword(password),
    packs: [],
    createdAt: new Date().toISOString(),
  };
  await saveUser(user);
  const token = await createSession(email);
  return json({ ok: true, token, user: { name, email, packs: [] } });
};

export const config = { path: "/api/register" };
