"use client";

import { Heart, Maximize2, Minimize2, Play, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { CategoryTileLg } from "@/components/mosaic/CategoryTileLg";
import { GameTile } from "@/components/mosaic/GameTile";
import { NavPillSpacer } from "@/components/mosaic/NavPillSpacer";
import { recordPlay } from "@/lib/api";
import { autoFillSize } from "@/lib/mosaic/auto-fill-size";
import type { LayoutItem } from "@/lib/mosaic/types";
import type { CategoryRef, GameDetail, GameSummary } from "@/lib/types";

import { GameInfoCard } from "./GameInfoCard";

const MOBILE_BREAKPOINT = 771;

type Props = {
  game: GameDetail;
  recommendations: GameSummary[];
};

type CategoryWithWeight = CategoryRef & { weight: number };

function computeSimilarCategories(
  game: GameDetail,
  recommendations: GameSummary[],
): CategoryWithWeight[] {
  const weights = new Map<string, CategoryWithWeight>();

  function addWeight(cat: CategoryRef, delta: number) {
    const existing = weights.get(cat.id);
    if (existing) existing.weight += delta;
    else weights.set(cat.id, { ...cat, weight: delta });
  }

  game.secondaryCategories.forEach((cat) => addWeight(cat, 100));
  recommendations.forEach((rec) => {
    if (rec.primaryCategory) addWeight(rec.primaryCategory, 1);
    rec.secondaryCategories.forEach((cat) => addWeight(cat, 1));
  });

  if (game.primaryCategory) weights.delete(game.primaryCategory.id);

  return Array.from(weights.values())
    .filter((c) => c.weight >= 1)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 6);
}

// Recommendation game tiles first, then the similar-category tiles appended
// at the end of the mosaic.
function buildLayout(
  recommendations: GameSummary[],
  similarCategories: CategoryRef[],
): LayoutItem[] {
  const items: LayoutItem[] = [];
  let position = 35;

  for (const rec of recommendations) {
    items.push({
      id: `rec-${rec.id}`,
      position,
      size: autoFillSize(position),
      content: {
        type: "game",
        id: rec.id,
        slug: rec.slug,
        title: rec.title,
        thumbnailUrl: rec.thumbnailUrl,
        playCount: rec.playCount,
      },
    });
    position++;
  }

  for (const cat of similarCategories) {
    items.push({
      id: `sim-cat-${cat.id}`,
      position,
      size: "sm",
      content: {
        type: "category",
        id: cat.id,
        slug: cat.slug,
        name: cat.name,
        thumbnail: cat.thumbnail,
        gamesCount: 0,
      },
    });
    position++;
  }

  return items;
}

export function GameDetailPage({ game, recommendations }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFloatingBack, setShowFloatingBack] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);
  const hasRecordedPlay = useRef(false);

  function startPlay() {
    setIsPlaying(true);
    if (!hasRecordedPlay.current) {
      recordPlay(game.slug).catch(() => {});
      hasRecordedPlay.current = true;
    }
  }

  function enterFullscreen() {
    setIsFullscreen(true);
    document.body.classList.add("has-fullscreen-game");
  }

  function exitFullscreen() {
    setIsFullscreen(false);
    document.body.classList.remove("has-fullscreen-game");
  }

  function handlePlay() {
    startPlay();
    if (window.innerWidth < MOBILE_BREAKPOINT) enterFullscreen();
  }

  function toggleFullscreen() {
    if (isFullscreen) exitFullscreen();
    else enterFullscreen();
  }

  function handleClose() {
    setIsPlaying(false);
    exitFullscreen();
  }

  function handleScrollToPlayer() {
    playerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  useEffect(() => {
    if (!isFullscreen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") exitFullscreen();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFullscreen]);

  useEffect(() => {
    if (!isPlaying || isFullscreen) {
      setShowFloatingBack(false);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setShowFloatingBack(!entry?.isIntersecting),
      { threshold: 0, rootMargin: "-100px 0px 0px 0px" },
    );
    const node = playerRef.current;
    if (node) observer.observe(node);
    return () => observer.disconnect();
  }, [isPlaying, isFullscreen]);

  useEffect(() => {
    return () => document.body.classList.remove("has-fullscreen-game");
  }, []);

  const similarCategories = useMemo(
    () => computeSimilarCategories(game, recommendations),
    [game, recommendations],
  );

  const layoutItems = useMemo(
    () => buildLayout(recommendations, similarCategories),
    [recommendations, similarCategories],
  );

  const handleFavorite = () => toast.info("Favorites coming soon");
  const playerCellClass = `kixu-game-player-cell${isFullscreen ? " is-fullscreen" : ""}`;

  return (
    <>
      <div className="kixu-grid">
        <NavPillSpacer />

        <div ref={playerRef} className={playerCellClass}>
          <div className="kixu-game-player-stage">
            {isPlaying ? (
              <>
                <iframe
                  src={game.embedUrl}
                  className="kixu-game-player-iframe"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; gamepad"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                  title={game.title}
                />
                <button
                  type="button"
                  className="kixu-game-player-close"
                  onClick={handleClose}
                  aria-label="Close game"
                >
                  <X size={18} />
                </button>
              </>
            ) : (
              <div className="kixu-game-player-overlay">
                {game.thumbnailUrl && (
                  <Image
                    src={game.thumbnailUrl}
                    alt=""
                    fill
                    priority
                    sizes="(min-width: 771px) 60vw, 100vw"
                    className="kixu-game-player-overlay-image"
                  />
                )}
                <div className="kixu-game-player-overlay-gradient" />
                <div className="kixu-game-player-overlay-content">
                  {game.thumbnailUrl && (
                    <div className="kixu-shine kixu-game-player-overlay-thumb">
                      <Image src={game.thumbnailUrl} alt={game.title} width={160} height={160} />
                    </div>
                  )}
                  <button type="button" className="kixu-game-player-play-button" onClick={handlePlay}>
                    <Play size={20} fill="currentColor" />
                    Play Now
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="kixu-game-player-bar">
            {game.thumbnailUrl && (
              <Image
                src={game.thumbnailUrl}
                alt=""
                width={36}
                height={36}
                className="kixu-game-player-bar-icon"
              />
            )}
            <div className="kixu-game-player-bar-meta">
              <div className="kixu-game-player-bar-title">{game.title}</div>
              {game.company && (
                <div className="kixu-game-player-bar-subtitle">by {game.company.name}</div>
              )}
            </div>
            <div className="kixu-game-player-bar-actions">
              <button
                type="button"
                className="kixu-game-player-bar-button"
                aria-label="Add to favorites"
                onClick={handleFavorite}
              >
                <Heart size={18} />
              </button>
              <button
                type="button"
                className="kixu-game-player-bar-button"
                aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                onClick={toggleFullscreen}
              >
                {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
              </button>
            </div>
          </div>
        </div>

        {layoutItems.map((item) =>
          item.content.type === "category" ? (
            <CategoryTileLg key={item.id} content={item.content} size={item.size} />
          ) : (
            <GameTile key={item.id} content={item.content} size={item.size} />
          ),
        )}
      </div>

      <GameInfoCard game={game} similarCategories={similarCategories} />

      {showFloatingBack && (
        <button type="button" className="kixu-floating-back-to-game" onClick={handleScrollToPlayer}>
          <Play size={16} fill="currentColor" />
          Back to game
        </button>
      )}
    </>
  );
}
