import { json, store, sha256 } from "../lib/store.mjs";

export default async (req) => {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (token) await store().delete(`session:${sha256(token)}`);
  return json({ ok: true });
};

export const config = { path: "/api/logout" };
