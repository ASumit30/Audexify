function rates(a){
 return ['skipped','shuffle','offline','private'].map((k,i)=>{
  const r=knownRate(a,k)
  return [[ 'Skip rate','Shuffle','Offline','Private mode'][i],r.n?Math.round(r.rate)+'%':'—',['next','wave','device','privacy'][i],r.n?fmt(r.n)+' known flags':'Unavailable']
 })
}
function calendar(s){
 const start=shift(s.last,-363),max=s.maxDay[1]||1
 return `<div class="scroll"><div class="cal">${Array.from({length:364},(_,i)=>{
  const day=shift(start,i),ms=s.days.get(day)||0
  return `<i title="${day} · ${dur(ms)}" style="opacity:${day<s.first?.02:.09+.91*ms/max}"></i>`
 }).join('')}</div></div><small>${date(start)} – ${date(s.last)} · faint cells have no recorded time</small>`
}
function compareRanges(){
 return panel('Compare periods',`<div class="stack">${years().length>1?btn('compareYears','Last two recorded years','date','plain'):''}${['A','B'].map((s,i)=>`<div class="wrap"><b>${s}</b><label>From <input type="date" id="a${i}" value="${i?shift(S.last,-59):shift(S.last,-29)}"></label><label>To <input type="date" id="b${i}" value="${i?shift(S.last,-30):S.last}"></label></div>`).join('')}<div id="rangeResult"></div></div>`,btn('periods','Compare','analytics'))
}
function periodResult(){
 const ranges=[0,1].map(i=>[$('#a'+i).value,$('#b'+i).value])
 if(ranges.some(([a,b])=>!a||!b||a>b))return $('#rangeResult').textContent='Check both date ranges'
 const [a,b]=ranges.map(([l,h])=>totals(data.events.filter(e=>e.day>=l&&e.day<=h)))
 $('#rangeResult').innerHTML=table(['Across full import','A','B'],[['Time',dur(a.ms),dur(b.ms)],['Qualified plays',a.plays,b.plays],['Artists',a.artist.length,b.artist.length],['Active days',a.days.size,b.days.size],['Top artist',esc(a.artist[0]?.name||'—'),esc(b.artist[0]?.name||'—')],['Top track',esc(a.track[0]?.name||'—'),esc(b.track[0]?.name||'—')]])+`<small>${a.ms&&b.ms?Math.round(100*(a.ms-b.ms)/b.ms)+'% change in recorded time from B to A':'Insufficient history for time change'}</small>`+periodDifferences(a,b)
}
function analytics(){
 let s=S,a=s.a;if(!a.length)return header('Analytics')+emptyPage()
 const sess=sessions(a).sort((x,y)=>y.ms-x.ms),hours=Array(24).fill(0),week=Array(7).fill(0)
 for(const e of a){hours[e.hour]+=e.ms;week[e.weekday]+=e.ms}
 let first=new Map()
 for(const e of data.events)if(e.type==='music'&&!first.has(clean(e.artist))&&e.artist!=='Unknown artist')first.set(clean(e.artist),e.day)
 const discovered=[...first.values()].filter(d=>d>=s.first&&d<=s.last)
 const yearSummary=[...group(a,e=>e.day.slice(0,4))].map(([year,events])=>[year,sum(events),events.filter(qual).length,rank(music(events),'artist')[0]?.name])
 const parts=['Midnight – 6 am','6 am – noon','Noon – 6 pm','6 pm – midnight'].map((name,i)=>[name,hours.slice(6*i,6*i+6).reduce((a,b)=>a+b)])
 const byMonth=series(a,'month').slice(1,-1).slice(-12),avg=byMonth.reduce((s,p)=>s+p[1],0)/byMonth.length,sd=Math.sqrt(byMonth.reduce((s,p)=>s+(p[1]-avg)**2,0)/byMonth.length)
 return header('Analytics',btn('print','Print / PDF','down'))+
 statsGrid([['Active-day average',s.days.size?dur(s.ms/s.days.size):'—','clock'],['First seen artists',fmt(discovered.length),'artist'],['Peak hour',s.ms?pad(hours.indexOf(Math.max(...hours)))+':00':'—','wave'],['Sessions',fmt(sess.length),'headphones']])+
 panel('Listening calendar',calendar(s))+
 grid(panel('Listening activity',chart(a,step),st())+panel('By weekday',week.map((v,i)=>bar(dow[i],v,Math.max(...week),dur(v))).join('')),'split')+
 statsGrid(rates(a))+
 grid(panel('Time of day',parts.map(([n,v])=>bar(n,v,s.ms,dur(v))).join('')+'<small>Weekend share · '+percent(week[5]+week[6],s.ms)+'</small>')+panel('Media types',bars(a,'type')))+
 panel('Personal record book',statsGrid([['Highest day',dur(s.maxDay[1]),'date',date(s.maxDay[0])],['Longest session',sess[0]?dur(sess[0].ms):'—','clock',date(sess[0]?.day)],['Longest streak',s.streak+' days','fire']])+`<br><details><summary>Longest listening sessions</summary>${table(['End date','End hour','Events','Played'],sess.slice(0,25).map(x=>[x.day,x.clock,x.count,dur(x.ms)]))}</details>`)+
 panel('Year by year',table(['Year','Total','Change','Plays','Top artist'],yearSummary.map(([y,t,n,ar],i)=>{
  const prev=yearSummary[i-1]
  return [y,dur(t),prev&&prev[1]&&+y-1===+prev[0]?Math.round((t/prev[1]-1)*100)+'%':'—',fmt(n),esc(ar||'—')]
 }))+'<small>Includes partial years. Missing periods can affect comparisons.</small>')+
 compareRanges()+panel('Next month estimate',byMonth.length>=6&&byMonth.every(p=>p[1]>0)?note(`${dur(avg)} · typical variation ${dur(Math.max(0,avg-sd))} to ${dur(avg+sd)}. Mean ± one standard deviation over ${byMonth.length} interior months. Assumes stable habits and full coverage.`):empty('Needs at least six uninterrupted interior months with listening.'))
}
function shifts(a){
 const months=[...group(a,e=>e.day.slice(0,7))]
 let out=[],prev
 for(let [m,events] of months){
  let top=rank(events,'artist'),sumMs=sum(top)
  if(events.length<15||!top.length||!sumMs)continue
  let dist=new Map(top.map(v=>[v.id,v.ms/sumMs]))
  let diff=prev?1-[...dist].reduce((s,[k,p])=>s+Math.min(p,prev.get(k)||0),0):1
  if(diff>=.33)out.push({start:m,diff,events:[]})
  const era=out.at(-1);era.end=m;for(const e of events)era.events.push(e)
  prev=dist
 }
 return out.map(e=>({...e,leader:rank(e.events,'artist')[0]?.name}))
}
let race=[]
function replay(){
 race=[...group(S.m,e=>period(e,chartUnit))].map(([p,a])=>[p,rank(a).slice(0,10)])
 replayIndex=Math.min(replayIndex,Math.max(0,race.length-1))
 return panel('Personal charts',`<div id="race">${raceHTML()}</div><div class="line">${sq('run','play','Play or pause chart replay')}<input class="grow" type="range" id="scrub" aria-label="Chart period" min="0" max="${race.length-1}" value="${replayIndex}">${btn('capsule','Time capsule','date')}</div>`,tabs('raceUnit',{week:'Week',month:'Month'},chartUnit))
}
function raceHTML(){
 const cur=race[replayIndex];if(!cur)return empty()
 return `<b class="accent">${cur[0]}</b>`+cur[1].map((v,i)=>{
  const last=race[replayIndex-1]?.[1].findIndex(t=>t.id===v.id)??-1
  return bar((i+1)+'. '+v.name,v.ms,cur[1][0].ms,(last<0?'Entry':last===i?'—':last>i?'+'+(last-i):last-i)+' · '+dur(v.ms))
 }).join('')+'<small>Top ten by time · change vs previous active period</small>'
}
function showRace(){
 $('#race').innerHTML=raceHTML();$('#scrub').value=replayIndex
}
function dna(){
 const a=S.m,t=sum(a),r=rank(a,'artist'),tracks=rank(a)
 if(!t)return header('Music DNA')+empty('Import music with positive listening time.')
 const artistTotal=sum(r),entropy=-r.reduce((v,e)=>{let p=e.ms/(artistTotal||1);return v+(p?p*Math.log(p):0)},0)
 const latest=a.at(-1).t,span=Math.round((Date.parse(S.last)-Date.parse(S.first))/DAY)+1
 const comeback=[],spikes=[]
 let returned=0
 for(let [id,events] of group(a,e=>e.key)){
  let gap=0,when,monthly=new Map()
  for(let [i,e] of events.entries()){
   const v=i?e.t-events[i-1].t:0
   if(v>gap){gap=v;when=e.day}
   if(v>=90*DAY)returned++
   const month=e.day.slice(0,7);if(qual(e))monthly.set(month,1+(monthly.get(month)||0))
  }
  const obj={id,name:events[0].track,artist:events[0].artist}
  if(gap>=90*DAY)comeback.push({...obj,gap:Math.floor(gap/DAY),when})
  const points=[...monthly],peak=points.sort((x,y)=>y[1]-x[1])[0]
  if(points.length>=4&&peak[1]>=5){
   const base=points.slice(1).reduce((n,p)=>n+p[1],0)/(points.length-1)
   if(peak[1]>=base*2)spikes.push({...obj,n:peak[1],month:peak[0],ratio:peak[1]/base})
  }
 }
 const eras=shifts(a),grave=tracks.filter(v=>v.plays>=3&&latest-v.last>180*DAY)
 const dnaRows=[['Artist diversity',r.length>1?entropy/Math.log(r.length):0],['Top 3 artist share',sum(r.slice(0,3))/t],['Repeat events',1-tracks.length/a.length],['Active days · all media',S.days.size/span],['After midnight · 00–06',sum(a.filter(e=>e.hour<6))/t],['Tracks with ≥2 plays',tracks.filter(v=>v.plays>=2).length/tracks.length],['Returns after 90 days',returned/a.length]]
 return header('Music DNA',btn('goArt','DNA card','studio','btn','dna'))+
 grid(panel('Listening fingerprint',dnaRows.map(([n,v])=>bar(n,v,1,percent(v,1))).join(''),sq('methods','info','Metric definitions'))+panel('Musical eras',eras.slice(-12).map(e=>`<div class="bar"><b>${esc(e.leader)}</b><br><small>${e.start} – ${e.end} · ${dur(sum(e.events))}</small></div>`).join('')+(!eras.length?empty('Needs 15+ music events in a month.'):'')+'<small>New era when at least 33% of monthly artist time share shifts. Last 12 eras shown.</small>'))+
 grid(panel('Obsession detector',spikes.sort((a,b)=>b.ratio-a.ratio).slice(0,6).map(v=>bar(v.name,v.n,Math.max(v.n,spikes[0].n),v.month+' · '+v.ratio.toFixed(1)+'×')).join('')||empty('No clear spikes.'),sq('methods','info','Calculation'))+
 panel('Musical comebacks',comeback.sort((a,b)=>b.gap-a.gap).slice(0,6).map(v=>bar(v.name,v.gap,comeback[0].gap,v.gap+' days · '+v.when)).join('')||empty('No gaps of 90+ days.')))+
 discoveries(a)+chartHistory(a)+grid(replay()+panel('Music universe','<div class="universe"><canvas id="network" style="width:100%;aspect-ratio:1" aria-label="Artist transition graph"></canvas></div><div class="line graphTools"><button class="btn" id="zoomOut" aria-label="Zoom out">−</button><button class="btn" id="mapReset">Reset</button><button class="btn" id="zoomIn" aria-label="Zoom in">+</button></div><small>Zoom and drag to explore. Select a node to open its artist profile. Links connect artists played consecutively within 30 minutes. Thicker lines indicate more transitions.</small>'))+
 panel('Music graveyard',`<small>At least 3 qualified plays and absent for the final 180 days of selected music history.</small>`+(grave.length?rows(grave,10,'ms'):empty('No forgotten favourites here.')),grave.length?btn('grave','Build playlist','plus','btn add'):'')
}
function drawNetwork(){
 const c=$('#network'),p=c.getContext('2d'),nodes=rank(S.m,'artist').slice(0,10),links=new Map()
 c.width=c.height=900
 nodes.forEach((v,i)=>{const t=2*Math.PI*i/nodes.length;v.x=450+315*Math.sin(t);v.y=450-315*Math.cos(t)})
 let idx=new Map(nodes.map((v,i)=>[v.id,i]))
 S.a.forEach((e,i)=>{
  const prev=S.a[i-1]
  if(e.type!=='music'||prev?.type!=='music'||e.t-e.ms-prev.t>1800000)return
  const a=idx.get(clean(e.artist)),b=idx.get(clean(prev.artist))
  if(a==null||b==null||a===b)return
  let id=Math.min(a,b)*10+Math.max(a,b);links.set(id,(links.get(id)||0)+1)
 })
 pointNetwork(c,nodes);const style=getComputedStyle(document.body)
 for(let [id,n] of links){
  const a=nodes[Math.floor(id/10)],b=nodes[id%10]
  p.strokeStyle=style.getPropertyValue('--ac');p.globalAlpha=.32;p.lineWidth=12*n/Math.max(...links.values())
  p.beginPath();p.moveTo(a.x,a.y);p.lineTo(b.x,b.y);p.stroke()
 }
 p.globalAlpha=1;p.textAlign='center';p.font='27px Inter'
 for(const v of nodes){
  let g=p.createRadialGradient(v.x-12,v.y-12,1,v.x,v.y,50)
  g.addColorStop(0,'white');g.addColorStop(.5,style.getPropertyValue('--ac'));g.addColorStop(1,'#484848')
  p.fillStyle=g;p.beginPath();p.arc(v.x,v.y,18+32*v.ms/(nodes[0].ms||1),0,7);p.fill()
  p.fillStyle=style.getPropertyValue('--ink');p.fillText(v.name,v.x,v.y+79,214)
 }
}
function pointNetwork(canvas,nodes){
 let scale=1,x=0,y=0,start=null,moved=false
 const at=e=>{
  const box=canvas.getBoundingClientRect(),px=900*(e.clientX-box.left)/box.width,py=900*(e.clientY-box.top)/box.height
  return nodes.find(n=>Math.hypot(n.x-px,n.y-py)<58)
 }
 const update=n=>{
  scale=Math.max(1,Math.min(n,3))
  const max=(scale-1)*canvas.clientWidth/2
  x=Math.max(-max,Math.min(max,x));y=Math.max(-max,Math.min(max,y))
  canvas.style.transform=`translate(${x}px,${y}px) scale(${scale})`
  canvas.style.touchAction=scale>1?'none':'pan-y'
 }
 $('#zoomIn').onclick=()=>update(scale+.5);$('#zoomOut').onclick=()=>update(scale-.5)
 $('#mapReset').onclick=()=>update(1)
 canvas.onpointerdown=e=>{moved=false;start={x:e.clientX,y:e.clientY,dx:x,dy:y};canvas.setPointerCapture(e.pointerId)}
 canvas.onpointerup=canvas.onpointercancel=()=>{start=null}
 canvas.onpointermove=e=>{
  if(start&&scale>1){
   x=start.dx+e.clientX-start.x;y=start.dy+e.clientY-start.y
   if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)moved=true
   update(scale);return
  }
  const n=at(e);canvas.title=n?n.name+' · '+dur(n.ms):''
  canvas.style.cursor=n?'pointer':scale>1?'grab':'default'
 }
 canvas.onclick=e=>{const n=at(e);if(n&&!moved)detail(itemKey(n))}
}
