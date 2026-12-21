import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { getCookie, setCookie, deleteCookie, getRequestHeader, getRequestUrl } from "@tanstack/react-start/server";
import { exec, one, now } from "./db.server";

const COOKIE = "rf_session";
const SESSION_DAYS = 14;
// Parámetros de scrypt recomendados por OWASP para poca memoria (N=2^14, r=8, p=5).
const N = 16384, R = 8, P = 5, KEYLEN = 32;

export type Role = "owner" | "trainer" | "client";
export type SessionUser = {
  id: string; email: string; role: Role; full_name: string; phone: string | null; created_at: string;
};

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, KEYLEN, { N, r: R, p: P }, (err, key) => (err ? reject(err) : resolve(key as Buffer))),
  );

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await derive(password, salt)).toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  const [, salt, hash] = (stored ?? "").split("$");
  // Si el usuario no existe se calcula igual, para que la demora no lo delate.
  const actual = await derive(password, salt ? Buffer.from(salt, "base64") : Buffer.alloc(16));
  if (!hash) return false;
  const expected = Buffer.from(hash, "base64");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const sha = (value: string) => createHash("sha256").update(value).digest("hex");

// Rechaza peticiones que vengan de otro sitio web.
export function assertSameOrigin() {
  const origin = getRequestHeader("origin");
  if (origin && new URL(origin).host !== getRequestUrl().host) throw new Error("Petición no permitida");
}

const isHttps = () => getRequestUrl().protocol === "https:";

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await exec("DELETE FROM sessions WHERE expires_at < ?", now());
  await exec("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?,?,?)", sha(token), userId, expires.toISOString());
  setCookie(COOKIE, token, { httpOnly: true, secure: isHttps(), sameSite: "lax", path: "/", expires });
}

export async function destroySession() {
  const token = getCookie(COOKIE);
  if (token) await exec("DELETE FROM sessions WHERE token_hash = ?", sha(token));
  deleteCookie(COOKIE, { path: "/" });
}

export async function currentUser(): Promise<SessionUser | null> {
  const token = getCookie(COOKIE);
  if (!token) return null;
  return one<SessionUser>(
    `SELECT u.id, u.email, u.role, u.full_name, u.phone, u.created_at FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ? AND u.status = 'active'`,
    sha(token), now(),
  );
}

export async function requireUser(): Promise<SessionUser> {
  assertSameOrigin();
  const user = await currentUser();
  if (!user) throw new Error("Tu sesión terminó. Vuelve a ingresar.");
  return user;
}

export async function requireStaff() {
  const user = await requireUser();
  if (user.role === "client") throw new Error("Forbidden: solo administradores");
  return user;
}

export async function requireOwner() {
  const user = await requireUser();
  if (user.role !== "owner") throw new Error("Forbidden: solo el dueño puede hacer esto");
  return user;
}

// Dueño: cualquier cliente. Preparador: solo los suyos.
export async function assertCanManage(actor: SessionUser, clientId: string) {
  const client = await one<{ trainer_id: string | null }>("SELECT trainer_id FROM users WHERE id = ? AND role = 'client'", clientId);
  if (!client || !(actor.role === "owner" || (actor.role === "trainer" && client.trainer_id === actor.id))) {
    throw new Error("Forbidden: este cliente no está a tu cargo");
  }
}

// El propio cliente, o quien lo gestiona.
export async function assertCanSee(actor: SessionUser, clientId: string) {
  if (actor.role === "client" && actor.id === clientId) return;
  await assertCanManage(actor, clientId);
}

// Máximo 8 intentos fallidos cada 15 minutos.
const WINDOW = 15 * 60_000, MAX_FAILURES = 8;

export async function assertNotBlocked(key: string) {
  const row = await one<{ failures: number; window_start: number }>("SELECT failures, window_start FROM login_attempts WHERE key = ?", key);
  if (row && Date.now() - row.window_start < WINDOW && row.failures >= MAX_FAILURES) {
    throw new Error("Demasiados intentos. Espera 15 minutos y vuelve a probar.");
  }
}

export async function registerFailure(key: string) {
  const t = Date.now();
  await exec(
    `INSERT INTO login_attempts (key, failures, window_start) VALUES (?1, 1, ?2)
     ON CONFLICT(key) DO UPDATE SET
       failures = CASE WHEN ?2 - window_start < ?3 THEN failures + 1 ELSE 1 END,
       window_start = CASE WHEN ?2 - window_start < ?3 THEN window_start ELSE ?2 END`,
    key, t, WINDOW,
  );
}

export const clearFailures = (key: string) => exec("DELETE FROM login_attempts WHERE key = ?", key);
export const clientIp = () => getRequestHeader("cf-connecting-ip") ?? "local";
