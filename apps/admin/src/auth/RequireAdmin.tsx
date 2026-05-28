import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { NotAuthorized } from "../pages/NotAuthorized";

import { useAuth } from "./AuthContext";

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { session, isAdmin, loading } = useAuth();

  if (loading) {
    return <div style={{ padding: "2rem" }}>Loading…</div>;
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <NotAuthorized />;
  }

  return <>{children}</>;
}
