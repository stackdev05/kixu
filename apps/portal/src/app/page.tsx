export default function HomePage() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "(unset)";

  return (
    <main style={{ padding: "2rem" }}>
      <h1>Kixu</h1>
      <p>Browser games portal. API: {apiUrl}</p>
    </main>
  );
}
