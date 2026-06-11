import { useEffect, useRef, useState } from "react";
import { useIsFetching } from "@tanstack/react-query";

export function TopLoadingBar() {
  const fetchCount = useIsFetching();
  const loading = fetchCount > 0;

  const [visible, setVisible] = useState(false);
  const [width, setWidth] = useState(0);
  const [completing, setCompleting] = useState(false);
  const [opacity, setOpacity] = useState(1);
  const t1 = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t2 = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearAll() {
    if (t1.current) clearTimeout(t1.current);
    if (t2.current) clearTimeout(t2.current);
  }

  useEffect(() => {
    if (loading) {
      clearAll();
      setCompleting(false);
      setOpacity(1);
      setVisible(true);
      setWidth(0);
      t1.current = setTimeout(() => setWidth(85), 16);
    } else if (visible) {
      clearAll();
      setCompleting(true);
      setWidth(100);
      t1.current = setTimeout(() => {
        setOpacity(0);
        t2.current = setTimeout(() => {
          setVisible(false);
          setWidth(0);
          setOpacity(1);
          setCompleting(false);
        }, 350);
      }, 300);
    }
    return clearAll;
  }, [loading]);

  if (!visible) return null;

  const transition =
    completing
      ? "width 0.3s ease-in"
      : width === 0
      ? "none"
      : "width 6s cubic-bezier(0, 0, 0.15, 1)";

  return (
    <>
      <style>{`
        @keyframes topbar-shimmer {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
      `}</style>
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-1"
        style={{ opacity, transition: "opacity 0.35s ease-out" }}
      >
        <div
          className="relative h-full overflow-hidden bg-amber-500 dark:bg-amber-400"
          style={{ width: `${width}%`, transition }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.55) 50%, transparent 100%)",
              animation: "topbar-shimmer 1.2s ease-in-out infinite",
            }}
          />
        </div>
      </div>
    </>
  );
}
