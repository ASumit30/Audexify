function download(name,body,type='text/plain'){
 const url=URL.createObjectURL(body instanceof Blob?body:new Blob([body],{type}))
 const link=document.createElement('a');link.href=url;link.download='Audexify-'+name;document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),45000)
}
function csv(rows){return rows.map(row=>row.map(v=>{
 let s=String(v??'')
 if(/^\s*[=@+\-]|^[\r\t\n]/.test(s))s="'"+s
 return '"'+s.replaceAll('"','""')+'"'
}).join(',')).join('\r\n')}
const saveCsv=(name,rows)=>download(name+'.csv',csv(rows),'text/csv;charset=utf-8')
const saveJSON=(name,obj)=>download(name+'.json',JSON.stringify(obj),'application/json')
const recordsCsv=a=>saveCsv('plays',[['End UTC','Track','Artist','Album','Played ms','Media','Qualified'],...a.map(e=>[e.ts,e.track,e.artist,e.album,e.ms,e.type,qual(e)])])
function exportTracks(items,format='CSV',name='playlist'){
 let safe=items.map(({track,artist,album,id})=>({track,artist,album,uri:id}))
 if(format==='CSV')return saveCsv(name,[['Track','Artist','Album','URI'],...safe.map(v=>Object.values(v))])
 if(format==='JSON')return saveJSON(name,{playlists:[{name,tracks:safe}]})
 const available=safe.filter(v=>/^spotify:track:[a-zA-Z0-9]+$/.test(v.uri))
 if(!available.length)return toast('No Spotify track URIs. Use CSV or JSON.')
 const m3u=format==='M3U'
 download(name+(m3u?'.m3u':'.txt'),(m3u?'#EXTM3U\n':'')+available.map(v=>(m3u?('#EXTINF:-1,'+v.artist+' - '+v.track).replace(/[\r\n]/g,' ')+'\n':'')+v.uri).join('\n'))
 toast(available.length+' tracks with Spotify URIs')
}
function reduced(a,redact=false){
 const codes=new Map(),code=k=>{if(!codes.has(k))codes.set(k,codes.size+1);return codes.get(k)}
 return a.map(e=>({ts:e.ts,ms_played:e.ms,type:e.type,track:redact?'Recording '+code('t'+e.key):e.track,artist:redact?'Artist '+code('a'+e.artist):e.artist,...redact?{}:{album:e.album,id:e.id}}))
}
const drop=()=>`<button id="drop" class="drop" data-act="choose">${icon('up')}<h3>Choose files or drop them here</h3>Spotify ZIP or JSON · Multiple files supported</button>`
function centre(){
 const s=data
 return header('Data centre',btn('guide','Get your data','info'),false)+grid(panel('Import a workspace',drop()+`<div class="wrap">${btn('merge','Merge files','plus','btn add')+btn('demo','Load demo','play')}</div><br><small>Choosing files replaces the current selection. Merge archives from one listener only. Files are processed on this device.</small>`)+
 panel('Export your data',`<div class="stack"><p class="small">${fmt(S.a.length)} selected events. CSV and reduced JSON retain exact dates and music titles.</p><div class="wrap">${btn('csv','History CSV','down')+btn('reduced','Reduced JSON','down')+btn('summary','Summary JSON','down')+btn('report','Print / PDF','down')}</div>${goBtn('privacy','Customise redactions')}${goBtn('settings','Save or restore a workspace')}${btn('clear','Clear data','close')}</div>`))+
 statsGrid([['Accepted events',fmt(s.events.length),'check'],['Exact duplicates',fmt(s.exact),'library'],['Likely overlaps',fmt(s.overlaps),'timeline'],['Rejected records',fmt(s.bad),'info']])+
 panel('Import quality',`<p>${date(s.events[0]?.day)} – ${date(s.events.at(-1)?.day)}</p><small>Coverage uses first and last recorded events. Silence does not prove inactivity. ${s.ambiguous} ambiguous cross-format matches retained.</small>${s.warnings.map(v=>'<p class="warn">'+esc(v)+'</p>').join('')}<div class="divider"></div>${table(['Source','Detected format','Rows before merge'],s.files.map((v,i)=>[i+1,esc(v.kind),v.count]))}`)+
 panel('Field coverage',table(['Field','Known','Missing'],['album','artist','id','platform','country','shuffle','skipped','offline','private','duration'].map(k=>{
  const n=s.events.filter(e=>e[k]!=null&&e[k]!==''&&!['Unknown','Unknown artist'].includes(e[k])).length
  return [k,fmt(n),fmt(s.events.length-n)]
 })),btn('methods','Definitions','','plain'))
}
function guide(){modal('Get your Spotify data',instructions()+btn('import','I have my files','up','btn primary')+(landing&&!data.files.length?btn('demo','Explore the demo','play'):''))}
function methods(){
 modal('How stats work',`<p><b>Playback events</b> include short and zero-duration records. A qualified play is an event with 30 seconds or more recorded. This is an Audexify rule.</p>
 <p><b>Time</b> sums recorded milliseconds across all media, including partial and overlapping events. Rankings use music only. Basic timestamps without an offset use UTC. Grouping uses playback end in your selected timezone. Relative ranges end at the last imported day.</p>
 <p><b>Identity</b> prefers recording URI, then artist and title. A missing URI inherits a unique match. Exact signatures use timestamp, duration, media and identity. A basic record matching one detailed event by UTC minute, duration, media, title and artist is counted once. Ambiguous matches remain. Repeated identical records may be indistinguishable.</p>
 <p><b>Sessions</b> join events with gaps of at most 30 minutes using estimated starts. Streaks use consecutive positive-time days. Unknown flags are excluded from percentages. A dash indicates unavailable data.</p>
 <p><b>Music DNA</b> uses normalized Shannon entropy of artist listening time for diversity, top three share by time, one minus unique tracks divided by events for repetition, and active days divided by the full date span for consistency. Returns count events following a 90-day gap on that track. Spikes require four active months, five qualified plays in the peak and at least twice the average of other active months.</p>
 <p>Thumbnails are generated locally from names. Artist credits follow the exported string. All insights depend on coverage. A gap can reflect missing files.</p>`)
}
const check=(k,label)=>`<label><input id="opt-${k}" type="checkbox" ${config[k]?'checked':''}>${esc(label)}</label>`
function settings(){
 return header('Settings','',false)+grid(panel('Appearance',`<div class="stack">${check('light','Light theme')}${check('adaptive','Adaptive colours on music profiles')}${select('intensity',opts(['Calm','Immersive','Reduced']),config.intensity,'Motion')}${check('compact','Compact sidebar')}<label>Accent ${select('accent',opts(Object.keys(palette)),config.accent,'Accent colour')}</label></div>`)+panel('Listening preferences',`<div class="stack"><label>Timezone ${select('zone',{local:'Device time',UTC:'UTC',...opts(Intl.supportedValuesOf?.('timeZone')||['Asia/Kolkata','Europe/London','America/New_York'])},config.zone,'Timezone')}</label><label>Rank by ${rankSort()}</label>${check('mask','Mask connection countries')}${btn('methods','How stats work','info')}</div>`))+
 panel('Music connection',btn('connect','Connect Spotify','headphones')+'<br>'+btn('welcome','Back to welcome','prev','plain'))+panel('Local workspace',`<div class="stack"><p>By default, reloading clears your session. You can save a snapshot on this browser using IndexedDB. Anyone using this browser profile could access it.</p><p class="small">Saving replaces the previous snapshot. Includes normalized history, platform and country codes, library, memories, favourites, playlist draft, named queues, game scores and preferences. Other listeners are excluded. Later changes need a fresh save.</p><div class="wrap">${btn('save','Save snapshot','data','btn primary')+btn('restore','Restore snapshot','timeline')+btn('backup','Back up history','down')+btn('clear','Clear all data','close')}</div></div>`)+
 panel('Session diagnostics',`<p class="small">Timings and error counts for this tab. Nothing is sent. A dash means a timing is unavailable.</p>${btn('diagnostics','View diagnostics','info')}`)+
 panel('Audexify',`<p class="small">Independent music explorer · Built for local analysis. Use Ctrl or Cmd + K to search. The standalone HTML works offline. Inter is bundled under the SIL Open Font License.</p>`)
}
function storage(mode){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('Audexify-local-v1',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('snapshots')
  request.onerror=()=>reject(request.error)
  request.onblocked=()=>reject(Error('Storage busy'))
  request.onsuccess=()=>{
   const db=request.result
   const tx=db.transaction('snapshots',mode==='get'?'readonly':'readwrite')
   const s=tx.objectStore('snapshots')
   const result=mode==='get'?s.get('current'):mode==='save'?s.put({schema:1,data,config,memories,favorites,draft,savedQueues,rounds,score},'current'):s.clear()
   tx.oncomplete=()=>{db.close();resolve(result.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
function restoreSnapshot(d){
 if(!d)return modal('No saved snapshot',note('Snapshots belong to this browser and site address. Import your Spotify files or an Audexify history backup to get started.')+btn('import','Import data','up','btn primary'))
 if((d.schema??1)!==1||!d.config||!(d.favorites instanceof Set)||
    ![d.data?.events,d.data?.library,d.data?.files,d.data?.playlists,d.memories,d.draft,d.savedQueues??[]].every(Array.isArray)){
  return modal('Snapshot unavailable',note('This copy is incomplete or from another version. Your current workspace is unchanged. Import your original files or a history backup.')+btn('import','Import data','up'))
 }
 reset(d.data)
 config={...config,...d.config,mask:true}
 savedQueues=d.savedQueues||[];favorites=d.favorites;memories=d.memories;draft=d.draft;rounds=d.rounds;score=d.score
 go(data.events.length?'home':'data')
 toast('Snapshot restored')
}
function showDiagnostics(){
 const d=diagnostics.read(),time=v=>v==null?'—':v+' ms'
 modal('Session diagnostics',note('Only this tab sees these numbers. Reloading or clearing data resets them.')+
  table(['Timing','Duration'],[['Largest contentful paint',time(d.paint)],['Open workspace',time(d.opening)]])+
  table(['Error type','Count'],[['Script',d.script],['Async task',d.promise],['Load',d.load],['Action',d.action],['Importer',d.worker]])+
  btn('close','Done'))
}
function reset(d){clearCovers(true);homeSearch.last=null;resetDesign();resetDesk();savedQueues=[];slide=0;selectedTint='';resetStudio();clearSearch();labRows=[];labAgg=[];labFilters={};
 data=d;cache={};range='all';from=to=term=libSearch=focusArt=subtitle='';friends=[];memories=[];favorites=new Set();draft=[];quiz=askResult=snapshotReport=null
 score=rounds=playlistA=0;playlistB=1;race=[];covers.clear();heardTestCached=null;config.mask=true
}
function choose(mode='replace'){
 importMode=mode;$('#files').value='';$('#files').click()
}
function ingest(files,mode){
 if(!files.length||worker)return
 modal('Reading on this device','<div class="loading"></div><p id="progress" role="status" class="shine">Preparing files…</p>'+btn('close','Cancel'))
 const fail=message=>{
  closeModal();modal('Could not import',`<p class="warn fail">${esc(message)}</p><p>Current workspace unchanged. Try extracted JSON files.</p>${btn('retry','Try again','up','btn primary',mode)}`)
 }
 try{
  const url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}))
  try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  const active=worker
  worker.onerror=()=>{if(worker===active){diagnostics.record('worker');fail('Background processing unavailable. Try a current browser.')}}
  worker.onmessage=({data:msg})=>{
   if(worker!==active)return
   if(msg.error)return fail(msg.error)
   if(msg.n){$('#progress').textContent='Reading file '+msg.n+' of '+msg.total;return}
   let d=msg.d
   if(!d.events.length&&(mode==='friend'||mode==='snapshot'||d.files.every(f=>f.kind==='Playback history'||f.kind==='Other account data')))return fail('No supported records found.')
   closeModal()
   if(mode==='friend'){friends.push(d);go('friends')}
   else if(mode==='snapshot'){
    let old=new Set(d.events.map(fingerprint)),now=new Set(data.events.map(fingerprint))
    let added=data.events.filter(e=>!old.has(fingerprint(e)))
    snapshotReport=fmt(added.length)+' new signatures · '+dur(sum(added))+' added · '+fmt([...old].filter(v=>!now.has(v)).length)+' only in older file.'
    go('privacy')
   }else{
    if(mode==='merge'&&!data.demo){data=d;cache={};range='all';focusArt='';snapshotReport=null}
    else reset(d)
    if(msg.stats&&order===msg.order)cache={key:[range,from,to,order].join('/'),s:msg.stats}
    go(d.events.length?'home':'data');confetti()
   }
   toast(fmt(d.events.length)+' events · '+d.warnings.length+' warnings')
   if(d.warnings.length||d.bad||d.ambiguous)modal('Review this import',`<p>${d.bad} invalid events · ${d.ambiguous} ambiguous overlaps</p>${d.warnings.slice(0,10).map(s=>note(esc(s))).join('')}${btn('close','Continue')}`)
  }
  worker.postMessage({files,zone:config.zone,order,overview:mode!=='friend'&&mode!=='snapshot',base:mode==='merge'&&!data.demo?data:null})
 }catch{fail('This browser could not start the local importer.')}
}
