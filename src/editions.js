const editions={chrome:'Heavy rotation',stack:'Top five',nocturne:'2 AM club',wall:'Album wall',mix:'Queue cover',artist:'Artist spotlight',rewind:'Monthly rewind',print:'Mono receipt'}
const formats={'9:16':'Instagram / Snapchat story · 9:16','4:5':'Feed post · 4:5','1:1':'Square · 1:1','16:9':'Wallpaper · 16:9'}
let hideDates=false,hideStats=false,hideArtists=false,editionStats,preparedFile
function resetStudio(){
 hideDates=hideStats=hideArtists=hideTitles=false;editionStats=null;design='Auto';artType='chrome';ratio='9:16'
}
function editionColours(s){
 if(design!=='Auto')return palette[design]
 const v=s.track[0],scheme=coverSchemes[hash(v?.album||v?.name||'Audio')%coverSchemes.length]
 return [scheme[2],scheme[1]]
}
function studio(){
 const filters=header('Creative studio')
 if(!S.a.length)return filters+emptyPage()
 if(artType==='group'&&!friends.length||artType==='mix'&&!localQueue.length)artType='chrome'
 const subject=focusArt?JSON.parse(focusArt):null
 editionStats=subject?totals(S.m.filter(e=>keyOf(e,subject[0])===subject[1])):S
 if(!editionStats.a.length)return filters+btn('clearFocus','Clear selection')
 const list=Object.fromEntries(Object.entries({...editions,kyoto:templates.kyoto,...templates}).filter(([k])=>(k!=='group'||friends.length)&&(k!=='mix'||localQueue.length)))
 const toggle=(k,v,l)=>`<label><input type="checkbox" id="${k}" ${v?'checked':''}>${l}</label>`
 return filters+`<div class="studioLayout">
 <div class="stage"><div class="pile"><canvas class="poster tilt" id="art" aria-label="Live story preview"></canvas></div><small id="dimensions"></small></div>
 <section class="stack editor">
 ${subject?note('Focused on '+esc(S[subject[0]].find(v=>v.id===subject[1])?.name||'selection')+' '+btn('clearFocus','Reset','','plain')):''}
 <div class="between"><h2>Design your story</h2>${btn('surprise','Shuffle','studio','plain')}</div>
 <div class="thumbs">${Object.entries(list).map(([k,n])=>`<button data-act="template" data-arg="${k}" aria-pressed="${k===artType}"><canvas data-style="${k}" class="poster"></canvas><span>${n}</span></button>`).join('')}</div>
 <label>Template ${select('artType',list,artType,'Template')}</label>
 ${artType==='kyoto'?`<label>Chapter ${select('chapterSelect',Object.fromEntries(chapters(editionStats).map(([tag],i)=>[i,pad(i+1)+' · '+tag])),studioChapter,'Chapter')}</label>`:''}
 <label>Format ${select('ratio',formats,ratio,'Format')}</label>
 <div class="wrap"><label>Colour ${select('design',opts(['Auto',...Object.keys(palette)]),design,'Palette')}</label>
 <label>Type ${select('artFont',opts(['Inter','Georgia','monospace']),artFont,'Typography')}</label></div>
 <input id="subtitle" placeholder="Write your own headline" aria-label="Custom headline" maxlength="48" value="${esc(subtitle)}">
 ${layerUI()}
 <details id="shareOptions"><summary>Share settings${hideTitles||hideDates||hideStats||hideArtists?' · masked':''}</summary>
 <div class="wrap">${toggle('hideTitles',hideTitles,'Hide song & album names')+toggle('hideArtists',hideArtists,'Hide artist names')+toggle('hideDates',hideDates,'Hide dates')+toggle('hideStats',hideStats,'Hide precise stats')}</div>
 <p class="small">Masking applies to downloads and PDF pages. Review custom text yourself. Personal layers stay visible. Check your image and caption too.</p></details>
 <div class="wrap exportActions">${artType==='kyoto'?btn('packStory','All 6 slides · ZIP','album','btn primary')+btn('storyFilm','Story video · 18s','play'):''}${btn('png','Download PNG','down','btn primary')+btn('shareCard','Share','external')+btn('video','Motion clip','play')}</div>
 <div class="wrap">${btn('carousel','Top 10 slides · ZIP','album')+btn('pdf','PDF','down')+btn('book','Recap book','album')}</div>
 <small>Auto uses the lead track’s local illustration. Rankings in new designs use listening time. Monthly rewind uses the last recorded month in the selection. Queue covers use the full queue.</small>
 </section></div>`
}
function drawPosters(onlyMain=false){
 const s=editionStats||S,c=$('#art')
 if(!c)return
 poster(c,artType,s);paintLayers(c)
 $('#dimensions').textContent=c.width+' × '+c.height+' px'
 if(!onlyMain)all('[data-style]').forEach(canvas=>poster(canvas,canvas.dataset.style,s,true))
 const active=$('.thumbs [aria-pressed=true]');if(active)active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-20
}
function drawEdition(canvas,type,stats,tiny,slideNo){
 const [w,h]=(tiny?'1:1':ratio).split(':').map(Number)
 canvas.width=tiny?240:w>h?1920:1080;canvas.height=canvas.width*h/w
 const c=canvas.getContext('2d'),H=1000*h/w,L=Math.min(1,H/1000)
 c.scale(canvas.width/1000,canvas.width/1000)
 const monthly=type==='rewind',night=type==='nocturne',mix=type==='mix',receipt=type==='print',wall=type==='wall'
 const s=monthly?totals(stats.a.filter(e=>period(e,'month')===stats.last.slice(0,7))):night?totals(stats.m.filter(e=>e.hour===2)):stats
 const tracks=mix?localQueue.map(t=>({...t,name:t.track})):s===S&&order!=='ms'?rank(s.m):s.track
 const v=tracks[slideNo]||tracks[0],top=s===S&&order!=='ms'?rank(s.m,'artist')[0]:s.artist[0]
 const [light,dark]=editionColours(v?{track:[v]}:s),paper=receipt||type==='artist'
 const ink=paper?'#101011':'#f7f6f2',accent=paper?'#282729':light
 c.fillStyle=receipt?'#efece4':paper?light:'#080809';c.fillRect(0,0,1000,H)
 const text=(str,x,y,px,width=856,col=ink,weight=700,align='left',font=artFont)=>{
  c.fillStyle=col;c.textAlign=align;c.font=weight+' '+(px*L)+'px '+(receipt?'monospace':font)
  c.fillText(str,x,H*y,width)
 }
 const line=(y,colour=ink)=>{c.fillStyle=colour;c.fillRect(70,H*y,860,1.6)}
 if(!paper){
  const g=c.createRadialGradient(620,.38*H,5,620,.38*H,Math.min(H*.59,720))
  g.addColorStop(0,light+'db');g.addColorStop(.48,dark+'c5');g.addColorStop(1,dark+'00')
  c.fillStyle=g;c.fillRect(0,0,1000,H)
  const rng=randomSeed(742)
  c.fillStyle='#ffffff26'
  for(let i=0;i<(tiny?1600:36000);i++)c.fillRect(rng()*1000,rng()*H,1.6,1.6)
 }
 const title=slideNo!=null?'No. '+pad(slideNo+1)+(subtitle?' / '+subtitle:''):(!tiny&&subtitle)||editions[type]
 const track=(v,i)=>!v?'—':hideTitles?'Track '+pad(i+1):v.name
 const artist=v=>!v||!v.artist?'':hideArtists?'Artist':v.artist
 const artistName=!top?'—':hideArtists?'Top artist':top.name
 text('Audexify',70,.086,36,300)
 text(hideDates||mix?'PERSONAL EDITION':monthly?stats.last.slice(0,7):periodName,930,.086,24,530,ink,400,'right','monospace')
 line(.112)
 if(!v&&!receipt){
  text(night?'No 2 AM plays':'No music here',70,.52,94)
 }else if(type==='chrome'||night||mix||type==='artist'){
  const wide=H<900,sz=wide?420:Math.min(810,H*.425),x=wide?268:500,y=H*(wide?.51:.427)
  c.save();c.translate(x,y);c.rotate(-.32)
  if(night){
   c.fillStyle=light;c.beginPath();c.arc(0,0,.44*sz,0,7);c.fill()
   c.fillStyle='#14131d';c.beginPath();c.arc(.17*sz,-.11*sz,.39*sz,0,7);c.fill()
  }else c.drawImage(discTexture(),-sz/2,-sz/2,sz,sz)
  c.restore()
  const ox=wide?510:70,ww=wide?417:860
  text(title,ox,wide?.32:.185,46,ww,accent,400)
  text(type==='artist'?artistName:track(v,slideNo||0),ox,wide?.51:.755,102,ww)
  text(type==='artist'?'By listening time':artist(v),ox,wide?.63:.815,45,ww,ink,400)
  if(!hideStats&&!(type==='artist'&&!top))text(mix?fmt(tracks.length)+' TRACKS':fmt((type==='artist'?top:v)?.plays||0)+' QUALIFIED PLAYS',ox,wide?.76:.871,26,ww,accent,700,'left','monospace')
 }else if(wall){
  text(title,70,.214,75)
  const count=Math.min(9,s.album.length),size=Math.min(275,H*.198)
  for(let i=0;i<count;i++){
   const x=500+(i%3-1)*size-size/2,y=.26*H+Math.floor(i/3)*size
   const [a,b,d]=coverSchemes[hash(s.album[i].name)%coverSchemes.length],g=c.createLinearGradient(x,y,x+size,y+size)
   g.addColorStop(0,a);g.addColorStop(.58,b);g.addColorStop(1,d);c.fillStyle=g;c.fillRect(x,y,size-4,size-4)
   c.fillStyle='#ffffff88';c.beginPath();c.arc(x+size*.52,y+size*.43,size*.275,0,7);c.fill()
   c.fillStyle='#111b';c.fillRect(x,y+size*.72,size-4,.28*size-4)
   text(hideTitles?'Album '+(i+1):s.album[i].name,x+size*.49,(y+size*.895)/H,20,size*.88,'white',700,'center')
  }
  if(!count)text('Album data unavailable',70,.53,52)
 }else{
  text(title,70,.229,88)
  const rows=tracks.slice(0,receipt?7:5)
  rows.forEach((t,i)=>{
   const y=.316+i*.48/(receipt?7:5)
   text(pad(i+1),70,y,30,70,accent,400,'left','monospace')
   text(track(t,i),155,y,receipt?33:49,560)
   if(!receipt)text(artist(t),156,y+.031,24,560,ink,400)
   if(!hideStats)text(receipt?fmt(t.plays)+' plays':dur(t.ms),930,y,28,195,accent,400,'right')
  })
  line(.802)
  text(hideStats?'PERSONAL ARCHIVE':fmt(s.ms/60000)+' minutes',70,.87,49)
  if(receipt){let r=randomSeed(767);for(let i=665;i<926;i+=r()*10+3)c.fillRect(i,.825*H,1+r()*5,H*.044)}
 }
 line(.906)
 text(data.demo?'SYNTHETIC DEMO':'MY LISTENING ARCHIVE',70,.944,21,540,ink,400,'left','monospace')
 text('AUD / 03',930,.944,21,255,ink,400,'right','monospace')
}
function pngBlob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG unavailable'))))}
async function shareCard(){
 const file=new File([await pngBlob($('#art'))],'Audexify.png',{type:'image/png'})
 try{
  if(navigator.canShare?.({files:[file]}))return await navigator.share({files:[file]})
 }catch(e){if(e.name==='AbortError')return}
 download(file.name,file);toast('Saved PNG for sharing')
}
// Store compressed images without re-compressing them.
function slideZip(entries){
 const chunks=[],index=[]
 let size=0
 for(const [name,png] of entries){
  const filename=new TextEncoder().encode(name)
  for(const dir of [true,false]){
   const n=dir?46:30,b=new Uint8Array(n+filename.length),v=new DataView(b.buffer),off=dir?6:4
   v.setUint32(0,dir?0x02014b50:0x04034b50,true);v.setUint16(4,20,true);v.setUint16(off,20,true)
   v.setUint16(off+8,33,true);v.setUint32(off+10,crc(png),true)
   for(const p of [14,18])v.setUint32(off+p,png.length,true)
   v.setUint16(off+22,filename.length,true);b.set(filename,n)
   if(dir){v.setUint32(42,size,true);index.push(b)}
   else{chunks.push(b,png);size+=b.length+png.length}
  }
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer)
 v.setUint32(0,0x06054b50,true);v.setUint16(8,index.length,true);v.setUint16(10,index.length,true)
 v.setUint32(12,index.reduce((a,b)=>a+b.length,0),true);v.setUint32(16,size,true)
 return new Blob([...chunks,...index,end],{type:'application/zip'})
}
async function carousel(){
 const s=editionStats
 if(!s.track.length)return toast('Select a range with music first')
 const frames=[],c=document.createElement('canvas')
 modal('Creating top track slides','<div class="loading"></div><div id="packing"></div>'+btn('close','Cancel'))
 const target=$('#packing')
 for(let i=0;i<Math.min(s.track.length,10);i++){
  if(!target.isConnected)return
  target.textContent='Slide '+(i+1)
  drawEdition(c,'chrome',s,false,i)
  const frame=await new Promise((resolve,reject)=>c.toBlob(v=>v?resolve(v):reject(Error('Encoding failed')),'image/jpeg',.94))
  frames.push([pad(i+1)+'.jpg',new Uint8Array(await frame.arrayBuffer())])
 }
 if(!target.isConnected)return
 readyToSave('slides.zip',slideZip(frames))
}
async function clip(allScenes=false){
 const src=allScenes?document.createElement('canvas'):$('#art'),c=document.createElement('canvas')
 if(!c.captureStream||!window.MediaRecorder)return toast('Video unavailable here. Use PNG.')
 const mimeType=['video/mp4;codecs=avc1.42E028','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
 if(!mimeType)return toast('No supported video encoder. Use PNG.')
 const length=allScenes?18:5
 let scene=-1
 function drawScene(i){
  if(i===scene)return
  scene=i;chapterPoster(src,editionStats,i);paintLayers(src)
 }
 if(allScenes)drawScene(0)
 c.width=src.width;c.height=src.height
 const ctx=c.getContext('2d'),stream=c.captureStream(24),chunks=[]
 try{
  const encoder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:5500000})
  modal('Rendering a silent motion clip','<progress max="'+length+'" id="recording"></progress>'+btn('close','Cancel'))
  const target=$('#recording'),start=performance.now()
  encoder.ondataavailable=e=>chunks.push(e.data)
  encoder.onstop=()=>{
   stream.getTracks().forEach(t=>t.stop())
   if(!target.isConnected)return
   closeModal()
   if(!chunks.some(b=>b.size))return toast('Video unavailable. Use PNG.')
   readyToSave((allScenes?'listening-story.':'motion.')+(mimeType.includes('mp4')?'mp4':'webm'),new Blob(chunks,{type:mimeType}))
  }
  encoder.onerror=()=>{closeModal();toast('Video encoder failed. Try a smaller format.')}
  function draw(){
   if(encoder.state!=='recording')return
   const elapsed=(performance.now()-start)/1000
   if(!target.isConnected||elapsed>=length){encoder.stop();return}
   if(allScenes)drawScene(Math.floor(elapsed/3))
   const t=allScenes?elapsed%3/3:elapsed/length
   target.value=elapsed
   ctx.fillStyle='#090909';ctx.fillRect(0,0,c.width,c.height)
   ctx.save();ctx.translate(c.width/2,c.height/2)
   const z=1+.16*Math.exp(-t*11)+.015*Math.sin(t*6)
   ctx.scale(z,z);ctx.globalAlpha=Math.min(1,t*10);ctx.drawImage(src,-c.width/2,-c.height/2);ctx.restore()
   const x=(t*1.8-.4)*c.width,g=ctx.createLinearGradient(x-c.width*.3,0,x+c.width*.3,-c.height*.08)
   g.addColorStop(0,'#fff0');g.addColorStop(.5,'#fff2');g.addColorStop(1,'#fff0');ctx.fillStyle=g;ctx.fillRect(0,0,c.width,c.height)
   requestAnimationFrame(draw)
  }
  encoder.start();draw()
 }catch{stream.getTracks().forEach(t=>t.stop());closeModal();toast('Video encoder unavailable. Use PNG.')}
}
function readyToSave(name,blob){
 preparedFile={name,blob}
 modal('Ready to save',`<p>${esc(name)} · ${(blob.size/1e6).toFixed(1)} MB</p>`+btn('savePrepared','Download file','down','btn primary'))
}
const editionActions={savePrepared:()=>{if(preparedFile){download(preparedFile.name,preparedFile.blob);closeModal();confetti()}},video:()=>clip(),storyFilm:()=>clip(true),carousel,shareCard,surprise:()=>{artType=Object.keys(editions).filter(k=>k!=='mix'&&k!==artType&&k!=='nocturne')[Math.floor(Math.random()*5)];design=Object.keys(palette)[Math.floor(Math.random()*6)];render()}}
