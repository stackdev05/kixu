import type { Game } from "@kixu/shared";

export default function HomePage() {
  // Touch the shared type so the import is type-checked end to end.
  const _game: Game = {};
  void _game;

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "(unset)";

  return (
    <main style={{ padding: "2rem" }}>
      <h1>Kixu</h1>
      <p>Browser games portal. API: {apiUrl}</p>
    </main>
  );
}
