"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type SearchDrawerContextValue = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

const SearchDrawerContext = createContext<SearchDrawerContextValue | null>(null);

export function SearchDrawerProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const value = useMemo<SearchDrawerContextValue>(
    () => ({ isOpen, open: () => setIsOpen(true), close: () => setIsOpen(false) }),
    [isOpen],
  );

  return <SearchDrawerContext.Provider value={value}>{children}</SearchDrawerContext.Provider>;
}

export function useSearchDrawer() {
  const ctx = useContext(SearchDrawerContext);
  if (!ctx) throw new Error("useSearchDrawer must be used within SearchDrawerProvider");
  return ctx;
}
