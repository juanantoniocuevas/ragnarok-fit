import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { MEASUREMENT_FIELDS } from "@/lib/measurements";
import { exec, many, one, now } from "@/lib/server/db.server";
import * as auth from "@/lib/server/auth.server";

const id = z.string().uuid();
const content = z.string().trim().min(1, "Escribe la recomendación").max(5000);

// Todo lo de un cliente: perfil, perfil físico, evaluaciones y recomendaciones.
export const getClientData = createServerFn({ method: "POST" })
  .inputValidator((d: { clientId: string }) => z.object({ clientId: id }).parse(d))
  .handler(async ({ data }) => {
    const actor = await auth.requireUser();
    await auth.assertCanSee(actor, data.clientId);
    const [profile, phys, measurements, recs] = await Promise.all([
      one("SELECT id, email, full_name, phone, status, created_at, last_sign_in_at FROM users WHERE id = ?", data.clientId),
      one("SELECT * FROM physical_profiles WHERE user_id = ?", data.clientId),
      many("SELECT * FROM measurements WHERE user_id = ? AND deleted_at IS NULL ORDER BY created_at", data.clientId),
      many("SELECT * FROM recommendations WHERE client_id = ? AND deleted_at IS NULL ORDER BY created_at DESC", data.clientId),
    ]);
    return { profile: profile as any, phys: phys as any, measurements: measurements as any[], recs: recs as any[] };
  });

export const savePhysicalProfile = createServerFn({ method: "POST" })
  .inputValidator((d: { clientId: string; age: number; sex: string; height_cm: number; goal: string }) =>
    z.object({
      clientId: id,
      age: z.number().int().min(1).max(129),
      sex: z.enum(["male", "female"]),
      height_cm: z.number().min(50).max(250),
      goal: z.enum(["lose_fat", "gain_muscle", "maintain", "performance", "other"]),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const actor = await auth.requireUser();
    await auth.assertCanSee(actor, data.clientId);
    await exec(
      `INSERT INTO physical_profiles (user_id, age, sex, height_cm, goal) VALUES (?,?,?,?,?)
       ON CONFLICT(user_id) DO UPDATE SET age=excluded.age, sex=excluded.sex, height_cm=excluded.height_cm, goal=excluded.goal`,
      data.clientId, data.age, data.sex, data.height_cm, data.goal,
    );
    return { ok: true };
  });

export const addMeasurement = createServerFn({ method: "POST" })
  .inputValidator((d: { clientId: string; values: Record<string, number | null> }) =>
    z.object({
      clientId: id,
      values: z.object(
        Object.fromEntries(
          MEASUREMENT_FIELDS.map((f) => {
            const n = z.number().min(f.min, `${f.label}: valor demasiado bajo`).max(500, `${f.label}: valor demasiado alto`);
            return [f.key, f.required ? n : n.nullable()];
          }),
        ),
      ),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const actor = await auth.requireUser();
    await auth.assertCanSee(actor, data.clientId);
    const keys = MEASUREMENT_FIELDS.map((f) => f.key);
    const values = data.values as Record<string, number | null>;
    await exec(
      `INSERT INTO measurements (id, user_id, created_by, created_at, ${keys.join(",")})
       VALUES (?,?,?,?,${keys.map(() => "?").join(",")})`,
      crypto.randomUUID(), data.clientId, actor.id, now(), ...keys.map((k) => values[k]),
    );
    // Mantiene la estatura al día en el perfil físico.
    await exec("UPDATE physical_profiles SET height_cm = ? WHERE user_id = ?", values.height_cm, data.clientId);
    return { ok: true };
  });

export const deleteMeasurement = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => z.object({ id }).parse(d))
  .handler(async ({ data }) => {
    const actor = await auth.requireUser();
    const row = await one<{ user_id: string }>("SELECT user_id FROM measurements WHERE id = ?", data.id);
    if (!row) throw new Error("La evaluación no existe");
    await auth.assertCanSee(actor, row.user_id);
    await exec("UPDATE measurements SET deleted_at = ? WHERE id = ?", now(), data.id);
    return { ok: true };
  });

export const addRecommendation = createServerFn({ method: "POST" })
  .inputValidator((d: { clientId: string; content: string }) => z.object({ clientId: id, content }).parse(d))
  .handler(async ({ data }) => {
    const actor = await auth.requireStaff();
    await auth.assertCanManage(actor, data.clientId);
    await exec(
      "INSERT INTO recommendations (id, client_id, admin_id, content, created_at) VALUES (?,?,?,?,?)",
      crypto.randomUUID(), data.clientId, actor.id, data.content, now(),
    );
    return { ok: true };
  });

// Cada uno edita o borra sus propias recomendaciones; el dueño, cualquiera.
async function ownRecommendation(recId: string) {
  const actor = await auth.requireStaff();
  const rec = await one<{ client_id: string; admin_id: string }>("SELECT client_id, admin_id FROM recommendations WHERE id = ?", recId);
  if (!rec) throw new Error("La recomendación no existe");
  await auth.assertCanManage(actor, rec.client_id);
  if (actor.role !== "owner" && rec.admin_id !== actor.id) throw new Error("Forbidden: la escribió otra persona");
}

export const updateRecommendation = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string; content: string }) => z.object({ id, content }).parse(d))
  .handler(async ({ data }) => {
    await ownRecommendation(data.id);
    await exec("UPDATE recommendations SET content = ? WHERE id = ?", data.content, data.id);
    return { ok: true };
  });

