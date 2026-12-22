// See README for setup details.
import { json, getSession, getUser } from "../lib/store.mjs";

export default async (req) => {
  const s = await getSession(req);
  if (!s) return json({ error: "You are not logged in." }, 401);
  if (s.role === "owner") {
    return json({ user: { name: "Owner", mobile: s.mobile, packs: [], owner: true } });
  }
  const user = await getUser(s.mobile);
  if (!user) return json({ error: "Account not found." }, 404);
  return json({ user: { name: user.name, mobile: user.mobile, packs: user.packs || [] } });
};

export const config = { path: "/api/me" };
