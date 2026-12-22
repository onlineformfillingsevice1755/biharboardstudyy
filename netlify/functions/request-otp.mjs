// See README for setup details.
import crypto from "node:crypto";
import { json, readBody, validMobile, getUser, store, sha256 } from "../lib/store.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await readBody(req);
  const mobile = String(body?.mobile || "").trim();
  if (!validMobile(mobile)) return json({ error: "Enter a valid 10-digit mobile number." }, 400);

  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_TEMPLATE_ID;
  if (!authKey || !templateId) {
    return json({ error: "OTP is not set up yet. Please contact the owner." }, 500);
  }

  if (await getUser(mobile)) {
    return json({ error: "An account already exists with this number. Please log in." }, 409);
  }

  const s = store();
  const prev = await s.get(`otp:${mobile}`, { type: "json" });
  if (prev && Date.now() - prev.sentAt < 30 * 1000) {
    return json({ error: "Please wait a moment, then request the OTP again." }, 429);
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  await s.setJSON(`otp:${mobile}`, {
    hash: sha256(`${mobile}:${otp}`),
    expiresAt: Date.now() + 10 * 60 * 1000,
    attempts: 0,
    sentAt: Date.now(),
  });

  try {
    const url = new URL("https://control.msg91.com/api/v5/otp");
    url.searchParams.set("template_id", templateId);
    url.searchParams.set("mobile", `91${mobile}`);
    url.searchParams.set("authkey", authKey);
    url.searchParams.set("otp", otp);
    const res = await fetch(url, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.type === "error") {
      return json({ error: "OTP could not be sent. Please try again." }, 502);
    }
  } catch {
    return json({ error: "OTP could not be sent. Please try again." }, 502);
  }

  return json({ ok: true, message: "OTP sent successfully." });
};

export const config = { path: "/api/request-otp" };
