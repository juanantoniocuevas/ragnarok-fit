import { z } from "zod";

// Lo que envía el navegador: nunca la contraseña, solo su derivación.
export const saltSchema = z.string().regex(/^[A-Za-z0-9+/]{22}==$/, "Datos no válidos");
export const keySchema = z.string().regex(/^[A-Za-z0-9+/]{43}=$/, "Datos no válidos");
export const credentialSchema = z.object({ salt: saltSchema, key: keySchema });
