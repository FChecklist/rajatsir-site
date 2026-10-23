// Test helper: a verified-e-mail cookie for the few buyer addresses the payment tests use.
import { mintSession } from "../functions/_lib/session.ts";
export const AUTH_SECRET = "test-auth-secret";
const EMAILS = ["asha@example.com", "b@example.com", "a@example.com", ...Array.from({ length: 120 }, (_, i) => `buyer${i}@example.com`)];
export const COOKIES = Object.fromEntries(await Promise.all(EMAILS.map(async (e) => [e, "rs_session=" + (await mintSession(AUTH_SECRET, e, Date.now()))])));
export const cookieFor = (body) => { try { const b = typeof body === "string" ? JSON.parse(body) : body; return COOKIES[String(b?.email ?? "").trim().toLowerCase()] ?? ""; } catch { return ""; } };
