import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ChangePassword } from "@/components/ChangePassword";
import { exportData } from "@/lib/api/data.functions";
import { useAuth } from "@/lib/auth-context";
import { friendlyError } from "@/lib/client-login";

export const Route = createFileRoute("/admin/account")({ component: Account });

// Evita que Excel interprete como fórmula un texto escrito por alguien.
const cell = (v: unknown) => {
  const text = String(v ?? "");
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

function Account() {
  const { isOwner } = useAuth();
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const { rows } = await exportData();
      if (!rows.length) return toast.info("Todavía no hay clientes que respaldar");
      const keys = Object.keys(rows[0]);
      const csv = [keys, ...rows.map((r) => keys.map((k) => r[k]))].map((line) => line.map(cell).join(";")).join("\r\n");
      const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `ragnarok-respaldo-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="font-display text-3xl font-bold">Mi cuenta</h1>
      <ChangePassword />
      {isOwner && (
        <div className="surface-card space-y-3 p-6">
          <h2 className="font-display text-xl">Respaldo de datos</h2>
          <p className="text-sm text-muted-foreground">
            Descarga clientes y evaluaciones en un archivo que abre Excel. Contiene datos de salud: guárdalo en un lugar privado.
          </p>
          <button onClick={download} disabled={busy} className="btn-secondary">{busy ? "Preparando..." : "Descargar respaldo"}</button>
        </div>
      )}
    </div>
  );
}
