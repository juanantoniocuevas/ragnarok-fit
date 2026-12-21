// El cálculo lento de la contraseña se hace en el dispositivo de quien ingresa
// (600.000 iteraciones de PBKDF2-SHA256, recomendación de OWASP). Así el servidor
// gratuito de Cloudflare no lo tiene que hacer, y quien robara la base igual
// tendría que repetirlo por cada contraseña que quisiera adivinar.

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

export type Credential = { salt: string; key: string };

export async function deriveKey(password: string, salt: string): Promise<string> {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password.trim()), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: Uint8Array.from(atob(salt), (c) => c.charCodeAt(0)), iterations: 600_000 },
    material,
    256,
  );
  return b64(new Uint8Array(bits));
}

// Para crear o cambiar una contraseña.
export async function newCredential(password: string): Promise<Credential> {
  const length = password.trim().length;
  if (length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres");
  if (length > 72) throw new Error("La contraseña es demasiado larga");
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, key: await deriveKey(password, salt) };
}
