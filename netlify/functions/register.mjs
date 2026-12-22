// Student registration: name + email + password.
import {
  json, readBody, validEmail, normalizeEmail, getUser, saveUser,
  hashPassword, createSession,
} from "../lib/store.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await readBody(req);
  const name = String(body?.name || "").trim();
  const email = normalizeEmail(body?.email);
  const password = String(body?.password || "");

  if (name.length < 2) return json({ error: "Enter your name." }, 400);
  if (!validEmail(email)) return json({ error: "Enter a valid email address." }, 400);
  if (password.length < 6) return json({ error: "Your password must be at least 6 characters." }, 400);
  if (email === normalizeEmail(process.env.OWNER_EMAIL) || await getUser(email)) {
    return json({ error: "An account already exists with this email. Please log in." }, 409);
  }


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
