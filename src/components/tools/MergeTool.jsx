import React from 'react'
import { PDFDocument } from 'pdf-lib'
import { saveAs } from 'file-saver'

export default function MergeTool({ files }) {
  const merge = async () => {
    if (!files || files.length < 2) {
      alert('Upload at least 2 PDFs to merge')
      return
    }

    const merged = await PDFDocument.create()

    for (const f of files) {
      if (!f.name.endsWith('.pdf')) continue
      const bytes = await f.arrayBuffer()
      const pdf = await PDFDocument.load(bytes)
      const copied = await merged.copyPages(pdf, pdf.getPageIndices())
      copied.forEach((p) => merged.addPage(p))
    }

    const out = await merged.save()
    saveAs(new Blob([out]), 'merged.pdf')
  }

  return (
    <div style={{ background: '#fff', padding: 12, borderRadius: 8, marginTop: 12 }}>
      <strong>Merge PDFs</strong>
      <div style={{ marginTop: 8 }}>
        <button
          onClick={merge}
          style={{ background: '#7c3aed', color: '#fff', padding: '8px 10px', borderRadius: 6 }}
        >
          Merge & Download
        </button>
      </div>
    </div>
  )
}
