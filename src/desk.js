let thumbObserver,stageObserver,deskTab='Design',stopPreview,motion={seconds:4,rpm:12,transition:'Fade'},basePrint
function resetDesk(){
 resetAnnual();stopPreview?.();deskTab='Design';basePrint=null;motion={seconds:4,rpm:12,transition:'Fade'};artFont='Inter'
}
function switchDesk(k){
 stopPreview?.();deskTab=k
 for(const el of all('[data-desk]'))el.hidden=el.dataset.desk!==k
 for(const el of all('[data-act=desk]'))el.setAttribute('aria-pressed',String(el.dataset.arg===k))
 $('#art').classList.toggle('dragLayer',k==='Layers'&&layerOrder.some(id=>layerVisible(layers[id])))
 positionHandle()
}
const motionTemplates=new Set(['press','halo','vinyl','mix','artist','chrome','kyoto','annual'])
function studio(){
 const annual=artType==='annual'
 if(!annual&&!S.a.length&&data.events.length)return header('Creative studio')+emptyPage()+yearInvite()
 const filters=header('Creative studio','',!annual)
 if(!data.events.length)return filters+emptyPage()
 if(artType==='group'&&!friends.length||artType==='mix'&&!localQueue.length)artType='press'
 const subject=!annual&&focusArt?JSON.parse(focusArt):null
 editionStats=annual?annualStats().s:subject?totals(S.m.filter(e=>keyOf(e,subject[0])===subject[1])):S
 if(!editionStats.a.length)return filters+btn('clearFocus','Clear selection')
 const list=Object.fromEntries(Object.entries({press:templates.press,halo:templates.halo,annual:templates.annual,signal:templates.signal,kyoto:templates.kyoto,...editions,...templates}).filter(([k])=>(k!=='group'||friends.length)&&(k!=='mix'||localQueue.length)))
 const toggle=(k,v,l)=>`<label><input type="checkbox" id="${k}" ${v?'checked':''}>${l}</label>`
 const n=annual?yearSlides().length:artType==='kyoto'?6:0
 const v=editionStats.track[0],key=v&&artworkKey(v),match=artworkCache.get(key)
 return filters+`<div class="studioLayout workbench">
 <div class="stage"><div class="between proofs"><span>${icon('studio')} ${esc(list[artType])}</span><small id="dimensions"></small></div>
 <div class="paperArea"><div class="paper"><canvas class="poster" id="art" aria-label="Live story preview"></canvas><div id="bounds" hidden><span id="grip" title="Drag to turn and resize"></span></div></div></div>
 <div class="wrap stageTools">${btn('motionPreview','Preview','play')+btn('desk','Export','down','btn primary','Export')}</div></div>
 <section class="editor">
 <div class="deskTabs">${['Design','Layers','Motion','Export'].map((k,i)=>`<button data-act="desk" data-arg="${k}" aria-pressed="${deskTab===k}">${icon(['studio','library','play','down'][i])}${k}</button>`).join('')}</div>
 <div class="deskContent">
 ${subject?note('Focused on '+esc(S[subject[0]].find(v=>v.id===subject[1])?.name||'selection')+' '+btn('clearFocus','Reset','','plain')):''}
 <div class="stack" data-desk="Design" ${deskTab==='Design'?'':'hidden'}>
 <div class="between"><h2>Choose a look</h2>${btn('surprise','Shuffle','studio','plain')}</div>
 <div class="thumbs">${Object.entries(list).map(([k,n])=>`<button data-act="template" data-arg="${k}" aria-pressed="${k===artType}"><canvas data-style="${k}" class="poster"></canvas><span>${n}</span></button>`).join('')}</div>
 <label>Template ${select('artType',list,artType,'Template')}</label>
 ${annual?chapterEditor():`<label>Format ${select('ratio',formats,ratio,'Format')}</label>`}
 ${artType==='kyoto'?`<label>Chapter ${select('chapterSelect',Object.fromEntries(chapters(editionStats).map(([tag],i)=>[i,pad(i+1)+' · '+tag])),studioChapter,'Chapter')}</label>`:''}
 <div class="between"><small>Palette</small><div class="line swatches">${['Auto',...Object.keys(palette)].map(n=>`<button data-act="tone" data-arg="${n}" aria-label="${n} palette" title="${n}" aria-pressed="${design===n}" style="--swatch:${palette[n]?.[0]||'conic-gradient(#ffba92,#ad9aff,#a8fbbc,#ffba92)'}"></button>`).join('')}</div></div>
 <label>Type ${select('artFont',opts(['Inter','Georgia','monospace']),artFont,'Typography')}</label>
 ${annual?'':`<input id="subtitle" placeholder="Write your own headline" aria-label="Custom headline" maxlength="48" value="${esc(subtitle)}">`}
 ${v?`<div class="coverShelf"><div class="line">${cover(v,'bigcover')}<div class="grow"><b class="cut">${esc(v.name)}</b><small class="cut">${esc(v.artist)}</small></div>${btn('lookupArt','Album art','album','plain',v.id)}</div>
 <small>${match?spotifyLink(match,'View on Spotify')+' · Preview only. ':''}Spotify covers stay outside downloads. Add your own image to the design.</small>
 ${customCovers.has(key)?btn('useCover','Add my cover','plus'):btn('addPhoto','Add a photo','plus','plain')}</div>`:''}
 </div>
 <div data-desk="Layers" ${deskTab==='Layers'?'':'hidden'}>${layerUI()}</div>
 <div class="stack" data-desk="Motion" ${deskTab==='Motion'?'':'hidden'}>
 <h2>Motion settings</h2>
 <label>Seconds per slide ${select('seconds',opts([3,4,5,6,8]),motion.seconds,'Seconds per slide')}</label>
 <label>Transition ${select('transition',opts(['Fade','Slide','Cut']),motion.transition,'Transition')}</label>
 ${motionTemplates.has(artType)?`<label>Record speed ${select('rpm',{0:'Still',6:'Slow · 6 rpm',12:'Calm · 12 rpm',24:'Fast · 24 rpm',33:'Turntable · 33 rpm'},motion.rpm,'Record speed')}</label><small>Only slides with a record spin. Text stays upright.</small>`:`<small>This design uses a gentle zoom. Choose Side A to spin a record.</small>${btn('template','Try Side A','album','btn','press')}`}
 ${annual?btn('playYear','Preview full recap','play'):''}
 ${btn('video','Record this slide','play')}
 <small>Videos are silent. Keep the tab visible while recording. Your browser chooses MP4 or WebM.</small></div>
 <div class="stack" data-desk="Export" ${deskTab==='Export'?'':'hidden'}>
 <h2>Review & save</h2><small>The preview shows your download. Review custom text and photos before sharing.</small>
 <details id="shareOptions" open><summary>Share settings${hideTitles||hideDates||hideStats||hideArtists?' · masked':''}</summary>
 <div class="wrap">${toggle('hideTitles',hideTitles,'Hide song & album names')+toggle('hideArtists',hideArtists,'Hide artist names')+toggle('hideDates',hideDates,'Hide dates')+toggle('hideStats',hideStats,'Hide precise stats')}</div></details>
 <div class="stack exportActions">${btn('png','Download PNG','down','btn primary')+btn('shareCard','Share image','external')+btn('video','Video · this slide','play')+btn('pdf','Save as PDF','down')}</div>
 ${n?`<h2>Full story</h2>${btn('packStory','All '+n+' slides · ZIP','album')+btn('storyFilm','Story video · '+n*motion.seconds+'s','play')}`:''}
 ${annual?'':`<details><summary>More from this selection</summary><small>Separate layouts. Custom layers appear only on the book cover.</small><div class="wrap">${btn('carousel','Top 10 slides · ZIP','album')+btn('book','Recap book','album')}</div></details>`}
 </div></div></section></div>`
}
function printScene(canvas,index){
 if(artType==='annual'){
  const cards=yearSlides();annualIndex=Math.min(annualIndex,cards.length-1)
  return annualPoster(canvas,cards[index??annualIndex])
 }
 if(artType==='kyoto')return chapterPoster(canvas,editionStats,index??studioChapter)
 poster(canvas,artType,editionStats)
}
function drawPosters(onlyMain=false){
 const s=editionStats||S,c=$('#art')
 if(!c)return
 stopPreview?.()
 if(!onlyMain||!basePrint){
  basePrint=document.createElement('canvas');printScene(basePrint)
 }
 if(c.width!==basePrint.width||c.height!==basePrint.height){c.width=basePrint.width;c.height=basePrint.height}
 const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.drawImage(basePrint,0,0);paintLayers(c,true);positionHandle()
 $('#dimensions').textContent=c.width+' × '+c.height+' px'
 if(!onlyMain){
  thumbObserver?.disconnect()
  const thumbs=all('[data-style]')
  const draw=canvas=>poster(canvas,canvas.dataset.style,s,true)
  if('IntersectionObserver' in window){
   thumbObserver=new IntersectionObserver((entries,observer)=>{
    for(const entry of entries)if(entry.isIntersecting&&entry.target.isConnected&&observer===thumbObserver){
     observer.unobserve(entry.target);draw(entry.target)
    }
   },{root:$('.thumbs'),rootMargin:'0px 140px'})
   thumbs.forEach(canvas=>thumbObserver.observe(canvas))
  }else thumbs.forEach(draw)
  const active=$('.thumbs [aria-pressed=true]');if(active)active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-20
 }
}
function framePainter(draw,personal=true){
 const base=document.createElement('canvas'),parts=[]
 movingParts=parts
 try{draw(base)}finally{movingParts=null}
 const overlay=document.createElement('canvas')
 overlay.width=base.width;overlay.height=base.height
 if(personal)paintLayers(overlay)
 return (canvas,seconds,t,enter=false)=>{
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
  c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle='#0a0a0a';c.fillRect(0,0,W,H)
  const ease=Math.min(1,t*10)
  if(enter&&motion.transition==='Fade')c.globalAlpha=.28+.72*ease
  if(enter&&motion.transition==='Slide')c.translate(W*Math.pow(1-ease,3),0)
  c.save()
  const z=parts.length?1:1+.022*Math.sin(Math.PI*t)**2
  c.translate(W/2,H/2);c.scale(z,z);c.translate(-W/2,-H/2);c.drawImage(base,0,0,W,H);c.restore()
  const offset=c.getTransform().e
  for(const part of parts)part(c,seconds*motion.rpm*Math.PI/30,offset)
  c.drawImage(overlay,0,0,W,H);c.restore()
 }
}
function motionPreview(){
 if(stopPreview){stopPreview();return}
 const canvas=$('#art'),button=$('[data-act=motionPreview]'),paint=framePainter(c=>printScene(c)),start=performance.now()
 let frame,last=-Infinity
 $('#bounds').hidden=true;button.innerHTML=icon('pause')+'Stop'
 stopPreview=()=>{
  cancelAnimationFrame(frame);stopPreview=null;button.innerHTML=icon('play')+'Preview'
  if(canvas.isConnected){canvas.getContext('2d').drawImage(basePrint,0,0);paintLayers(canvas,true);positionHandle()}
 }
 function run(now){
  if(!canvas.isConnected||now-start>=motion.seconds*1000){stopPreview?.();return}
  if(now-last>=38){last=now;paint(canvas,(now-start)/1000,(now-start)/1000/motion.seconds,true)}
  frame=requestAnimationFrame(run)
 }
 frame=requestAnimationFrame(run)
}
async function exportScenes(){
 const n=artType==='annual'?yearSlides().length:6,c=document.createElement('canvas'),frames=[]
 modal('Preparing your story','<div id="packing" role="status"></div>'+btn('close','Cancel'))
 const out=$('#packing')
 for(let i=0;i<n&&out.isConnected;i++){
  out.textContent='Rendering '+(i+1)+' of '+n
  printScene(c,i);paintLayers(c)
  frames.push([pad(i+1)+'.png',new Uint8Array(await (await pngBlob(c)).arrayBuffer())])
 }
 if(out.isConnected)readyToSave('Audexify-story.zip',slideZip(frames))
}
const deskActions={desk:switchDesk,motionPreview,tone:n=>{design=n;render()},
 addPhoto:()=>{switchDesk('Layers');const id=layerOrder.find(k=>layers[k].type==='photo'&&!layers[k].image);if(id)selectLayer(id);else insertLayer('photo');$('#layerFile')?.click()},
 packStory:exportScenes}
document.addEventListener('change',e=>{
 const k=e.target.id
 if(['rpm','seconds','transition'].includes(k)){motion[k]=k==='transition'?e.target.value:Number(e.target.value);render()}
})
document.addEventListener('keydown',e=>{
 if(page!=='studio'||landing||$('#modal').open||e.target.closest('input,textarea,select'))return
 if(deskTab==='Layers'&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();actions[e.shiftKey?'redoLayer':'undoLayer']()}
})
