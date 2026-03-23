"use client";

import { useState, useRef } from "react";
import { FileUp } from "lucide-react";

interface DropZoneProps {
  onFile: (file: File) => void;
}

export default function DropZone({ onFile }: DropZoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file?.type === "application/pdf") {
      onFile(file);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center" style={{ background: "var(--canvas-bg)" }}>
      <div
        className={`drop-zone rounded-2xl p-16 text-center max-w-lg w-full mx-8 ${dragOver ? "drag-over" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        style={{ cursor: "pointer" }}
      >
        <FileUp size={64} className="mx-auto mb-6" style={{ color: "var(--accent)" }} />
        <h2 className="text-xl font-semibold mb-2">Open a PDF</h2>
        <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
          Drag and drop a PDF file here, or click to browse
        </p>
        <button
          className="px-6 py-3 rounded-lg font-medium text-white text-sm"
          style={{ background: "var(--accent)" }}
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
        >
          Select PDF File
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
          }}
        />
      </div>
    </div>
  );
}
