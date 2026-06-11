"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type SyntheticEvent,
  type VideoHTMLAttributes,
} from "react";

import { getPreviewVideoUrl } from "@/lib/preview-video";

type Params = {
  slug: string;
  thumbnailUrl: string | null;
  auto?: boolean;
  active?: boolean;
};

type PreviewVideoControls = {
  shouldRender: boolean;
  isReady: boolean;
  videoRef: React.RefObject<HTMLVideoElement>;
  videoProps: VideoHTMLAttributes<HTMLVideoElement>;
  containerHandlers: {
    onMouseEnter: () => void;
    onMouseLeave: () => void;
  };
};

export function usePreviewVideo({
  slug,
  thumbnailUrl,
  auto = false,
  active = true,
}: Params): PreviewVideoControls {
  const preview = useMemo(() => getPreviewVideoUrl(slug, thumbnailUrl), [slug, thumbnailUrl]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [canHover, setCanHover] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCanHover(window.matchMedia("(hover: hover)").matches);
  }, []);

  const shouldRender = Boolean(preview) && !failed && active && (auto || canHover);

  useEffect(() => {
    if (!auto || !active || !preview || failed) {
      setIsReady(false);
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    video.src = preview.src;
    video.play().catch(() => {});
    return () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
      setIsReady(false);
    };
  }, [auto, active, preview, failed]);

  function onMouseEnter() {
    const video = videoRef.current;
    if (!preview || !video || failed) return;
    if (video.src !== preview.src) video.src = preview.src;
    video.play().catch(() => {});
  }

  function onMouseLeave() {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.removeAttribute("src");
    video.load();
    setIsReady(false);
  }

  function onError(_event: SyntheticEvent<HTMLVideoElement>) {
    setFailed(true);
    setIsReady(false);
  }

  return {
    shouldRender,
    isReady,
    videoRef,
    videoProps: {
      loop: true,
      muted: true,
      playsInline: true,
      preload: "none",
      onCanPlay: () => setIsReady(true),
      onError,
    },
    containerHandlers: { onMouseEnter, onMouseLeave },
  };
}
