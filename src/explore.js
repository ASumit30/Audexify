const itemKey=r=>JSON.stringify([r.k,r.id])
function row(r,i=-1,metric=order){
 const sub=r.artist||fmt(r.plays)+' qualified plays'
 const value=metric==='plays'?fmt(r.plays)+' plays':metric==='events'?fmt(r.events)+' events':metric==='first'?date(r.firstDay):metric==='last'?date(r.lastDay):dur(r.ms)
 return `<button class="row" data-act="detail" data-arg="${esc(itemKey(r))}">${i<0?'':'<span class="pos">'+(i+1)+'</span>'}${cover(r)}<span class="grow"><b class="cut">${esc(r.name)}</b><small class="cut">${esc(sub)}</small></span><span class="right">${esc(value)}</span></button>`
}
const rows=(r,n=5,metric=order)=>r.slice(0,n).map((v,i)=>row(v,i,metric)).join('')||empty('No matching music.')
const st=()=>select('step',{auto:'Auto',day:'Daily',week:'Weekly',month:'Monthly',year:'Yearly'},step,'Group listening time')
const rankSort=()=>select('order',orderNames,order,'Ranking order')
const dow=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
function heat(a){
 if(!a.length)return empty()
 const h=Array(168).fill(0)
 for(const e of a)h[e.weekday*24+e.hour]+=e.ms
 const max=Math.max(...h,1)
 return `<div class="scroll"><div class="heat axis"><span></span>${h.slice(0,24).map((_,i)=>'<span>'+(i%4?'':pad(i))+'</span>').join('')}${h.map((v,i)=>(i%24?'':'<span>'+dow[i/24]+'</span>')+`<i title="${dow[Math.floor(i/24)]} ${pad(i%24)}:00 · ${dur(v)}" style="opacity:${.08+.92*v/max}"></i>`).join('')}</div></div><br><small>Listening time by end hour · ${esc(config.zone)} time</small>`
}
function home(){
 let s=S
 return header('Overview',sq('arrange','settings','Customise overview')+btn('go','Create recap','studio','btn','studio'))+(!s.a.length?emptyPage():yearInvite()+`<section class="banner">
 <canvas id="wave" aria-hidden="true"></canvas><div class="sub line">${icon('headphones')} Total listening time</div>
 <div class="big">${fmt(s.ms/60000)}<span>minutes</span></div>
 <div class="details">${[[s.plays,'Qualified plays'],[s.track.length,'Tracks'],[s.artist.length,'Artists'],[s.album.length,'Albums']].map(([n,label])=>`<div><b>${label==='Albums'&&!n?'—':fmt(n)}</b><div class="sub">${label}</div></div>`).join('')}</div>
 ${sq('methods','info','About these numbers','','glass')}</section>`+
 grid(panel('Listening activity',`<div class="between small"><span>${date(s.first)} – ${date(s.last)}</span><span>${dur(s.ms)}</span></div>`+chart(s.a,step,254),st())+panel('Top tracks',rows(s.track),goBtn('track')),'split')+
 grid(panel('Listening clock',heat(s.a),goBtn('analytics','Explore'))+panel('Top artists',rows(s.artist,4),goBtn('artist')),'split')+
 statsGrid([[fmt(s.a.length)+' events',fmt(s.days.size)+' days','timeline','Days with recorded listening'],['Longest streak',s.streak+' days','fire'],['Peak day',s.ms?dur(s.maxDay[1]):'—','date',date(s.maxDay[0])]])+
 (s.track.length?note('Your leading track by '+orderNames[order].toLowerCase()+' is <b>'+esc(s.track[0].name)+'</b> by '+esc(s.track[0].artist)+'. '+percent(s.track[0].ms,sum(s.m))+' of your music listening time went to this recording.'):''))
}
function emptyPage(){return panel('No listening history here',empty(data.events.length?'Adjust your dates to see events.':'Import a streaming history ZIP or JSON to begin.')+btn(data.events.length?'resetDates':'import',data.events.length?'All time':'Import data','up','btn primary'))}
function searchBox(id,placeholder,val=''){return `<div class="line grow"><input type="search" class="grow" id="${id}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" value="${esc(val)}">${sq('erase','close','Clear search',id)}</div>`}
const pagination=(n,limit=50)=>`<div class="between" style="margin-top:16px"><small>${n?fmt(part*limit+1):0}–${fmt(Math.min(n,part*limit+limit))} of ${fmt(n)}</small><div class="line">${part?sq('back','prev','Previous page'):''}${(part+1)*limit<n?sq('forward','next','Next page'):''}</div></div>`
function ranking(){
 return header(names[page],rankSort())+panel('All '+names[page].toLowerCase(),`<div class="wrap">${searchBox('term','Search '+names[page].toLowerCase(),term)}${btn('exportRank','CSV','down')}</div><div id="matches">${rankTable()}</div>`,`<label><input type="checkbox" id="onlyFav" ${historyFilter.fav?'checked':''}> Favourites</label>`)
}
const rankResults=()=>S[page].filter(v=>(!historyFilter.fav||favorites.has(itemKey(v)))&&clean(v.name+' '+v.artist).includes(clean(term)))
function rankTable(){
 let results=rankResults()
 return table(['#',names[page],'Time','Plays ≥30s','Events','First heard','Last heard',''],results.slice(part*50,part*50+50).map(r=>[S[page].indexOf(r)+1,`<button class="row" data-act="detail" data-arg="${esc(itemKey(r))}">${cover(r)}<span class="grow"><b class="cut">${esc(r.name)}</b><small class="cut">${esc(r.artist)}</small></span></button>`,dur(r.ms),fmt(r.plays),fmt(r.events),date(r.firstDay),date(r.lastDay),heart(itemKey(r))]))+(results.length?'':empty('No results.'))+pagination(results.length)
}
const heart=k=>sq('favorite','heart','Toggle local favourite',k,'heart '+(favorites.has(k)?'active':''))
function detail(arg){
 const [k,id]=JSON.parse(arg),r=S[k].find(x=>x.id===id)
 if(!r)return toast('Outside the selected range')
 theme(r.k==='artist'?r.name:r.album||r.name)
 const a=S.m.filter(e=>keyOf(e,k)===id),hours=Array(24).fill(0),before=[],after=[]
 let run=0,best=0,last,gap=0,comeback='',matches=new Set(a)
 for(let i=0;i<S.a.length;i++){
  const e=S.a[i]
  if(!matches.has(e)){run=0;continue}
  hours[e.hour]+=e.ms
  if(last&&e.t-last>gap){gap=e.t-last;comeback=e.day}
  run=qual(e)?(e.t-e.ms-last<=1800000?run+1:1):0;best=Math.max(best,run);last=e.t
  const b=S.a[i-1],f=S.a[i+1]
  if(b?.type==='music'&&e.t-e.ms-b.t<=1800000)before.push(b)
  if(f?.type==='music'&&f.t-f.ms-e.t<=1800000)after.push(f)
 }
 const trend=series(a,'month').sort((a,b)=>b[1]-a[1])[0],sk=knownRate(a,'skipped'),lengths=a.filter(e=>e.duration)
 const monthly=[...group(S.m,e=>e.day.slice(0,7))].slice(-12).map(([m,ev])=>[m,rank(ev,k).findIndex(z=>z.id===id)+1]).filter(z=>z[1])
 modal(r.name,`<div class="line">${cover(r,'bigcover')}<div class="grow"><b>${esc(r.artist||'Artist profile')}</b><p class="small">${k==='track'?esc(r.album)+' · ':''}#${S[k].indexOf(r)+1} by ${orderNames[order].toLowerCase()}</p><p class="small">${date(r.firstDay)} – ${date(r.lastDay)}</p></div>${heart(arg)}</div>`+(k==='track'?`<div class="wrap">${artLinks(r)}</div>`:'')+
 (k==='track'?`<div class="wrap">${addButton(r,true)}${btn('goArt','Design a story','studio','btn',arg)}${btn('pin','Pin memory','plus','btn',arg)}</div>`:'')+
 statsGrid([['Time',dur(r.ms),'clock'],['Plays',fmt(r.plays),'track'],['Events',fmt(r.events),'wave'],['Skips',sk.n?Math.round(sk.rate)+'%':'—','next']])+
 chart(a,'month',165)+lifecycle(a,k)+note(`Peak month <b>${trend[0]}</b> · Peak hour <b>${pad(hours.indexOf(Math.max(...hours)))}:00</b><br>${percent(r.ms,sum(S.m))} of music time · ${k==='track'?best+' consecutive qualified plays · ':''}${gap>=DAY?'Longest gap '+Math.floor(gap/DAY)+' days, back on '+date(comeback):'No full-day gap'}<br>90% completion · ${lengths.length?percent(lengths.filter(e=>e.ms>=.9*e.duration).length,lengths.length)+' of '+lengths.length+' known durations':'duration unavailable'}`)+
 `<details><summary>Monthly positions by time · last 12 active months</summary>${monthly.map(([m,n])=>m+' #'+n).join(' · ')||'No matches'}</details>`+
 (k==='track'?`<h3>Frequently played before</h3>${rows(rank(before,'track','events'),3,'events')}<h3>Frequently played after</h3>${rows(rank(after,'track','events'),3,'events')}`:'<h3>Top tracks</h3>'+rows(rank(a),6,'ms'))+
 '<h3>Platforms</h3>'+bars(a,'platform',4)+`<div class="wrap">${btn('trace','Playback history','timeline','btn',arg)}${btn('trackReport','Print report','down','btn',arg)}${btn('goArt','Create card','studio','btn',arg)}</div>`)
 all('#modal .chart').forEach(drawChart)
}
function historyList(){
 const f=historyFilter
 return S.a.filter(e=>(!term||clean([e.track,e.artist,e.album].join(' ')).includes(clean(term)))&&(!f.entity||keyOf(e,f.entity[0])===f.entity[1]&&e.type==='music')&&(!f.date||e.day===f.date)&&(!f.md||e.day.slice(5)===f.md)&&['platform','type','country','hour'].every(k=>!f[k]||String(e[k])===f[k])&&(!f.flag||e[f.flag]===true)&&(!f.min||e.ms>=1000*f.min)).reverse()
}
function eventTable(a){
 return table(['Ended','Track / episode','Artist / show','Played','Platform','End reason','Source'],a.map(e=>[e.day+' '+e.clock,esc(e.track),esc(e.artist),dur(e.ms),esc(e.platform),esc(e.end||'—'),e.source||'—']))
}
function historyMatches(){let a=historyList();return eventTable(a.slice(part*50,part*50+50))+(a.length?'':empty())+pagination(a.length)}
function timeline(){
 const f=historyFilter,first=S.a[0],last=S.a.at(-1)
 const opt=(k,label,list)=>select('hist-'+k,{'':label,...opts(list||[...new Set(S.a.map(e=>e[k]))].sort())},f[k]||'',label)
 const onDay=S.a.filter(e=>e.day.slice(5)===(f.md||today().slice(5)))
 return header('Time machine')+(!first?emptyPage():monthJourney()+
 grid(panel('First recorded',esc(first.track)+'<br><small>'+date(first.day)+' · '+esc(first.artist)+'</small>')+panel('Latest recorded',esc(last.track)+'<br><small>'+date(last.day)+' · '+esc(last.artist)+'</small>')+panel('On this day',esc(onDay.length?onDay.length+' events · '+dur(sum(onDay)):'No matches')+'<br>'+btn('onDay','Pick a birthday or date','','plain')),'three')+
 panel('Playback history',`<div class="stack"><div class="wrap">${searchBox('term','Search your history',term)}${btn('historyCsv','CSV','down')}${btn('playlistFrom','Build playlist','plus','btn add')}</div><div class="wrap">${opt('type','All media')+opt('platform','All platforms')+(config.mask?'':opt('country','All countries'))+select('hist-hour',{'':'All hours',...Object.fromEntries(Array.from({length:24},(_,i)=>[i,pad(i)+':00']))},f.hour??'','End hour')+select('hist-flag',{'':'All flags',skipped:'Skipped',offline:'Offline',private:'Private',shuffle:'Shuffle'},f.flag||'','Playback flag')}<input type="number" min="0" style="width:122px" placeholder="Min seconds" aria-label="Minimum seconds" id="hist-min" value="${esc(f.min)}">${f.md?'<span class="badge">'+esc(f.md)+'</span>':''}${f.entity?'<span class="badge">Selected '+f.entity[0]+'</span>':''}${btn('resetHistory','Reset','','plain')}</div><div id="matches">${historyMatches()}</div></div>`)+
 panel('Memory vault',`<p id="vault" class="small">Private notes and photos stay in this session unless you save your workspace.</p>${memories.map((m,i)=>`<div class="card"><div class="between"><b>${esc(m.day)}</b>${sq('removeNote','close','Remove memory',i)}</div>${esc(m.text)}${m.photo?'<img style="max-height:220px;max-width:100%;display:block" alt="Memory" src="'+esc(m.photo)+'">':''}</div>`).join('')}`,btn('addNote','Add memory','plus','btn add'))+
 panel('Your music autobiography',[...group(S.m,e=>e.day.slice(0,4))].map(([y,a])=>{
  let top=rank(a)[0]
  return `<p class="bar"><b class="accent">${y}</b> · You spent ${dur(sum(a))} with ${rank(a,'artist').length} credited artists. ${esc(top.track||top.name)} by ${esc(top.artist)} took the lead with ${dur(top.ms)}.</p>`
 }).join('')||empty()))
}
function lifecycle(a,k){
 const runs=series(a,'month').filter(p=>p[1]>0)
 if(!runs.length)return ''
 const peak=runs.reduce((p,x)=>x[1]>p[1]?x:p)
 const phase=[['First recorded',a[0].day],['Peak month',peak[0]+' · '+dur(peak[1])]]
 const later=runs.filter(p=>p[0]>peak[0]&&p[1]<peak[1]/2)
 if(later.length)phase.push(['Below half of peak',later[0][0]])
 const back=a.find((e,i)=>i&&e.t-a[i-1].t>=DAY*90)
 if(back)phase.push(['First 90-day return',back.day])
 if(k==='artist')phase.push(['Active months',runs.length])
 return `<details><summary>Listening milestones</summary>${table(['Milestone','Recorded'],phase)}</details>`
}
const blockNames=['Listening activity & top tracks','Listening clock & artists','Personal records','Listening insight']
function blockOrder(){return config.layout||[0,1,2,3]}
function applyLayout(){
 const pageEl=$('#page'),banner=$('.banner')
 if(!banner)return
 const items=[...pageEl.children].slice([...pageEl.children].indexOf(banner)+1,-1)
 for(const id of blockOrder())if(items[id])pageEl.insertBefore(items[id],$('#foot'))
}
function arrange(){
 modal('Customise overview','<small>Drag the rows or use the controls to reorder sections. Save a snapshot to keep this layout.</small>'+blockOrder().map((id,i)=>`<div class="line card" draggable="true" data-block="${i}">${icon('menu')}<span class="grow">${blockNames[id]}</span>${i?sq('moveBlock','up','Move up',[i,i-1]):''}${i<3?sq('moveBlock','down','Move down',[i,i+1]):''}</div>`).join('')+btn('close','Done','check','btn primary'))
}
function swapLayout(a,b){
 let list=blockOrder()
 list.splice(b,0,...list.splice(a,1));config.layout=list
 render();arrange()
}
let dragBlock
document.addEventListener('dragstart',e=>{
 const tile=e.target.closest('[data-block]')
 if(tile)dragBlock=Number(tile.dataset.block)
})
document.addEventListener('dragover',e=>{if(e.target.closest('[data-block]'))e.preventDefault()})
document.addEventListener('drop',e=>{
 let tile=e.target.closest('[data-block]')
 if(tile&&dragBlock!=null){e.preventDefault();swapLayout(dragBlock,Number(tile.dataset.block));dragBlock=null}
})
function animateIn(){
 if(noMotion())return
 let n=$('.big')
 if(n&&S.ms){
  const text=n.firstChild,target=Math.round(S.ms/60000),start=performance.now()
  const run=t=>{
   if(!n.isConnected)return
   const p=Math.max(0,Math.min(1,(t-start)/580))
   text.nodeValue=fmt(target*(1-(1-p)**4))
   if(p<1)requestAnimationFrame(run)
  }
  requestAnimationFrame(run)
 }
}
window.addEventListener('resize',()=>{$('#side').inert=innerWidth<=960&&!document.body.classList.contains('menu')})
