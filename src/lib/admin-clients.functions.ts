import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { exec, many, one, now } from "@/lib/server/db.server";
import * as auth from "@/lib/server/auth.server";
import { credentialSchema } from "@/lib/server/credential";
import { CLIENT_LOGIN_DOMAIN, normalizeUsername } from "@/lib/client-login";

// Permisos:
//  - Dueño (owner): gestiona a todos los clientes y a los preparadores.
//  - Preparador (trainer): gestiona solo a los clientes que tiene asignados.
// Toda acción se verifica aquí en el servidor.

const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .pipe(
    z.string()
      .min(3, "El usuario debe tener al menos 3 letras o números")
      .max(40, "El usuario puede tener como máximo 40 caracteres"),
  );
const fullNameSchema = z
  .string()
  .trim()
  .min(2, "Escribe el nombre completo")
  .max(120, "El nombre es demasiado largo");

function buildClientLoginEmail(username: string): string {
  return `${normalizeUsername(username)}@${CLIENT_LOGIN_DOMAIN}`;
}

const id = z.string().uuid();

async function insertUser(u: { email: string; credential: { salt: string; key: string }; role: "trainer" | "client"; fullName: string; phone?: string; trainerId?: string }, duplicated: string) {
  if (await one("SELECT 1 FROM users WHERE email = ?", u.email)) throw new Error(duplicated);
  const newId = crypto.randomUUID();
  await exec(
    "INSERT INTO users (id, email, password_hash, role, full_name, phone, trainer_id, created_at) VALUES (?,?,?,?,?,?,?,?)",
    newId, u.email, auth.storeCredential(u.credential), u.role, u.fullName, u.phone ?? null, u.trainerId ?? null, now(),
  );
  return newId;
}

// Un preparador activo, o el dueño.
async function assertActiveStaff(trainerId: string) {
  const t = await one("SELECT 1 FROM users WHERE id = ? AND role IN ('trainer','owner') AND status = 'active'", trainerId);
  if (!t) throw new Error("El preparador elegido no existe o está desactivado");
}

async function staffRole(userId: string) {
  const t = await one<{ role: string }>("SELECT role FROM users WHERE id = ? AND role IN ('trainer','owner')", userId);
  if (!t) throw new Error("Esa cuenta no es del equipo");
  return t.role;
}

async function setPassword(userId: string, credential: { salt: string; key: string }, keepSession: boolean) {
  await exec("UPDATE users SET password_hash = ? WHERE id = ?", auth.storeCredential(credential), userId);
  await exec("DELETE FROM sessions WHERE user_id = ?", userId);
  if (keepSession) await auth.createSession(userId);
}

async function setStatus(userId: string, status: "active" | "disabled") {
  await exec("UPDATE users SET status = ? WHERE id = ?", status, userId);
  if (status === "disabled") await exec("DELETE FROM sessions WHERE user_id = ?", userId);
}

// ------------------------------------------------------------------
// Clientes
// ------------------------------------------------------------------

export const adminListManagedClients = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({}).parse(d ?? {}))
  .handler(async () => {
    const actor = await auth.requireStaff();
    const sql = `SELECT u.id, u.full_name, u.email, u.status, u.created_at, u.trainer_id, t.full_name AS trainer_name
                 FROM users u LEFT JOIN users t ON t.id = u.trainer_id WHERE u.role = 'client'`;
    const rows = actor.role === "owner"
      ? await many(`${sql} ORDER BY u.full_name`)
      : await many(`${sql} AND u.trainer_id = ? ORDER BY u.full_name`, actor.id);
    return rows as any[];
  });

