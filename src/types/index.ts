export interface Annotation {
  id: string;
  type: "highlight" | "note" | "drawing" | "underline" | "strikethrough";
  page: number;
  rects?: { x: number; y: number; width: number; height: number }[];
  points?: { x: number; y: number }[][];
  color: string;
  text?: string;
  position?: { x: number; y: number };
  createdAt: number;
}

export interface Bookmark {
  title: string;
  page: number;
  children?: Bookmark[];
}

export interface SearchResult {
  page: number;
  index: number;
  text: string;
}

export type ViewMode = "single" | "continuous" | "two-page";
export type SidebarTab = "thumbnails" | "bookmarks" | "annotations" | null;
export type ToolMode = "select" | "hand" | "highlight" | "note" | "draw" | "underline" | "strikethrough";
