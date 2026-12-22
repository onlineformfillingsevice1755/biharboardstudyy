// See README for setup details.
// (from OWNER_MOBILE + OWNER_PASSWORD / OWNER_PASSWORD_HASH env vars).
import {
  json, readBody, validMobile, getUser, verifyPassword, createSession, sha256,
} from "../lib/store.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await readBody(req);
  const mobile = String(body?.mobile || "").trim();
  const password = String(body?.password || "");
  if (!validMobile(mobile) || !password) {
    return json({ error: "Incorrect mobile number or password." }, 400);
  }

  const ownerMobile = process.env.OWNER_MOBILE;
  if (ownerMobile && mobile === ownerMobile) {
    const plain = process.env.OWNER_PASSWORD;
    const hash = process.env.OWNER_PASSWORD_HASH;
    const ok =
      (plain && password === plain) ||
      (hash && sha256(password) === hash.toLowerCase());
    if (ok) {
      const token = await createSession(mobile, "owner");
      return json({ ok: true, token, user: { name: "Owner", mobile, packs: [], owner: true } });
    }
  }

  const user = await getUser(mobile);
  if (!user || !verifyPassword(password, user.passHash)) {
    return json({ error: "Incorrect mobile number or password." }, 401);
  }
  const token = await createSession(mobile);
  return json({
    ok: true,
    token,
    user: { name: user.name, mobile, packs: user.packs || [] },
  });
};

export const config = { path: "/api/login" };
