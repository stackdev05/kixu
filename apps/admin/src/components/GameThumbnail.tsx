import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type ThumbnailSize = "sm" | "md" | "lg";

interface GameThumbnailProps {
  src?: string | null;
  title: string;
  size?: ThumbnailSize;
  className?: string;
}

const SIZE_CLASS: Record<ThumbnailSize, string> = {
  sm: "h-10 w-10 text-xs",
  md: "h-20 w-20 text-base",
  lg: "h-32 w-32 text-xl",
};

function initials(title: string): string {
  const cleaned = title.trim();
  if (!cleaned) return "?";
  const words = cleaned.split(/\s+/).slice(0, 2);
  const initialsStr = words.map((w) => w[0]?.toUpperCase() ?? "").join("");
  return initialsStr || cleaned.charAt(0).toUpperCase();
}

export function GameThumbnail({ src, title, size = "sm", className }: GameThumbnailProps) {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [src]);

  const sizeClass = SIZE_CLASS[size];

  if (!src || errored) {
    return (
      <div
        aria-label={title}
        className={cn(
          "flex shrink-0 items-center justify-center rounded-md border bg-muted font-semibold text-muted-foreground",
          sizeClass,
          className,
        )}
      >
        {initials(title)}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "shrink-0 overflow-hidden rounded-md border",
        sizeClass,
        className,
      )}
    >
      <img
        src={src}
        alt={title}
        onError={() => setErrored(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
