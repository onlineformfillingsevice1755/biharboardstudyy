// Student and owner login with email + password.
// Owner is configured with OWNER_EMAIL + OWNER_PASSWORD / OWNER_PASSWORD_HASH.
import {
  json, readBody, validEmail, normalizeEmail, getUser,
  verifyPassword, createSession, sha256,
} from "../lib/store.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await readBody(req);
  const email = normalizeEmail(body?.email);
  const password = String(body?.password || "");
  if (!validEmail(email) || !password) {
    return json({ error: "Incorrect email or password." }, 400);
  }

  const ownerEmail = normalizeEmail(process.env.OWNER_EMAIL);
  if (ownerEmail && email === ownerEmail) {
    const plain = process.env.OWNER_PASSWORD;
    const hash = process.env.OWNER_PASSWORD_HASH;
    const ok =
      (plain && password === plain) ||
      (hash && sha256(password) === hash.toLowerCase());
    if (ok) {
      const token = await createSession(email, "owner");
      return json({ ok: true, token, user: { name: "Owner", email, packs: [], owner: true } });
    }
  }

  const user = await getUser(email);
  if (!user || !verifyPassword(password, user.passHash)) {
    return json({ error: "Incorrect email or password." }, 401);
  }
  const token = await createSession(email);
  return json({
    ok: true,
    token,
    user: { name: user.name, email, packs: user.packs || [] },
  });
};

export const config = { path: "/api/login" };
