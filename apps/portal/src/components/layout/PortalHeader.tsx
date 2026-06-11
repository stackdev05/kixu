"use client";

import { Search, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/auth/AuthProvider";
import { useSearchDrawer } from "@/components/layout/SearchDrawerProvider";

const FALLBACK_LEFT =
  "calc((100vw - var(--grid-cols) * var(--cell-size) - (var(--grid-cols) - 1) * var(--cell-spacing)) / 2  - var(--cell-spacing)/2)";

export function PortalHeader() {
  const { user, signOut } = useAuth();
  const { open: openSearch } = useSearchDrawer();
  const router = useRouter();
  const [pillLeft, setPillLeft] = useState<number | null>(null);

  useEffect(() => {
    function updatePillPosition() {
      const cell =
        document.querySelector(".kixu-nav-pill-spacer") ?? document.querySelector(".kixu-grid > *");
      setPillLeft(cell ? cell.getBoundingClientRect().left : null);
    }

    updatePillPosition();
    window.addEventListener("resize", updatePillPosition);
    window.addEventListener("scroll", updatePillPosition, { passive: true });
    const t = setTimeout(updatePillPosition, 100);

    return () => {
      window.removeEventListener("resize", updatePillPosition);
      window.removeEventListener("scroll", updatePillPosition);
      clearTimeout(t);
    };
  }, []);

  function onAccountClick() {
    if (user) void signOut();
    else router.push("/login");
  }

  return (
    <header className="kixu-nav-pill" style={{ left: pillLeft !== null ? `${pillLeft}px` : FALLBACK_LEFT }}>
      <Link href="/" className="kixu-nav-pill-logo" aria-label="Kixu home">
        <Image
          src="/kixu-logo.svg"
          alt="Kixu"
          width={82}
          height={34}
          className="kixu-nav-pill-logo-img"
          priority
          unoptimized
        />
      </Link>
      <div className="kixu-nav-pill-actions">
        <button
          type="button"
          className="kixu-nav-pill-button"
          aria-label={user ? "Sign out" : "Sign in"}
          onClick={onAccountClick}
        >
          <User size={18} />
        </button>
        <button type="button" className="kixu-nav-pill-button" aria-label="Search" onClick={openSearch}>
          <Search size={18} />
        </button>
      </div>
    </header>
  );
}
