"use client";

import Link from "next/link";

import { useAuth } from "../../auth/AuthProvider";

export function SiteHeader() {
  const { user, signOut, loading } = useAuth();

  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "1rem 2rem",
        borderBottom: "1px solid #ddd",
      }}
    >
      <Link href="/" style={{ fontWeight: 600, textDecoration: "none", color: "inherit" }}>
        Kixu
      </Link>
      <nav style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
        {loading ? null : user ? (
          <>
            <span style={{ fontSize: "0.875rem" }}>{user.email}</span>
            <button type="button" onClick={() => void signOut()}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link href="/login">Login</Link>
            <Link href="/signup">Signup</Link>
          </>
        )}
      </nav>
    </header>
  );
}
