import { useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";

export function AdminLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function onLogout() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif" }}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "1rem 2rem",
          borderBottom: "1px solid #ddd",
        }}
      >
        <strong>Kixu Admin</strong>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {user && <span style={{ fontSize: "0.875rem" }}>{user.email}</span>}
          <button type="button" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>
      <main style={{ padding: "2rem" }}>
        <p>Coming in Phase 2.</p>
      </main>
    </div>
  );
}
