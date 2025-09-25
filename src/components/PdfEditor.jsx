// src/components/PdfEditor.jsx
import React, { useState } from "react";
import PdfViewer from "./PdfViewer";
import { PDFDocument, rgb } from "pdf-lib";

export default function PdfEditor({ file }) {
  const [tool, setTool] = useState("select");
  const [scale, setScale] = useState(1.5);
  const [page, setPage] = useState(1);
  const [numPages, setNumPages] = useState(null);

  // 🔹 Annotations lifted up here
  const [annotations, setAnnotations] = useState([]);

  // 🔹 Save PDF with real annotations
  const savePdfWithAnnotations = async () => {
    const existingPdfBytes =
      typeof file === "string"
        ? await (await fetch(file)).arrayBuffer()
        : await file.arrayBuffer();

    const pdfDoc = await PDFDocument.load(existingPdfBytes);

    annotations.forEach((ann) => {
      const page = pdfDoc.getPages()[ann.page - 1];
      if (!page) return;

      // convert relative coords
      const { width, height } = page.getSize();

      if (ann.type === "highlight") {
        const { x, y, w, h } = ann.rectNorm;
        page.drawRectangle({
          x: x * width,
          y: (1 - y - h) * height,
          width: w * width,
          height: h * height,
          color: rgb(1, 1, 0),
          opacity: 0.4,
        });
      }

      if (ann.type === "strike") {
        const { x, y, w, h } = ann.rectNorm;
        const yMid = (1 - y - h / 2) * height;
        page.drawLine({
          start: { x: x * width, y: yMid },
          end: { x: (x + w) * width, y: yMid },
          thickness: 2,
          color: rgb(1, 0, 0),
        });
      }

      if (ann.type === "note") {
        const { x, y, h } = ann.rectNorm;
        page.drawText("📝 " + (ann.text || ""), {
          x: x * width,
          y: (1 - y) * height + h * height + 5,
          size: 10,
          color: rgb(0, 0, 0),
        });
      }

      if (ann.type === "brush") {
        if (!ann.points || ann.points.length < 2) return;
        for (let i = 1; i < ann.points.length; i++) {
          const p1 = ann.points[i - 1];
          const p2 = ann.points[i];
          page.drawLine({
            start: { x: p1.x * width, y: (1 - p1.y) * height },
            end: { x: p2.x * width, y: (1 - p2.y) * height },
            thickness: 2,
            color: rgb(0, 0, 1), // blue pen
          });
        }
      }
    });

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "iedupdf.pdf";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-2 p-2 bg-gray-100 border-b items-center">
        {["select", "highlight", "strike", "note", "brush"].map((t) => (
          <button
            key={t}
            onClick={() => setTool(t)}
            className={`px-3 py-1 rounded ${
              tool === t ? "bg-blue-500 text-white" : "bg-white border"
            }`}
          >
            {t}
          </button>
        ))}

        {/* Save button */}
        <button
          onClick={savePdfWithAnnotations}
          className="ml-auto bg-green-600 text-white px-3 py-1 rounded"
        >
          Save PDF
        </button>
      </div>

      {/* Container */}
      <div className="relative">
        <PdfViewer
          file={file}
          tool={tool}
          scale={scale}
          page={page}
          setNumPages={setNumPages}
          annotations={annotations}        // 🔹 pass down
          setAnnotations={setAnnotations}  // 🔹 updater
        />
      </div>
    </div>
  );
}
