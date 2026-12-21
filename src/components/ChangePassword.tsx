import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { changeOwnPassword } from "@/lib/api/auth.functions";
import { friendlyError } from "@/lib/client-login";

export function ChangePassword() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (next !== repeat) return toast.error("Las contraseñas no coinciden");
    setSaving(true);
    try {
      await changeOwnPassword({ data: { current, next } });
      toast.success("Contraseña actualizada");
      setCurrent(""); setNext(""); setRepeat("");
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { id: "clave-actual", label: "Contraseña actual", value: current, set: setCurrent },
    { id: "clave-nueva", label: "Nueva contraseña (mínimo 8)", value: next, set: setNext },
    { id: "clave-repetida", label: "Repite la nueva", value: repeat, set: setRepeat },
  ];

  return (
    <form onSubmit={submit} className="surface-card space-y-4 p-6">
      <h2 className="font-display text-xl">Cambiar mi contraseña</h2>
      {fields.map((f) => (
        <label key={f.id} className="block">
          <span className="mb-1 block text-sm font-medium">{f.label}</span>
          <input id={f.id} type="password" required value={f.value} onChange={(e) => f.set(e.target.value)} className="input" />
        </label>
      ))}
      <button disabled={saving} className="btn-primary">{saving ? "Guardando..." : "Actualizar contraseña"}</button>
    </form>
  );
}
