"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Annotation, Bookmark, SidebarTab } from "@/types";
import { Trash2 } from "lucide-react";

interface SidebarProps {
  tab: SidebarTab;
  pdf: PDFDocumentProxy | null;
  currentPage: number;
  numPages: number;
  bookmarks: Bookmark[];
  annotations: Annotation[];
  onPageChange: (page: number) => void;
  onDeleteAnnotation: (id: string) => void;
}

function ThumbnailItem({
  pdf,
  page,
  active,
  onClick,
}: {
  pdf: PDFDocumentProxy;
  page: number;
  active: boolean;
  onClick: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendered = useRef(false);

  useEffect(() => {
    if (rendered.current) return;
    rendered.current = true;
    (async () => {
      const pg = await pdf.getPage(page);
      const viewport = pg.getViewport({ scale: 0.2 });
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      await pg.render({ canvasContext: ctx, viewport }).promise;
    })();
  }, [pdf, page]);

  return (
    <div
      className={`thumbnail-item p-1 rounded ${active ? "active" : ""}`}
      onClick={onClick}
    >
      <canvas ref={canvasRef} className="w-full rounded" />
      <div className="text-center text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
        {page}
      </div>
    </div>
  );
}

function BookmarkTree({
  items,
  onPageChange,
  depth = 0,
}: {
  items: Bookmark[];
  onPageChange: (page: number) => void;
  depth?: number;
}) {
  return (
    <ul className="list-none m-0 p-0">
      {items.map((item, i) => (
        <li key={i}>
          <button
            className="w-full text-left px-3 py-2 text-sm hover:bg-white/5 cursor-pointer border-none bg-transparent"
            style={{ paddingLeft: `${12 + depth * 16}px`, color: "var(--text-primary)" }}
            onClick={() => onPageChange(item.page)}
          >
            {item.title}
          </button>
          {item.children && item.children.length > 0 && (
            <BookmarkTree items={item.children} onPageChange={onPageChange} depth={depth + 1} />
          )}
        </li>
      ))}
    </ul>
  );
}

export default function Sidebar({
  tab,
  pdf,
  currentPage,
  numPages,
  bookmarks,
  annotations,
  onPageChange,
  onDeleteAnnotation,
}: SidebarProps) {
  const [thumbnailPages, setThumbnailPages] = useState<number[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (tab === "thumbnails" && numPages > 0) {
      setThumbnailPages(Array.from({ length: numPages }, (_, i) => i + 1));
    }
  }, [tab, numPages]);

  const scrollToActive = useCallback(() => {
    if (tab !== "thumbnails" || !containerRef.current) return;
    const active = containerRef.current.querySelector(".thumbnail-item.active");
    if (active) {
      active.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [tab]);

  useEffect(() => {
    scrollToActive();
  }, [currentPage, scrollToActive]);

  if (!tab) return null;

  return (
    <div
      className="w-64 flex-shrink-0 overflow-y-auto h-full"
      style={{ background: "var(--sidebar-bg)", borderRight: "1px solid var(--border)" }}
      ref={containerRef}
    >
      <div className="p-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
        {tab === "thumbnails" && "Pages"}
        {tab === "bookmarks" && "Bookmarks"}
        {tab === "annotations" && "Annotations"}
      </div>

      {tab === "thumbnails" && pdf && (
        <div className="grid grid-cols-1 gap-2 p-2">
          {thumbnailPages.map((page) => (
            <ThumbnailItem
              key={page}
              pdf={pdf}
              page={page}
              active={page === currentPage}
              onClick={() => onPageChange(page)}
            />
          ))}
        </div>
      )}

      {tab === "bookmarks" && (
        <>
          {bookmarks.length === 0 ? (
            <div className="p-4 text-sm" style={{ color: "var(--text-secondary)" }}>
              No bookmarks in this document.
            </div>
          ) : (
            <BookmarkTree items={bookmarks} onPageChange={onPageChange} />
          )}
        </>
      )}

      {tab === "annotations" && (
        <>
          {annotations.length === 0 ? (
            <div className="p-4 text-sm" style={{ color: "var(--text-secondary)" }}>
              No annotations yet.
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {annotations.map((ann) => (
                <div
                  key={ann.id}
                  className="flex items-center justify-between p-2 rounded text-sm cursor-pointer hover:bg-white/5"
                  onClick={() => onPageChange(ann.page)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-sm flex-shrink-0"
                        style={{ background: ann.color }}
                      />
                      <span className="capitalize">{ann.type}</span>
                      <span style={{ color: "var(--text-secondary)" }}>p.{ann.page}</span>
                    </div>
                    {ann.text && (
                      <div className="text-xs truncate mt-1" style={{ color: "var(--text-secondary)" }}>
                        {ann.text}
                      </div>
                    )}
                  </div>
                  <button
                    className="toolbar-btn ml-1 flex-shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteAnnotation(ann.id);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
