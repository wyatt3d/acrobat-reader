"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { pdfjsLib } from "@/lib/pdf-worker";
import type { Bookmark } from "@/types";

export function usePdf() {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState("");
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [error, setError] = useState<string | null>(null);
  const pdfRef = useRef<PDFDocumentProxy | null>(null);

  const loadPdf = useCallback(async (source: ArrayBuffer | string) => {
    setLoading(true);
    setError(null);
    try {
      if (pdfRef.current) {
        pdfRef.current.destroy();
      }
      const loadingTask = pdfjsLib.getDocument(
        typeof source === "string" ? source : { data: source }
      );
      const doc = await loadingTask.promise;
      pdfRef.current = doc;
      setPdf(doc);
      setNumPages(doc.numPages);
      setCurrentPage(1);

      // Extract outline/bookmarks
      try {
        const outline = await doc.getOutline();
        if (outline) {
          const processOutline = async (
            items: Awaited<ReturnType<PDFDocumentProxy["getOutline"]>>
          ): Promise<Bookmark[]> => {
            if (!items) return [];
            const result: Bookmark[] = [];
            for (const item of items) {
              let page = 1;
              if (item.dest) {
                try {
                  const dest =
                    typeof item.dest === "string"
                      ? await doc.getDestination(item.dest)
                      : item.dest;
                  if (dest) {
                    const ref = dest[0];
                    const idx = await doc.getPageIndex(ref as never);
                    page = idx + 1;
                  }
                } catch {
                  // fallback
                }
              }
              result.push({
                title: item.title,
                page,
                children: item.items
                  ? await processOutline(item.items as never)
                  : undefined,
              });
            }
            return result;
          };
          setBookmarks(await processOutline(outline));
        }
      } catch {
        // no bookmarks
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load PDF");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFile = useCallback(
    async (file: File) => {
      setFileName(file.name);
      const buffer = await file.arrayBuffer();
      await loadPdf(buffer);
    },
    [loadPdf]
  );

  useEffect(() => {
    return () => {
      if (pdfRef.current) {
        pdfRef.current.destroy();
      }
    };
  }, []);

  return {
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
    loadPdf,
  };
}
