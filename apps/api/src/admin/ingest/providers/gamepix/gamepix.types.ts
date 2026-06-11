export type GamePixFeedResponse = {
  version: string;
  title: string;
  home_page_url: string;
  feed_url: string;
  next_url?: string;
  first_page_url: string;
  last_page_url: string;
  modified: string;
  items: GamePixItem[];
};

export type GamePixItem = {
  id: string;
  title: string;
  namespace: string;
  description: string;
  category: string;
  orientation: 'landscape' | 'portrait';
  quality_score: number;
  width: number;
  height: number;
  date_modified: string;   // RFC 2822
  date_published: string;  // RFC 2822
  banner_image: string;
  image: string;
  url: string;
};
