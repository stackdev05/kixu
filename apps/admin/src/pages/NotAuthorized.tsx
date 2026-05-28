import { useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";

export function NotAuthorized() {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  async function onLogout() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <main style={{ maxWidth: 480, margin: "4rem auto", padding: "0 1rem" }}>
      <h1>Not authorized</h1>
      <p>This account is not an administrator.</p>
      <button type="button" onClick={onLogout}>
        Logout
      </button>
    </main>
  );
}
