import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { uploadCoachPhoto } from "@/lib/api/data.functions";
import { friendlyError } from "@/lib/client-login";
import { useAuth } from "@/lib/auth-context";
import { CoachAvatar } from "@/components/CoachAvatar";

export const Route = createFileRoute("/admin/photo")({ component: PhotoPage });

const SIZE = 600;

// Recorta la imagen al centro en un cuadrado y la reduce, para que cargue rápido.
async function toSquareJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo procesar la imagen");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo procesar la imagen"))), "image/jpeg", 0.85),
  );
}

function PhotoPage() {
  const { isOwner } = useAuth();
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(() => Date.now());

  if (!isOwner) return <Navigate to="/admin/clients" replace />;

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      let blob: Blob;
      try {
        blob = await toSquareJpeg(file);
      } catch {
        throw new Error("No se pudo leer la imagen. Usa un archivo JPG o PNG.");
      }
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
        reader.readAsDataURL(blob);
      });
      await uploadCoachPhoto({ data: { base64 } });
      setVersion(Date.now());
      toast.success("Foto actualizada");
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setBusy(false);
      input.value = "";
    }
  };

  return (
    <div className="surface-card mx-auto max-w-md p-8 text-center">
      <h1 className="font-display text-2xl font-bold">Mi foto</h1>
      <p className="mt-2 text-sm text-muted-foreground">Esta foto se muestra en la página de inicio.</p>
      <CoachAvatar className="mx-auto mt-6 h-40 w-40 text-6xl" version={version} />
      <label className={`btn-primary mt-6 inline-flex cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
        {busy ? "Subiendo..." : "Subir foto"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} disabled={busy} />
      </label>
    </div>
  );
}
