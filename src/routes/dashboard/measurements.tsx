import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { deleteMeasurement, getClientData } from "@/lib/api/data.functions";
import { MeasurementForm } from "@/components/EvaluationForms";
import { friendlyError } from "@/lib/client-login";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { MEASUREMENT_FIELDS, calcIMC } from "@/lib/measurements";

export const Route = createFileRoute("/dashboard/measurements")({ component: Measurements });

function Measurements() {
  const { user } = useAuth();
  const [phys, setPhys] = useState<any>(null);
  const [rows, setRows] = useState<any[]>([]);

  const load = async () => {
    if (!user) return;
    const d = await getClientData({ data: { clientId: user.id } });
    setPhys(d.phys);
    setRows([...d.measurements].reverse());
  };
  useEffect(() => { load(); }, [user]);

  const softDelete = async (id: string) => {
    if (!confirm("¿Eliminar esta evaluación? Se conservará en el historial interno.")) return;
    try {
      await deleteMeasurement({ data: { id } });
      toast.success("Evaluación eliminada");
      load();
    } catch (error) {
      toast.error(friendlyError(error));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Evaluaciones</h1>
        <p className="text-sm text-muted-foreground">Cada evaluación queda registrada con su fecha y no puede modificarse posteriormente.</p>
      </div>

      {!phys && (
        <div className="surface-card p-6">
          <p>Completa tu <Link to="/dashboard/physical-profile" className="text-gold underline">perfil físico</Link> para contextualizar tus evaluaciones.</p>
        </div>
      )}

      {user && <MeasurementForm clientId={user.id} height={phys?.height_cm} onSaved={load} />}

      <div className="surface-card overflow-hidden">
        <h2 className="border-b border-border p-6 font-display text-xl">Historial</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-background/40 text-left text-muted-foreground">
              <tr>
                <th className="p-3">Fecha</th>
                {MEASUREMENT_FIELDS.map((f) => <th key={f.key} className="p-3">{f.short}</th>)}
                <th className="p-3">IMC</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className="border-t border-border">
                  <td className="p-3">{new Date(m.created_at).toLocaleString("es-CL")}</td>
                  {MEASUREMENT_FIELDS.map((f) => (
                    <td key={f.key} className="p-3">{m[f.key] ?? "—"}</td>
                  ))}
                  <td className="p-3">{calcIMC(m.weight_kg, m.height_cm) ?? "—"}</td>
                  <td className="p-3">
                    <button onClick={() => softDelete(m.id)} className="text-xs text-destructive hover:underline">Eliminar</button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={MEASUREMENT_FIELDS.length + 3} className="p-8 text-center text-muted-foreground">Sin evaluaciones aún.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

