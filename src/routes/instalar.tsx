import { newCredential } from "@/lib/password";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { setupOwner } from "@/lib/api/auth.functions";
import { friendlyError } from "@/lib/client-login";

// Crea la cuenta del dueño la primera vez, o le cambia la contraseña si la olvidó.
export const Route = createFileRoute("/instalar")({ ssr: false, component: Setup });

function Setup() {
  const [form, setForm] = useState({ code: "", fullName: "", email: "", password: "" });
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { password, ...rest } = form;
      const res = await setupOwner({ data: { ...rest, credential: await newCredential(password) } });
      toast.success(res.message);
      setForm({ code: "", fullName: "", email: "", password: "" });
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { key: "code", label: "Código de instalación", type: "password" },
    { key: "fullName", label: "Nombre del dueño", type: "text" },
    { key: "email", label: "Correo del dueño", type: "email" },
    { key: "password", label: "Contraseña (mínimo 8)", type: "password" },
  ] as const;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex justify-center"><Logo className="h-32 w-auto" /></Link>
        <form onSubmit={submit} className="surface-card space-y-4 p-8">
          <h1 className="font-display text-2xl font-bold">Cuenta del dueño</h1>
          {fields.map((f) => (
            <label key={f.key} className="block">
              <span className="mb-1 block text-sm font-medium">{f.label}</span>
              <input id={`instalar-${f.key}`} type={f.type} required value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} className="input" />
            </label>
          ))}
          <button disabled={saving} className="btn-primary w-full">{saving ? "Guardando..." : "Guardar"}</button>
          <p className="text-center text-sm"><Link to="/login" className="text-muted-foreground hover:text-gold">Ir a ingresar</Link></p>
        </form>
      </div>
    </div>
  );
}
