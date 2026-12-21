import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { addMeasurement, savePhysicalProfile } from "@/lib/api/data.functions";
import { friendlyError } from "@/lib/client-login";
import { GOAL_LABEL } from "@/lib/health-recommendations";
import { MEASUREMENT_FIELDS } from "@/lib/measurements";

// Los usan el cliente (sus propios datos) y su preparador o el dueño.

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1 block text-sm font-medium">{label}</span>{children}</label>;
}

export function PhysicalProfileForm({ clientId, phys, onSaved }: { clientId: string; phys: any; onSaved: () => void }) {
  const [form, setForm] = useState({ age: "", sex: "", height_cm: "", goal: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (phys) {
      setForm({ age: String(phys.age ?? ""), sex: phys.sex ?? "", height_cm: String(phys.height_cm ?? ""), goal: phys.goal ?? "" });
    }
  }, [phys]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await savePhysicalProfile({
        data: { clientId, age: Number(form.age), sex: form.sex, height_cm: Number(form.height_cm), goal: form.goal },
      });
      toast.success("Perfil físico guardado");
      onSaved();
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="surface-card space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Edad">
          <input required type="number" min={1} max={129} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} className="input" />
        </Field>
        <Field label="Sexo">
          <select required value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })} className="input">
            <option value="">Selecciona</option>
            <option value="male">Hombre</option>
            <option value="female">Mujer</option>
          </select>
        </Field>
        <Field label="Estatura (cm)">
          <input required type="number" step="0.1" min={50} max={250} value={form.height_cm} onChange={(e) => setForm({ ...form, height_cm: e.target.value })} className="input" />
        </Field>
        <Field label="Objetivo">
          <select required value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} className="input">
            <option value="">Selecciona</option>
            {Object.entries(GOAL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
      </div>
      <button disabled={saving} className="btn-primary">{saving ? "Guardando..." : "Guardar perfil"}</button>
    </form>
  );
}

const empty = () => Object.fromEntries(MEASUREMENT_FIELDS.map((f) => [f.key, ""])) as Record<string, string>;

export function MeasurementForm({ clientId, height, onSaved }: { clientId: string; height?: number | null; onSaved: () => void }) {
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  // Precarga la estatura desde el perfil físico.
  useEffect(() => {
    if (height) setForm((prev) => ({ ...prev, height_cm: prev.height_cm || String(height) }));
  }, [height]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const values = Object.fromEntries(MEASUREMENT_FIELDS.map((f) => [f.key, form[f.key] ? Number(form[f.key]) : null]));
      await addMeasurement({ data: { clientId, values } });
      toast.success("Evaluación registrada");
      setForm(empty());
      onSaved();
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="surface-card grid gap-4 p-6 md:grid-cols-2">
      {MEASUREMENT_FIELDS.map((f) => (
        <Field key={f.key} label={`${f.label} (${f.unit})${f.required ? "" : " — opcional"}`}>
          <input required={f.required} type="number" step="0.1" min={f.min} value={form[f.key]}
            onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} className="input" />
        </Field>
      ))}
      <div className="md:col-span-2">
        <button disabled={saving} className="btn-primary w-full">{saving ? "Guardando..." : "Registrar evaluación"}</button>
      </div>
    </form>
  );
}
