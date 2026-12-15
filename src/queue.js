let localQueue=[],searchHits=[],searchIndex,searchSource
function clearSearch(){localQueue=[];searchHits=[];searchIndex=searchSource=null;clearTimeout(find.timer)}
const toTrack=v=>({track:v.name,artist:v.artist,album:v.album,id:v.id.startsWith('[')?'':v.id})
const addButton=(r,full=false)=>full?btn('enqueue','Add to queue','plus','btn add',r.id):sq('enqueue','plus','Add '+r.name+' to queue',r.id,'add')
const fold=q=>clean(q).normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
// Allow a missing character, a substitution or a transposition in a word.
function near(a,b){
 if(a.length<4||Math.abs(a.length-b.length)>1)return false
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)
 return a.length>b.length?a.slice(i+1)===b.slice(i):b.slice(i+1)===a.slice(i)
}
function planQueue(raw,s){
 const q=fold(raw).slice(0,160)
 if(!q)return {hits:[],label:''}
 if(s.track!==searchSource){
  searchSource=s.track;searchIndex=s.track.map(v=>({v,title:fold(v.name),artist:fold(v.artist),text:fold([v.name,v.artist,v.album].join(' '))}))
 }
 const target=q.replace(/^(?:queue|play|add) /,'').replace(/ to (?:my )?queue$/,'')
 const literal=searchIndex.filter(z=>z.title===target)
 if(literal.length)return {hits:literal.map(z=>z.v),label:'Exact title'}
 const directArtist=searchIndex.filter(z=>z.artist===target)
 if(directArtist.length)return {hits:directArtist.slice(0,25).map(z=>z.v),label:'Artist match'}
 if(/^(?:surprise me|random|shuffle|random songs|surprise)$/.test(q)){
  const pool=s.track.slice()
  for(let i=0;i<Math.min(15,pool.length);i++){
   const j=i+Math.floor(Math.random()*(pool.length-i));[pool[i],pool[j]]=[pool[j],pool[i]]
  }
  return {hits:pool.slice(0,15),label:'Random mix'}
 }
 if(/^(?:rediscover|forgotten songs|old favourites)$/.test(q))return {hits:s.track.filter(v=>v.plays>=3&&s.a.at(-1).t-v.last>=90*DAY).sort((a,b)=>b.plays-a.plays).slice(0,25),label:'3+ plays · absent for 90 days before the selection ends'}
 const year=q.match(/\b(?:19|20)\d\d\b/)?.[0]
 const time=q.match(/\b(1[0-2]|0?[1-9])\s*(am|pm)\b/)
 const hour=time?Number(time[1])%12+(time[2]==='pm'?12:0):null
 const moods=/\b(sad|heartbreak|night drive|chill)\b/.test(q)
 const night=moods||/\b(late night|after midnight|nighttime|night)\b/.test(q)
 const evening=/\bevenings?\b/.test(q),afternoon=/\bafternoons?\b/.test(q),weekday=/\bweekdays?\b/.test(q)
 const morning=/\bmorning\b/.test(q),weekend=/\bweekends?\b/.test(q)
 const repeat=/\b(repeat|repeats)\b/.test(q),similar=/\b(similar|like)\b/.test(q)
 const amount=q.match(/\b(?:top|queue|make|give me) (\d{1,2})\b/)
 const n=Math.min(50,Math.max(1,Number(amount?.[1]||25)))
 let rest=q.replace(year||'\0',' ').replace(time?.[0]||'\0',' ').replace(amount?.[0]||'\0',' ')
 const exact=searchIndex.some(z=>z.title===rest.trim()||z.artist===rest.trim())
 if(!exact)rest=rest.replace(/\b(i|my|me|create|build|make|give|a|in|at|for|on|from|the|to|by|music|of|played|listen|listened|play|queue|playlist|tracks?|songs?|top|most|late|night|nighttime|drive|sad|chill|heartbreak|after|midnight|evenings?|afternoons?|weekdays?|morning|weekends?|repeat|repeats|similar|like|please|mix)\b/g,' ')
 const tokens=rest.trim().split(/\s+/).filter(Boolean)
 let label=[year,hour!==null?pad(hour)+':00–'+pad(hour)+':59':morning?'06–12h':evening?'18–24h':afternoon?'12–18h':night?'00–06h':'',weekend?'Weekends':weekday?'Weekdays':'',repeat?'2+ plays':''].filter(Boolean)
 if(!tokens.length&&!label.length&&!similar&&!/\b(top|queue|playlist|songs?|tracks?|music|mix)\b/.test(q))return {hits:[],label:'Try a song or artist'}
 const filtered=year||time||night||morning||weekend||weekday||afternoon||evening
 const scores=filtered?new Map(rank(s.m.filter(e=>(!year||e.day.startsWith(year))&&(!weekend||e.weekday>=5)&&(!weekday||e.weekday<5)&&(hour!==null?e.hour===hour:morning?e.hour>=6&&e.hour<12:evening?e.hour>=18:afternoon?e.hour>=12&&e.hour<18:!night||e.hour<6))).map(v=>[v.id,v])):null
 let hits=[]
 for(const z of searchIndex){
  const v=filtered?scores.get(z.v.id):z.v
  if(!v||repeat&&v.plays<2)continue
  const words=tokens.length?z.text.split(' '):[]
  let score=0
  for(const word of tokens){
   if(z.title.includes(word))score+=6
   else if(z.artist.includes(word))score+=5
   else if(z.text.includes(word))score+=4
   else if(words.some(w=>near(word,w)))score+=1
   else{score=-1;break}
  }
  if(score>=0)hits.push({v,score})
 }
 hits.sort((a,b)=>b.score-a.score||b.v.ms-a.v.ms)
 hits=hits.map(x=>x.v)
 if(similar){
  const leaders=hits.slice(0,tokens.length?1:3),artists=new Set(leaders.map(v=>v.artist))
  hits=(filtered?[...scores.values()]:s.track).filter(t=>artists.has(t.artist)&&!leaders.some(v=>v.id===t.id))
  label.push('More from the same artists')
 }
 if(moods)label.push('Using listening time as a proxy. Mood is unknown.')
 return {hits:hits.slice(0,n),label:label.join(' · ')||'From your archive'}
}
function find(q=''){
 if(!$('#results'))return
 const items=Object.entries(names).filter(([k,v])=>q&&fold(v).includes(fold(q)))
 const result=planQueue(q,S);searchHits=result.hits
 const chips=['My late-night music','On repeat','Songs at 2am','Top 10 tracks',S.artist[0]?.name,S.first?.slice(0,4)].filter(Boolean)
 const memoriesFound=q?memories.filter(m=>fold(m.day+' '+m.text).includes(fold(q))).slice(0,4):[]
 $('#results').innerHTML=`<div class="stack">
 <div class="wrap">${(q?items.map(([k,v])=>btn('go',v,k,'btn',k)):chips.map(v=>btn('suggest',v,'','btn',v))).join('')}</div>
 ${q?`<div class="between wrap"><small aria-live="polite">${esc(result.label)} · ${searchHits.length} tracks</small>${searchHits.length?btn('queueHits','Queue results','plus','btn primary'):''}</div>
 ${searchHits.slice(0,10).map(v=>`<div class="line">${row(v,-1,'ms')}${addButton(v)}</div>`).join('')}
 ${!items.length&&!searchHits.length?empty('No matching tracks. Try a title, artist, year or time of day.'):''}
 ${['artist','album'].map(k=>S[k].filter(r=>fold(r.name).includes(fold(q))).slice(0,3).map(r=>row(r,-1,'ms')).join('')).join('')}
 ${memoriesFound.map(m=>btn('memoryDay',m.day+' · '+m.text.slice(0,42),'timeline','btn',m.day)).join('')}
 ${btn('askSearch','Ask about these plays','ask','plain',q)}`:'<small>Try a title, artist, album, page, memory or time of day. Results use the current date range. Enter queues the first match, or the set for a queue request.</small>'}
 ${goBtn('queue','Open queue · '+localQueue.length)}</div>`
}
function enqueueMany(items){
 const prev=localQueue.length
 localQueue=uniq([...localQueue,...items])
 return localQueue.length-prev
}
function queuePage(){
 const list=localQueue.slice(part*50,part*50+50)
 return header('Playlist builder',btn('find','Find music','search','btn primary'),false)+
 panel(fmt(localQueue.length)+(localQueue.length===1?' track':' tracks'),localQueue.length?`<p class="small">Drag a row, swipe up or down from its number, or use the arrows. This queue stays local until you send it.</p><div id="matches">${queueRows(list)}</div>
 <div class="wrap queueActions">${btn('nameQueue','Save queue','check','btn primary')+btn('queueArt','Cover','studio')+btn('sendQueue','Send to Spotify','external')+btn('queueExport','CSV','down','btn','CSV')+btn('queueExport','JSON','down','btn','JSON')+btn('queueExport','M3U','down','btn','M3U')+btn('shuffleQueue','Shuffle','wave')+btn('emptyQueue','Clear','close')}</div>`:
 `<div class="empty">Start with a song or a listening habit.</div><div class="wrap">${['On repeat','My late-night music','Top 10 tracks'].map(x=>btn('suggest',x,'search','btn',x)).join('')}</div>`)+
 panel('Saved queues',savedQueues.map((a,i)=>`<div class="between bar"><span class="cut">${esc(a.name)} · ${a.items.length}</span>${btn('loadQueue','Add tracks','plus','btn',i)}${sq('forgetQueue','close','Forget queue',i)}</div>`).join('')+'<small>Named queues stay in this session. Save a snapshot in Settings to keep them after reload.</small>',goBtn('settings','Settings'))
}
function queueRows(list){
 return list.map((v,j)=>{
 const i=part*50+j
 return `<div class="line queueRow" draggable="true" data-qindex="${i}"><span class="dim handle">${i+1}</span>${cover(v)}<span class="grow"><b class="cut">${esc(v.track)}</b><small class="cut">${esc(v.artist)}</small></span>
 ${i?sq('reorder','up','Move up',[i,i-1]):''}${i+1<localQueue.length?sq('reorder','down','Move down',[i,i+1]):''}${sq('unqueue','close','Remove track',i)}</div>`
 }).join('')+pagination(localQueue.length)
}
function reorder(a,b){
 if(!localQueue[a]||!localQueue[b])return
 localQueue.splice(b,0,...localQueue.splice(a,1));part=Math.floor(b/50);render()
}
const queueActions={
 shuffleQueue:()=>{for(let i=localQueue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[localQueue[i],localQueue[j]]=[localQueue[j],localQueue[i]]}part=0;render()},
 find:()=>{modal('Search or build a queue',searchBox('find','Try “queue Charli songs” or “songs at 2am”')+'<div id="results"></div>');find();$('#find').focus()},
 suggest:q=>{if(!$('#find'))actions.find();$('#find').value=q;find(q)},
 enqueue:(id,el)=>{
  const r=S.track.find(t=>t.id===id)
  if(!r)return
  const count=enqueueMany([toTrack(r)])
  el.innerHTML=icon('check')+(el.classList.contains('square')?'':'Queued')
  el.setAttribute('aria-label',count?'Queued':'Already queued')
  const a=$('#results [data-arg="queue"]');if(a)a.textContent='Open queue · '+localQueue.length
  if(!$('#modal').open)toast(count?'Added to queue':'Already queued')
 },
 queueHits:()=>{const count=enqueueMany(searchHits.map(toTrack));go('queue');toast(count+' new tracks')},
 askSearch:q=>{go('ask');answer(q)},
 memoryDay:day=>{go('timeline');$('#vault').scrollIntoView();all('#vault ~ .card').find(el=>el.querySelector('b')?.textContent===day)?.scrollIntoView({block:'center'})},
 draftQueue:()=>{enqueueMany(draft);go('queue')},
 answerQueue:()=>{enqueueMany(historyTracks(askResult.a));go('queue')},
 queueExport:f=>exportTracks(localQueue,f,'queue'),emptyQueue:()=>{localQueue=[];part=0;render()},
 unqueue:i=>{localQueue.splice(+i,1);part=Math.min(part,Math.max(0,Math.ceil(localQueue.length/50)-1));render()},
 reorder:x=>reorder(...x.split(',').map(Number)),
 nameQueue:()=>modal('Name your queue','<input id="queueName" maxlength="60" placeholder="Late nights" aria-label="Queue name">'+btn('storeQueue','Save in session','check','btn primary')),
 storeQueue:()=>{const name=$('#queueName').value.trim();if(!name)return $('#queueName').focus();savedQueues.push({name,items:localQueue.slice()});closeModal();render()},
 loadQueue:i=>{const n=enqueueMany(savedQueues[i].items);render();toast(n+' new tracks')},
 forgetQueue:i=>{savedQueues.splice(+i,1);render()},
 queueArt:()=>{focusArt='';artType='mix';go('studio')}
}
let draggedTrack
document.addEventListener('dragstart',e=>{const el=e.target.closest('[data-qindex]');if(el){draggedTrack=+el.dataset.qindex;e.dataTransfer.setData('text/plain',String(draggedTrack))}})
document.addEventListener('dragover',e=>{if(e.target.closest('[data-qindex]'))e.preventDefault()})
document.addEventListener('drop',e=>{const dest=e.target.closest('[data-qindex]');if(dest&&draggedTrack!=null){e.preventDefault();reorder(draggedTrack,+dest.dataset.qindex)}})
document.addEventListener('dragend',()=>{draggedTrack=null})
document.addEventListener('keydown',e=>{
 if(e.target.id!=='find'||e.key!=='Enter'||e.isComposing)return
 clearTimeout(find.timer);if(!/^(surprise me|random|shuffle|random songs|surprise)$/i.test(e.target.value.trim())||!$('#results [data-act=queueHits]'))find(e.target.value)
 if(!searchHits.length){
  const key=Object.keys(names).find(k=>fold(names[k])===fold(e.target.value))
  if(key)go(key)
  else if(e.target.value.trim())actions.askSearch(e.target.value)
  return
 }
 if(!/\b(queue|mix|playlist|songs|tracks)\b/i.test(e.target.value))searchHits=searchHits.slice(0,1)
 actions.queueHits()
})

document.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('.queueRow .handle')
 if(!handle||e.pointerType==='mouse')return
 const row=handle.closest('.queueRow'),a=+row.dataset.qindex
 handle.setPointerCapture(e.pointerId)
 handle.onpointermove=ev=>{row.style.transform='translateY('+(ev.clientY-e.clientY)+'px)';row.style.zIndex='2';row.style.background='var(--card)'}
 handle.onpointercancel=()=>{row.removeAttribute('style');handle.onpointermove=null}
 handle.onpointerup=ev=>{
  handle.onpointercancel()
  const next=a+Math.round((ev.clientY-e.clientY)/row.offsetHeight)
  if(next!==a)reorder(a,Math.min(localQueue.length-1,Math.max(0,next)))
 }
})
