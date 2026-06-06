"use client";

import { LogIn, LogOut, Search, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/auth/AuthProvider";
import { Button } from "@/components/ui/Button";

// Fixed, top-left header sized to the mosaic's placeholder tile: 1 tile below
// 1536px, 2 tiles wide at/above it. The mosaic reserves the matching space.
export function PortalHeader() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  function onAccountClick() {
    if (user) {
      setMenuOpen((open) => !open);
    } else {
      router.push("/login");
    }
  }

  return (
    <header
      className="fixed left-0 top-0 z-50 flex h-[calc((100vw-40px)/12)] w-[calc((100vw-40px)/12)] flex-col justify-between overflow-visible bg-background p-2 2xl:h-[calc((100vw-52px)/14)] 2xl:w-[calc(2*(100vw-52px)/14)]"
    >
      <Link
        href="/"
        className="font-extrabold leading-none tracking-tight text-primary text-xl 2xl:text-3xl"
      >
        Kixu
      </Link>

      <div className="relative flex items-center justify-end gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-foreground"
          aria-label="Search"
          title="Search"
        >
          <Search className="h-5 w-5" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-foreground"
          aria-label={user ? "Account menu" : "Log in"}
          aria-haspopup={user ? "menu" : undefined}
          aria-expanded={user ? menuOpen : undefined}
          onClick={onAccountClick}
        >
          {user ? <User className="h-5 w-5" /> : <LogIn className="h-5 w-5" />}
        </Button>

        {user && menuOpen ? (
          <>
            <div className="fixed inset-0 z-40" aria-hidden onClick={() => setMenuOpen(false)} />
            <div
              role="menu"
              className="absolute right-0 top-full z-50 mt-1 w-40 overflow-hidden rounded-md border border-border bg-popover py-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-popover-foreground hover:bg-secondary"
                onClick={() => {
                  setMenuOpen(false);
                  void signOut();
                }}
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </>
        ) : null}
      </div>
    </header>
  );
}
