// src/components/PdfViewer.jsx
import React, { useEffect, useRef, useState } from "react";
import Draggable from "react-draggable";
import { pdfjs, Document, Page } from "react-pdf";
import { PDFDocument, rgb } from "pdf-lib";
import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";

const makeId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * Full PdfViewer with:
 * - highlight (text selection OR box-draw)
 * - strike (text selection OR box-draw)
 * - note (click to create movable note)
 * - brush (freehand drawing)
 * - download/export (pdf-lib) including brush strokes
 * - eraser (click annotation to delete)
 * - undo/redo (history)
 *
 * This component is the stable copy you provided with Eraser + Undo/Redo added.
 */
export default function PdfViewer({ file }) {
  const BASE_WIDTH = 640;

  // viewer state
  const [numPages, setNumPages] = useState(null);
  const [tool, setTool] = useState("select"); // select | highlight | strike | note | brush | eraser
  const [scale, setScale] = useState(1.0);

  // annotations: unified storage
  // For highlight/strike/note: { id, page, type, rectNorm: {x,y,w,h}, groupId?, comment? }
  // For brush: { id, page, type: 'brush', path: [{x,y},...] }
  const [annotations, setAnnotations] = useState([]);
  const containerRef = useRef(null);

  // undo/redo stacks
  const [history, setHistory] = useState([]); // array of previous annotation arrays (most recent first)
  const [future, setFuture] = useState([]); // redo stack

  // brush drawing state (freehand)
  const [isBrushDrawing, setIsBrushDrawing] = useState(false);
  const [brushTempPath, setBrushTempPath] = useState(null); // {page, path:[]}

  // box-draw state (Ctrl + drag)
  const [isBoxMode, setIsBoxMode] = useState(false); // true while ctrl is held
  const [isDraggingBox, setIsDraggingBox] = useState(false);
  const [boxStart, setBoxStart] = useState(null); // {xPx, yPx}
  const [boxRectTemp, setBoxRectTemp] = useState(null); // {x,y,w,h} px in overlay

  // per-page overlay refs & measured rects
  const overlayRefs = useRef({}); // pageNumber -> overlay DOM node
  const pageRectsRef = useRef({}); // pageNumber -> {left,top,width,height}
  const scannedPagesRef = useRef({}); // pageNumber -> boolean (image-only)

  // clear annotations on new file
  useEffect(() => {
    setAnnotations([]);
    setBrushTempPath(null);
    setIsBrushDrawing(false);
    setHistory([]);
    setFuture([]);
  }, [file]);

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
  };

  // ---------------- History (undo/redo) ----------------
  // commit: push current state into history, clear future, set annotations to new state
  const commit = (newAnnotations) => {
    // store shallow copy snapshot
    setHistory((h) => [annotations.slice(), ...h]);
    setFuture([]); // invalidate redo on new action
    setAnnotations(newAnnotations);
  };

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[0];
    setFuture((f) => [annotations.slice(), ...f]);
    setAnnotations(prev.slice());
    setHistory((h) => h.slice(1));
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory((h) => [annotations.slice(), ...h]);
    setAnnotations(next.slice());
    setFuture((f) => f.slice(1));
  };

  // ---------------- CRUD (wrapped with commit) ----------------
  const addAnnotation = (ann) => {
    const id = ann.id ?? makeId();
    commit([{ id, ...ann }, ...annotations]);
    return id;
  };
  const updateAnnotation = (id, patch) =>
    commit(annotations.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const removeAnnotation = (id) => commit(annotations.filter((a) => a.id !== id));

  // ---------------- Export (pdf-lib) ----------------
  const downloadPdf = async () => {
    if (!file) return;
    try {
      const arrayBuffer =
        typeof file === "string" ? await (await fetch(file)).arrayBuffer() : await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();

      // Draw annotations (highlights/strikes/notes)
      for (const ann of annotations) {
        const pageIndex = ann.page - 1;
        const pageObj = pages[pageIndex];
        if (!pageObj) continue;
        const { width, height } = pageObj.getSize();

        if (ann.type === "brush") {
          // brush stored as path: array of {x,y} normalized in overlay coordinates
          if (!ann.path || ann.path.length < 2) continue;
          for (let i = 1; i < ann.path.length; i++) {
            const p1 = ann.path[i - 1];
            const p2 = ann.path[i];
            pageObj.drawLine({
              start: { x: p1.x * width, y: (1 - p1.y) * height },
              end: { x: p2.x * width, y: (1 - p2.y) * height },
              thickness: 2,
              color: rgb(1, 0, 0),
            });
          }
          continue;
        }

        if (!ann.rectNorm) continue;
        let px = ann.rectNorm.x * width;
        let py = (1 - ann.rectNorm.y - ann.rectNorm.h) * height;
        let pw = ann.rectNorm.w * width;
        let ph = ann.rectNorm.h * height;

        // Handle rotation for non-scanned pages
        const isScanned = scannedPagesRef.current[ann.page] ?? false;
        if (!isScanned) {
          let rotation = 0;
          try {
            rotation = pageObj.getRotation().angle ?? 0;
          } catch {}
          rotation = ((rotation % 360) + 360) % 360;
          if (rotation === 90) {
            const oldX = px,
              oldY = py,
              oldW = pw,
              oldH = ph;
            const newPx = oldY;
            const newPy = width - oldX - oldW;
            px = newPx;
            py = newPy;
            [pw, ph] = [oldH, oldW];
          } else if (rotation === 180) {
            const newPx = width - px - pw;
            const newPy = height - py - ph;
            px = newPx;
            py = newPy;
          } else if (rotation === 270) {
            const oldX = px,
              oldY = py,
              oldW = pw,
              oldH = ph;
            const newPx = height - oldY - oldH;
            const newPy = oldX;
            px = newPx;
            py = newPy;
            [pw, ph] = [oldH, oldW];
          }
        } else {
          // scanned page — skip rotation handling (keep as-is)
        }

        if (ann.type === "highlight") {
          pageObj.drawRectangle({
            x: px,
            y: py,
            width: pw,
            height: ph,
            color: rgb(1, 1, 0),
            opacity: 0.4,
          });
        }

        if (ann.type === "strike") {
          const yMid = py + ph / 2;
          pageObj.drawLine({
            start: { x: px, y: yMid },
            end: { x: px + pw, y: yMid },
            thickness: 2,
            color: rgb(1, 0, 0),
          });
        }

        if (ann.type === "note") {
          pageObj.drawRectangle({
            x: px,
            y: py,
            width: pw,
            height: ph,
            color: rgb(1, 1, 0.6),
            borderColor: rgb(0.9, 0.8, 0),
            borderWidth: 1,
          });
          if (ann.comment) {
            // simple word-wrap by splitting words — not perfect but works
            const fontSize = 10;
            const lineHeight = fontSize + 2;
            const maxWidth = pw - 8;
            const words = ann.comment.split(/\s+/);
            let line = "";
            let lineY = py + ph - lineHeight - 2;
            for (let w of words) {
              const testLine = line ? line + " " + w : w;
              const textWidth = testLine.length * (fontSize * 0.6);
              if (textWidth > maxWidth) {
                pageObj.drawText(line, { x: px + 4, y: lineY, size: fontSize, color: rgb(0, 0, 0) });
                line = w;
                lineY -= lineHeight;
                if (lineY < py + 4) break;
              } else {
                line = testLine;
              }
            }
            if (lineY >= py + 4) {
              pageObj.drawText(line, { x: px + 4, y: lineY, size: fontSize, color: rgb(0, 0, 0) });
            }
          }
        }
      } // end for
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "iedupdf.pdf";
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error("Export failed:", err);
      alert("Export failed — see console.");
    }
  };

  // ---------------- measure helpers ----------------
  const measurePage = (pageNumber) => {
    try {
      const overlay = overlayRefs.current[pageNumber];
      const pageEl = overlay?.previousElementSibling;
      if (!pageEl) return;
      const r = pageEl.getBoundingClientRect();
      if (r.width && r.height) {
        pageRectsRef.current[pageNumber] = { left: r.left, top: r.top, width: r.width, height: r.height };

        // detect if this page has a text layer (react-pdf text layer class)
        const hasTextLayer = !!pageEl.querySelector(".react-pdf__Page__textContent");
        scannedPagesRef.current[pageNumber] = !hasTextLayer; // true === scanned (image only)
      }
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    const measureAll = () => {
      if (!overlayRefs.current) return;
      Object.keys(overlayRefs.current).forEach((k) => {
        measurePage(Number(k));
      });
    };
    const t = setTimeout(measureAll, 60);
    window.addEventListener("resize", measureAll);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measureAll);
    };
  }, [file, scale, numPages]);

  // ---------------- PageWithOverlay ----------------
  function PageWithOverlay({ pageNumber }) {
    const overlayRef = useRef(null);
    const [pageRectLocal, setPageRectLocal] = useState({ width: BASE_WIDTH, height: 0 });

    useEffect(() => {
      overlayRefs.current[pageNumber] = overlayRef.current;
      const measure = () => {
        const pageEl = overlayRef.current?.previousElementSibling;
        if (!pageEl) return;
        const r = pageEl.getBoundingClientRect();
        if (r.width && r.height) {
          setPageRectLocal({ width: r.width, height: r.height });
          pageRectsRef.current[pageNumber] = { left: r.left, top: r.top, width: r.width, height: r.height };

          const hasTextLayer = !!pageEl.querySelector(".react-pdf__Page__textContent");
          scannedPagesRef.current[pageNumber] = !hasTextLayer;
        }
      };
      const t = setTimeout(measure, 60);
      window.addEventListener("resize", measure);
      const sc = containerRef.current;
      if (sc) sc.addEventListener("scroll", measure, { passive: true });
      return () => {
        clearTimeout(t);
        window.removeEventListener("resize", measure);
        if (sc) sc.removeEventListener("scroll", measure);
        delete overlayRefs.current[pageNumber];
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // overlay sizes
    const overlayW = overlayRef.current?.clientWidth ?? pageRectLocal.width;
    const overlayH = overlayRef.current?.clientHeight ?? pageRectLocal.height;
    const canRenderAnn = overlayW > 1 && overlayH > 1;
    const isEraser = tool === "eraser";

    // Render single annotation (note / highlight / strike / brush)
    const renderOneAnnotation = (ann) => {
      if (ann.type === "note") {
        // render note as draggable box (same as your original)
        if (!ann.rectNorm) return null;
        const left = Math.round(ann.rectNorm.x * overlayW);
        const top = Math.round(ann.rectNorm.y * overlayH);
        const width = Math.max(150, Math.round((ann.rectNorm.w || 0.25) * overlayW));
        const height = Math.max(60, Math.round((ann.rectNorm.h || 0.16) * overlayH));
        const dKey = `${ann.id}-${overlayW}-${overlayH}`;

        return (
          <Draggable
            key={dKey}
            defaultPosition={{ x: left, y: top }}
            onStop={(e, data) => {
              const nx = clamp(data.x / overlayW);
              const ny = clamp(data.y / overlayH);
              updateAnnotation(ann.id, { rectNorm: { ...ann.rectNorm, x: nx, y: ny } });
            }}
            cancel=".note-content, .note-remove"
          >
            <div
              className="note-wrapper"
              style={{
                position: "absolute",
                width,
                height,
                background: "#fffa91",
                border: "1px solid #e0c200",
                padding: 6,
                borderRadius: 6,
                zIndex: 70,
                resize: "both",
                overflow: "auto",
                cursor: isEraser ? "pointer" : "move",
                boxSizing: "border-box",
              }}
              onClick={() => {
                if (isEraser) removeAnnotation(ann.id);
              }}
              onMouseUp={(e) => {
                const el = e.currentTarget;
                const newW = el.offsetWidth;
                const newH = el.offsetHeight;
                const nw = clamp(newW / overlayW);
                const nh = clamp(newH / overlayH);
                updateAnnotation(ann.id, {
                  rectNorm: { ...ann.rectNorm, w: nw, h: nh },
                });
              }}
            >
              <button
                className="note-remove"
                style={{
                  position: "absolute",
                  top: 4,
                  right: 4,
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  fontWeight: "bold",
                  fontSize: 14,
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  removeAnnotation(ann.id);
                }}
              >
                ✕
              </button>

              <div
                className="note-content"
                contentEditable
                suppressContentEditableWarning
                onFocus={(e) => {
                  if (e.currentTarget.innerText === "Write a note...") e.currentTarget.innerText = "";
                }}
                onBlur={(e) => updateAnnotation(ann.id, { comment: e.currentTarget.innerText })}
                style={{
                  minHeight: 40,
                  fontSize: 12,
                  outline: "none",
                  cursor: "text",
                  whiteSpace: "pre-wrap",
                }}
              >
                {ann.comment || "Write a note..."}
              </div>
            </div>
          </Draggable>
        );
      }

      if (ann.type === "highlight" || ann.type === "strike") {
        if (!ann.rectNorm) return null;
        const rects = ann.groupRects || [ann.rectNorm];
        return rects.map((r, idx) => {
          const left = r.x * overlayW;
          const top = r.y * overlayH;
          const w = r.w * overlayW;
          const h = r.h * overlayH;

          if (ann.type === "highlight") {
            return (
              <div
                key={`${ann.id}-h-${idx}`}
                style={{
                  position: "absolute",
                  left,
                  top,
                  width: w,
                  height: h,
                  background: "yellow",
                  opacity: 0.4,
                  pointerEvents: "none",
                  zIndex: 60,
                }}
              />
            );
          }

          if (ann.type === "strike") {
            return (
              <div
                key={`${ann.id}-s-${idx}`}
                style={{
                  position: "absolute",
                  left,
                  top: top + h / 2,
                  width: w,
                  height: 2,
                  background: "red",
                  pointerEvents: "none",
                  zIndex: 60,
                }}
              />
            );
          }

          return null;
        });
      }

      if (ann.type === "brush") {
        // draw brush stroke as SVG polyline
        if (!ann.path || !ann.path.length) return null;
        // For eraser we need pointerEvents: auto on the svg container (we render it above with pointerEvents set)
        return (
          <svg key={ann.id} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 70 }}>
            <polyline
              points={ann.path.map((p) => `${p.x * overlayW},${p.y * overlayH}`).join(" ")}
              fill="none"
              stroke="red"
              strokeWidth={2}
            />
          </svg>
        );
      }

      return null;
    };

    // ---------- selection-based annotations (text selection) ----------
    useEffect(() => {
      // Only active for selection when tool is highlight/strike and NOT box-mode
      if (tool !== "highlight" && tool !== "strike") return;

      const isScanned = !!scannedPagesRef.current[pageNumber];
      if (isScanned) return;
      if (isBoxMode) return;

      const onWindowMouseUp = () => {
        try {
          const sel = window.getSelection();
          if (!sel || sel.isCollapsed) return;
          const range = sel.getRangeAt(0);
          const rects = Array.from(range.getClientRects());
          if (!rects.length) return;

          rects.forEach((r) => {
            // find which page this rectangle belongs to
            const pageNumberFound = Object.keys(pageRectsRef.current).find((pn) => {
              const pr = pageRectsRef.current[pn];
              return r.top >= pr.top && r.bottom <= pr.top + pr.height && r.left >= pr.left && r.right <= pr.left + pr.width;
            });

            if (!pageNumberFound) return;
            const pageRect = pageRectsRef.current[pageNumberFound];

            const nx = clamp((r.left - pageRect.left) / pageRect.width);
            const ny = clamp((r.top - pageRect.top) / pageRect.height);
            const nw = clamp(r.width / pageRect.width);
            const nh = clamp(r.height / pageRect.height);

            const groupId = makeId();
            addAnnotation({
              page: Number(pageNumberFound),
              type: tool,
              rectNorm: { x: nx, y: ny, w: nw, h: nh },
              groupId,
            });
          });

          sel.removeAllRanges();
        } catch (err) {
          console.warn("Annotation selection error:", err);
        }
      };

      window.addEventListener("mouseup", onWindowMouseUp);
      return () => window.removeEventListener("mouseup", onWindowMouseUp);
    }, [tool, isBoxMode, pageNumber]); // re-run per page

    // ---------- box-draw handlers (Ctrl + drag OR automatically for scanned pages) ----------
    // We capture mouse events for box drawing when isBoxMode is true OR when the page is scanned.
    const onOverlayMouseDown = (ev) => {
      // if brush active, start brush instead
      if (tool === "brush") {
        // start brush on this overlay
        const rect = overlayRef.current.getBoundingClientRect();
        const sx = (ev.clientX - rect.left) / rect.width;
        const sy = (ev.clientY - rect.top) / rect.height;
        setIsBrushDrawing(true);
        setBrushTempPath({ id: makeId(), page: pageNumber, path: [{ x: sx, y: sy }] });
        ev.preventDefault();
        return;
      }

      // only allow box-draw for highlight/strike
      if (!(tool === "highlight" || tool === "strike")) return;

      const isScanned = !!scannedPagesRef.current[pageNumber];
      if (!isBoxMode && !isScanned) return; // only when ctrl held OR scanned page
      ev.preventDefault();

      const rect = overlayRef.current.getBoundingClientRect();
      const sx = ev.clientX - rect.left;
      const sy = ev.clientY - rect.top;

      setIsDraggingBox(true);
      setBoxStart({
        xPx: sx,
        yPx: sy,
        rectLeft: rect.left,
        rectTop: rect.top,
        rectW: rect.width,
        rectH: rect.height,
      });
      setBoxRectTemp({ x: sx, y: sy, w: 0, h: 0 });
    };

    const onOverlayMouseMove = (ev) => {
      // brush drawing move
      if (tool === "brush" && isBrushDrawing && brushTempPath) {
        const rect = overlayRef.current.getBoundingClientRect();
        const x = (ev.clientX - rect.left) / rect.width;
        const y = (ev.clientY - rect.top) / rect.height;
        setBrushTempPath((s) => (s ? { ...s, path: [...s.path, { x, y }] } : s));
        return;
      }

      // box move
      if (!isDraggingBox || !boxStart) return;
      ev.preventDefault();

      const rect = overlayRef.current.getBoundingClientRect();
      const cx = ev.clientX - rect.left;
      const cy = ev.clientY - rect.top;

      const x = Math.min(boxStart.xPx, cx);
      const y = Math.min(boxStart.yPx, cy);
      const w = Math.abs(cx - boxStart.xPx);
      const h = Math.abs(cy - boxStart.yPx);

      setBoxRectTemp({ x, y, w, h });
    };

    const onOverlayMouseUp = (ev) => {
      // finish brush
      if (tool === "brush" && isBrushDrawing && brushTempPath) {
        // push brushTempPath into annotations
        if (brushTempPath.path && brushTempPath.path.length > 1) {
          addAnnotation({ page: pageNumber, type: "brush", path: brushTempPath.path });
        }
        setBrushTempPath(null);
        setIsBrushDrawing(false);
        return;
      }

      // finish box
      if (!isDraggingBox || !boxStart) return;
      ev.preventDefault();

      const rect = overlayRef.current.getBoundingClientRect();
      const final = boxRectTemp;

      if (final && final.w > 5 && final.h > 5) {
        const nx = clamp(final.x / rect.width);
        const ny = clamp(final.y / rect.height);
        const nw = clamp(final.w / rect.width);
        const nh = clamp(final.h / rect.height);

        addAnnotation({
          page: pageNumber,
          type: tool, // highlight or strike
          rectNorm: { x: nx, y: ny, w: nw, h: nh },
        });
      }

      setIsDraggingBox(false);
      setBoxStart(null);
      setBoxRectTemp(null);
    };

    // pointer-events: when note mode allow clicks, otherwise allow pointer only when box-mode or scanned (for drawing boxes),
    // brush always needs pointer events for freehand drawing; eraser needs pointer to click annotations
    const isScanned = !!scannedPagesRef.current[pageNumber];
    const overlayPointerEvents =
      tool === "note" ? "auto" : tool === "brush" ? "auto" : tool === "eraser" ? "auto" : isBoxMode || isScanned ? "auto" : "none";

    return (
      <div style={{ position: "relative", marginBottom: 12 }}>
        <Page
          pageNumber={pageNumber}
          width={
            containerRef.current
              ? containerRef.current.clientWidth * scale // ✅ responsive + zoom
              : Math.round(BASE_WIDTH * scale)           // fallback
          }
          renderTextLayer
          renderAnnotationLayer
        />

        <div
          ref={overlayRef}
          onMouseDown={onOverlayMouseDown}
          onMouseMove={onOverlayMouseMove}
          onMouseUp={onOverlayMouseUp}
          onClick={(e) => {
            // note creation when tool === 'note'
            if (tool !== "note") return;
            if (e.target.closest(".note-wrapper")) return;
            const rect = overlayRef.current.getBoundingClientRect();
            const nx = clamp((e.clientX - rect.left) / rect.width);
            const ny = clamp((e.clientY - rect.top) / rect.height);
            addAnnotation({ page: pageNumber, type: "note", rectNorm: { x: nx, y: ny, w: 0.25, h: 0.16 }, comment: "" });
          }}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: "100%",
            height: "100%",
            pointerEvents: overlayPointerEvents,
            zIndex: 30,
          }}
        >
          {/* render annotations (page-local) */}
          {canRenderAnn &&
            annotations
              .filter((a) => a.page === pageNumber)
              .map((a) => {
                // We need to enable click-to-erase for eraser tool.
                // For brush and highlight/strike/note we render as before, but with eraser click behavior.
                if (a.type === "note") {
                  if (!a.rectNorm) return null;
                  const left = Math.round(a.rectNorm.x * overlayW);
                  const top = Math.round(a.rectNorm.y * overlayH);
                  const width = Math.max(150, Math.round((a.rectNorm.w || 0.25) * overlayW));
                  const height = Math.max(60, Math.round((a.rectNorm.h || 0.16) * overlayH));
                  const dKey = `${a.id}-${overlayW}-${overlayH}`;

                  return (
                    <Draggable
                      key={dKey}
                      defaultPosition={{ x: left, y: top }}
                      onStop={(e, data) => {
                        const nx = clamp(data.x / overlayW);
                        const ny = clamp(data.y / overlayH);
                        updateAnnotation(a.id, { rectNorm: { ...a.rectNorm, x: nx, y: ny } });
                      }}
                      cancel=".note-content, .note-remove"
                    >
                      <div
                        className="note-wrapper"
                        style={{
                          position: "absolute",
                          width,
                          height,
                          background: "#fffa91",
                          border: "1px solid #e0c200",
                          padding: 6,
                          borderRadius: 6,
                          zIndex: 70,
                          resize: "both",
                          overflow: "auto",
                          cursor: tool === "eraser" ? "pointer" : "move",
                          boxSizing: "border-box",
                        }}
                        onClick={(ev) => {
                          if (tool === "eraser") {
                            ev.stopPropagation();
                            removeAnnotation(a.id);
                          }
                        }}
                        onMouseUp={(e) => {
                          const el = e.currentTarget;
                          const newW = el.offsetWidth;
                          const newH = el.offsetHeight;
                          const nw = clamp(newW / overlayW);
                          const nh = clamp(newH / overlayH);
                          updateAnnotation(a.id, {
                            rectNorm: { ...a.rectNorm, w: nw, h: nh },
                          });
                        }}
                      >
                        <button
                          className="note-remove"
                          style={{
                            position: "absolute",
                            top: 4,
                            right: 4,
                            border: "none",
                            background: "transparent",
                            cursor: "pointer",
                            fontWeight: "bold",
                            fontSize: 14,
                          }}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            removeAnnotation(a.id);
                          }}
                        >
                          ✕
                        </button>

                        <div
                          className="note-content"
                          contentEditable
                          suppressContentEditableWarning
                          onFocus={(e) => {
                            if (e.currentTarget.innerText === "Write a note...") e.currentTarget.innerText = "";
                          }}
                          onBlur={(e) => updateAnnotation(a.id, { comment: e.currentTarget.innerText })}
                          style={{
                            minHeight: 40,
                            fontSize: 12,
                            outline: "none",
                            cursor: "text",
                            whiteSpace: "pre-wrap",
                          }}
                        >
                          {a.comment || "Write a note..."}
                        </div>
                      </div>
                    </Draggable>
                  );
                }

                if (a.type === "highlight" || a.type === "strike") {
                  if (!a.rectNorm) return null;
                  const rects = a.groupRects || [a.rectNorm];
                  return rects.map((r, idx) => {
                    const left = r.x * overlayW;
                    const top = r.y * overlayH;
                    const w = r.w * overlayW;
                    const h = r.h * overlayH;

                    if (a.type === "highlight") {
                      return (
                        <div
                          key={`${a.id}-h-${idx}`}
                          style={{
                            position: "absolute",
                            left,
                            top,
                            width: w,
                            height: h,
                            background: "yellow",
                            opacity: 0.4,
                            pointerEvents: "auto",
                            zIndex: 60,
                            cursor: tool === "eraser" ? "pointer" : "default",
                          }}
                          onClick={(ev) => {
                            if (tool === "eraser") {
                              ev.stopPropagation();
                              removeAnnotation(a.id);
                            }
                          }}
                        />
                      );
                    }

                    if (a.type === "strike") {
                      return (
                        <div
                          key={`${a.id}-s-${idx}`}
                          style={{
                            position: "absolute",
                            left,
                            top: top + h / 2,
                            width: w,
                            height: 2,
                            background: "red",
                            pointerEvents: "auto",
                            zIndex: 60,
                            cursor: tool === "eraser" ? "pointer" : "default",
                          }}
                          onClick={(ev) => {
                            if (tool === "eraser") {
                              ev.stopPropagation();
                              removeAnnotation(a.id);
                            }
                          }}
                        />
                      );
                    }

                    return null;
                  });
                }

                if (a.type === "brush") {
                  if (!a.path || !a.path.length) return null;
                  // brush strokes: render entire polyline but pointerEvents none by default.
                  // For eraser, we'll render an SVG wrapper with pointerEvents:auto that deletes whole stroke on click.
                  if (tool === "eraser") {
                    return (
                      <svg
                        key={a.id}
                        style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "auto", zIndex: 70, cursor: "pointer" }}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          removeAnnotation(a.id);
                        }}
                      >
                        <polyline
                          points={a.path.map((p) => `${p.x * overlayW},${p.y * overlayH}`).join(" ")}
                          fill="none"
                          stroke="red"
                          strokeWidth={2}
                        />
                      </svg>
                    );
                  }

                  return (
                    <svg key={a.id} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 70 }}>
                      <polyline
                        points={a.path.map((p) => `${p.x * overlayW},${p.y * overlayH}`).join(" ")}
                        fill="none"
                        stroke="red"
                        strokeWidth={2}
                      />
                    </svg>
                  );
                }

                return null;
              })}

          {/* draw temporary box while dragging (highlight/strike box preview) */}
          {isDraggingBox && boxRectTemp && (
            <div
              style={{
                position: "absolute",
                left: boxRectTemp.x,
                top: boxRectTemp.y,
                width: boxRectTemp.w,
                height: boxRectTemp.h,
                border: "2px dashed rgba(0,0,0,0.6)",
                background: "rgba(255,255,0,0.15)",
                zIndex: 80,
                pointerEvents: "none",
              }}
            />
          )}

          {/* brush live preview (SVG polyline) */}
          {tool === "brush" && brushTempPath && brushTempPath.page === pageNumber && (
            <svg style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 80 }}>
              <polyline
                points={brushTempPath.path.map((p) => `${p.x * overlayW},${p.y * overlayH}`).join(" ")}
                fill="none"
                stroke="black"
                strokeWidth={2}
              />
            </svg>
          )}
        </div>
      </div>
    );
  } // end PageWithOverlay

  // ---------------- top-level keyboard handler for box mode -------------
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Control") setIsBoxMode(true);
    };
    const onKeyUp = (e) => {
      if (e.key === "Control") setIsBoxMode(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  // ---------------- UI ----------------
  if (!file) return <div style={{ padding: 20 }}>Upload a PDF to preview...</div>;

    return (
      <div style={{ margin: "0 auto", maxWidth: "100%" }}>
        {/* Toolbar */}
        <div
          style={{
            position: "sticky", // stays at top when scrolling
            top: 0,
            zIndex: 10,
            background: "white", // full white background
            padding: "8px 12px",
            display: "flex",
            gap: 8,
            alignItems: "center",
            flexWrap: "wrap",
            borderBottom: "1px solid #ddd",
            width: "100%", // always match screen width
            boxSizing: "border-box",
          }}
        >
          <button onClick={() => setScale((s) => Math.max(0.5, s - 0.1))}>-</button>
          <span>Zoom: {(scale * 100).toFixed(0)}%</span>
          <button onClick={() => setScale((s) => s + 0.1)}>+</button>

          <button
            onClick={() => setTool("highlight")}
            style={{ background: tool === "highlight" ? "#ffd" : "" }}
          >
            Highlight
          </button>
          <button
            onClick={() => setTool("strike")}
            style={{ background: tool === "strike" ? "#ffd" : "" }}
          >
            Strike
          </button>
          <button
            onClick={() => setTool("note")}
            style={{ background: tool === "note" ? "#ffd" : "" }}
          >
            Note
          </button>
          <button
            onClick={() => setTool("brush")}
            style={{ background: tool === "brush" ? "#ffd" : "" }}
          >
            Brush
          </button>
          <button
            onClick={() => setTool("eraser")}
            style={{ background: tool === "eraser" ? "#ffd" : "" }}
          >
            Eraser
          </button>

          <button onClick={undo} disabled={history.length === 0}>Undo</button>
          <button onClick={redo} disabled={future.length === 0}>Redo</button>

          <button onClick={downloadPdf}>Download PDF with Annotations</button>

          <div style={{ marginLeft: "auto", fontSize: 12, color: "#444" }}>
            Tip: hold <b>Ctrl</b> while dragging to draw a box (useful for text PDFs).
            For scanned pages, box-draw is enabled automatically. Use Brush for freehand
            drawing. Use Eraser and click an annotation to remove it. Undo/Redo are available.
          </div>
        </div>

        {/* PDF Container */}
        <div
          ref={containerRef}
          style={{
            width: "100%",          // always responsive
            maxWidth: "100%",       // prevent overflow
            margin: "0 auto",
            flex: 1,                // take remaining height (Layout handles footer push)
            overflowY: "auto",      // scroll if PDF taller than screen
            background: "#fdfdfd",  // light background
            padding: "0 8px",       // small padding for mobile
            boxSizing: "border-box",
          }}
        >
          <Document file={file} onLoadSuccess={onDocumentLoadSuccess}>
            {Array.from({ length: numPages || 0 }, (_, i) => (
              <PageWithOverlay key={i + 1} pageNumber={i + 1} />
            ))}
          </Document>
        </div>
      </div>
    );
}
