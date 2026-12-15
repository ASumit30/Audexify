function mountRelease(){
 if(page==='story')mountRoom()
 if($('#art')){
  mountLayers()
  const bench=$('.workbench'),stage=$('.workbench .stage')
  if(window.ResizeObserver){
   stageObserver=new ResizeObserver(()=>bench.style.setProperty('--stageHeight',stage.offsetHeight+'px'))
   stageObserver.observe(stage)
  }
 }
 if($('#rangeResult')&&page==='friends')periodResult()
 for(const canvas of all('.roomPreview'))drawRoom(canvas,0)
}
function journalExtras(){
 const h=Array(24).fill(0)
 for(const event of S.a)h[event.hour]+=event.ms
 const max=Math.max(...h),peak=h.indexOf(max)
 const recent=S.m.at(-1)
 return `<section class="roomPromo"><canvas width="640" height="576" aria-hidden="true" class="roomPreview"></canvas><div><small>LISTENING DIARY &nbsp; / &nbsp; 06 CHAPTERS</small><h2>Your story, from dawn to dusk.</h2>
 <div class="wrap">${btn('go','Explore story','arrow','btn primary','story')}${btn('makeStory','Create slides','studio','plain')}</div></div></section>
 <div class="grid">${panel('Your rhythm',max?`<p class="small">Most time recorded from ${pad(peak)}:00 to ${pad(peak)}:59</p>
 <div class="rhythm">${h.map((ms,i)=>`<button data-act="hourHistory" data-arg="${i}" title="${pad(i)}:00 · ${dur(ms)}" aria-label="See history for ${pad(i)}:00 · ${dur(ms)}" style="height:${Math.max(5,100*ms/max)}%" ${ms?'':'disabled'}></button>`).join('')}</div><div class="between"><small>12 am</small><small>6 am</small><small>Noon</small><small>6 pm</small><small>12 am</small></div>`:empty('No recorded listening time'),goBtn('analytics','Explore'))}
 ${panel('Personal records',`<div class="records">${[['Longest streak',S.streak+' days'],['Average per active day',S.days.size?dur(S.ms/S.days.size):'—'],['Busiest day',date(S.maxDay[0])],['Latest track',recent?.track||'—']].map(([label,value])=>`<div class="between"><small>${label}</small><b class="cut">${esc(value)}</b></div>`).join('')}</div>`,goBtn('timeline','History'))}</div>
 <section><div class="between"><h2>Make a mix</h2>${goBtn('queue','Playlist builder')}</div><div class="wrap mixes">
 ${['On repeat','My late night songs','Top 10 tracks','Rediscover','Surprise me'].map(q=>btn('suggest',q,'plus','btn',q)).join('')}</div></section>`
}
function periodDifferences(a,b){
 if(!a.m.length||!b.m.length)return '<p class="small">Choose two periods containing music to compare tracks.</p>'
 const earlier=new Set(b.track.map(r=>r.id)),current=new Set(a.track.map(r=>r.id))
 const shared=a.track.filter(r=>earlier.has(r.id)),added=a.track.filter(r=>!earlier.has(r.id)),gone=b.track.filter(r=>!current.has(r.id))
 const columns=[['Both periods',shared],['Only in A',added],['Only in B',gone]]
 return `<div class="changes">${columns.map(([title,items],i)=>`<section><small>${title} · ${fmt(items.length)}</small>${items.slice(0,4).map(v=>`<b class="cut">${esc(v.name)} <small>· ${esc(v.artist)}</small></b>`).join('')}${items.length?btn('periodQueue','Queue top '+Math.min(25,items.length),'plus','plain',i):''}</section>`).join('')}</div>`
}
function comparisonPeriods(){
 return [0,1].map(i=>[$('#a'+i).value,$('#b'+i).value])
}
const releaseActions={
 makeStory:()=>{storyIndex=0;actions.editStory()},
 hourHistory:i=>{go('timeline');historyFilter.hour=String(i);render()},
 periodQueue:i=>{
  const [a,b]=comparisonPeriods().map(([l,h])=>totals(data.events.filter(e=>e.day>=l&&e.day<=h)))
  const ids=new Set((i==='2'?a:b).track.map(r=>r.id))
  addMix((i==='2'?b:a).track.filter(r=>ids.has(r.id)===(i==='0')).slice(0,25))
 },
 commonQueue:()=>{const n=enqueueMany(groupSongs());go('queue');toast(n+' shared tracks added')},
 compareYears:()=>{
  const ys=years().sort().reverse()
  for(let i=0;i<2;i++){$('#a'+i).value=ys[i]+'-01-01';$('#b'+i).value=ys[i]+'-12-31'}
  periodResult()
 }
}
