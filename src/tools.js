const uniq=items=>[...new Map(items.map(t=>[uid(t),t])).values()]
function historyTracks(events){
 const seen=new Set(),out=[]
 for(const e of events)if(e.type==='music'&&!seen.has(e.key)){seen.add(e.key);out.push({track:e.track,artist:e.artist,id:e.key.startsWith('[')?'':e.key,album:e.album})}
 return out
}
function build(items){
 draft=uniq(items);go('library')
 setTimeout(()=>$('#builder')?.scrollIntoView({block:'center'}),0)
}
function heardTest(){
 const keys=new Set(S.m.map(uid)),titles=new Set(S.m.map(titleKey)),fallback=new Set(S.m.filter(e=>!e.id).map(titleKey))
 return e=>keys.has(uid(e))||(!e.id?titles:fallback).has(titleKey(e))
}
const unheard=()=>data.library.filter(e=>!heardTestCached(e))
let heardTestCached
function libResults(){
 const all=libSearch?data.playlists.flatMap(p=>p.tracks.map(t=>({...t,origin:p.name}))).concat(data.library):data.library
 const subset=all.filter(v=>clean(v.track+' '+v.artist+' '+(v.origin||'')).includes(clean(libSearch)))
 return table(['Track','Artist','Source',''],subset.slice(part*50,part*50+50).map(v=>[esc(v.track),esc(v.artist),esc(v.origin||'Saved'),sq('addTrack','plus','Add to playlist',JSON.stringify([v.track,v.artist,v.album,v.id]))]))+pagination(subset.length)
}
function libraryGrowth(){
 let n=0
 return [...group(data.library.filter(t=>t.saved),e=>e.saved.slice(0,7))].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,v.length,n+=v.length])
}
function library(){
 const ps=data.playlists;heardTestCached=heardTest()
 const sel=Object.fromEntries(ps.map((v,i)=>[i,v.name]))
 let pairs=[]
 const members=new Map()
 ps.forEach((p,i)=>uniq(p.tracks).forEach(t=>{const k=uid(t);if(!members.has(k))members.set(k,[]);members.get(k).push(i)}))
 const counts=new Map()
 for(let ids of members.values()){
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
   const k=ids[i]*ps.length+ids[j];counts.set(k,1+(counts.get(k)||0))
  }
 }
 for(const [k,n] of counts)pairs.push([ps[Math.floor(k/ps.length)].name,ps[k%ps.length].name,n])
 const missing=unheard()
 return header('Library')+
 (!ps.length&&!data.library.length?note('Import saved library and playlist JSON to explore your collection. You can also build playlists from the time machine.'):'')+
 statsGrid([['Saved tracks',fmt(data.library.length),'track'],['Playlists',ps.length,'library'],['Unheard in range',S.m.length?missing.length:'—','headphones'],['Overlapping pairs',pairs.length,'friends']])+
 panel('Playlist builder',`<div id="builder" class="stack">${ps.length?`<div class="wrap">${select('playlistA',sel,playlistA,'Playlist A')+btn('loadList','Load','plus','btn add')+select('playlistB',sel,playlistB,'Playlist B')+btn('mergeList','Merge')+btn('intersect','Common')}</div>`:''}<div class="wrap">${btn('pickTop','Top 25 tracks','track')+btn('splitList','Split in half')+btn('sortDraft','Sort A–Z')+btn('clearDraft','Clear')}</div>
 ${draft.length?`<div><b>${draft.length} tracks</b> · <small>Showing first 50</small>${draft.slice(0,50).map((v,i)=>`<div class="between bar"><span class="cut">${i+1}. ${esc(v.track)} · ${esc(v.artist)}</span>${sq('removeDraft','close','Remove',i)}</div>`).join('')}</div><div class="wrap">${btn('draftQueue','Add to queue','queue')}${['CSV','JSON','M3U','URI'].map(x=>btn('exportList',x,'down','btn',x)).join('')}</div>`:empty('Load a playlist, choose your top songs or add tracks below.')}</div>`)+
 (data.library.some(t=>t.saved)?panel('Saved library growth',table(['Month','Saved in month','Running total'],libraryGrowth())):'')+panel('Saved music',`<div class="wrap">${searchBox('libSearch','Search saved music and playlists',libSearch)}${missing.length&&S.m.length?btn('unheard','Unheard CSV','down'):''}</div><div id="matches">${libResults()}</div><details><summary>Saved albums and artists</summary>${esc([...data.albums,...data.artists].join(' · ')||'No album or artist list found.')}</details>`)+
 panel('Playlist contents',table(['Playlist','Tracks','Duplicates','Heard',''],ps.map((p,i)=>[esc(p.name),p.tracks.length,p.tracks.length-uniq(p.tracks).length,S.m.length?p.tracks.filter(heardTestCached).length:'—',btn('listCsv','CSV','down','btn',i)]))+'<small>Heard counts matches to playlist contents, regardless of playback source.</small>')+
 panel('Playlist overlap',pairs.length?table(['A','B','Shared'],pairs.sort((a,b)=>b[2]-a[2]).slice(0,50).map(([a,b,n])=>[esc(a),esc(b),n])):empty('No overlapping playlists.'))
}
function device(){
 const s=S,logs=data.fields.filter(v=>v.kind==='Technical logs')
 const changes=s.a.filter((e,i)=>i&&e.platform!=='Unknown'&&s.a[i-1].platform!=='Unknown'&&e.platform!==s.a[i-1].platform)
 return header('Device intelligence')+statsGrid(rates(s.a))+
 grid(panel('Platforms',bars(s.a,'platform',20))+panel('Connection countries',config.mask?empty('Country codes are masked.'):bars(s.a,'country',20),btn('mask',config.mask?'Reveal':'Mask','','plain')))+
 grid(panel('Playback start reasons',bars(s.a,'start'))+panel('Playback end reasons',bars(s.a,'end')))+
 panel('Platform history',table(['Month','Leading platform','Platform changes'],[...group(s.a,e=>e.day.slice(0,7))].reverse().slice(0,36).map(([m,a])=>[m,esc(rank(a,'platform')[0]?.name||'—'),changes.filter(e=>e.day.startsWith(m)).length]))+'<small>Changes between successive known platform labels. A platform may represent several devices.</small>')+
 panel('Technical log inspector',note('Sampled field names only. Battery, volume, network and headphone values require verified schemas.')+fieldTable(logs))
}
function fieldTable(fields){
 return fields.length?table(['Category','Field','Sample hits','Review'],fields.slice(0,250).map(v=>[esc(v.kind),esc(v.field),v.count,v.sensitive?'Sensitive':'General'])):empty('No sampled fields.')
}
function privacy(){
 const d=data
 return header('Privacy observatory','',false)+note('Analysis takes place on this device. Your files stay here. Optional Spotify controls open a separate network-enabled player. Only approved searches and actions go to Spotify. Use the offline file for a disconnected session.')+
 statsGrid([['Files',d.files.length,'data'],['Categories',new Set(d.files.map(f=>f.kind)).size,'library'],['Sensitive fields',d.fields.filter(v=>v.sensitive).length,'privacy','Sampled field entries'],['Invalid events',d.bad,'info']])+
 panel('What your files contain',table(['Category','Files','Items or keys'],[...group(d.files,v=>v.kind)].map(([k,a])=>[esc(k),a.length,fmt(a.reduce((n,v)=>n+v.count,0))]))+
 '<br><details><summary>Field inventory and sensitivity</summary><p class="small">Category rules use filenames and structure. Field names are sampled to depth 6, up to 500 items per array within a work limit. Labels are heuristic. Account values are discarded.</p>'+fieldTable(d.fields)+'</details>')+
 grid(panel('Privacy sanitizer',`<div class="stack"><p class="small">Exports selected playback only. Excludes platforms, country, account values and playback flags. Titles and timestamps can still identify you.</p><label><input type="checkbox" id="redact">Replace titles and artists with codes, omit URIs</label><label><input type="checkbox" id="noPrivate" checked>Exclude known private events</label><label><input type="checkbox" id="aggregate">Daily totals only · no titles or times</label>${btn('sanitize','Download JSON','down','btn primary')}</div>`)+
 panel('Snapshot comparison',`<p class="small">Compare your full workspace to a previous export. Counts use exact timestamp, duration and recording signatures. Different formats can look like changes.</p><br>${btn('snapshot','Choose earlier export','up')}${snapshotReport?'<br>'+note(snapshotReport):''}`))+
 panel('Your controls',`<div class="wrap">${btn('clear','Clear all data','close')}${btn('guide','Spotify data guide','info')}${goBtn('data','Import quality')}</div>`)
}
const simKey=(e,k)=>k==='track'?titleKey(e):keyOf(e,k)
const simSets=(m,k)=>new Set(m.map(e=>simKey(e,k)).filter(Boolean))
const commonSets=sets=>[...sets[0]].filter(k=>sets.every(s=>s.has(k)))
const groupSongs=()=>{const sets=[S.m,...friends.map(d=>music(scope(d)))].map(m=>simSets(m,'track'));const shared=new Set(commonSets(sets));return historyTracks(S.m.filter(e=>shared.has(titleKey(e))))}
function compare(){
 const sets=[S,...friends.map(d=>totals(scope(d)))],b=sets[1]
 let html=header('Compare listeners')+
 panel('Local listening circle',`<div class="between wrap"><div class="faces">${sets.map((s,i)=>`<span class="face" title="${fmt(s.a.length)} events">${i||'You'}</span>`).join('')}</div><div class="wrap">${btn('demoFriend','Add demo')+btn('friend','Add listener','plus','btn primary add')}</div></div><br><p class="small">Only import histories with consent. All listeners use the same date selection. Comparison histories stay in memory.</p>`)
 if(!b)return html+(S.a.length?compareRanges():emptyPage())
 let shared=groupSongs(),map=new Map()
 for(let [i,s] of sets.entries())for(const e of s.m){
  const key=titleKey(e)
  if(!map.has(key))map.set(key,sets.map(()=>({first:null,days:new Set(),n:0})))
  const v=map.get(key)[i];v.first??=e.day;v.days.add(e.day);v.n+=+qual(e)
 }
 const similarity=['track','artist','album'].map((k,i)=>{
  const ids=sets.map(s=>simSets(s.m,k)),common=commonSets(ids),all=new Set(ids.flatMap(s=>[...s]))
  return [names[k],ids.every(x=>x.size)?percent(common.length,all.size):'—',k,common.length+' shared']
 })
 return html+statsGrid(similarity)+note('Overlap = shared by everyone ÷ distinct across everyone. Tracks match by credited artist and title. This describes music overlap only.')+
 grid(sets.map((s,i)=>panel(i?'Listener '+i+(friends[i-1].demo?' · Demo':''):'You'+(data.demo?' · Demo':''),`<strong>${dur(s.ms)}</strong> · ${fmt(s.plays)} qualified plays<br><small>${s.track.length} tracks · ${percent(sum(s.a.filter(e=>e.hour<6)),s.ms)} after midnight</small>${s.artist.slice(0,5).map(v=>bar(v.name,v.ms,s.artist[0].ms,dur(v.ms))).join('')}`,i?sq('removeFriend','close','Remove listener',i-1):'')).join(''))+
 panel('Shared favourites',`<div class="wrap">${(shared.length?btn('commonQueue','Queue shared tracks','plus','btn primary')+btn('commonList','Combined playlist','library'):'')+btn('groupCard','Group recap','studio')}</div>`+table(['Track','Plays together¹','First recorded by','Shared days'],shared.map(t=>{
  const stats=map.get(titleKey(t)),day=stats.map(v=>v.first).sort()[0]
  return [esc(t.track+' · '+t.artist),stats.reduce((s,v)=>s+v.n,0),stats.map((v,i)=>v.first===day?i?'Listener '+i:'You':'').filter(Boolean).join(', '),commonSets(stats.map(v=>v.days)).length]
 }).sort((a,b)=>b[1]-a[1]).slice(0,100))+'<small>¹ Sum of qualified plays. Shared days indicate the same calendar date, regardless of time.</small>')+(S.a.length?compareRanges():'')
}
function ask(){
 const examples=['Queue my songs at 2am','Make a night drive queue','How many times did I listen to Track 10?','What was my top song in 2024?','What did I listen to on 30 May 2025?','How many hours after midnight?','Which artists did I stop listening to?','What is my skip rate?','What was my first song?','What is my longest streak?', "Songs played more than 100 times I haven't heard this year"]
 return header('Ask Audexify')+panel('Search your listening history',`<div class="stack"><div class="wrap"><input class="grow" id="question" aria-label="Question" placeholder="Ask about a song, date or habit…">${btn('query','Ask','ask','btn primary')}</div><div class="wrap">${examples.map(x=>btn('query',x,'','tab',x)).join('')}</div><div id="answer" aria-live="polite"></div></div>`)+note('Offline rules support the question patterns above. Dates narrow the selected period. Try a title followed by “by” and the artist to distinguish recordings. For more control use the time machine.')+goBtn('timeline','Open advanced filters')
}
function answer(q){
 $('#question').value=q
 if(/\b(queue|mix|playlist)\b/i.test(q)||/^songs (at|on|from|by|in) /i.test(q)){
  const result=planQueue(q,S)
  $('#answer').innerHTML=`<h2>${esc(result.label)}</h2>${result.hits.length?rows(result.hits,5,'ms')+btn('plannedQueue','Add '+result.hits.length+' to queue','queue','btn primary',q):empty('No matching tracks in this date range.')}`
  return
 }
 askResult=query(q,S.a)
 let a=askResult.a
 $('#answer').innerHTML=`<h2 class="accent">${esc(askResult.label)}</h2>${a.length?`<div class="bar">${fmt(a.length)} matched event${a.length===1?'':'s'} · ${fmt(a.filter(qual).length)} qualified · ${dur(sum(a))}</div>${rows(rank(music(a)),3,'ms')}${eventTable(a.slice(0,10))}<div class="wrap">${btn('answersCsv','All matches','down')}${btn('answerQueue','Add to queue','queue')+btn('queryList','Build playlist','plus','btn add')}</div>`:''}`
}
function nextQuiz(){
 const pick=a=>a[Math.floor(Math.random()*a.length)]
 let groups=[]
 for(let k of ['artist','track']){
  let r=rank(S.m,k).filter(t=>t.ms>0),unique=[...new Map(r.map(v=>[v.ms,v])).values()]
  if(unique.length>=4){
   let index=Math.floor(Math.random()*Math.min(unique.length-3,8)),choices=unique.slice(index,index+4)
   groups.push({q:'Which '+k+' got the most listening time among these four?',options:choices.map(v=>v.name+(v.artist?' · '+v.artist:'')),why:dur(choices[0].ms),type:k})
  }
 }
 const y=[...new Set(S.m.map(e=>e.day.slice(0,4)))]
 if(y.length>=2){
  const t=pick(S.track),year=t.firstDay.slice(0,4)
  groups.push({q:'First recorded year for '+t.name+' by '+t.artist+' in this selection?',options:[year,...y.filter(v=>v!==year).slice(0,3)],why:date(t.firstDay),type:'year'})
 }
 if(S.track.length>1){
  let t=pick(S.track),choices=new Set([t.plays]);while(choices.size<4)choices.add(Math.abs(t.plays+Math.floor(Math.random()*20)-8))
  groups.push({q:'How many qualified plays for '+t.name+' by '+t.artist+'?',options:[...choices].map(String),why:'30 seconds or longer',type:'plays'})
 }
 let q=pick(groups.filter(q=>(quizType==='mix'||quizType===q.type)&&new Set(q.options).size===q.options.length))
 if(!q)return toast('Insufficient distinct answers. Try a wider range or mixed mode.')
 q.correct=q.options[0];q.options.sort(()=>Math.random()-.5);quiz=q;render()
}
function game(){
 return header('Music arcade',select('quizType',{mix:'Mixed',track:'Track battle',artist:'Artist battle',year:'Guess the year',plays:'Play count'},quizType,'Game'))+
 panel('Music trivia',`<div class="stack">${quiz?`<h2>${esc(quiz.q)}</h2>${grid(quiz.options.map((x,i)=>btn('choice',x,'','btn '+(quiz.done&&x===quiz.correct?'primary':''),i)).join(''))}${quiz.done?note((quiz.win?'Correct! ':'Answer · ')+esc(quiz.correct)+' · '+esc(quiz.why)):''}`:note('Questions are generated from music in the selected date range. Each round needs enough distinct choices.')}${btn('start',quiz?'Next question':'Start quiz','play','btn primary')}</div>`,`<span class="badge">${score} / ${rounds} correct</span>`)+
 panel('Milestones',grid([['Marathon',S.ms>=DAY],['Century',S.track.some(t=>t.plays>=100)],['Seven days',S.streak>=7],['Explorer',S.artist.length>=100]].map(([x,ok])=>`<div class="line ${ok?'mint':'dim'}">${icon(ok?'check':'clock')} ${x}</div>`).join(''))+'<br><small>24 listening hours · 100 plays of a song · 7-day streak · 100 artists</small>')+
 panel('Music bingo',S.track.length>=9?grid(S.track.slice(0,9).map(r=>`<label class="card"><input type="checkbox">${esc(r.name)}</label>`).join(''),'three')+'<small>Mark each song as you hear it. Complete a row, column or diagonal.</small>':empty('Needs 9 tracks.'))
}
