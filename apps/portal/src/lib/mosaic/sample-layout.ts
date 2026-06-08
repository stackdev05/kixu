import { autoFillSize } from "./auto-fill-size";
import type { LayoutItem, TileSize } from "./types";

const PLACEHOLDER_THUMBNAIL = (seed: string) =>
  `https://placehold.co/400x400/1A1A24/FEE500?text=${encodeURIComponent(seed)}`;

const PLACEHOLDER_CATEGORY = (seed: string) =>
  `https://placehold.co/200x200/1A1A24/FEE500?text=${encodeURIComponent(seed)}`;

const curatedSizes: TileSize[] = [
  "lg", "sm", "sm", "sm", "md", "sm", "sm", "sm", "sm",
  "md", "sm", "sm", "sm", "sm", "lg", "sm", "sm", "sm",
  "sm", "md", "sm", "sm", "sm", "sm", "sm", "sm", "sm",
  "sm", "md", "sm", "sm", "sm", "sm", "sm", "sm",
];

export const sampleLandingLayout: LayoutItem[] = Array.from({ length: 100 }, (_, i): LayoutItem => {
  const size = i < 35 ? (curatedSizes[i] ?? "sm") : autoFillSize(i);
  return {
    id: `game-${i}`,
    position: i,
    size,
    content: {
      type: "game",
      id: `game-${i}`,
      slug: `sample-game-${i}`,
      title: `Sample Game ${i}`,
      thumbnailUrl: PLACEHOLDER_THUMBNAIL(`G${i}`),
      playCount: 1000 - i * 5,
    },
  };
});

export const sampleLandingCategories: LayoutItem[] = [
  "Action",
  "Puzzle",
  "Racing",
  "Arcade",
  "Sports",
  "Adventure",
].map((name, i): LayoutItem => ({
  id: `cat-${i}`,
  position: 200 + i,
  size: "sm",
  content: {
    type: "category",
    id: `cat-${i}`,
    slug: name.toLowerCase(),
    name: name.toUpperCase()+` Games`,
    thumbnail: PLACEHOLDER_CATEGORY(name),
    gamesCount: 100 + i * 10,
  },
}));

export const sampleFullLandingLayout: LayoutItem[] = [...sampleLandingLayout, ...sampleLandingCategories];
