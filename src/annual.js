// An independent recap of imported events. Rankings are stable across dashboard sort choices.
let recapYear='',annualState,annualIndex=0,stopPlayer,playback
function resetAnnual(){recapYear='';annualState=null;annualIndex=0;stopPlayer?.()}
function yearChoices(){
 const ys=years().sort().reverse()
 if(!ys.includes(recapYear))recapYear=ys[0]||''
 return ys
}
function yearControl(){
 const opts=yearChoices().map(y=>`<option ${y===recapYear?'selected':''}>${y}</option>`)
 return `<select aria-label="Recap year" id="recapYear">${opts.join('')}</select>`
}
function yearInvite(){
 if(!data.events.length)return ''
 return `<section class="yearInvite"><div class="inviteBody"><span class="kicker">${icon('wave')} Audexify recap</span>
 <h2>Your year <em>in sound.</em></h2><div class="wrap">${yearControl()}${btn('playYear','Play my recap','play','btn primary')}${btn('designYear','Edit in Studio','studio','plain')}</div></div>
 <div class="recordArt" aria-hidden="true"><i></i><span>${brand}</span></div></section>`
}
function annualStats(){
 yearChoices()
 if(annualState?.year===recapYear&&annualState.zone===config.zone&&annualState.source===data)return annualState
 const s=totals(data.events.filter(e=>e.day.startsWith(recapYear)))
 const prev=String(Number(recapYear)-1),old=new Set()
 let past=0,compared=false
 for(const e of data.events)if(e.day.slice(0,4)<recapYear){
  if(e.day.startsWith(prev)){past+=e.ms;compared=true}
  if(e.type==='music'&&e.ms>0)old.add(keyOf(e,'track'))
 }
 annualIndex=0
 return annualState={year:recapYear,source:data,zone:config.zone,s,prior:old.size?new Set(s.track.filter(v=>v.ms&&!old.has(v.id)).map(v=>v.id)):null,
  comparison:compared?{prev,past}:null,sequence:[],hidden:new Set(),labels:{},tones:{}}
}
function annualDeck(s,doc){
 const song=s.track.find(v=>v.ms),artist=s.artist.find(v=>v.ms),album=s.album.find(v=>v.ms)
 const counts=Array(24).fill(0)
 for(const e of s.m)counts[e.hour]+=e.ms
 const peak=counts.indexOf(Math.max(...counts)),repeat=s.track.reduce((a,b)=>!a||b.plays>a.plays?b:a,null)
 const cover=hideDates?'Imported listening history':date(s.first)+' – '+date(s.last)
 const cards=[],num=(value,alt='')=>hideStats?alt:value
 const add=(key,tag,big,sub,foot,art='disc',rows=[])=>cards.push({key,tag,big,sub,foot,art,rows})
 add('intro','Your year in sound',hideDates?'Replay':s.first?.slice(0,4)||'Replay',cover,'From your imported archive','halo')
 add('time','Listening time',num(fmt(s.ms/60000),'Play it back'),num('minutes across all audio','Across all recorded audio'),num(fmt(s.days.size)+' active days'),'rings')
 if(song)add('track','Your top track',hideTitles?'On repeat':song.name,hideArtists?'By listening time':song.artist,num(dur(song.ms)+' together  /  '+fmt(song.plays)+' plays ≥30s'))
 if(artist)add('artist','Your top artist',hideArtists?'A familiar voice':artist.name,num(dur(artist.ms)+' of music','By listening time'),num(fmt(s.artist.length)+' artists in the archive'),'halo')
 if(album)add('album','Your top album',hideTitles?'On the shelf':album.name,hideArtists?'By listening time':album.artist,num(dur(album.ms)+' together'))
 if(repeat?.plays>1)add('repeat','Most repeat plays',num(fmt(repeat.plays),'Again'),hideTitles?'A song on repeat':repeat.name,(hideArtists?'':repeat.artist+'  /  ')+'Plays of at least 30s','rings')
 if(counts[peak])add('hour','Your peak music hour',num(pad(peak)+':00','In rhythm'),'By playback end time',num(dur(counts[peak])+' in this hour'),'pulse',hideStats?[]:counts)
 if(s.streak)add('streak','Longest streak',num(fmt(s.streak),'My streak'),s.streak===1?'day of listening':'consecutive listening days',hideDates||hideStats?'All recorded media':'Busiest day  /  '+date(s.maxDay[0]),'halo')
 if(doc?.prior?.size)add('new','New to your archive',num(fmt(doc.prior.size),'First listens'),'tracks absent from earlier imports','Compared with earlier years on file','rings')
 if(doc?.comparison){
  const {past,prev}=doc.comparison
  add('delta','Year comparison',num(fmt(s.ms/60000)+' min','Two years'),(hideDates?'Earlier year':prev)+num('  /  '+fmt(past/60000)+' min'),'Recorded totals  /  coverage may differ','halo')
 }
 if(song)add('five','By listening time','Top tracks','',cover,'list',s.track.filter(v=>v.ms).slice(0,5).map((v,i)=>[hideTitles?'Track '+(i+1):v.name,hideArtists?'':v.artist,num(dur(v.ms))]))
 if(!doc)return cards
 if(!doc.sequence.length)doc.sequence=cards.map(v=>v.key)
 const list=doc.sequence.map(key=>cards.find(v=>v.key===key)).filter(Boolean)
 return list.map(v=>({...v,tag:doc.labels[v.key]?.trim()||v.tag,tone:doc.tones[v.key]}))
}
function yearSlides(allSlides=false){
 const doc=annualStats()
 const cards=annualDeck(doc.s,doc)
 const list=allSlides?cards:cards.filter(v=>!doc.hidden.has(v.key))
 return list.length?list:cards.slice(0,1)
}
function annualPoster(canvas,card,tiny=false){
 canvas.width=tiny?270:1080;canvas.height=tiny?270:1920
 const c=canvas.getContext('2d'),H=tiny?1000:1920/1.08
 c.scale(canvas.width/1000,canvas.width/1000)
 const tone=card.tone||annualTone(card)
 const rgb=hexRGB(tone),low=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114<132
 const dark=['halo','list','pulse'].includes(card.art),ink=dark||low?'#f8f6f1':'#111113',accent=dark&&!low?tone:ink
 c.fillStyle=dark?'#101012':tone;c.fillRect(0,0,1000,H)
 const title=(t,x,y,w,size,col=ink,font=artFont,weight=700)=>printTitle(c,t,x,H*y,w,size*(tiny?.66:1),col,font,weight)
 stamp(c,64,H*.085,tiny?27:41,ink)
 c.textAlign='right';title(data.demo?'DEMO  /  RECAP':'MY RECAP',936,.085,400,25,accent,'monospace',400);c.textAlign='left'
 c.fillStyle=ink;c.fillRect(64,.116*H,872,2)
 title(card.tag.toUpperCase(),64,.168,872,34,accent,'monospace',400)
 if(card.art==='list'){
  title(card.big,56,.286,883,134)
  card.rows.forEach(([name,artist,ms],i)=>{
   const y=.39+i*.099
   title(pad(i+1),64,y,90,35,accent,'monospace')
   title(name,168,y,586,56);title(artist,168,y+.033,594,32,ink,artFont,400)
   c.textAlign='right';title(ms,933,y,158,30,accent,'monospace',400);c.textAlign='left'
  })
 }else{
  const r=tiny?206:373,cy=H*.425
  if(card.art==='pulse'&&card.rows.length){
   const max=Math.max(...card.rows)
   for(let i=0;i<24;i++){
    const h=r*(.065+.91*card.rows[i]/max)
    c.fillStyle=card.rows[i]===max?accent:'#faf9f1';c.beginPath();c.roundRect(65+i*36.7,cy-h,25,h*2,12);c.fill()
   }
  }else if(card.art==='rings'||card.art==='pulse'){
   c.save();c.translate(500,cy)
   for(let i=0;i<44;i++){
    c.rotate(.075);c.strokeStyle=ink;c.lineWidth=3.8;c.beginPath();c.ellipse(0,0,r*.98,r*(.22+i*.013),0,0,7);c.stroke()
   }
   c.restore()
  }else{
   if(card.art==='halo')ribbons(c,500,cy,r*1.12,tone,-.86)
   lacquer(c,500,cy,r*(dark?.71:1),dark?tone:'#f4f2eb','REPLAY')
  }
  title(card.big,58,.765,885,152)
  title(card.sub,65,.826,870,47,ink,artFont,400)
 }
 c.fillStyle=ink;c.fillRect(64,.878*H,872,2)
 title(card.foot,64,.93,865,30,accent,'monospace',400)
}
function chapterEditor(){
 const doc=annualStats(),cards=yearSlides(),card=cards[annualIndex]||cards[0]
 const i=cards.indexOf(card)
 return `<div class="stack chapterEdit">
 <div class="between"><b>Year in sound</b>${yearControl()}</div>
 <div class="line">${sq('pickScene','prev','Previous chapter','-1')}${select('annualSlide',Object.fromEntries(cards.map((v,j)=>[j,pad(j+1)+' · '+v.tag])),i,'Recap slide')}${sq('pickScene','next','Next chapter','1')}</div>
 <input id="sceneText" aria-label="Slide heading" maxlength="46" value="${esc(doc.labels[card.key]||'')}" placeholder="${esc(card.tag)}">
 <label>Slide colour<input type="color" id="sceneTone" value="${card.tone||annualTone(card)}">${btn('clearTone','Use theme','','plain')}</label>
 <details><summary>Choose and arrange chapters</summary>${yearSlides(true).map(v=>`<div class="line sceneRow"><label class="grow"><input type="checkbox" data-scene="${v.key}" ${doc.hidden.has(v.key)?'':'checked'}>${esc(v.tag)}</label>${sq('moveScene','up','Move up',v.key+' -1')}${sq('moveScene','down','Move down',v.key+' 1')}</div>`).join('')}</details>
 <small>Portrait · ${cards.length} slides. The heading and colour apply to this slide. Added layers appear across the recap.</small></div>`
}
function annualTone(v){return design==='Auto'?['#e4f591','#fcb478','#bcadff','#95efdc','#ffb4cd'][hash(v.key)%5]:palette[design][0]}
function changeScene(index){
 const n=yearSlides().length
 annualIndex=(index+n)%n;refreshChapters()
}
function openYear(start=0){
 const cards=yearSlides()
 let pos=Math.max(0,Math.min(cards.length-1,start)),ms=0,last=0,paused=noMotion(),holding=false,done=false,frame,clickStart,prevPaint=0
 const duration=motion.seconds*1000
 modal('Your year in sound',`<div class="recapProgress">${cards.map(()=>'<i></i>').join('')}</div>
 <canvas id="yearFrame" tabindex="0" aria-label="Recap. Tap the left or right side to navigate. Hold to pause."></canvas>
 <div class="between transport">${sq('previousYearFrame','prev','Previous slide')}${btn('toggleRecap','Pause','pause')}<small aria-live="polite" id="sceneStatus"></small>${sq('nextYearFrame','next','Next slide')}</div>
 <div class="wrap yearActions">${btn('saveYearFrame','Save card','down')}${btn('designYear','Edit & export','studio','btn primary','current')}</div>`)
 const dlg=$('#modal'),canvas=$('#yearFrame'),bars=all('.recapProgress i'),toggle=$('[data-act=toggleRecap]')
 dlg.classList.add('yearPlayer')
 let paint
 const status=()=>{
  toggle.innerHTML=icon(paused?'play':'pause')+(done?'Replay':paused?'Play':'Pause')
  $('#sceneStatus').textContent=pad(pos+1)+' / '+pad(cards.length)
 }
 function scene(i){
  pos=annualIndex=i;ms=0;done=false
  const card=cards[i]
  paint=framePainter(c=>annualPoster(c,card),true)
  canvas.width=1080;canvas.height=1920;paint(canvas,0,0)
  canvas.setAttribute('aria-label',[card.tag,card.big,card.sub,card.foot].join(' · '))
  if(!noMotion()&&motion.transition==='Fade')canvas.animate([{opacity:.32,transform:'scale(.985)'},{opacity:1,transform:'none'}],280)
  status()
  bars.forEach((b,i)=>b.style.setProperty('--fill',i<pos?'100%':'0%'))
 }
 function advance(step){
  if(pos+step>=cards.length){ms=duration;paused=done=true;status();bars[pos].style.setProperty("--fill","100%");return}
  scene(Math.max(0,pos+step))
 }
 function play(){if(done){scene(0);paused=false}else paused=!paused;status();last=0;schedule()}
 function schedule(){
  if(!frame&&!paused&&!holding&&!document.hidden)frame=requestAnimationFrame(tick)
 }
 function visibility(){last=0;schedule()}
 function tick(t){
  frame=0
  if(!canvas.isConnected||!dlg.open){stopPlayer?.();return}
  if(!paused&&!holding&&!document.hidden&&last)ms+=Math.min(150,t-last)
  last=t
  if(ms>=duration&&!done)advance(1)
  if(t-prevPaint>=40){
   if(!paused&&!holding)paint(canvas,ms/1000,ms/duration,pos>0)
   bars[pos].style.setProperty('--fill',ms/duration*100+'%')
   prevPaint=t
  }
  schedule()
 }
 canvas.onpointerdown=e=>{holding=true;clickStart=[performance.now(),e.clientX];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointerup=e=>{
  holding=false;last=0;schedule()
  if(!clickStart)return
  const [t,x]=clickStart,delta=e.clientX-x
  clickStart=null
  if(Math.abs(delta)>45)advance(delta<0?1:-1)
  else if(performance.now()-t<350)advance(e.offsetX<canvas.clientWidth*.33?-1:1)
 }
 canvas.onpointercancel=()=>{holding=false;clickStart=null;last=0;schedule()}
 dlg.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advance(e.key==='ArrowLeft'?-1:1)}
  if(e.code==='Space'&&e.target===canvas){e.preventDefault();play()}
 }
 playback={previousYearFrame:()=>advance(-1),nextYearFrame:()=>advance(1),toggleRecap:play,saveYearFrame:async()=>{
  const num=pos+1;paused=true;status();download('recap-'+pad(num)+'.png',await pngBlob(canvas))
 }}
 stopPlayer=()=>{document.removeEventListener("visibilitychange",visibility);playback=null;cancelAnimationFrame(frame);dlg.classList.remove('yearPlayer');dlg.onkeydown=null;stopPlayer=null}
 document.addEventListener('visibilitychange',visibility)
 scene(pos);canvas.focus({preventScroll:true});schedule()
}
const annualActions={
 previousYearFrame:()=>playback?.previousYearFrame(),nextYearFrame:()=>playback?.nextYearFrame(),
 toggleRecap:()=>playback?.toggleRecap(),saveYearFrame:()=>playback?.saveYearFrame(),
 playYear:()=>openYear(),designYear:a=>{annualStats();if(a!=='current')annualIndex=0;focusArt='';artType='annual';deskTab='Design';go('studio')},
 pickScene:d=>changeScene(annualIndex+Number(d)),clearTone:()=>{delete annualState.tones[yearSlides()[annualIndex].key];render()},
 moveScene:arg=>{
  const [key,dir]=arg.split(' '),doc=annualStats(),current=yearSlides()[annualIndex]?.key
  const seq=doc.sequence,i=seq.indexOf(key),j=i+Number(dir)
  if(j<0||j>=seq.length)return
  ;[seq[i],seq[j]]=[seq[j],seq[i]]
  annualIndex=Math.max(0,yearSlides().findIndex(v=>v.key===current));refreshChapters()
 }
}
function refreshChapters(){
 const d=$('.chapterEdit details'),opened=d?.open
 if(d){$('.chapterEdit').outerHTML=chapterEditor();$('.chapterEdit details').open=opened;basePrint=null;drawPosters(true)}
}
document.addEventListener('change',e=>{
 const el=e.target
 if(el.id==='recapYear'){recapYear=el.value;annualIndex=0;annualState=null;if(page==='studio')render()}
 if(el.id==='annualSlide')changeScene(+el.value)
 if(el.dataset?.scene){
  const key=el.dataset.scene,doc=annualStats()
  if(!el.checked&&yearSlides().length<2){el.checked=true;return toast('Keep one chapter')}
  if(el.checked)doc.hidden.delete(key);else doc.hidden.add(key)
  annualIndex=Math.min(annualIndex,yearSlides().length-1);refreshChapters();const zip=$('[data-act=packStory]'),movie=$('[data-act=storyFilm]'),n=yearSlides().length;if(zip)zip.innerHTML=icon('album')+'All '+n+' slides · ZIP';if(movie)movie.innerHTML=icon('play')+'Story video · '+n*motion.seconds+'s'
 }
})
document.addEventListener('input',e=>{
 if(!['sceneText','sceneTone'].includes(e.target.id))return
 const doc=annualStats(),key=yearSlides()[annualIndex].key
 doc[e.target.id==='sceneText'?'labels':'tones'][key]=e.target.value
 basePrint=null;drawPosters(true)
 if(e.target.id==='sceneText')$('#annualSlide').selectedOptions[0].textContent=pad(annualIndex+1)+' · '+yearSlides()[annualIndex].tag
})
