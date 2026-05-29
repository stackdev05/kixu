import { useEffect } from "react";
import { useBlocker, type Blocker } from "react-router-dom";

export interface UnsavedChangesBlocker {
  isBlocked: boolean;
  proceed: () => void;
  reset: () => void;
}

export function useUnsavedChangesWarning(when: boolean): UnsavedChangesBlocker {
  const blocker: Blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (!when) return false;
    return currentLocation.pathname !== nextLocation.pathname;
  });

  useEffect(() => {
    if (!when) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [when]);

  return {
    isBlocked: blocker.state === "blocked",
    proceed: () => {
      if (blocker.state === "blocked") blocker.proceed();
    },
    reset: () => {
      if (blocker.state === "blocked") blocker.reset();
    },
  };
}