export const adminCreateClient = createServerFn({ method: "POST" })
  .inputValidator((d: { username: string; fullName: string; phone?: string; credential: { salt: string; key: string }; trainerId?: string }) =>
    z.object({
      username: usernameSchema,
      fullName: fullNameSchema,
      phone: z.string().trim().max(30).optional(),
      credential: credentialSchema,
      trainerId: id.optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const actor = await auth.requireStaff();
    // Un preparador siempre crea clientes para sí mismo; el dueño puede elegir preparador.
    const trainerId = actor.role === "owner" && data.trainerId ? data.trainerId : actor.id;
    await assertActiveStaff(trainerId);
    const username = normalizeUsername(data.username);
    const newId = await insertUser(
      { email: buildClientLoginEmail(username), credential: data.credential, role: "client", fullName: data.fullName, phone: data.phone, trainerId },
      "Ese usuario ya existe. Elige otro.",
    );
    return { id: newId, message: `Cliente creado exitosamente. Usuario: ${username}` };
  });

export const adminUpdateClient = createServerFn({ method: "POST" })
  .inputValidator((d: { clientId: string; fullName?: string; username?: string; phone?: string | null }) =>
    z.object({
      clientId: id,
      fullName: fullNameSchema.optional(),
      username: usernameSchema.optional(),
      phone: z.string().trim().max(30).nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const actor = await auth.requireStaff();
    await auth.assertCanManage(actor, data.clientId);
    if (data.username !== undefined) {
      const email = buildClientLoginEmail(data.username);
      if (await one("SELECT 1 FROM users WHERE email = ? AND id <> ?", email, data.clientId)) {
        throw new Error("Ese usuario ya existe. Elige otro.");
      }
      await exec("UPDATE users SET email = ? WHERE id = ?", email, data.clientId);
    }
    if (data.fullName !== undefined) await exec("UPDATE users SET full_name = ? WHERE id = ?", data.fullName, data.clientId);
    if (data.phone !== undefined) await exec("UPDATE users SET phone = ? WHERE id = ?", data.phone, data.clientId);
    return { ok: true };
  });

export const adminResetClientPassword = createServerFn({ method: "POST" })
  .inputValidator((d: { clientId: string; credential: { salt: string; key: string } }) => z.object({ clientId: id, credential: credentialSchema }).parse(d))
  .handler(async ({ data }) => {
    const actor = await auth.requireStaff();
    await auth.assertCanManage(actor, data.clientId);
    await setPassword(data.clientId, data.credential, false);
    return { ok: true, message: "Contraseña actualizada correctamente." };
  });

export const adminSetClientStatus = createServerFn({ method: "POST" })
  .inputValidator((d: { clientId: string; status: "active" | "disabled" }) =>
    z.object({ clientId: id, status: z.enum(["active", "disabled"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    const actor = await auth.requireStaff();
    await auth.assertCanManage(actor, data.clientId);
    await setStatus(data.clientId, data.status);
    return { ok: true };
  });

// ------------------------------------------------------------------
// Solo el dueño: preparadores, asignaciones y eliminación
// ------------------------------------------------------------------

// Borra al cliente y todos sus datos (por ejemplo, si la familia lo pide).
export const ownerDeleteClient = createServerFn({ method: "POST" })
  .inputValidator((d: { clientId: string }) => z.object({ clientId: id }).parse(d))
  .handler(async ({ data }) => {
    const actor = await auth.requireOwner();
    await auth.assertCanManage(actor, data.clientId);
    await exec("DELETE FROM users WHERE id = ? AND role = 'client'", data.clientId);
    return { ok: true };
  });

export const ownerAssignClient = createServerFn({ method: "POST" })
  .inputValidator((d: { clientId: string; trainerId: string }) => z.object({ clientId: id, trainerId: id }).parse(d))
  .handler(async ({ data }) => {
    const actor = await auth.requireOwner();
    await auth.assertCanManage(actor, data.clientId);
    await assertActiveStaff(data.trainerId);
    await exec("UPDATE users SET trainer_id = ? WHERE id = ?", data.trainerId, data.clientId);
    return { ok: true };
  });

export const ownerListTrainers = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({}).parse(d ?? {}))
  .handler(async () => {
    await auth.requireOwner();
    const rows = await many<any>(
      `SELECT u.id, u.full_name, u.email, u.status, u.created_at, u.role,
              (SELECT count(*) FROM users c WHERE c.trainer_id = u.id AND c.role = 'client') AS client_count
       FROM users u WHERE u.role IN ('trainer','owner') ORDER BY u.full_name`,
    );
    return rows.map((r) => ({ ...r, is_owner: r.role === "owner" }));
  });

export const ownerCreateTrainer = createServerFn({ method: "POST" })
  .inputValidator((d: { email: string; fullName: string; credential: { salt: string; key: string } }) =>
    z.object({
      email: z.string().trim().toLowerCase().email("Correo inválido").max(200),
      fullName: fullNameSchema,
      credential: credentialSchema,
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await auth.requireOwner();
    if (data.email.endsWith(`@${CLIENT_LOGIN_DOMAIN}`)) throw new Error("Usa un correo real para el preparador");
    const newId = await insertUser({ ...data, role: "trainer" }, "Ya existe una cuenta con ese correo.");
    return { id: newId, message: `Preparador creado. Entra con ${data.email}` };
  });

export const ownerSetTrainerStatus = createServerFn({ method: "POST" })
  .inputValidator((d: { trainerId: string; status: "active" | "disabled" }) =>
    z.object({ trainerId: id, status: z.enum(["active", "disabled"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    const actor = await auth.requireOwner();
    // Un dueño puede desactivar a otro, pero nunca a sí mismo: siempre queda uno activo.
    if (data.trainerId === actor.id) throw new Error("No puedes desactivar tu propia cuenta");
    await staffRole(data.trainerId);
    let moved = 0;
    if (data.status === "disabled") {
      // Sus clientes pasan al dueño para que no queden sin preparador.
      moved = await exec("UPDATE users SET trainer_id = ? WHERE trainer_id = ? AND role = 'client'", actor.id, data.trainerId);
    }
    await setStatus(data.trainerId, data.status);
    return {
      ok: true,
      message: data.status === "disabled"
        ? `Cuenta desactivada. ${moved} cliente(s) pasaron a tu cargo.`
        : "Cuenta reactivada. Asígnale clientes desde la lista de clientes.",
    };
  });

export const ownerResetTrainerPassword = createServerFn({ method: "POST" })
  .inputValidator((d: { trainerId: string; credential: { salt: string; key: string } }) => z.object({ trainerId: id, credential: credentialSchema }).parse(d))
  .handler(async ({ data }) => {
    const actor = await auth.requireOwner();
    // La contraseña de otro dueño no se puede cambiar desde el panel.
    if ((await staffRole(data.trainerId)) === "owner" && data.trainerId !== actor.id) {
      throw new Error("No se puede cambiar la contraseña de otro dueño");
    }
    await setPassword(data.trainerId, data.credential, data.trainerId === actor.id);
    return { ok: true, message: "Contraseña actualizada correctamente." };
  });
