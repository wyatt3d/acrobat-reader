"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { ChevronUp, ChevronDown, X } from "lucide-react";

interface SearchPanelProps {
  pdf: PDFDocumentProxy | null;
  onClose: () => void;
  onNavigate: (page: number) => void;
}

interface SearchMatch {
  page: number;
  text: string;
}

export default function SearchPanel({ pdf, onClose, onNavigate }: SearchPanelProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchMatch[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const doSearch = useCallback(async () => {
    if (!pdf || !query.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    const matches: SearchMatch[] = [];
    const q = query.toLowerCase();

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      if (text.toLowerCase().includes(q)) {
        const idx = text.toLowerCase().indexOf(q);
        const start = Math.max(0, idx - 30);
        const end = Math.min(text.length, idx + query.length + 30);
        matches.push({
          page: i,
          text: (start > 0 ? "..." : "") + text.slice(start, end) + (end < text.length ? "..." : ""),
        });
      }
    }

    setResults(matches);
    setCurrentIdx(0);
    if (matches.length > 0) {
      onNavigate(matches[0].page);
    }
    setSearching(false);
  }, [pdf, query, onNavigate]);

  const navigate = (dir: 1 | -1) => {
    if (results.length === 0) return;
    const next = (currentIdx + dir + results.length) % results.length;
    setCurrentIdx(next);
    onNavigate(results[next].page);
  };

  return (
    <div className="search-panel">
      <div className="flex items-center gap-2 mb-2">
        <input
          ref={inputRef}
          placeholder="Search in document..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (results.length > 0 && query === query) {
                navigate(e.shiftKey ? -1 : 1);
              } else {
                doSearch();
              }
            }
            if (e.key === "Escape") onClose();
          }}
        />
        <button className="toolbar-btn" onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      {results.length > 0 && (
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
            {currentIdx + 1} of {results.length}
          </span>
          <button className="toolbar-btn" onClick={() => navigate(-1)}>
            <ChevronUp size={16} />
          </button>
          <button className="toolbar-btn" onClick={() => navigate(1)}>
            <ChevronDown size={16} />
          </button>
        </div>
      )}

      {searching && (
        <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
          Searching...
        </div>
      )}

      {!searching && query && results.length === 0 && (
        <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
          No results found.
        </div>
      )}

      <div className="max-h-48 overflow-y-auto space-y-1">
        {results.map((r, i) => (
          <div
            key={i}
            className={`text-xs p-2 rounded cursor-pointer ${i === currentIdx ? "bg-white/10" : "hover:bg-white/5"}`}
            onClick={() => {
              setCurrentIdx(i);
              onNavigate(r.page);
            }}
          >
            <span style={{ color: "var(--text-secondary)" }}>p.{r.page}: </span>
            {r.text}
          </div>
        ))}
      </div>
    </div>
  );
}
