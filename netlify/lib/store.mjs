// Shared helpers: Netlify Blobs storage, password hashing, sessions.
// See README for setup details.
import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

export const PACKS = {
  subject: { title: "Single Subject Pack", amount: 4900 },
  class10: { title: "Class 10 Complete Pack", amount: 9900 },
  class12: { title: "Class 12 Complete Pack", amount: 9900 },
  combo: { title: "Class 10 + 12 Combo Pack", amount: 14900 },
};

export const store = () => getStore("bbs");

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function readBody(req) {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export const normalizeEmail = (e) => String(e || "").trim().toLowerCase();
export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(e));

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const calc = crypto.scryptSync(password, salt, 64).toString("hex");
  return (
    calc.length === hash.length &&
    crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))
  );
}

export const sha256 = (t) =>
  crypto.createHash("sha256").update(String(t)).digest("hex");

export async function createSession(email, role = "student") {
  const token = crypto.randomBytes(32).toString("hex");
  await store().setJSON(`session:${sha256(token)}`, {
    email,
    role,
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
  });
  return token;
}

export async function getSession(req) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return null;
  const s = await store().get(`session:${sha256(token)}`, { type: "json" });
  if (!s || s.expiresAt < Date.now()) return null;
  return s;
}

export async function getUser(email) {
  return store().get(`user:${normalizeEmail(email)}`, { type: "json" });
}

export async function saveUser(user) {
  await store().setJSON(`user:${normalizeEmail(user.email)}`, user);
}
