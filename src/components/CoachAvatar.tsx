import { useEffect, useState } from "react";
import { coachPhotoUrl } from "@/lib/coach-photo";

// Muestra la foto del coach; si todavía no hay una, muestra sus iniciales.
export function CoachAvatar({ className, version }: { className: string; version?: number }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const url = coachPhotoUrl(version);
    const img = new Image();
    img.onload = () => active && setSrc(url);
    img.onerror = () => active && setSrc(null);
    img.src = url;
    return () => {
      active = false;
    };
  }, [version]);

  return (
    <div className={`${className} flex items-center justify-center overflow-hidden rounded-full border-2 border-gold bg-gradient-to-br from-navy to-background font-rune text-gold`}>
      {src ? <img src={src} alt="Foto de Erner Garrido" className="h-full w-full object-cover" /> : "EG"}
    </div>
  );
}
