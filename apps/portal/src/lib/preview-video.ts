export const PREVIEW_VIDEO_OVERRIDES: Record<string, string> = {};

const GAMEMONETIZE_THUMB = /img\.gamemonetize\.com\/([a-zA-Z0-9]+)\//;

export type PreviewVideo = {
  src: string;
  isOverride: boolean;
};

export function getPreviewVideoUrl(slug: string, thumbnailUrl: string | null): PreviewVideo | null {
  const override = PREVIEW_VIDEO_OVERRIDES[slug];
  if (override) return { src: override, isOverride: true };

  const hash = thumbnailUrl?.match(GAMEMONETIZE_THUMB)?.[1];
  if (!hash) return null;

  return { src: `https://gamemonetize.video/video/${hash}.mp4`, isOverride: false };
}
