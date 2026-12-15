const clean=x=>String(x??'').normalize('NFC').trim().toLowerCase().replace(/\s+/g,' ')
const titleKey=e=>JSON.stringify([clean(e.artist),clean(e.track)])
const uid=e=>e.id||titleKey(e)
const blank=()=>({events:[],files:[],library:[],playlists:[],albums:[],artists:[],warnings:[],fields:[],bad:0,exact:0,overlaps:0,ambiguous:0})
const fingerprint=e=>JSON.stringify([e.ts,e.ms,uid(e),e.type])
const overlapKey=e=>JSON.stringify([e.ts.slice(0,16),e.ms,titleKey(e),e.type])
function reconcile(d){
 const unique=new Map(),minutes=new Map(),ids=new Map()
 const mixed=d.events.some(e=>e.basic)&&d.events.some(e=>!e.basic)
 for(const e of d.events){
  let f=fingerprint(e)
  if(unique.has(f)){d.exact++;if(!unique.get(f).basic||e.basic)continue}
  unique.set(f,e)
 }
 for(const e of unique.values()){
  if(mixed&&!e.basic){
   const m=overlapKey(e);minutes.set(m,(minutes.get(m)||0)+1)
  }
  if(e.id){const k=titleKey(e);ids.set(k,ids.has(k)&&ids.get(k)!==e.id?null:e.id)}
 }
 d.events=[];d.ambiguous=0
 for(const e of unique.values()){
  if(mixed&&e.basic){
   const candidates=minutes.get(overlapKey(e))
   if(candidates===1){d.overlaps++;continue}
   if(candidates>1)d.ambiguous++
  }
  const title=e.id?'':titleKey(e)
  e.key=e.id||ids.get(title)||title
  e.t=Date.parse(e.ts)
  d.events.push(e)
 }
 d.events.sort((a,b)=>a.t-b.t)
 d.library=Array.from(new Map(d.library.map(e=>[uid(e),e])).values())
 d.playlists=Array.from(new Map(d.playlists.map(p=>[JSON.stringify([p.name,p.tracks.map(uid)]),p])).values())
 return d
}
function inspect(x,kind,d){
 const fields=new Map()
 let budget=6000
 function walk(v,depth){
  if(depth>6||!v||typeof v!=='object'||budget--<0)return
  if(Array.isArray(v)){for(const item of v.slice(0,500))walk(item,depth+1);return}
  for(const [k,val] of Object.entries(v)){
   if(budget--<0)break
   if(/^[a-zA-Z_][a-zA-Z0-9_ .-]{0,54}$/.test(k)){
    fields.set(k,(fields.get(k)||0)+1)
   }
   walk(val,depth+1)
  }
 }
 walk(x,0)
 for(const [field,count] of fields)d.fields.push({kind,field,count,sensitive:/account|name|private|address|location|device|country|user|payment|phone|email|search|query|latitude|longitude|(^|_)ip|identifier|token|password|network|bluetooth/i.test(field)})
}
function parseEntry(name,x,d,users){
 const list=Array.isArray(x)?x:x?.events??x?.streamingHistory
 name=name.split('/').pop()||name
 let kind=category(name),count=0
 if(!x||typeof x!=='object')throw Error('Expected an object or array')
 if(Array.isArray(list)&&(/streaming[_ ]?history/i.test(name)||list.some(e=>e&&(e.ms_played!=null||e.msPlayed!=null||e.ms!=null)&&(e.ts||e.endTime||e.timestamp||e.time)))){
  kind='Playback history'
  for(const raw of list){
   if(typeof raw?.username==='string'&&raw.username)users.add(raw.username)
   const e=normalEvent(raw)
   if(!e){d.bad++;continue}
   if(/streaming[_ ]?history[_ ]?video/i.test(name))e.type='video'
   e.source=d.files.length+1;d.events.push(e);count++
  }
  if(!count)d.warnings.push('History file with no valid events.')
 }else if(/playlist/i.test(name)||Array.isArray(x.playlists)){
  kind='Playlists'
  for(const p of x.playlists||list||[x]){
   const items=p?.items??p?.tracks
   if(!Array.isArray(items))continue
   d.playlists.push({name:String(p.name||'Untitled'),tracks:items.map(normTrack).filter(Boolean)});count++
  }
 }else if(/yourlibrary|saved|liked/i.test(name)||Array.isArray(x.tracks)){
  kind='Saved library'
  for(const v of x.tracks||list||[]){let t=normTrack(v);if(t){d.library.push(t);count++}}
  for(const k of ['albums','artists'])for(const el of x[k]||[]){
   const label=el?.name||el?.album||el?.artist||el
   if(typeof label==='string')d[k].push(label)
  }
 }else{
  count=Array.isArray(x)?x.length:Object.keys(x).length
  if(kind==='Other account data')d.warnings.push('Unrecognised JSON. Only a field inventory was made.')
 }
 inspect(x,kind,d)
 d.files.push({kind,count})
}
async function readFiles(files,base=null,progress=()=>{}){
 const d=base||blank(),before=d.files.length
 const users=new Set()
 let budget=350e6,idx=0
 if(files.length>5000)throw Error('Choose at most 5000 files at once.')
 for(const f of files){
  progress(++idx,files.length)
  try{
   if(f.size>350e6)throw Error('File exceeds 350 MB')
   let entries
   if(/\.zip$/i.test(f.name))entries=await unzip(await f.arrayBuffer(),budget)
   else if(/\.json$/i.test(f.name)&&f.size<=Math.min(160e6,budget))entries=[{name:f.name,text:await f.text(),raw:f.size}]
   else throw Error('Choose ZIP or JSON within the size limit')
   if(d.files.length+entries.length>5000)throw Error('Too many JSON files for one workspace')
   for(const entry of entries){
    budget-=entry.raw
    let json
    try{json=JSON.parse(entry.text.replace(/^\uFEFF/,''))}
    catch{d.warnings.push('Invalid JSON skipped.');continue}
    finally{entry.text=null}
    // Do not keep partial records from a malformed entry beside otherwise valid files.
    const part=blank(),listeners=new Set()
    try{parseEntry(entry.name,json,part,listeners)}catch{d.warnings.push('Unsupported JSON structure.');continue}
    for(const key of ['events','library','playlists','albums','artists','fields','files','warnings']){
     for(const row of part[key]){
      if(key==='events')row.source=d.files.length+1
      d[key].push(row)
     }
    }
    d.bad+=part.bad
    for(const listener of listeners)users.add(listener)
   }
  }catch(err){d.warnings.push('File '+idx+' failed. '+(err instanceof RangeError?'Damaged archive':err.message))}
 }
 if(users.size>1)throw Error('Multiple usernames detected. Use Compare for different listeners.')
 if(d.files.length===before)throw Error(d.warnings.at(-1)||'No readable JSON found. Extract your archive and select the JSON files.')
 return reconcile(d)
}
const DAY=86400000
const iso=t=>new Date(t).toISOString().slice(0,10)
function indexDates(d,zone){
 const fmt=zone==='local'?null:new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23',minute:'2-digit'})
 for(const e of d.events){
  let time
  if(fmt)time=fmt.format(e.t)
  else{const dt=new Date(e.t);time=new Date(e.t-dt.getTimezoneOffset()*60000).toISOString()}
  e.day=time.slice(0,10);e.clock=time.slice(11,16);e.hour=Number(e.clock.slice(0,2))
  e.weekday=(new Date(e.day).getUTCDay()+6)%7
 }
 return d
}
const music=a=>a.filter(e=>e.type==='music')
const sum=a=>a.reduce((t,e)=>t+e.ms,0)
const qual=e=>e.ms>=30000
const keyOf=(e,k)=>k==='track'?e.key||uid(e):k==='album'?(e.album?JSON.stringify([clean(e.album),clean(e.artist)]):''):k==='artist'?clean(e.artist):e[k]
const group=(a,fn)=>{
 const m=new Map()
 for(const e of a){let k=fn(e);if(!m.has(k))m.set(k,[]);m.get(k).push(e)}
 return m
}
function rank(a,k='track',order='ms'){
 const m=new Map()
 for(const e of a){
  const id=keyOf(e,k)
  if(!id||k==='artist'&&e.artist==='Unknown artist')continue
  let v=m.get(id)
  if(!v){v={id,k,name:e[k],artist:k==='artist'?'':e.artist,album:e.album,ms:0,plays:0,events:0,first:e.t,firstDay:e.day};m.set(id,v)}
  v.ms+=e.ms;v.plays+=+qual(e);v.events++;v.last=e.t;v.lastDay=e.day
 }
 return [...m.values()].sort((a,b)=>(order==='first'?a.first-b.first:b[order]-a[order])||b.ms-a.ms||a.name.localeCompare(b.name))
}
function sessions(a){
 const out=[]
 for(const e of a){
  if(!e.ms)continue
  const start=e.t-e.ms
  let v=out.at(-1)
  if(!v||start-v.end>1800000){v={start,end:e.t,ms:0,count:0,day:e.day,clock:e.clock};out.push(v)}
  v.end=e.t;v.ms+=e.ms;v.count++;v.clock=e.clock
 }
 return out
}
function totals(a,order='ms'){
 const m=music(a),days=new Map()
 let streak=0,run=0,prev,maxDay=['',0],ms=0,plays=0
 for(const e of a)if(e.ms){
  ms+=e.ms;plays+=+qual(e)
  if(e.day!==prev){run=Date.parse(e.day)-Date.parse(prev)===DAY?run+1:1;streak=Math.max(run,streak);prev=e.day}
  const val=(days.get(e.day)||0)+e.ms;days.set(e.day,val)
  if(val>maxDay[1])maxDay=[e.day,val]
 }
 const track=rank(m,'track',order),artist=rank(m,'artist',order),album=rank(m,'album',order)
 return {a,m,ms,plays,days,streak,maxDay,track,artist,album,first:a[0]?.day,last:a.at(-1)?.day}
}
const knownRate=(a,k)=>{let n=0,b=0;for(const e of a)if(typeof e[k]==='boolean'){n++;if(e[k])b++}return {n,b,rate:n?100*b/n:null}}
const shift=(day,n)=>iso(Date.parse(day)+n*DAY)
function period(e,step){
 return step==='week'?shift(e.day,-e.weekday):e.day.slice(0,step==='year'?4:step==='month'?7:10)
}
function query(q,base){
 let l=clean(q).replace(/[?!.]+$/,''),a=base
 const title=l.match(/(?:listen(?:ed)? to|play(?:ed)?|plays of)\s+(.+)$/)
 const specific=title&&/how many times|plays of|play count/.test(l)
 if(specific){
  let term=title[1].replace(/^["“]|["”]$/g,'')
  let hits=music(a).filter(e=>clean(e.track)===term)
  if(!hits.length){
   const match=term.match(/^(.+) in (\d{4})$/)
   if(match){term=match[1];a=a.filter(e=>e.day.startsWith(match[2]))}
   hits=music(a).filter(e=>clean(e.track)===term||clean(e.track+' by '+e.artist)===term)
  }
  if(!hits.length)return {label:'No exact track match in this selection',a:[]}
  if(new Set(hits.map(e=>e.key)).size>1)return {label:'Multiple tracks match. Choose an artist or recording below.',a:hits}
  const n=hits.filter(qual).length
  return {label:n+' qualified play'+(n===1?'':'s')+' of '+hits[0].track,a:hits}
 }
 const forgotten=l.match(/(?:over|more than) (\d+) times.*(?:haven.t|not|didn.t).*?(this year|\d{4})/)
 if(forgotten){
  const year=forgotten[2]==='this year'?String(new Date().getFullYear()):forgotten[2]
  if(!a.some(e=>e.day.startsWith(year)))return {label:'No coverage for '+year,a:[]}
  const played=new Set(music(a).filter(e=>e.day.startsWith(year)).map(e=>e.key))
  const ids=new Set(rank(music(a)).filter(v=>v.plays>Number(forgotten[1])&&!played.has(v.id)).map(v=>v.id))
  return {label:ids.size+' songs above '+forgotten[1]+' plays with no events in '+year,a:music(a).filter(e=>ids.has(e.key))}
 }
 if(l.includes('compare')||l.includes('before and after'))return {label:'Use Compare periods in Analytics to choose two date ranges.',a:[]}
 const date=l.match(/\b(\d{4}-\d{2}-\d{2}|(?:19|20)\d\d)\b/)
 if(/\b(?:19|20)\d\d-\d{2}-\d{2}/.test(l)&&(!Number.isFinite(Date.parse(date[1]))||iso(Date.parse(date[1]))!==date[1]))return {label:'Invalid calendar date',a:[]}
 const longDate=l.match(/\b(\d{1,2} [a-z]+ \d{4})\b/)
 if(longDate){const t=Date.parse(longDate[1]+' UTC');if(!Number.isFinite(t)||new Date(t).getUTCDate()!==parseInt(longDate[1]))return {label:'Invalid calendar date',a:[]};const day=iso(t);a=a.filter(e=>e.day===day)}
 else if(date)a=a.filter(e=>e.day.startsWith(date[1]))
 if(/after midnight|late night/.test(l))a=a.filter(e=>e.hour<6)
 if(!a.length)return {label:'No events in this selection',a}
 if(/top |most (listened|played)/.test(l)){
  const k=l.includes('artist')?'artist':l.includes('album')?'album':'track'
  const v=rank(music(a),k,l.includes('played')?'plays':'ms')[0]
  return {label:v?v.name+' · '+(l.includes('played')?'by qualified plays':'by listening time'):'No ranked music',a:v?music(a).filter(e=>keyOf(e,k)===v.id):[]}
 }
 if(/first|last song/.test(l)){const e=music(a).at(l.includes('first')?0:-1);return {label:e?e.track+' · '+e.artist:'No music',a:e?[e]:[]}}
 if(l.includes('streak'))return {label:totals(a).streak+' consecutive active days',a}
 if(l.includes('skip')){const r=knownRate(a,'skipped');return {label:r.n?Math.round(r.rate)+'% skipped · '+r.n+' known flags':'Skip data unavailable',a:a.filter(e=>e.skipped)}}
 if(/stopped|stop listening|forgotten/.test(l)){
  const ids=new Set(rank(music(a),'artist').filter(r=>r.last<a.at(-1).t-180*DAY&&r.plays>=3).map(r=>r.id))
  return {label:ids.size+' artists · 3+ plays and absent for 180 days',a:music(a).filter(e=>ids.has(clean(e.artist)))}
 }
 if(date||/minute|hour|listening time|after midnight/.test(l))return {label:l.includes('minute')?Math.round(sum(a)/60000)+' minutes':(sum(a)/3600000).toFixed(2)+' hours',a}
 return {label:'Try an example or use the timeline filters for a custom search.',a:[]}
}
