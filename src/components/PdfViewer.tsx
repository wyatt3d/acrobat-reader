"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Annotation, ToolMode, ViewMode } from "@/types";

interface PdfViewerProps {
  pdf: PDFDocumentProxy | null;
  currentPage: number;
  zoom: number;
  rotation: number;
  toolMode: ToolMode;
  viewMode: ViewMode;
  annotations: Annotation[];
  onPageChange: (page: number) => void;
  onAddAnnotation: (ann: Annotation) => void;
}

export default function PdfViewer({
  pdf,
  currentPage,
  zoom,
  rotation,
  toolMode,
  viewMode,
  annotations,
  onPageChange,
  onAddAnnotation,
}: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRefs = useRef<Map<number, HTMLCanvasElement>>(new Map());
  const renderTasks = useRef<Map<number, { cancel: () => void }>>(new Map());
  const [, setRenderedPages] = useState<Set<number>>(new Set());
  const [pageDimensions, setPageDimensions] = useState<Map<number, { width: number; height: number }>>(new Map());
  const drawingRef = useRef<{ page: number; points: { x: number; y: number }[] } | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Determine which pages to show
  const getVisiblePages = useCallback((): number[] => {
    if (!pdf) return [];
    if (viewMode === "single") return [currentPage];
    if (viewMode === "two-page") {
      const pages = [currentPage];
      if (currentPage + 1 <= pdf.numPages) pages.push(currentPage + 1);
      return pages;
    }
    // continuous: all pages
    return Array.from({ length: pdf.numPages }, (_, i) => i + 1);
  }, [pdf, currentPage, viewMode]);

  const renderPage = useCallback(
    async (pageNum: number) => {
      if (!pdf) return;
      const canvas = canvasRefs.current.get(pageNum);
      if (!canvas) return;

      const existing = renderTasks.current.get(pageNum);
      if (existing) existing.cancel();

      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: zoom * 2, rotation });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = `${viewport.width / 2}px`;
      canvas.style.height = `${viewport.height / 2}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const task = page.render({ canvasContext: ctx, viewport });
      renderTasks.current.set(pageNum, { cancel: () => task.cancel() });

      try {
        await task.promise;
        setRenderedPages((prev) => new Set(prev).add(pageNum));
        setPageDimensions((prev) => {
          const next = new Map(prev);
          next.set(pageNum, { width: viewport.width / 2, height: viewport.height / 2 });
          return next;
        });

        // Draw annotations
        const scale = zoom * 2;
        const pageAnns = annotations.filter((a) => a.page === pageNum);
        for (const ann of pageAnns) {
          if (ann.type === "drawing" && ann.points) {
            ctx.strokeStyle = ann.color;
            ctx.lineWidth = 2 * scale;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            for (const stroke of ann.points) {
              if (stroke.length < 2) continue;
              ctx.beginPath();
              ctx.moveTo(stroke[0].x * scale, stroke[0].y * scale);
              for (let i = 1; i < stroke.length; i++) {
                ctx.lineTo(stroke[i].x * scale, stroke[i].y * scale);
              }
              ctx.stroke();
            }
          }
        }
      } catch {
        // render cancelled
      }
    },
    [pdf, zoom, rotation, annotations]
  );


  // Render visible pages
  useEffect(() => {
    const pages = getVisiblePages();
    pages.forEach((p) => renderPage(p));
  }, [getVisiblePages, renderPage, annotations]);

  // Scroll to current page in continuous mode
  useEffect(() => {
    if (viewMode === "continuous" && containerRef.current) {
      const pageEl = containerRef.current.querySelector(`[data-page="${currentPage}"]`);
      if (pageEl) {
        pageEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [currentPage, viewMode]);

  // Handle scroll to track current page in continuous mode
  useEffect(() => {
    if (viewMode !== "continuous" || !containerRef.current) return;
    const container = containerRef.current;
    const handleScroll = () => {
      const children = container.querySelectorAll("[data-page]");
      let closestPage = 1;
      let closestDist = Infinity;
      const containerTop = container.scrollTop + container.clientHeight / 3;
      children.forEach((child) => {
        const rect = child as HTMLElement;
        const dist = Math.abs(rect.offsetTop - containerTop);
        if (dist < closestDist) {
          closestDist = dist;
          closestPage = parseInt(rect.getAttribute("data-page") || "1");
        }
      });
      onPageChange(closestPage);
    };
    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [viewMode, onPageChange]);

  // Mouse handlers for drawing/notes
  const handleMouseDown = (e: React.MouseEvent, pageNum: number) => {
    if (toolMode === "draw") {
      const canvas = canvasRefs.current.get(pageNum);
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left);
      const y = (e.clientY - rect.top);
      drawingRef.current = { page: pageNum, points: [{ x, y }] };
      setIsDrawing(true);
    } else if (toolMode === "note") {
      const canvas = canvasRefs.current.get(pageNum);
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const text = prompt("Enter note text:");
      if (text) {
        onAddAnnotation({
          id: crypto.randomUUID(),
          type: "note",
          page: pageNum,
          position: { x, y },
          color: "#ffeb3b",
          text,
          createdAt: Date.now(),
        });
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent, pageNum: number) => {
    if (!isDrawing || toolMode !== "draw" || !drawingRef.current) return;
    const canvas = canvasRefs.current.get(pageNum);
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left);
    const y = (e.clientY - rect.top);
    drawingRef.current.points.push({ x, y });

    // Live preview
    const ctx = canvas.getContext("2d");
    if (!ctx || drawingRef.current.points.length < 2) return;
    const pts = drawingRef.current.points;
    const scale = zoom * 2;
    ctx.strokeStyle = "#ff0000";
    ctx.lineWidth = 2 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pts[pts.length - 2].x * scale, pts[pts.length - 2].y * scale);
    ctx.lineTo(pts[pts.length - 1].x * scale, pts[pts.length - 1].y * scale);
    ctx.stroke();
  };

  const handleMouseUp = () => {
    if (isDrawing && drawingRef.current && drawingRef.current.points.length > 1) {
      onAddAnnotation({
        id: crypto.randomUUID(),
        type: "drawing",
        page: drawingRef.current.page,
        points: [drawingRef.current.points],
        color: "#ff0000",
        createdAt: Date.now(),
      });
    }
    drawingRef.current = null;
    setIsDrawing(false);
  };

  const visiblePages = getVisiblePages();
  const cursorStyle =
    toolMode === "hand"
      ? "grab"
      : toolMode === "draw"
        ? "crosshair"
        : toolMode === "note"
          ? "crosshair"
          : toolMode === "highlight" || toolMode === "underline" || toolMode === "strikethrough"
            ? "text"
            : "default";

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-auto relative"
      style={{
        background: "var(--canvas-bg)",
        cursor: cursorStyle,
      }}
      onMouseUp={handleMouseUp}
    >
      <div
        className={`flex ${
          viewMode === "two-page" ? "flex-row justify-center gap-4" : "flex-col items-center"
        } p-6`}
        style={{ minHeight: "100%" }}
      >
        {visiblePages.map((pageNum) => {
          const dims = pageDimensions.get(pageNum);
          const pageAnns = annotations.filter(
            (a) => a.page === pageNum && a.type === "note"
          );
          return (
            <div
              key={pageNum}
              data-page={pageNum}
              className="relative mb-4 pdf-page"
              style={{
                width: dims?.width || "auto",
                height: dims?.height || "auto",
              }}
            >
              <canvas
                ref={(el) => {
                  if (el) canvasRefs.current.set(pageNum, el);
                }}
                onMouseDown={(e) => handleMouseDown(e, pageNum)}
                onMouseMove={(e) => handleMouseMove(e, pageNum)}
              />
              {/* Note markers */}
              {pageAnns.map((ann) => (
                <div
                  key={ann.id}
                  className="comment-bubble"
                  style={{
                    left: ann.position?.x,
                    top: ann.position?.y,
                    background: ann.color,
                    borderRadius: "50% 50% 50% 0",
                  }}
                  title={ann.text}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
