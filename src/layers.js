let activeLayer,layers,layerOrder,layerHistory,layerFuture,layerSerial,layerBoxes=[],editingKey=''
function newLayer(type){
 const common={type,x:50,y:50,opacity:100,rotation:0}
 if(type==='photo')return {...common,y:38,size:36,shape:'soft',zoom:100,panX:50,panY:50,filter:'none'}
 if(type==='sticker')return {...common,size:14,y:29,symbol:'spark',color:'#fff4bf'}
 return {...common,text:'',size:6,color:'#ffffff',align:'center',panel:'none',face:'Theme',spacing:0,weight:'700',shadow:true}
}
function resetDesign(){
 layers={caption:newLayer('caption'),photo:newLayer('photo')}
 activeLayer='caption';studioChapter=1;layerOrder=['photo','caption'];layerHistory=[];layerFuture=[];layerSerial=0;editingKey='';layerBoxes=[]
}
resetDesign()
function layerSnapshot(){
 return {activeLayer,layerOrder:[...layerOrder],layers:Object.fromEntries(Object.entries(layers).map(([id,v])=>[id,{...v}]))}
}
function rememberLayer(k=''){
 if(k&&editingKey===k)return
 editingKey=k;layerHistory.push(layerSnapshot());layerFuture=[]
 if(layerHistory.length>20)layerHistory.shift()
}
function restoreLayers(from,to){
 if(!from.length)return
 to.push(layerSnapshot());editingKey=''
 ;({activeLayer,layerOrder,layers}=from.pop());refreshLayers()
}
const layerVisible=v=>v.type==='photo'?!!v.image:v.type==='caption'?!!v.text.trim():true
function layerUI(){
 const v=layers[activeLayer],kind=v.type
 const slider=(p,label,min,max)=>`<label>${label}<input type="range" aria-label="${label}" min="${min}" max="${max}" value="${v[p]}" data-field="${p}"><output>${Math.round(v[p])}</output></label>`
 const choose=(p,label,opts)=>`<label>${label}${select('layer_'+p,opts,v[p],label)}</label>`
 const color=`<label>Ink<input type="color" value="${v.color||'#ffffff'}" id="layer_color"></label>`
 const tools=kind==='caption'?`<textarea rows="2" maxlength="180" id="layer_text" aria-label="Caption" placeholder="Write a memory…">${esc(v.text)}</textarea>
 ${choose('face','Font',opts(['Theme','Inter','Georgia','monospace','cursive']))}
 ${choose('align','Alignment',{left:'Left',center:'Centre',right:'Right'})}
 ${choose('panel','Background',{none:'None',dark:'Ink',light:'Paper',glass:'Translucent'})}
 ${color}
 <details><summary>Typography</summary>${choose('weight','Weight',{'400':'Regular','700':'Bold'})}${slider('spacing','Letter spacing',-4,18)}
 <label>Shadow<input type="checkbox" id="layer_shadow" ${v.shadow?'checked':''}></label></details>`:
 kind==='sticker'?choose('symbol','Mark',{spark:'Starburst',wave:'Audexify',heart:'Heart',ring:'Target',notes:'Music notes'})+color:
 `<label class="imagePick">${v.image?'Replace':'Add'} photo<input type="file" id="layerFile" accept="image/jpeg,image/png,image/webp"></label>
 <small>JPEG, PNG or WebP up to 8 MB. Stays on this device.</small>
 ${choose('shape','Crop',{rectangle:'Original',soft:'Rounded',circle:'Circle',square:'Square',frame:'Instant print'})}
 ${choose('filter','Treatment',{none:'Original','grayscale(1)':'Monochrome','sepia(.8)':'Sepia','contrast(1.3) saturate(1.6)':'Vivid','grayscale(1) contrast(1.7)':'Ink'})}
 ${slider('zoom','Zoom',100,300)}${slider('panX','Focal X',0,100)}${slider('panY','Focal Y',0,100)}`
 const keys=layerOrder.slice().reverse()
 return `<div class="layerEdit stack"><div class="between"><h2>Layers</h2><div class="line">${btn('undoLayer','Undo','','plain')+btn('redoLayer','Redo','','plain')}</div></div>
 <div class="line toolsAdd">${['caption','photo','sticker'].map((k,i)=>btn('addLayer',['Text','Photo','Sticker'][i],'plus','btn',k)).join('')}</div>
 <div class="layerList">${keys.map(id=>`<button aria-pressed="${id===activeLayer}" data-act="layer" data-arg="${id}">${icon(({caption:'ask',photo:'album',sticker:'studio'})[layers[id].type])}<span class="cut">${esc(layers[id].text||layers[id].type)} ${id.match(/\d+/)?.[0]||''}</span></button>`).join('')}</div>
 <div class="between layerOrder">${btn('lift','Forward','up','plain','1')+btn('lift','Back','down','plain','-1')+sq('cloneLayer','plus','Duplicate layer')+sq('deleteLayer','close','Delete layer')}</div>
 ${tools}${slider('size','Size',kind==='caption'?2:5,kind==='caption'?22:100)}${slider('rotation','Rotation',-180,180)}${slider('opacity','Opacity',5,100)}
 <details><summary>Position</summary>${slider('x','Horizontal',0,100)}${slider('y','Vertical',0,100)}</details>
 <small>Drag a layer to move it. Use the round handle to turn and resize it. Layers are shared across story slides.</small>
 ${btn('resetLayers','Clear layers','close','plain')}</div>`
}
function textLayout(c,v,W,H){
 let px=Math.min(W,H)*v.size/100,lines,w,h
 const face=v.face==='Theme'?artFont:v.face
 for(let pass=0;pass<32;pass++){
  c.font=v.weight+' '+px+'px '+face
  if('letterSpacing' in c)c.letterSpacing=px*v.spacing/100+'px'
  lines=[]
  for(const part of v.text.split('\n')){
   let line=''
   for(const word of part.split(/\s+/)){
    if(line&&c.measureText(line+' '+word).width>W*.81){lines.push(line);line=''}
    line+=(line?' ':'')+word
   }
   lines.push(line)
  }
  h=px*(lines.length*1.15+.4);w=Math.min(W*.94,Math.max(...lines.map(t=>c.measureText(t).width))+px*.55)
  if(h<=H*.92)break
  px*=.84
 }
 return {w,h,px,lines}
}
function paintLayers(canvas,track=false){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 if(track)layerBoxes=[]
 for(const id of layerOrder){
  const v=layers[id]
  if(!layerVisible(v))continue
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=v.opacity/100
  let w=Math.min(W,H)*v.size/100,h=w,layout
  if(v.type==='caption'){layout=textLayout(c,v,W,H);w=layout.w;h=layout.h}
  if(v.type==='photo'&&['rectangle','soft'].includes(v.shape)){
   const scale=Math.min(W/v.image.width,H/v.image.height)*v.size/100
   w=v.image.width*scale;h=v.image.height*scale
  }
  const angle=v.rotation*Math.PI/180,co=Math.abs(Math.cos(angle)),si=Math.abs(Math.sin(angle))
  const scale=Math.min(1,W/(co*w+si*h),H/(si*w+co*h))
  const bw=(co*w+si*h)*scale,bh=(si*w+co*h)*scale
  const x=bw/2+(W-bw)*v.x/100,y=bh/2+(H-bh)*v.y/100
  if(track)layerBoxes.push({id,x,y,w:w*scale,h:h*scale,angle,bw,bh})
  c.translate(x,y);c.rotate(angle);c.scale(scale,scale);c.translate(-w/2,-h/2)
  if(v.type==='photo'){
   const img=v.image,fr=v.shape==='frame',inset=fr?w*.046:0
   if(fr){c.fillStyle='#fffbf4';c.fillRect(0,0,w,h);c.translate(inset,inset);w-=2*inset;h-=inset*4}
   c.beginPath()
   if(v.shape==='circle')c.arc(w/2,h/2,w/2,0,7)
   else c.roundRect(0,0,w,h,v.shape==='soft'?Math.min(w,h)*.09:0)
   c.clip();c.filter=v.filter
   const z=Math.max(w/img.width,h/img.height)*v.zoom/100,sw=w/z,sh=h/z
   c.drawImage(img,(img.width-sw)*v.panX/100,(img.height-sh)*v.panY/100,sw,sh,0,0,w,h)
  }else if(v.type==='caption'){
   const {px,lines}=layout
   if(v.panel!=='none'){
    c.fillStyle=({dark:'#111113',light:'#fffaf0',glass:'#19192188'})[v.panel];c.beginPath();c.roundRect(0,0,w,h,px*.18);c.fill()
   }
   c.textBaseline='middle';c.textAlign=v.align;c.fillStyle=v.color
   if(v.shadow){c.shadowBlur=px*.19;c.shadowColor='#000a'}
   const margin=px*.25
   lines.forEach((line,i)=>c.fillText(line,v.align==='left'?margin:v.align==='right'?w-margin:w/2,(i+.5)*1.15*px+px*.2,w-2*margin))
  }else{
   c.fillStyle=c.strokeStyle=v.color
   if(v.symbol==='wave')waveMark(c,0,0,w,v.color)
   else if(v.symbol==='ring'){c.lineWidth=w*.038;for(let r=.12;r<.5;r+=.09){c.beginPath();c.arc(w/2,w/2,w*r,0,7);c.stroke()}}
   else if(v.symbol==='spark'){
    c.translate(w/2,w/2);for(let j=0;j<12;j++){c.rotate(Math.PI/12);c.fillRect(-.02*w,-w/2,.04*w,w)}
   }else{c.font='bold '+w*.86+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(v.symbol==='heart'?'♥':'♫',w*.5,w*.5,w)}
  }
  c.restore()
 }
}
function positionHandle(){
 const box=layerBoxes.find(v=>v.id===activeLayer),el=$('#bounds'),canvas=$('#art')
 if(!el)return
 el.hidden=deskTab!=='Layers'||!box
 if(el.hidden)return
 Object.assign(el.style,{left:box.x/canvas.width*100+'%',top:box.y/canvas.height*100+'%',width:box.w/canvas.width*100+'%',height:box.h/canvas.height*100+'%',transform:'translate(-50%,-50%) rotate('+box.angle+'rad)'})
}
function refreshLayers(){
 $('.layerEdit').outerHTML=layerUI();mountLayers();drawPosters(true)
}
function selectLayer(id){activeLayer=id;editingKey='';refreshLayers()}
function setPhoto(url,id=activeLayer){
 const img=new Image(),target=$('#art')
 img.onload=()=>{if(target.isConnected&&layers[id]?.type==='photo'){rememberLayer();layers[id].image=img;activeLayer=id;refreshLayers()}}
 img.onerror=()=>toast('Could not open this image')
 img.src=url
}
function mountLayers(){
 const canvas=$('#art')
 if(!canvas)return
 canvas.classList.toggle('dragLayer',deskTab==='Layers'&&layerOrder.some(id=>layerVisible(layers[id])))
 if($('#layerFile'))$('#layerFile').onchange=e=>{const id=activeLayer;loadPhoto(e.target.files[0],url=>{if(canvas.isConnected)setPhoto(url,id)})}
 $('.layerEdit').oninput=e=>{
  const el=e.target,field=el.dataset.field||el.id.replace(/^layer_/,'')
  if(!Object.hasOwn(layers[activeLayer],field))return
  rememberLayer(activeLayer+field)
  layers[activeLayer][field]=el.type==='checkbox'?el.checked:el.dataset.field?Number(el.value):el.value
  if(el.dataset.field)el.nextElementSibling.textContent=el.value
  if(field==='text')$('.layerList [aria-pressed=true] span').textContent=el.value||'Caption'
  canvas.classList.toggle('dragLayer',layerOrder.some(id=>layerVisible(layers[id])))
  drawPosters(true)
 }
 $('.layerEdit').onchange=()=>{editingKey=''}
 const handle=$('#grip')
 function begin(e){
  if(deskTab!=='Layers')return
  const r=canvas.getBoundingClientRect(),factor=canvas.width/r.width,px=(e.clientX-r.left)*factor,py=(e.clientY-r.top)*factor
  const box=layerBoxes.slice().reverse().find(b=>{
   if(e.target===handle)return b.id===activeLayer
   const x=px-b.x,y=py-b.y,a=b.angle
   return Math.abs(x*Math.cos(a)+y*Math.sin(a))<=b.w/2&&Math.abs(y*Math.cos(a)-x*Math.sin(a))<=b.h/2
  })
  if(!box)return
  e.preventDefault()
  if(activeLayer!==box.id)selectLayer(box.id)
  rememberLayer()
  const v=layers[activeLayer],start={...v},target=e.currentTarget
  target.setPointerCapture(e.pointerId)
  const clip=(x,min=0,max=100)=>Math.max(min,Math.min(max,x))
  target.onpointermove=ev=>{
   const dx=(ev.clientX-e.clientX)*factor,dy=(ev.clientY-e.clientY)*factor
   if(target===handle){
    const x=px-box.x,y=py-box.y
    v.rotation=(start.rotation+(Math.atan2(y+dy,x+dx)-Math.atan2(y,x))*180/Math.PI+540)%360-180
    v.size=clip(start.size*Math.hypot(x+dx,y+dy)/Math.max(1,Math.hypot(x,y)),v.type==='caption'?2:5,v.type==='caption'?22:100)
   }else{
    v.x=clip(start.x+dx*100/Math.max(1,canvas.width-box.bw))
    v.y=clip(start.y+dy*100/Math.max(1,canvas.height-box.bh))
   }
   for(const key of ['x','y','size','rotation']){
    const input=$('.layerEdit [data-field="'+key+'"]');input.value=v[key];input.nextElementSibling.textContent=Math.round(v[key])
   }
   drawPosters(true)
  }
  target.onlostpointercapture=()=>target.onpointermove=null
 }
 canvas.onpointerdown=handle.onpointerdown=begin
 positionHandle()
}
function insertLayer(type,copy){
 if(layerOrder.length>=10)return toast('Up to ten layers per design')
 rememberLayer()
 const id=type+(++layerSerial)
 layers[id]=copy?{...copy,y:(copy.y+8)%101}:newLayer(type)
 layerOrder.push(id);selectLayer(id)
 if(type==='caption')$('#layer_text').focus()
}
const layerActions={
 layer:selectLayer,undoLayer:()=>restoreLayers(layerHistory,layerFuture),redoLayer:()=>restoreLayers(layerFuture,layerHistory),
 addLayer:k=>insertLayer(k),cloneLayer:()=>insertLayer(layers[activeLayer].type,layers[activeLayer]),
 deleteLayer:()=>{
  rememberLayer()
  if(layerOrder.length===1)layers[activeLayer]=newLayer(layers[activeLayer].type)
  else{delete layers[activeLayer];layerOrder.splice(layerOrder.indexOf(activeLayer),1);activeLayer=layerOrder.at(-1)}
  refreshLayers()
 },
 lift:d=>{const i=layerOrder.indexOf(activeLayer),j=i+Number(d);if(j<0||j>=layerOrder.length)return
  rememberLayer();layerOrder.splice(i,1);layerOrder.splice(j,0,activeLayer);refreshLayers()},
 resetLayers:()=>{rememberLayer();layers={caption:newLayer('caption'),photo:newLayer('photo')};layerOrder=['photo','caption'];selectLayer('caption')},
 useCover:()=>{
  const url=customCovers.get(artworkKey(editionStats.track[0]))
  if(!url)return
  switchDesk('Layers')
  if(layers[activeLayer].type!=='photo'){
   const id=layerOrder.find(i=>layers[i].type==='photo'&&!layers[i].image)
   if(id)selectLayer(id);else insertLayer('photo')
  }
  if(layers[activeLayer].type==='photo')setPhoto(url)
 }
}
