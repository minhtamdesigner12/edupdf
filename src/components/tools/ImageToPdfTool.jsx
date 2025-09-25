import React from 'react'
import { PDFDocument } from 'pdf-lib'
import { saveAs } from 'file-saver'

export default function ImageToPdfTool({ onDone }){
  const handler = async (e)=>{
    const files = Array.from(e.target.files || [])
    if(files.length===0) return
    const pdfDoc = await PDFDocument.create()
    for(const f of files){
      const bytes = await f.arrayBuffer()
      let img
      if(f.type==='image/jpeg') img = await pdfDoc.embedJpg(bytes)
      else img = await pdfDoc.embedPng(bytes)
      const page = pdfDoc.addPage([img.width, img.height])
      page.drawImage(img,{x:0,y:0,width:img.width,height:img.height})
    }
    const out = await pdfDoc.save()
    if(onDone) onDone(out)
    saveAs(new Blob([out]), 'from-images.pdf')
  }
  return (
    <div style={{background:'#fff', padding:12, borderRadius:8, marginTop:12}}>
      <strong>Images → PDF</strong>
      <div style={{marginTop:8}}><input type="file" accept="image/*" multiple onChange={handler} /></div>
    </div>
  )
}