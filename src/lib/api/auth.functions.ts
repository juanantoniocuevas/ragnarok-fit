import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CLIENT_LOGIN_DOMAIN, normalizeUsername } from "@/lib/client-login";
import { exec, one, now, bindings } from "@/lib/server/db.server";
import * as auth from "@/lib/server/auth.server";
import { credentialSchema, keySchema } from "@/lib/server/credential";

const identifier = z.string().trim().min(1).max(200);
const toEmail = (value: string) =>
  value.includes("@") ? value.toLowerCase() : `${normalizeUsername(value)}@${CLIENT_LOGIN_DOMAIN}`;

// Primer paso para ingresar: la sal con la que el navegador deriva la contraseña.
export const getLoginSalt = createServerFn({ method: "POST" })
  .inputValidator((d: { identifier: string }) => z.object({ identifier }).parse(d))
  .handler(async ({ data }) => {
    auth.assertSameOrigin();
    const email = toEmail(data.identifier);
    const row = await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE email = ?", email);
    return { salt: auth.saltOf(email, row?.password_hash) };
  });

export const getMe = createServerFn({ method: "GET" }).handler(() => auth.currentUser());

export const login = createServerFn({ method: "POST" })
  .inputValidator((d: { identifier: string; key: string }) => z.object({ identifier, key: keySchema }).parse(d))
  .handler(async ({ data }) => {
    auth.assertSameOrigin();
    const email = toEmail(data.identifier);
    const key = `${auth.clientIp()}|${email}`;
    await auth.assertNotBlocked(key);
    const user = await one<{ id: string; password_hash: string; status: string }>(
      "SELECT id, password_hash, status FROM users WHERE email = ?", email,
    );
    const ok = auth.verifyKey(data.key, user?.password_hash);
    if (!user || !ok || user.status !== "active") {
      await auth.registerFailure(key);
      throw new Error("Usuario o contraseña incorrectos");
    }
    await auth.clearFailures(key);
    await exec("UPDATE users SET last_sign_in_at = ? WHERE id = ?", now(), user.id);
    await auth.createSession(user.id);
    return { ok: true };
  });

export const logout = createServerFn({ method: "POST" }).handler(async () => {
  auth.assertSameOrigin();
  await auth.destroySession();
  return { ok: true };
});

export const changeOwnPassword = createServerFn({ method: "POST" })
  .inputValidator((d: { currentKey: string; next: { salt: string; key: string } }) =>
    z.object({ currentKey: keySchema, next: credentialSchema }).parse(d),
  )
  .handler(async ({ data }) => {
    const user = await auth.requireUser();
    const key = `cambio|${user.id}`;
    await auth.assertNotBlocked(key);
    const row = await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", user.id);
    if (!auth.verifyKey(data.currentKey, row?.password_hash)) {
      await auth.registerFailure(key);
      throw new Error("La contraseña actual no es correcta");
    }
    await exec("UPDATE users SET password_hash = ? WHERE id = ?", auth.storeCredential(data.next), user.id);
    // Cierra las demás sesiones abiertas y deja abierta esta.
    await exec("DELETE FROM sessions WHERE user_id = ?", user.id);
    await auth.createSession(user.id);
    return { ok: true };
  });

// Cuentas de dueño y recuperación de su contraseña. Exige el código de
// instalación que se guarda como secreto en Cloudflare.
export const setupOwner = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; email: string; fullName: string; credential: { salt: string; key: string } }) =>
    z.object({
      code: z.string().min(1).max(200),
      email: z.string().trim().toLowerCase().email("Correo inválido").max(200),
      fullName: z.string().trim().min(2, "Escribe el nombre completo").max(120),
      credential: credentialSchema,
    }).parse(d),
  )
  .handler(async ({ data }) => {
    auth.assertSameOrigin();
    const key = `instalar|${auth.clientIp()}`;
    await auth.assertNotBlocked(key);
    const expected = bindings().SETUP_CODE;
    if (!expected || expected.length < 12) throw new Error("La instalación está desactivada.");
    if (data.code !== expected) {
      await auth.registerFailure(key);
      throw new Error("Código de instalación incorrecto");
    }
    const hash = auth.storeCredential(data.credential);
    // Puede haber más de un dueño; cada uno se crea con el código de instalación.
    const existing = await one<{ id: string; role: string }>("SELECT id, role FROM users WHERE email = ?", data.email);
    if (existing) {
      if (existing.role !== "owner") throw new Error("Ese correo ya lo usa una cuenta que no es de dueño.");
      await exec("UPDATE users SET password_hash = ?, status = 'active' WHERE id = ?", hash, existing.id);
      await exec("DELETE FROM sessions WHERE user_id = ?", existing.id);
      return { message: "Contraseña del dueño actualizada." };
    }
    await exec(
      "INSERT INTO users (id, email, password_hash, role, full_name, created_at) VALUES (?,?,?,'owner',?,?)",
      crypto.randomUUID(), data.email, hash, data.fullName, now(),
    );
    return { message: "Cuenta del dueño creada. Ya puedes ingresar." };
  });
