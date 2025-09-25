// src/components/DownloadAll.jsx
import {
  PDFDocument,
  rgb,
  degrees,
  pushGraphicsState,
  popGraphicsState,
  concatTransformationMatrix,
} from "pdf-lib";

/**
 * Export PDF with annotations applied.
 * Supports: highlight, strike, note.
 * Notes aligned properly on scanned PDFs (rotation neutralized).
 */
export default function DownloadAll({ pdfFile, annotations }) {
  const handleDownload = async () => {
    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer);

    for (let pageIndex = 0; pageIndex < pdfDoc.getPageCount(); pageIndex++) {
      const page = pdfDoc.getPage(pageIndex);
      const { width: pageW, height: pageH } = page.getSize();

      const pageAnnotations = annotations.filter(
        (ann) => ann.page === pageIndex
      );

      pageAnnotations.forEach((ann) => {
        const x = ann.rectNorm ? ann.rectNorm.x * pageW : ann.x;
        const y = ann.rectNorm
          ? (1 - ann.rectNorm.y - ann.rectNorm.h) * pageH
          : ann.y;
        const w = ann.rectNorm ? ann.rectNorm.w * pageW : ann.width;
        const h = ann.rectNorm ? ann.rectNorm.h * pageH : ann.height;

        // Highlight
        if (ann.type === "highlight") {
          page.drawRectangle({
            x,
            y,
            width: w,
            height: h,
            color: rgb(1, 1, 0),
            opacity: 0.3,
          });
        }

        // Strike
        if (ann.type === "strike") {
          page.drawLine({
            start: { x, y: y + h / 2 },
            end: { x: x + w, y: y + h / 2 },
            thickness: 2,
            color: rgb(1, 0, 0),
          });
        }

        // Note
        // 📜 Word-wrapped note text
// Note annotation
if (ann.type === "note") {
  const NOTE_W = 120;
  const NOTE_H = 60;
  const fontSize = 10;

  const rectX = ann.rectNorm ? ann.rectNorm.x * pageW : ann.x;
  const rectY = ann.rectNorm
    ? (1 - ann.rectNorm.y - ann.rectNorm.h) * pageH
    : ann.y;

  // Rotate-aware coordinates
  const rotation = page.getRotation().angle;
  let fixedX = rectX;
  let fixedY = rectY;

  if (rotation === 90) {
    fixedX = rectY;
    fixedY = pageW - rectX - NOTE_H;
  } else if (rotation === 180) {
    fixedX = pageW - rectX - NOTE_W;
    fixedY = pageH - rectY - NOTE_H;
  } else if (rotation === 270) {
    fixedX = pageH - rectY - NOTE_W;
    fixedY = rectX;
  }

  // Draw sticky note box
  page.drawRectangle({
    x: fixedX,
    y: fixedY,
    width: NOTE_W,
    height: NOTE_H,
    color: rgb(1, 1, 0.6),
    borderColor: rgb(0.9, 0.8, 0),
    borderWidth: 1,
  });

  // Draw icon
  page.drawText("📝", {
    x: fixedX + 4,
    y: fixedY + NOTE_H - fontSize - 2,
    size: fontSize,
    color: rgb(0, 0, 0),
  });

  // Draw note text
  if (ann.text) {
    const padding = 4;
    const maxWidth = NOTE_W - 2 * padding;
    const words = ann.text.split(" ");
    let line = "";
    let lineY = NOTE_H - 2 * fontSize;

    page.pushOperators(pushGraphicsState());

    // Translate to note origin
    page.pushOperators(concatTransformationMatrix(1, 0, 0, 1, fixedX, fixedY));

    // Rotate text opposite to page rotation
    if (rotation !== 0) {
      const angle = (360 - rotation) % 360;
      const rad = (angle * Math.PI) / 180;
      page.pushOperators(
        concatTransformationMatrix(
          Math.cos(rad),
          Math.sin(rad),
          -Math.sin(rad),
          Math.cos(rad),
          0,
          0
        )
      );
    }

    for (let word of words) {
      const testLine = line ? line + " " + word : word;
      const textWidth = fontSize * 0.55 * testLine.length;

      if (textWidth > maxWidth) {
        page.drawText(line, { x: padding, y: lineY, size: fontSize, color: rgb(0, 0, 0) });
        line = word;
        lineY -= fontSize + 2;
      } else {
        line = testLine;
      }
    }

    if (line) {
      page.drawText(line, { x: padding, y: lineY, size: fontSize, color: rgb(0, 0, 0) });
    }

    page.pushOperators(popGraphicsState());
  }
}

      });
    }

    // Save & trigger download
    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "iedupdf.pdf";
    a.click();
    URL.revokeObjectURL(url);
  };

  // ⚠️ No button — parent should call handleDownload
  return null;
}
