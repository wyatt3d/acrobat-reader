"use client";

import {
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Search,
  Download,
  Printer,
  Hand,
  MousePointer2,
  Highlighter,
  MessageSquare,
  Pencil,
  Underline,
  Strikethrough,
  RotateCw,
  Maximize,
  PanelLeft,
  FileText,
  BookOpen,
  StickyNote,
  Sun,
  Moon,
  Columns2,
} from "lucide-react";
import type { SidebarTab, ToolMode, ViewMode } from "@/types";

interface ToolbarProps {
  currentPage: number;
  numPages: number;
  zoom: number;
  toolMode: ToolMode;
  viewMode: ViewMode;
  sidebarTab: SidebarTab;
  searchOpen: boolean;
  darkMode: boolean;
  rotation: number;
  onPageChange: (page: number) => void;
  onZoomChange: (zoom: number) => void;
  onToolModeChange: (mode: ToolMode) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onSidebarToggle: (tab: SidebarTab) => void;
  onSearchToggle: () => void;
  onDarkModeToggle: () => void;
  onRotate: () => void;
  onFullscreen: () => void;
  onPrint: () => void;
  onDownload: () => void;
  fileName: string;
}

const ZOOM_LEVELS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4];

export default function Toolbar({
  currentPage,
  numPages,
  zoom,
  toolMode,
  viewMode,
  sidebarTab,
  searchOpen,
  darkMode,
  onPageChange,
  onZoomChange,
  onToolModeChange,
  onViewModeChange,
  onSidebarToggle,
  onSearchToggle,
  onDarkModeToggle,
  onRotate,
  onFullscreen,
  onPrint,
  onDownload,
  fileName,
}: ToolbarProps) {
  const disabled = numPages === 0;

  return (
    <div
      className="flex items-center h-12 px-2 gap-1 select-none flex-shrink-0"
      style={{ background: "var(--toolbar-bg)", borderBottom: "1px solid var(--border)" }}
    >
      {/* Sidebar toggles */}
      <button
        className={`toolbar-btn ${sidebarTab === "thumbnails" ? "active" : ""}`}
        onClick={() => onSidebarToggle("thumbnails")}
        title="Page Thumbnails"
        disabled={disabled}
      >
        <PanelLeft size={18} />
      </button>
      <button
        className={`toolbar-btn ${sidebarTab === "bookmarks" ? "active" : ""}`}
        onClick={() => onSidebarToggle("bookmarks")}
        title="Bookmarks"
        disabled={disabled}
      >
        <BookOpen size={18} />
      </button>
      <button
        className={`toolbar-btn ${sidebarTab === "annotations" ? "active" : ""}`}
        onClick={() => onSidebarToggle("annotations")}
        title="Annotations"
        disabled={disabled}
      >
        <StickyNote size={18} />
      </button>

      <div className="toolbar-divider" />

      {/* Navigation */}
      <button
        className="toolbar-btn"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={disabled || currentPage <= 1}
        title="Previous Page"
      >
        <ChevronLeft size={18} />
      </button>
      <div className="flex items-center gap-1 text-sm">
        <input
          className="page-input"
          type="text"
          value={disabled ? "" : currentPage}
          onChange={(e) => {
            const val = parseInt(e.target.value);
            if (val >= 1 && val <= numPages) onPageChange(val);
          }}
          disabled={disabled}
        />
        <span style={{ color: "var(--text-secondary)" }}>/ {numPages || "—"}</span>
      </div>
      <button
        className="toolbar-btn"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={disabled || currentPage >= numPages}
        title="Next Page"
      >
        <ChevronRight size={18} />
      </button>

      <div className="toolbar-divider" />

      {/* Zoom */}
      <button
        className="toolbar-btn"
        onClick={() => {
          const idx = ZOOM_LEVELS.findIndex((z) => z >= zoom);
          if (idx > 0) onZoomChange(ZOOM_LEVELS[idx - 1]);
        }}
        disabled={disabled}
        title="Zoom Out"
      >
        <ZoomOut size={18} />
      </button>
      <select
        className="zoom-dropdown"
        value={zoom}
        onChange={(e) => onZoomChange(parseFloat(e.target.value))}
        disabled={disabled}
      >
        {ZOOM_LEVELS.map((z) => (
          <option key={z} value={z}>
            {Math.round(z * 100)}%
          </option>
        ))}
      </select>
      <button
        className="toolbar-btn"
        onClick={() => {
          const idx = ZOOM_LEVELS.findIndex((z) => z > zoom);
          if (idx !== -1) onZoomChange(ZOOM_LEVELS[idx]);
        }}
        disabled={disabled}
        title="Zoom In"
      >
        <ZoomIn size={18} />
      </button>

      <div className="toolbar-divider" />

      {/* Tools */}
      <button
        className={`toolbar-btn ${toolMode === "select" ? "active" : ""}`}
        onClick={() => onToolModeChange("select")}
        disabled={disabled}
        title="Select Text"
      >
        <MousePointer2 size={18} />
      </button>
      <button
        className={`toolbar-btn ${toolMode === "hand" ? "active" : ""}`}
        onClick={() => onToolModeChange("hand")}
        disabled={disabled}
        title="Hand Tool"
      >
        <Hand size={18} />
      </button>
      <button
        className={`toolbar-btn ${toolMode === "highlight" ? "active" : ""}`}
        onClick={() => onToolModeChange("highlight")}
        disabled={disabled}
        title="Highlight"
      >
        <Highlighter size={18} />
      </button>
      <button
        className={`toolbar-btn ${toolMode === "underline" ? "active" : ""}`}
        onClick={() => onToolModeChange("underline")}
        disabled={disabled}
        title="Underline"
      >
        <Underline size={18} />
      </button>
      <button
        className={`toolbar-btn ${toolMode === "strikethrough" ? "active" : ""}`}
        onClick={() => onToolModeChange("strikethrough")}
        disabled={disabled}
        title="Strikethrough"
      >
        <Strikethrough size={18} />
      </button>
      <button
        className={`toolbar-btn ${toolMode === "note" ? "active" : ""}`}
        onClick={() => onToolModeChange("note")}
        disabled={disabled}
        title="Add Note"
      >
        <MessageSquare size={18} />
      </button>
      <button
        className={`toolbar-btn ${toolMode === "draw" ? "active" : ""}`}
        onClick={() => onToolModeChange("draw")}
        disabled={disabled}
        title="Draw"
      >
        <Pencil size={18} />
      </button>

      <div className="toolbar-divider" />

      {/* View mode */}
      <button
        className={`toolbar-btn ${viewMode === "single" ? "active" : ""}`}
        onClick={() => onViewModeChange("single")}
        disabled={disabled}
        title="Single Page"
      >
        <FileText size={18} />
      </button>
      <button
        className={`toolbar-btn ${viewMode === "two-page" ? "active" : ""}`}
        onClick={() => onViewModeChange("two-page")}
        disabled={disabled}
        title="Two Page View"
      >
        <Columns2 size={18} />
      </button>

      {/* Spacer */}
      <div className="flex-1 text-center text-sm truncate px-4" style={{ color: "var(--text-secondary)" }}>
        {fileName}
      </div>

      {/* Right side actions */}
      <button
        className={`toolbar-btn ${searchOpen ? "active" : ""}`}
        onClick={onSearchToggle}
        disabled={disabled}
        title="Search (Ctrl+F)"
      >
        <Search size={18} />
      </button>
      <button className="toolbar-btn" onClick={onRotate} disabled={disabled} title="Rotate">
        <RotateCw size={18} />
      </button>
      <button className="toolbar-btn" onClick={onDarkModeToggle} title="Toggle Theme">
        {darkMode ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <button className="toolbar-btn" onClick={onPrint} disabled={disabled} title="Print">
        <Printer size={18} />
      </button>
      <button className="toolbar-btn" onClick={onDownload} disabled={disabled} title="Download">
        <Download size={18} />
      </button>
      <button className="toolbar-btn" onClick={onFullscreen} title="Fullscreen">
        <Maximize size={18} />
      </button>
    </div>
  );
}
