// Sends a 6-digit OTP to the student's email through Resend.
// Env vars: RESEND_API_KEY (required), OTP_FROM_EMAIL (sender address).
import crypto from "node:crypto";
import {
  json, readBody, validEmail, normalizeEmail, getUser, store, sha256,
} from "../lib/store.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await readBody(req);
  const email = normalizeEmail(body?.email);
  if (!validEmail(email)) return json({ error: "Enter a valid email address." }, 400);

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return json({ error: "Email OTP is not set up yet. Please contact the owner." }, 500);
  }
  const from = process.env.OTP_FROM_EMAIL || "Bihar Board Study <onboarding@resend.dev>";

  if (email === normalizeEmail(process.env.OWNER_EMAIL) || await getUser(email)) {
    return json({ error: "An account already exists with this email. Please log in." }, 409);
  }

  const s = store();
  const prev = await s.get(`otp:${email}`, { type: "json" });
  if (prev && Date.now() - prev.sentAt < 30 * 1000) {
    return json({ error: "Please wait a moment, then request the OTP again." }, 429);
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  await s.setJSON(`otp:${email}`, {
    hash: sha256(`${email}:${otp}`),
    expiresAt: Date.now() + 10 * 60 * 1000,
    attempts: 0,
    sentAt: Date.now(),
  });

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: "Your Bihar Board Study OTP",
        text: `Your OTP for Bihar Board Study is ${otp}. It is valid for 10 minutes. Do not share it with anyone.`,
        html: `<p>Your OTP for <b>Bihar Board Study</b> is <b style="font-size:22px">${otp}</b>.</p><p>It is valid for 10 minutes. Do not share it with anyone.</p>`,
      }),
    });
    if (!res.ok) {
      return json({ error: "OTP could not be sent. Please check your email and try again." }, 502);
    }
  } catch {
    return json({ error: "OTP could not be sent. Please try again." }, 502);
  }

  return json({ ok: true, message: "OTP sent to your email." });
};

export const config = { path: "/api/request-otp" };
