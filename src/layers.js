let layerPhoto,activeLayer='caption',layers,captionAlign='left',photoShape='rectangle'
function resetDesign(){
 layers={photo:{x:50,y:38,size:34,opacity:100},caption:{text:'',x:50,y:50,size:6,color:'#ffffff',opacity:100}}
 layerPhoto=null;activeLayer='caption';studioChapter=1;captionAlign='left';photoShape='rectangle'
}
resetDesign()
function layerUI(){
 const caption=layers.caption
 const slider=(k,p,label,min,max)=>`<label>${label}<input type="range" aria-label="${k} ${label}" min="${min}" max="${max}" value="${layers[k][p]}" data-layer="${k}" data-field="${p}"></label>`
 const position=k=>slider(k,'x','Horizontal',0,100)+slider(k,'y','Vertical',0,100)+slider(k,'opacity','Opacity',5,100)
 const key=editionStats.track[0]&&artworkKey(editionStats.track[0])
 return `<details class="layerEdit" ${caption.text||layerPhoto?'open':''}><summary>Photo & caption</summary>
 <div class="stack"><small>Drag your selected layer on the preview or use the sliders. Personal layers appear on this design and all six Kyoto slides. Check them before sharing.</small>
 <div class="wrap">${btn('layer','Caption','ask','btn','caption')}${btn('layer','Photo','album','btn','photo')}${btn('resetLayers','Reset layers','close','plain')}</div>
 <section data-editor="caption"><label>Caption <input type="text" maxlength="90" id="captionText" placeholder="Write a memory…" value="${esc(caption.text)}"></label>
 <label>Alignment <select id="captionAlign"><option value="left" ${captionAlign==='left'?'selected':''}>Left</option><option value="center" ${captionAlign==='center'?'selected':''}>Centre</option><option value="right" ${captionAlign==='right'?'selected':''}>Right</option></select></label>
 <label>Ink <input type="color" id="captionColor" value="${caption.color}"></label>
 ${slider('caption','size','Size',2,18)}${position('caption')}</section>
 <section data-editor="photo"><label>Your image<input type="file" id="layerFile" accept="image/jpeg,image/png,image/webp"></label>
 <label>Photo shape <select id="photoShape"><option value="rectangle" ${photoShape==='rectangle'?'selected':''}>Rectangle</option><option value="circle" ${photoShape==='circle'?'selected':''}>Circle</option><option value="soft" ${photoShape==='soft'?'selected':''}>Soft corners</option></select></label>
 ${customCovers.has(key)?btn('useCover','Use my uploaded cover','album','plain'):''}
 ${slider('photo','size','Size',10,100)}${position('photo')}${btn('removePhoto','Remove photo','close','plain')}</section>
 </div></details>`
}
function paintLayers(canvas){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 c.save()
 const p=layers.photo,t=layers.caption
 if(layerPhoto){
  const scale=Math.min(W/layerPhoto.width,H/layerPhoto.height)*p.size/100
  const w=layerPhoto.width*scale,h=layerPhoto.height*scale
  c.globalAlpha=p.opacity/100
  const px=(W-w)*p.x/100,py=(H-h)*p.y/100
  c.save();c.beginPath()
  if(photoShape==='circle'){const d=Math.min(w,h);c.arc(px+w/2,py+h/2,d/2,0,Math.PI*2)}
  else if(photoShape==='soft')c.roundRect(px,py,w,h,Math.min(w,h)*.1)
  else c.rect(px,py,w,h)
  c.clip();c.drawImage(layerPhoto,px,py,w,h);c.restore()
 }
 if(t.text){
  const px=t.size*Math.min(W,H)/100
  c.globalAlpha=t.opacity/100;c.font='700 '+px+'px '+artFont;c.fillStyle=t.color
  c.shadowBlur=px*.24;c.shadowColor='#0009';c.textBaseline='middle'
  const width=Math.min(c.measureText(t.text).width,W*.95)
  const x=(W-width)*t.x/100,y=px*.65+(H-1.3*px)*t.y/100
  const words=t.text.split(/\s+/),lines=[];let line=''
  for(const word of words){const next=line?line+' '+word:word;if(c.measureText(next).width>W*.78&&line){lines.push(line);line=word}else line=next}
  if(line)lines.push(line)
  lines.slice(0,4).forEach((text,i)=>{const measured=Math.min(c.measureText(text).width,W*.95);c.fillText(text,x+(captionAlign==='center'?(width-measured)/2:captionAlign==='right'?width-measured:0),y+i*px*1.12,W*.95)})
 }
 c.restore()
}
function selectLayer(key){
 activeLayer=key
 for(const el of all('[data-editor]'))el.hidden=el.dataset.editor!==key
 for(const el of all('[data-act=layer]'))el.setAttribute('aria-pressed',String(el.dataset.arg===key))
 $('#art').classList.toggle('dragLayer',!!(key==='photo'?layerPhoto:layers.caption.text))
}
function setPhoto(url){
 const img=new Image(),target=$('#art')
 img.onload=()=>{if(target.isConnected){layerPhoto=img;selectLayer('photo');drawPosters(true)}}
 img.src=url
}
function mountLayers(){
 const canvas=$('#art')
 if(!canvas)return
 selectLayer(activeLayer)
 $('#layerFile').onchange=e=>loadPhoto(e.target.files[0],url=>{if(canvas.isConnected)setPhoto(url)})
 $('.layerEdit').oninput=e=>{
  const el=e.target,{layer,field}=el.dataset
  if(layer)layers[layer][field]=Number(el.value)
  else if(el.id==='captionText')layers.caption.text=el.value
  else if(el.id==='captionColor')layers.caption.color=el.value
  else if(el.id==='captionAlign')captionAlign=el.value
  else if(el.id==='photoShape')photoShape=el.value
  else return
  selectLayer(activeLayer);drawPosters(true)
 }
 canvas.onpointerdown=e=>{
  if(!canvas.classList.contains('dragLayer'))return
  const rect=canvas.getBoundingClientRect(),p=layers[activeLayer],x=p.x,y=p.y
  canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove=event=>{
   p.x=Math.min(100,Math.max(0,x+(event.clientX-e.clientX)*100/rect.width))
   p.y=Math.min(100,Math.max(0,y+(event.clientY-e.clientY)*100/rect.height))
   for(const key of ['x','y'])$('.layerEdit [data-layer="'+activeLayer+'"][data-field="'+key+'"]').value=p[key]
   drawPosters(true)
  }
  canvas.onlostpointercapture=()=>canvas.onpointermove=null
 }
}
const layerActions={layer:selectLayer,removePhoto:()=>{layerPhoto=null;selectLayer('photo');drawPosters(true)},
 resetLayers:()=>{const n=studioChapter;resetDesign();studioChapter=n;render()},
 useCover:()=>setPhoto(customCovers.get(artworkKey(editionStats.track[0])))
}
