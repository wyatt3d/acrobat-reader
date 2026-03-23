"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { usePdf } from "@/hooks/usePdf";
import Toolbar from "@/components/Toolbar";
import Sidebar from "@/components/Sidebar";
import PdfViewer from "@/components/PdfViewer";
import SearchPanel from "@/components/SearchPanel";
import DropZone from "@/components/DropZone";
import type { Annotation, SidebarTab, ToolMode, ViewMode } from "@/types";

export default function Home() {
  const {
    pdf,
    numPages,
    currentPage,
    setCurrentPage,
    zoom,
    setZoom,
    loading,
    fileName,
    bookmarks,
    error,
    loadFile,
  } = usePdf();

  const [sidebarTab, setSidebarTab] = useState<SidebarTab>(null);
  const [toolMode, setToolMode] = useState<ToolMode>("select");
  const [viewMode, setViewMode] = useState<ViewMode>("continuous");
  const [searchOpen, setSearchOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [rotation, setRotation] = useState(0);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const fileRef = useRef<File | null>(null);

  const handlePageChange = useCallback(
    (page: number) => {
      if (page >= 1 && page <= numPages) {
        setCurrentPage(page);
      }
    },
    [numPages, setCurrentPage]
  );

  const handleSidebarToggle = useCallback(
    (tab: SidebarTab) => {
      setSidebarTab((prev) => (prev === tab ? null : tab));
    },
    []
  );

  const handleAddAnnotation = useCallback((ann: Annotation) => {
    setAnnotations((prev) => [...prev, ann]);
  }, []);

  const handleDeleteAnnotation = useCallback((id: string) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const handleDownload = useCallback(() => {
    if (!fileRef.current) return;
    const url = URL.createObjectURL(fileRef.current);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }, [fileName]);

  const handleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen();
    }
  }, []);

  const handleFile = useCallback(
    (file: File) => {
      fileRef.current = file;
      loadFile(file);
    },
    [loadFile]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "f") {
        e.preventDefault();
        setSearchOpen((p) => !p);
      }
      if (!pdf) return;
      if (e.key === "ArrowLeft" || e.key === "PageUp") {
        handlePageChange(currentPage - 1);
      }
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        handlePageChange(currentPage + 1);
      }
      if (e.key === "Home") handlePageChange(1);
      if (e.key === "End") handlePageChange(numPages);
      if (e.ctrlKey && e.key === "=") {
        e.preventDefault();
        setZoom((z) => Math.min(4, z * 1.1));
      }
      if (e.ctrlKey && e.key === "-") {
        e.preventDefault();
        setZoom((z) => Math.max(0.25, z / 1.1));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pdf, currentPage, numPages, handlePageChange, setZoom]);

  // Light/dark mode
  useEffect(() => {
    if (!darkMode) {
      document.documentElement.style.setProperty("--toolbar-bg", "#f5f5f5");
      document.documentElement.style.setProperty("--toolbar-hover", "#e0e0e0");
      document.documentElement.style.setProperty("--sidebar-bg", "#fafafa");
      document.documentElement.style.setProperty("--canvas-bg", "#e8e8e8");
      document.documentElement.style.setProperty("--text-primary", "#1a1a1a");
      document.documentElement.style.setProperty("--text-secondary", "#666");
      document.documentElement.style.setProperty("--border", "#d0d0d0");
      document.documentElement.style.setProperty("--dropdown-bg", "#ffffff");
    } else {
      document.documentElement.style.setProperty("--toolbar-bg", "#1b1b1b");
      document.documentElement.style.setProperty("--toolbar-hover", "#2d2d2d");
      document.documentElement.style.setProperty("--sidebar-bg", "#252525");
      document.documentElement.style.setProperty("--canvas-bg", "#525659");
      document.documentElement.style.setProperty("--text-primary", "#e8e8e8");
      document.documentElement.style.setProperty("--text-secondary", "#999");
      document.documentElement.style.setProperty("--border", "#3a3a3a");
      document.documentElement.style.setProperty("--dropdown-bg", "#2b2b2b");
    }
  }, [darkMode]);

  // Global drag-and-drop
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => e.preventDefault();
    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer?.files[0];
      if (file?.type === "application/pdf") {
        handleFile(file);
      }
    };
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("drop", handleDrop);
    return () => {
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("drop", handleDrop);
    };
  }, [handleFile]);

  return (
    <div className="flex flex-col h-screen">
      <Toolbar
        currentPage={currentPage}
        numPages={numPages}
        zoom={zoom}
        toolMode={toolMode}
        viewMode={viewMode}
        sidebarTab={sidebarTab}
        searchOpen={searchOpen}
        darkMode={darkMode}
        rotation={rotation}
        onPageChange={handlePageChange}
        onZoomChange={setZoom}
        onToolModeChange={setToolMode}
        onViewModeChange={setViewMode}
        onSidebarToggle={handleSidebarToggle}
        onSearchToggle={() => setSearchOpen((p) => !p)}
        onDarkModeToggle={() => setDarkMode((p) => !p)}
        onRotate={() => setRotation((r) => (r + 90) % 360)}
        onFullscreen={handleFullscreen}
        onPrint={handlePrint}
        onDownload={handleDownload}
        fileName={fileName}
      />

      {searchOpen && (
        <SearchPanel
          pdf={pdf}
          onClose={() => setSearchOpen(false)}
          onNavigate={handlePageChange}
        />
      )}

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          tab={sidebarTab}
          pdf={pdf}
          currentPage={currentPage}
          numPages={numPages}
          bookmarks={bookmarks}
          annotations={annotations}
          onPageChange={handlePageChange}
          onDeleteAnnotation={handleDeleteAnnotation}
        />

        {loading ? (
          <div className="flex-1 flex items-center justify-center" style={{ background: "var(--canvas-bg)" }}>
            <div className="text-center">
              <div className="loading-spinner mx-auto mb-4" />
              <p style={{ color: "var(--text-secondary)" }}>Loading PDF...</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center" style={{ background: "var(--canvas-bg)" }}>
            <div className="text-center">
              <p className="text-red-400 mb-2">Failed to load PDF</p>
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                {error}
              </p>
            </div>
          </div>
        ) : pdf ? (
          <PdfViewer
            pdf={pdf}
            currentPage={currentPage}
            zoom={zoom}
            rotation={rotation}
            toolMode={toolMode}
            viewMode={viewMode}
            annotations={annotations}
            onPageChange={setCurrentPage}
            onAddAnnotation={handleAddAnnotation}
          />
        ) : (
          <DropZone onFile={handleFile} />
        )}
      </div>
    </div>
  );
}
