import React from 'react'
import { PDFDocument } from 'pdf-lib'
import { saveAs } from 'file-saver'

export default function CompressTool({ file, onDone }) {
  const compress = async () => {
    if (!file) {
      alert('Select a PDF first')
      return
    }
    if (!file.name.endsWith('.pdf')) {
      alert('Selected file is not PDF')
      return
    }

    const bytes = await file.arrayBuffer()
    const pdf = await PDFDocument.load(bytes)
    // Note: pdf-lib doesn’t do real compression, but this makes file smaller sometimes
    const out = await pdf.save({ useObjectStreams: true })

    if (onDone) onDone(out)
    saveAs(new Blob([out]), 'compressed.pdf')
  }

  return (
    <div style={{ background: '#fff', padding: 12, borderRadius: 8, marginTop: 12 }}>
      <strong>Compress PDF</strong>
      <div style={{ marginTop: 8 }}>
        <button
          onClick={compress}
          style={{ background: '#059669', color: '#fff', padding: '8px 10px', borderRadius: 6 }}
        >
          Compress & Download
        </button>
      </div>
    </div>
  )
}
