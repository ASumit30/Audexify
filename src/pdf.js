// One PDF page per canvas, using JPEG streams so any rendered script and
// locally available typeface survives without a remote font service.
async function pdfBytes(canvases){
 const chunks=[],offsets=[0],encoder=new TextEncoder()
 let position=0
 function push(data){
  let b=typeof data==='string'?encoder.encode(data):data
  chunks.push(b);position+=b.length
 }
 function object(n,value){offsets[n]=position;push(n+' 0 obj\n'+value+'\nendobj\n')}
 push('%PDF-1.4\n')
 object(1,'<< /Type /Catalog /Pages 2 0 R >>')
 object(2,`<< /Type /Pages /Kids [${canvases.map((v,i)=>3+i*3+' 0 R').join(' ')}] /Count ${canvases.length} >>`)
 for(const [i,c] of canvases.entries()){
  const jpeg=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Encoding failed')),'image/jpeg',.96))
  const id=3+i*3,w=c.width/2,h=c.height/2
  object(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Artwork ${id+2} 0 R >> >> /Contents ${id+1} 0 R >>`)
  const content=`q ${w} 0 0 ${h} 0 0 cm /Artwork Do Q`
  object(id+1,`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
  offsets[id+2]=position
  push(`${id+2} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n`)
  push(new Uint8Array(await jpeg.arrayBuffer()))
  push('\nendstream\nendobj\n')
 }
 const xref=position
 push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
 for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n')
 push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
 return new Blob(chunks,{type:'application/pdf'})
}
async function recapPDF(full){
 const pages=[$('#art')]
 if(full){
  let s=S
  if(focusArt){
   let [k,id]=JSON.parse(focusArt)
   s=totals(S.m.filter(e=>keyOf(e,k)===id))
  }
  for(let type of ['recap','receipt','dna','records','clock','timeline'].filter(k=>k!==artType)){
   const c=document.createElement('canvas')
   poster(c,type,s,false,true);pages.push(c)
  }
 }
 const blob=await pdfBytes(pages)
 download(full?'listening-report.pdf':artType+'.pdf',blob)
 toast('PDF prepared · '+pages.length+(full?' pages':' page'))
}
