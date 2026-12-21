import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PhysicalProfileForm } from "@/components/EvaluationForms";
import { getClientData } from "@/lib/api/data.functions";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/dashboard/physical-profile")({ component: PhysicalProfile });

function PhysicalProfile() {
  const { user } = useAuth();
  const [phys, setPhys] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    getClientData({ data: { clientId: user.id } }).then((d) => { setPhys(d.phys); setLoading(false); });
  }, [user]);

  if (loading || !user) return <p className="text-muted-foreground">Cargando...</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Perfil Físico</h1>
        <p className="text-sm text-muted-foreground">Tu preparador usa estos datos para interpretar tus evaluaciones.</p>
      </div>
      <PhysicalProfileForm clientId={user.id} phys={phys} onSaved={() => {}} />
    </div>
  );
}