export const deleteRecommendation = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => z.object({ id }).parse(d))
  .handler(async ({ data }) => {
    await ownRecommendation(data.id);
    await exec("UPDATE recommendations SET deleted_at = ? WHERE id = ?", now(), data.id);
    return { ok: true };
  });

export const updateOwnProfile = createServerFn({ method: "POST" })
  .inputValidator((d: { fullName: string; phone: string | null }) =>
    z.object({ fullName: z.string().trim().min(2).max(120), phone: z.string().trim().max(30).nullable() }).parse(d),
  )
  .handler(async ({ data }) => {
    const user = await auth.requireUser();
    await exec("UPDATE users SET full_name = ?, phone = ? WHERE id = ?", data.fullName, data.phone || null, user.id);
    return { ok: true };
  });

export const uploadCoachPhoto = createServerFn({ method: "POST" })
  .inputValidator((d: { base64: string }) =>
    z.object({
      // Solo JPEG (empieza con /9j/) y de tamaño reducido.
      base64: z.string().max(700_000, "La imagen es demasiado grande").regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/, "Imagen no válida"),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await auth.requireOwner();
    await exec(
      `INSERT INTO assets (name, data, updated_at) VALUES ('coach.jpg', ?, ?)
       ON CONFLICT(name) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
      data.base64, now(),
    );
    return { ok: true };
  });

// Respaldo para el dueño: una fila por evaluación, legible en Excel.
export const exportData = createServerFn({ method: "POST" }).handler(async () => {
  await auth.requireOwner();
  const rows = await many<Record<string, unknown>>(
    `SELECT u.full_name AS cliente, u.email AS usuario, u.phone AS telefono, t.full_name AS preparador,
            p.age AS edad, p.sex AS sexo, p.goal AS objetivo, m.created_at AS fecha_evaluacion,
            ${MEASUREMENT_FIELDS.map((f) => `m.${f.key}`).join(", ")},
            (SELECT group_concat(r.content, ' | ') FROM recommendations r
              WHERE r.client_id = u.id AND r.deleted_at IS NULL) AS recomendaciones
     FROM users u
     LEFT JOIN users t ON t.id = u.trainer_id
     LEFT JOIN physical_profiles p ON p.user_id = u.id
     LEFT JOIN measurements m ON m.user_id = u.id AND m.deleted_at IS NULL
     WHERE u.role = 'client' ORDER BY u.full_name, m.created_at`,
  );
  return { rows: rows as Record<string, string | number | null>[] };
});
