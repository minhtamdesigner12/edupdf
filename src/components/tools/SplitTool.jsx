import React from 'react'
import { PDFDocument } from 'pdf-lib'
import { saveAs } from 'file-saver'

export default function SplitTool({ file }) {
  const splitFirst = async () => {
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
    const newPdf = await PDFDocument.create()
    const [page] = await newPdf.copyPages(pdf, [0])
    newPdf.addPage(page)

    const out = await newPdf.save()
    saveAs(new Blob([out]), 'split-page1.pdf')
  }

  return (
    <div style={{ background: '#fff', padding: 12, borderRadius: 8, marginTop: 12 }}>
      <strong>Split PDF</strong>
      <div style={{ marginTop: 8 }}>
        <button
          onClick={splitFirst}
          style={{ background: '#f97316', color: '#fff', padding: '8px 10px', borderRadius: 6 }}
        >
          Extract 1st page & Download
        </button>
      </div>
    </div>
  )
}
