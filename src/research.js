let labRows=[],labAgg=[],labFilters={}
function research(){
 const pick=(id,title,options)=>`<label>${title} ${select('lab-'+id,options,labFilters[id]??Object.keys(options)[0],title)}</label>`
 const txt=(id,label,type='text')=>`<label>${label}<input id="lab-${id}" value="${esc(labFilters[id]||'')}" type="${type}" style="width:138px"></label>`
 return header('Research mode')+panel('Build a query',`<div class="stack">
 <div class="wrap">${txt('artist','Artist contains')+txt('title','Title contains')+pick('type','Media',{'':'Any',...opts([...new Set(S.a.map(e=>e.type))])})}</div>
 <div class="wrap">${pick('platform','Platform',{'':'Any',...opts([...new Set(S.a.map(e=>e.platform))])})+pick('flag','Flag',{'':'Any',skipped:'Skipped',shuffle:'Shuffle',offline:'Offline',private:'Private'})+pick('value','Value',{yes:'Yes',no:'No',missing:'Unknown'})}</div>
 <div class="wrap">${txt('min','Min seconds','number')+txt('max','Max seconds','number')+txt('start','From','time')+txt('end','Through','time')}</div>
 <div class="wrap">${pick('bucket','Group by',{month:'Month',week:'Week',day:'Day',hour:'Hour',weekday:'Weekday',type:'Media',artist:'Artist',track:'Track',platform:'Platform',end:'End reason'})+pick('measure','Measure',{ms:'Listening time',events:'Events',plays:'Qualified plays'})+btn('runLab','Run query','play','btn primary')+btn('clearLab','Reset','','plain')}</div></div>`)+
 '<div id="labResults" class="stack"></div>'
}
function runLab(){
 const f=labFilters=Object.fromEntries(all('[id^="lab-"]').map(el=>[el.id.slice(4),el.value]))
 if(f.max&&Number(f.max)<Number(f.min))return toast('Check duration bounds')
 const a=labRows=S.a.filter(e=>(!f.artist||clean(e.artist).includes(clean(f.artist)))&&(!f.title||clean(e.track).includes(clean(f.title)))&&(!f.type||e.type===f.type)&&(!f.platform||e.platform===f.platform)&&(!f.flag||e[f.flag]===({yes:true,no:false,missing:null})[f.value])&&(!f.min||e.ms>=1000*f.min)&&(!f.max||e.ms<=1000*f.max)&&
 (f.start&&f.end&&f.start>f.end?(e.clock>=f.start||e.clock<=f.end):(!f.start||e.clock>=f.start)&&(!f.end||e.clock<=f.end)))
 const b=f.bucket
 const groups=group(a,e=>['day','month','week'].includes(b)?period(e,b):b==='hour'?pad(e.hour)+':00':b==='weekday'?dow[e.weekday]:b==='track'?e.track+' · '+e.artist:e[b]||'Unknown')
 labAgg=[...groups].map(([k,v])=>[k,f.measure==='ms'?sum(v):f.measure==='plays'?v.filter(qual).length:v.length]).sort((a,b)=>b[1]-a[1])
 const pairs=[...group(a,e=>e.day).values()].map(events=>[events.length,sum(events)/events.length])
 const mx=a.length/pairs.length,my=pairs.reduce((s,v)=>s+v[1],0)/pairs.length
 let x=0,y=0,z=0
 for(const [i,j] of pairs){x+=(i-mx)**2;y+=(j-my)**2;z+=(i-mx)*(j-my)}
 $('#labResults').innerHTML=statsGrid([['Events',fmt(a.length)],['Qualified plays',fmt(a.filter(qual).length)],['Time',dur(sum(a))]])+
 grid(panel('Highest groups',labAgg.slice(0,12).map(([key,v])=>bar(key,v,labAgg[0][1],f.measure==='ms'?dur(v):fmt(v))).join('')||empty(),btn('saveLab','All groups','down'))+
 panel('Time trend',chart(a,'auto',200)+`<small>Daily event count vs mean duration per event · Pearson r = ${pairs.length>=7&&x*y?(z/Math.sqrt(x*y)).toFixed(2):'unavailable'}. Uses recorded days, requires 7+ days with variation. Association does not imply cause.</small>`))+
 panel('Matching events · first 50',eventTable(a.slice(0,50)),btn('labCsv','All rows','down'))
 all('#labResults .chart').forEach(drawChart)
}
function discoveries(a){
 const first=new Map(),byMonth=new Map(),bySong=group(a,e=>e.key),top=rank(a)
 for(const e of music(data.events))if(!first.has(e.key))first.set(e.key,e.day)
 const mid=Math.floor((a[0].t+a.at(-1).t)/2)
 const half=[a.filter(e=>e.t<=mid),a.filter(e=>e.t>mid)]
 const previous=new Map(rank(half[0],'artist').map(r=>[r.id,r]))
 let now=rank(half[1],'artist'),artists=new Map(now.map(r=>[r.id,r]))
 let sums=half.map(sum)
 const change=[...new Set([...previous.keys(),...artists.keys()])].map(k=>{
  let b=previous.get(k),c=artists.get(k)
  return [(b||c).name,100*((c?.ms||0)/sums[1]-(b?.ms||0)/sums[0])]
 }).sort((a,b)=>b[1]-a[1])
 let eligible=0,retained=0
 for(const [key,events] of bySong){
  let date=first.get(key)
  if(date<events[0].day)continue
  const month=date.slice(0,7)
  byMonth.set(month,1+(byMonth.get(month)||0))
  if(shift(date,30)<=S.last){
   eligible++
   if(events.some(e=>qual(e)&&e.day>date&&e.day<=shift(date,30)))retained++
  }
 }
 const movement=change.filter(v=>Math.abs(v[1])>=.05)
 const positions=movement.length<=8?movement:[...movement.slice(0,4),...movement.slice(-4)]
 const history=Array.from(byMonth).slice(-12)
 return grid(panel('New recordings',history.map(([m,n])=>bar(m,n,Math.max(...history.map(v=>v[1])),fmt(n))).join('')+
 `<small>First seen across the archive · 30-day return rate ${percent(retained,eligible)}. A later qualified play on another day within 30 days, among ${eligible} discoveries with sufficient follow-up.</small>`)+panel('Rising and declining artists',sums.every(v=>v>0)?table(['Artist','Share change'],positions.map(([name,delta])=>[esc(name),(delta>0?'+':'')+delta.toFixed(1)+' pp']))+'<small>Percentage point change in music time share across the two halves of this period, split at '+iso(mid)+' UTC.</small>':empty('Needs music in both halves.')))
}
function chartHistory(m){
 const leaders=new Map()
 for(const [week,events] of group(m,e=>period(e,'week'))){
  const top=rank(events).slice(0,10)
  top.forEach((r,i)=>{
   const t=leaders.get(r.id)||{name:r.name,artist:r.artist,count:0,peak:10,firsts:0}
   t.count++;t.peak=Math.min(t.peak,i+1);if(!i)t.firsts++;leaders.set(r.id,t)
  })
 }
 return panel('Chart records',table(['Recording','Weeks in top 10','Peak','Weeks at #1'],[...leaders.values()].sort((a,b)=>b.firsts-a.firsts||b.count-a.count).slice(0,12).map(t=>[esc(t.name+' · '+t.artist),t.count,t.peak,t.firsts]))+'<small>Calendar weeks start on Monday. Ranked by recorded time.</small>')
}
