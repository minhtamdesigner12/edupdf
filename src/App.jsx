import React, { useState, useEffect } from 'react';
import FileUploader from './components/FileUploader';
import PdfViewer from "./components/PdfViewer";
import MergeTool from './components/tools/MergeTool';
import SplitTool from './components/tools/SplitTool';
import CompressTool from './components/tools/CompressTool';
import ImageToPdfTool from './components/tools/ImageToPdfTool';
import DownloadAll from './components/tools/DownloadAll';
import "./index.css";   // <-- Global CSS loaded here




export default function App() {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [pdfData, setPdfData] = useState(null);
  const [editedBytes, setEditedBytes] = useState(null);
  const [compressedBytes, setCompressedBytes] = useState(null);
  const [imagesPdfBytes, setImagesPdfBytes] = useState(null);

   // ✅ Google Analytics setup
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://www.googletagmanager.com/gtag/js?id=G-RV8328M3FJ";
    script.async = true;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    function gtag(){window.dataLayer.push(arguments);}
    window.gtag = gtag;
    gtag("js", new Date());
    gtag("config", "G-RV8328M3FJ");
  }, []);


  const addFiles = (files) => {
    setUploadedFiles((prev) => {
      const newFiles = [...prev, ...files];
      if (prev.length === 0 && files.length > 0) setActiveFileIndex(0);
      return newFiles;
    });
  };

  const activeFile = uploadedFiles[activeFileIndex] || null;

 // Only preview PDFs
  useEffect(() => {
    setPdfData(activeFile && activeFile.type === "application/pdf" ? activeFile : null);
}, [activeFile]);



  return (
    <div>

      <div style={{ margin: '0 auto'}}>
         <div className="main-content">
                {/* Sidebar */}

          <div className="sidebar">
            <FileUploader onFilesAdded={addFiles} />

            <div style={{ marginTop: 24 }}>
              <strong>Uploaded files</strong>
              <ul>
                {uploadedFiles.map((f, i) => (
                  <li
                    key={i}
                    style={{ cursor: 'pointer', padding: '6px 0' }}
                    onClick={() => setActiveFileIndex(i)}
                  >
                    {i === activeFileIndex ? '👉 ' : ''}
                    {f.name}
                  </li>
                ))}
              </ul>
            </div>

            <div style={{ marginTop: 12 }}>
              <MergeTool files={uploadedFiles} />
              <SplitTool file={activeFile} />
              <CompressTool file={activeFile} onDone={setCompressedBytes} />
              <ImageToPdfTool onDone={setImagesPdfBytes} />
            </div>

            <div style={{ marginTop: 12 }}>
              <DownloadAll
                edited={editedBytes}
                compressed={compressedBytes}
                imagesPdf={imagesPdfBytes}
              />
            </div>
          </div>

          <div className='pdf-viewer'>
            <PdfViewer file={pdfData} />

          </div>
        </div>
      </div>
        
    </div>
  );
}
