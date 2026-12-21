import { createFileRoute, Navigate } from "@tanstack/react-router";

// No se envían correos: la contraseña nueva la entrega el preparador o el dueño.
export const Route = createFileRoute("/forgot-password")({ component: () => <Navigate to="/login" replace /> });
