"use client";

import { Heart, Maximize2, Minimize2, Play, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { MosaicItem } from "@/components/mosaic/MosaicItem";
import { NavPillSpacer } from "@/components/mosaic/NavPillSpacer";
import { recordPlay } from "@/lib/api";
import { autoFillSize } from "@/lib/mosaic/auto-fill-size";
import type { LayoutItem } from "@/lib/mosaic/types";
import type { CategoryRef, GameDetail, GameSummary } from "@/lib/types";
import { usePreviewVideo } from "@/lib/use-preview-video";

import { GameInfoCard } from "./GameInfoCard";

const MOBILE_BREAKPOINT = 771;
const SM_TAIL = 17;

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

function buildLayout(
  recommendations: GameSummary[],
  similarCategories: CategoryRef[],
): LayoutItem[] {
  const items: LayoutItem[] = [];
  let position = 35;

  recommendations.forEach((rec, index) => {
    const forceSm = index >= recommendations.length - SM_TAIL;
    items.push({
      id: `rec-${rec.id}`,
      position,
      size: forceSm ? "sm" : autoFillSize(position),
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
  });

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

function resolveEmbedUrl(game: GameDetail): string {
  if (game.provider !== "gamedistribution" || typeof window === "undefined") {
    return game.embedUrl;
  }
  const pageUrl = `${window.location.origin}/games/${game.slug}`;
  const base = game.embedUrl.endsWith("/") ? game.embedUrl : `${game.embedUrl}/`;
  return `${base}?gd_sdk_referrer_url=${encodeURIComponent(pageUrl)}`;
}

export function GameDetailPage({ game, recommendations }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFloatingBack, setShowFloatingBack] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const hasRecordedPlay = useRef(false);
  const preview = usePreviewVideo({
    slug: game.slug,
    thumbnailUrl: game.thumbnailUrl,
    auto: true,
    active: !isPlaying,
  });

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

  // Letterbox the iframe to the game's native aspect ratio so it isn't stretched.
  useEffect(() => {
    if (!isPlaying) return;
    const stage = stageRef.current;
    const iframe = iframeRef.current;
    if (!stage || !iframe) return;

    function fit() {
      if (!stage || !iframe) return;
      const { clientWidth: sw, clientHeight: sh } = stage;
      if (game.width && game.height && sw > 0 && sh > 0) {
        const scale = Math.min(sw / game.width, sh / game.height);
        iframe.style.width = `${Math.round(game.width * scale)}px`;
        iframe.style.height = `${Math.round(game.height * scale)}px`;
      } else {
        iframe.style.width = "100%";
        iframe.style.height = "100%";
      }
    }

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [isPlaying, isFullscreen, game.width, game.height]);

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
          <div ref={stageRef} className="kixu-game-player-stage">
            {isPlaying ? (
              <iframe
                ref={iframeRef}
                src={resolveEmbedUrl(game)}
                className="kixu-game-player-iframe"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; gamepad"
                sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                title={game.title}
              />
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
                {preview.shouldRender && (
                  <video
                    ref={preview.videoRef}
                    {...preview.videoProps}
                    className={`kixu-game-player-overlay-video${preview.isReady ? " is-ready" : ""}`}
                  />
                )}
                <div className="kixu-game-player-overlay-gradient" />
                <div
                  className={`kixu-game-player-overlay-content${preview.isReady ? " is-previewing" : ""}`}
                >
                  {game.thumbnailUrl && (
                    <div className="kixu-shine kixu-game-player-overlay-thumb">
                      <Image src={game.thumbnailUrl} alt={game.title} width={160} height={160} />
                    </div>
                  )}
                  <button type="button" className="kixu-game-player-play-button" onClick={handlePlay}>
                    <Play size={20} fill="currentColor" />
                    Play Now
                  </button>
                  <button
                    type="button"
                    className="kixu-game-player-play-icon"
                    onClick={handlePlay}
                    aria-label="Play"
                  >
                    <Play size={34} strokeWidth={1.5} fill="currentColor" />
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
              {game.developer && (
                <div className="kixu-game-player-bar-subtitle">by {game.developer.name}</div>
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
              {isPlaying && (
                <button
                  type="button"
                  className="kixu-game-player-bar-button"
                  aria-label="Close game"
                  onClick={handleClose}
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </div>
        </div>

        {layoutItems.map((item) => (
          <MosaicItem key={item.id} item={item} />
        ))}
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
