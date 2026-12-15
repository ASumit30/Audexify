let disposeStory,storyIndex=0,studioChapter=1
const chapterCache=new WeakMap()
function chapters(s,mask=false){
 const key=mask?[hideStats,hideArtists,hideTitles,hideDates].join('/'):'story'
 const saved=chapterCache.get(s)
 if(saved?.key===key)return saved.chapters
 const hide=mask&&hideStats,titles=mask&&hideTitles,artists=mask&&hideArtists,dates=mask&&hideDates
 const top=k=>s[k].reduce((a,b)=>!a||a.ms<b.ms?b:a,null)
 const track=top('track'),artist=top('artist'),album=top('album')
 const hours=Array(24).fill(0)
 for(const e of s.m)hours[e.hour]+=e.ms
 const peak=hours.indexOf(Math.max(...hours))
 const safe=(value,alt)=>hide?alt:value
 const span=dates?'My collection':date(s.first)+' – '+date(s.last)
 const chapters=[
  ['Listening diary',safe(fmt(s.ms/60000)+' minutes','My soundtrack'),span,safe(fmt(s.days.size)+' active days','All recorded media')],
  ['Most time with a song',!track||titles?'On repeat':track.name,track&&!artists?track.artist:'Music from my archive',track?safe(dur(track.ms)+' · '+fmt(track.plays)+' plays ≥30s','By listening time'):'No tracks recorded'],
  ['Leading artist',!artist||artists?'Familiar voices':artist.name,artist?safe(dur(artist.ms)+' of music','By listening time'):'Artist data unavailable',safe(fmt(s.artist.length)+' distinct artists','')],
  ['Peak music hour',hours[peak]?safe(pad(peak)+':00','My daily rhythm'):'Quiet hours',hours[peak]?safe(dur(hours[peak])+' ending in this hour','Based on playback end times'):'No music time recorded',hours[peak]?safe(percent(sum(s.m.filter(e=>e.hour<6)),sum(s.m))+' between midnight and 6 am',''):''],
  ['Leading album',!album||titles?'On the shelf':album.name,album?(!artists?album.artist:'By listening time'):'Album data unavailable',album?safe(dur(album.ms)+' played',''):''],
  ['Personal record',safe(fmt(s.streak)+(s.streak===1?' day':' days'),'My streak'),'Longest listening streak',s.maxDay[0]&&!dates&&!hide?'Busiest day · '+date(s.maxDay[0]):'Across all recorded media']
 ]
 chapterCache.set(s,{key,chapters});return chapters
}
function listeningStory(){
 const head=header('Listening story',btn('editStory','Customise & export','studio','btn primary'))
 if(!S.a.length)return head+emptyPage()
 const cards=chapters(S)
 return head+`<div class="roomStory"><div class="roomView"><canvas width="1000" height="900" aria-label="A turntable overlooking the mountains, from sunrise to night"></canvas>
 <nav aria-label="Story chapters">${cards.map(([title],i)=>`<button data-act="chapter" data-arg="${i}" aria-label="Chapter ${i+1} · ${title}">${pad(i+1)}</button>`).join('')}</nav></div>
 <div class="narrative">${cards.map(([tag,name,sub,metric],i)=>`<section id="chapter${i}" class="verse"><small>${pad(i+1)} / 06 &nbsp; · &nbsp; ${tag}</small><h2>${esc(name)}</h2><p>${esc(sub)}</p><strong>${esc(metric)}</strong>
 ${i===5?btn('editStory','Create my six slides','down','btn primary'):btn('chapter','Next chapter','down','plain',i+1)}</section>`).join('')}</div></div>`
}
function mountRoom(){
 const canvas=$('.roomView canvas')
 if(!canvas)return
 const list=all('.verse'),buttons=all('.roomView button')
 let frame,prev=-1,offset,lean=0
 function update(){
  frame=0
  const y=innerHeight*(innerWidth<=760?.71:.52)
  const centers=list.map(v=>{const r=v.getBoundingClientRect();return r.top+r.height/2-y})
  const index=centers.reduce((a,x,i)=>Math.abs(x)<Math.abs(centers[a])?i:a,0)
  const dx=noMotion()?0:Math.round(Math.max(-1,Math.min(1,centers[index]/innerHeight+lean))*60)/60
  if(index===prev&&dx===offset)return
  if(index!==prev){
   buttons.forEach((b,i)=>b.setAttribute('aria-current',String(i===index)))
   list.forEach((el,i)=>el.classList.toggle('present',i===index))
   if(prev!==-1&&!noMotion())canvas.animate([{opacity:.6},{opacity:1}],450)
  }
  prev=storyIndex=index;offset=dx;drawRoom(canvas,index,dx)
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(update)}
 canvas.onpointermove=e=>{if(e.pointerType==='mouse'){lean=e.offsetX/canvas.clientWidth-.5;queue()}}
 canvas.onpointerleave=()=>{lean=0;queue()}
 window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',queue)
 disposeStory=()=>{window.removeEventListener('scroll',queue);window.removeEventListener('resize',queue);cancelAnimationFrame(frame)}
 update();queue()
}
function chapterPoster(canvas,s,index,tiny=false,book=false){
 const [a,b]=(tiny?'1:1':ratio).split(':').map(Number)
 canvas.width=tiny?300:a>b?1920:1080;canvas.height=canvas.width*b/a
 const c=canvas.getContext('2d'),H=1000*b/a,wide=H<800
 c.scale(canvas.width/1000,canvas.width/1000)
 const tone=design==='Auto'?[skies[0][1],skies[1][1],skies[2][1],'#c6c6ff',skies[4][1],'#a6d6ed'][index]:palette[design][0]
 const [tag,title,subtitleText,extra]=chapters(s,true)[index]
 const dark=skies[index][4]
 c.fillStyle=dark;c.fillRect(0,0,1000,H)
 const text=(str,x,y,size,w,color='#fff8eb',font='Inter',weight=400)=>{
  c.font=weight+' '+size+'px '+font;c.fillStyle=color;c.fillText(str,x,y,w)
 }
 const width=wide?467:Math.min(900,H*.50),height=width*.9
 const left=wide?487:(1000-width)/2,up=wide?65:H*.145
 c.save();c.translate(left,up);c.scale(width/1000,width/1000)
 room(c,index,0,tone,tiny);c.restore()
 const x=wide?45:65,w=wide?407:870,y=wide?164:up+height+H*.07
 text('Audexify',x,H*.093,wide?25:38,240,'#fff8eb','Inter',700)
 text(pad(index+1)+'   /   06',wide?340:794,H*.093,wide?15:21,142,tone,'monospace')
 text((!tiny&&!book&&subtitle||tag).toUpperCase(),x,y,wide?18:26,w,tone,'monospace')
 text(title,x,y+H*.103,wide?53:H*.078,w,'#fff8eb',artFont,700)
 text(subtitleText,x,y+H*.165,wide?23:35,w)
 text(extra,x,y+H*.21,wide?18:28,w,tone)
 text(data.demo?'SYNTHETIC DEMO':'LISTENING DIARY',x,H*.93,wide?15:21,w,tone,'monospace')
}
async function packStory(){
 const s=editionStats,c=document.createElement('canvas'),frames=[]
 modal('Preparing your story','<div id="packing" role="status"></div>'+btn('close','Cancel'))
 const out=$('#packing')
 for(let i=0;i<6&&out.isConnected;i++){
  out.textContent='Rendering '+(i+1)+' of 6'
  chapterPoster(c,s,i);paintLayers(c)
  frames.push([pad(i+1)+'.png',new Uint8Array(await (await pngBlob(c)).arrayBuffer())])
 }
 if(out.isConnected)readyToSave('Audexify-story.zip',slideZip(frames))
}
const storyActions={
 chapter:i=>$('#chapter'+i).scrollIntoView({behavior:noMotion()?'instant':'smooth',block:'center'}),
 editStory:()=>{focusArt='';artType='kyoto';studioChapter=storyIndex;ratio='9:16';go('studio')},
 packStory
}
