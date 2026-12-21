import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getMe, logout } from "@/lib/api/auth.functions";

type Role = "trainer" | "client" | null;
type User = { id: string; email: string; full_name: string; phone: string | null; created_at: string };

interface AuthCtx {
  user: User | null;
  role: Role;
  /** Cuenta maestra: gestiona preparadores y todos los clientes. */
  isOwner: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({ user: null, role: null, isOwner: false, loading: true, refresh: async () => {}, signOut: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Awaited<ReturnType<typeof getMe>>>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setMe(await getMe());
    } catch (error) {
      console.error("Error al leer la sesión:", error);
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    await logout();
    setMe(null);
  }, []);

  // El dueño entra al panel de administración igual que un preparador.
  const role: Role = !me ? null : me.role === "client" ? "client" : "trainer";

  return (
    <Ctx.Provider value={{ user: me, role, isOwner: me?.role === "owner", loading, refresh, signOut }}>{children}</Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
