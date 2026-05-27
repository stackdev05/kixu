import type { User } from "@kixu/shared";

export function App() {
  // Touch the shared type so the import is type-checked end to end.
  const _user: User = {};
  void _user;

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: "2rem" }}>
      <h1>Kixu Admin</h1>
      <p>Admin console scaffold. API: {import.meta.env.VITE_API_URL ?? "(unset)"}</p>
    </main>
  );
}
