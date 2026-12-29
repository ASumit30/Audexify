'use strict';
const workerSource="async function unzip(buf,budget=350e6){const v=new DataView(buf),b=new Uint8Array(buf);\nlet e=-1;\nfor(let i=b.length-22;\ni>=Math.max(0,b.length-65557);\ni--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===b.length){e=i;\nbreak}if(e<0)throw Error('ZIP end record not found');\nlet count=v.getUint16(e+10,true),p=v.getUint32(e+16,true),out=[],total=0;\nconst directory=p\nif(p+v.getUint32(e+12,true)!==e||count!==v.getUint16(e+8,true))throw Error(\"Invalid ZIP directory bounds\");\nif(count===65535||v.getUint32(e+4,true)!==0||count>5000)throw Error('Split, ZIP64 or too many entries');\nfor(let i=0;\ni<count;\ni++){if(p+46>e||v.getUint32(p,true)!==0x02014b50)throw Error('Invalid ZIP directory');\nlet expected=v.getUint32(p+16,true),flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),raw=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),ex=v.getUint16(p+30,true),co=v.getUint16(p+32,true),loc=v.getUint32(p+42,true),name=new TextDecoder().decode(b.subarray(p+46,p+46+nl));\np+=46+nl+ex+co;\nif(p>e)throw Error('Truncated ZIP directory');\nif(!/\\.json$/i.test(name)||name.includes('__MACOSX'))continue;\nif(flags&1)throw Error('Encrypted ZIP is unsupported');\nif(size===4294967295||loc===4294967295)throw Error(\"ZIP64 unsupported\");\nif(raw>160e6||total+raw>budget)throw Error('Archive exceeds local processing size limit');\nif(loc+30>directory||v.getUint32(loc,true)!==0x04034b50)throw Error('Invalid ZIP entry');\nlet pos=loc+30+v.getUint16(loc+26,true)+v.getUint16(loc+28,true);\nif(v.getUint16(loc+8,true)!==method||v.getUint16(loc+6,true)&1)throw Error('Inconsistent ZIP entry');\nif(pos+size>directory)throw Error('Truncated ZIP entry');\nif(method===0&&size!==raw)throw Error('ZIP size mismatch')\nlet bytes=b.subarray(pos,pos+size);\nif(method===8){if(typeof DecompressionStream==='undefined')throw Error('ZIP decompression unsupported, extract the JSON files first');\nbytes=await inflate(bytes,raw)}else if(method!==0)throw Error('Unsupported ZIP compression');\nif(bytes.length!==raw)throw Error('ZIP size mismatch');\nif(crc(bytes)!==expected)throw Error('Damaged entry');\ntotal+=raw;\nout.push({name,raw,text:new TextDecoder().decode(bytes)})}\nif(p!==e)throw Error('Invalid ZIP entry count')\nreturn out}\nconst crcTable=Uint32Array.from({length:256},(_,n)=>{\n for(let i=0;i<8;i++) n=(n&1)?(0xedb88320^(n>>>1)):n>>>1\n return n\n})\nfunction crc(bytes){\n let n=-1\n for(const b of bytes)n=(n>>>8)^crcTable[(n^b)&255]\n return (n^-1)>>>0\n}\nasync function inflate(bytes,length){\n const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()\n const result=new Uint8Array(length)\n let offset=0\n for(;;){\n  const {done,value}=await reader.read()\n  if(done)break\n  if(offset+value.length>length){await reader.cancel();throw Error('Invalid size')}\n  result.set(value,offset);offset+=value.length\n }\n if(offset!==length)throw Error('Incomplete compressed data')\n return result\n}\n\n;\nfunction normTrack(x){if(!x||typeof x!=='object')return null;\nlet q=x.track&&typeof x.track==='object'?x.track:x;\nlet track=q.trackName||q.name||q.master_metadata_track_name||q.track,artist=q.artistName||q.artist||q.master_metadata_album_artist_name||(Array.isArray(q.artists)?q.artists.map(a=>a.name).join(', '):''),album=q.albumName||q.album?.name||q.album||q.master_metadata_album_album_name||'',id=q.trackUri||q.uri||q.trackURI||q.spotify_track_uri||q.id||'';\nif(typeof track!=='string'||!track)return null;\nlet stamp=q.added_at||q.addedAt||x.addedDate||q.addedDate;\nreturn {saved:typeof stamp==='string'&&/^\\d{4}-\\d{2}-\\d{2}/.test(stamp)&&Number.isFinite(Date.parse(stamp))?stamp.slice(0,10):null,track,artist:String(artist||'Unknown artist'),album:typeof album==='string'?album:'',id:typeof id==='string'?id:''}}\nfunction normalEvent(x){if(!x||typeof x!=='object')return null;\nlet t=x.ts||x.endTime||x.timestamp||x.time;\nlet raw=x.ms_played??x.msPlayed??x.ms;\nif(!t||raw==null||typeof raw===\"boolean\"||typeof raw===\"object\"||!String(raw).trim()||!Number.isSafeInteger(Number(raw))||!Number.isFinite(Number(raw))||Number(raw)<0)return null;\nif(typeof t==='string'&&/^\\d{4}-\\d\\d-\\d\\d \\d\\d:\\d\\d(:\\d\\d)?$/.test(t))t=t.replace(' ','T')+'Z';\nif(typeof t==='string'&&/^\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d(:\\d\\d(\\.\\d+)?)?$/.test(t))t+='Z';\nif(typeof t!=='number'&&(typeof t!=='string'||!/^\\d{4}-\\d{2}-\\d{2}/.test(t)))return null;\nlet dt=new Date(t);\nif(!Number.isFinite(+dt))return null;\nlet type=x.episode_name||x.episodeName?'podcast':x.audiobook_title||x.audiobook_chapter_title?'audiobook':x.video_title||x.videoTitle?'video':x.type&&['music','podcast','audiobook','video'].includes(x.type)?x.type:'music';\nlet track=x.master_metadata_track_name||x.trackName||x.track||x.episode_name||x.episodeName||x.audiobook_chapter_title||x.audiobook_title||x.video_title||x.videoTitle,artist=x.master_metadata_album_artist_name||x.artistName||x.artist||x.episode_show_name||x.podcastName||x.audiobook_title||x.showName||'Unknown artist';\nif(typeof track!=='string'||!track)return null;\nlet platform=x.platform||'Unknown',platformStr=String(platform);\nconst families=[['Android',/android/i],['iOS',/iOS|iPhone|iPad/i],['Windows',/windows/i],['macOS',/mac os|os x|macos/i],['Linux',/linux/i],['Web player',/web|browser/i],['TV',/television|smart.?tv/i],['Console',/xbox|playstation/i]];\nplatformStr=families.find(pair=>pair[1].test(platformStr))?.[0]||(platformStr==='Unknown'?'Unknown':'Other');\nif(dt.getUTCFullYear()<1900||dt.getUTCFullYear()>2200||Number(raw)>864000000)return null;\n\nif(typeof t==='string' && /^\\d{4}-\\d{2}-\\d{2}/.test(t)&&new Date(t.slice(0,10)+'T00:00:00Z').toISOString().slice(0,10)!==t.slice(0,10))return null;\n\nreturn {basic:!!x.endTime&&!x.ts,ts:dt.toISOString(),ms:Number(raw),track,artist:String(artist),album:String(x.master_metadata_album_album_name||x.albumName||x.album||''),id:String(x.spotify_track_uri||x.spotify_episode_uri||x.audiobook_chapter_uri||x.uri||x.id||''),type,platform:platformStr,country:/^[A-Za-z]{2}$/.test(x.conn_country||x.country||'')?String(x.conn_country||x.country).toUpperCase():'Unknown',shuffle:typeof x.shuffle==='boolean'?x.shuffle:null,skipped:typeof x.skipped==='boolean'?x.skipped:null,offline:typeof x.offline==='boolean'?x.offline:null,private:typeof (x.incognito_mode??x.private)==='boolean'?(x.incognito_mode??x.private):null,start:String(x.reason_start||x.start||''),end:String(x.reason_end||x.end||''),duration:Number.isFinite(Number(x.duration))&&Number(x.duration)>0?Number(x.duration):null}}\nfunction category(name){let n=name.toLowerCase();\nif(/technical|logs?[_ .]|event/.test(n.split('/').pop())||n.includes('technicallog'))return 'Technical logs';\nif(/search/.test(n))return 'Search history';\nif(/payment|invoice/.test(n))return 'Payment metadata';\nif(/inference|ads|advert/.test(n))return 'Advertising / inferences';\nif(/voice/.test(n))return 'Voice interactions';\nif(/location|ipaddress/.test(n))return 'Location / network';\nif(/user|account|profile|identity/.test(n))return 'Account information';\nif(/follow/.test(n))return 'Following';\nif(/wrapped|taste/.test(n))return 'Taste / recap information';\nreturn 'Other account data'}\n\n;\nconst clean=x=>String(x??'').normalize('NFC').trim().toLowerCase().replace(/\\s+/g,' ')\nconst titleKey=e=>JSON.stringify([clean(e.artist),clean(e.track)])\nconst uid=e=>e.id||titleKey(e)\nconst blank=()=>({events:[],files:[],library:[],playlists:[],albums:[],artists:[],warnings:[],fields:[],bad:0,exact:0,overlaps:0,ambiguous:0})\nconst fingerprint=e=>JSON.stringify([e.ts,e.ms,uid(e),e.type])\nconst overlapKey=e=>JSON.stringify([e.ts.slice(0,16),e.ms,titleKey(e),e.type])\nfunction reconcile(d){\n const unique=new Map(),minutes=new Map(),ids=new Map()\n const mixed=d.events.some(e=>e.basic)&&d.events.some(e=>!e.basic)\n for(const e of d.events){\n  let f=fingerprint(e)\n  if(unique.has(f)){d.exact++;if(!unique.get(f).basic||e.basic)continue}\n  unique.set(f,e)\n }\n for(const e of unique.values()){\n  if(mixed&&!e.basic){\n   const m=overlapKey(e);minutes.set(m,(minutes.get(m)||0)+1)\n  }\n  if(e.id){const k=titleKey(e);ids.set(k,ids.has(k)&&ids.get(k)!==e.id?null:e.id)}\n }\n d.events=[];d.ambiguous=0\n for(const e of unique.values()){\n  if(mixed&&e.basic){\n   const candidates=minutes.get(overlapKey(e))\n   if(candidates===1){d.overlaps++;continue}\n   if(candidates>1)d.ambiguous++\n  }\n  const title=e.id?'':titleKey(e)\n  e.key=e.id||ids.get(title)||title\n  e.t=Date.parse(e.ts)\n  d.events.push(e)\n }\n d.events.sort((a,b)=>a.t-b.t)\n d.library=Array.from(new Map(d.library.map(e=>[uid(e),e])).values())\n d.playlists=Array.from(new Map(d.playlists.map(p=>[JSON.stringify([p.name,p.tracks.map(uid)]),p])).values())\n return d\n}\nfunction inspect(x,kind,d){\n const fields=new Map()\n let budget=6000\n function walk(v,depth){\n  if(depth>6||!v||typeof v!=='object'||budget--<0)return\n  if(Array.isArray(v)){for(const item of v.slice(0,500))walk(item,depth+1);return}\n  for(const [k,val] of Object.entries(v)){\n   if(budget--<0)break\n   if(/^[a-zA-Z_][a-zA-Z0-9_ .-]{0,54}$/.test(k)){\n    fields.set(k,(fields.get(k)||0)+1)\n   }\n   walk(val,depth+1)\n  }\n }\n walk(x,0)\n for(const [field,count] of fields)d.fields.push({kind,field,count,sensitive:/account|name|private|address|location|device|country|user|payment|phone|email|search|query|latitude|longitude|(^|_)ip|identifier|token|password|network|bluetooth/i.test(field)})\n}\nfunction parseEntry(name,x,d,users){\n const list=Array.isArray(x)?x:x?.events??x?.streamingHistory\n name=name.split('/').pop()||name\n let kind=category(name),count=0\n if(!x||typeof x!=='object')throw Error('Expected an object or array')\n if(Array.isArray(list)&&(/streaming[_ ]?history/i.test(name)||list.some(e=>e&&(e.ms_played!=null||e.msPlayed!=null||e.ms!=null)&&(e.ts||e.endTime||e.timestamp||e.time)))){\n  kind='Playback history'\n  for(const raw of list){\n   if(typeof raw?.username==='string'&&raw.username)users.add(raw.username)\n   const e=normalEvent(raw)\n   if(!e){d.bad++;continue}\n   if(/streaming[_ ]?history[_ ]?video/i.test(name))e.type='video'\n   e.source=d.files.length+1;d.events.push(e);count++\n  }\n  if(!count)d.warnings.push('History file with no valid events.')\n }else if(/playlist/i.test(name)||Array.isArray(x.playlists)){\n  kind='Playlists'\n  for(const p of x.playlists||list||[x]){\n   const items=p?.items??p?.tracks\n   if(!Array.isArray(items))continue\n   d.playlists.push({name:String(p.name||'Untitled'),tracks:items.map(normTrack).filter(Boolean)});count++\n  }\n }else if(/yourlibrary|saved|liked/i.test(name)||Array.isArray(x.tracks)){\n  kind='Saved library'\n  for(const v of x.tracks||list||[]){let t=normTrack(v);if(t){d.library.push(t);count++}}\n  for(const k of ['albums','artists'])for(const el of x[k]||[]){\n   const label=el?.name||el?.album||el?.artist||el\n   if(typeof label==='string')d[k].push(label)\n  }\n }else{\n  count=Array.isArray(x)?x.length:Object.keys(x).length\n  if(kind==='Other account data')d.warnings.push('Unrecognised JSON. Only a field inventory was made.')\n }\n inspect(x,kind,d)\n d.files.push({kind,count})\n}\nasync function readFiles(files,base=null,progress=()=>{}){\n const d=base||blank(),before=d.files.length\n const users=new Set()\n let budget=350e6,idx=0\n if(files.length>5000)throw Error('Choose at most 5000 files at once.')\n for(const f of files){\n  progress(++idx,files.length)\n  try{\n   if(f.size>350e6)throw Error('File exceeds 350 MB')\n   let entries\n   if(/\\.zip$/i.test(f.name))entries=await unzip(await f.arrayBuffer(),budget)\n   else if(/\\.json$/i.test(f.name)&&f.size<=Math.min(160e6,budget))entries=[{name:f.name,text:await f.text(),raw:f.size}]\n   else throw Error('Choose ZIP or JSON within the size limit')\n   if(d.files.length+entries.length>5000)throw Error('Too many JSON files for one workspace')\n   for(const entry of entries){\n    budget-=entry.raw\n    let json\n    try{json=JSON.parse(entry.text.replace(/^\\uFEFF/,''))}\n    catch{d.warnings.push('Invalid JSON skipped.');continue}\n    finally{entry.text=null}\n    // Do not keep partial records from a malformed entry beside otherwise valid files.\n    const part=blank(),listeners=new Set()\n    try{parseEntry(entry.name,json,part,listeners)}catch{d.warnings.push('Unsupported JSON structure.');continue}\n    for(const key of ['events','library','playlists','albums','artists','fields','files','warnings']){\n     for(const row of part[key]){\n      if(key==='events')row.source=d.files.length+1\n      d[key].push(row)\n     }\n    }\n    d.bad+=part.bad\n    for(const listener of listeners)users.add(listener)\n   }\n  }catch(err){d.warnings.push('File '+idx+' failed. '+(err instanceof RangeError?'Damaged archive':err.message))}\n }\n if(users.size>1)throw Error('Multiple usernames detected. Use Compare for different listeners.')\n if(d.files.length===before)throw Error(d.warnings.at(-1)||'No readable JSON found. Extract your archive and select the JSON files.')\n return reconcile(d)\n}\nconst DAY=86400000\nconst iso=t=>new Date(t).toISOString().slice(0,10)\nfunction indexDates(d,zone){\n const fmt=zone==='local'?null:new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23',minute:'2-digit'})\n for(const e of d.events){\n  let time\n  if(fmt)time=fmt.format(e.t)\n  else{const dt=new Date(e.t);time=new Date(e.t-dt.getTimezoneOffset()*60000).toISOString()}\n  e.day=time.slice(0,10);e.clock=time.slice(11,16);e.hour=Number(e.clock.slice(0,2))\n  e.weekday=(new Date(e.day).getUTCDay()+6)%7\n }\n return d\n}\nconst music=a=>a.filter(e=>e.type==='music')\nconst sum=a=>a.reduce((t,e)=>t+e.ms,0)\nconst qual=e=>e.ms>=30000\nconst keyOf=(e,k)=>k==='track'?e.key||uid(e):k==='album'?(e.album?JSON.stringify([clean(e.album),clean(e.artist)]):''):k==='artist'?clean(e.artist):e[k]\nconst group=(a,fn)=>{\n const m=new Map()\n for(const e of a){let k=fn(e);if(!m.has(k))m.set(k,[]);m.get(k).push(e)}\n return m\n}\nfunction rank(a,k='track',order='ms'){\n const m=new Map()\n for(const e of a){\n  const id=keyOf(e,k)\n  if(!id||k==='artist'&&e.artist==='Unknown artist')continue\n  let v=m.get(id)\n  if(!v){v={id,k,name:e[k],artist:k==='artist'?'':e.artist,album:e.album,ms:0,plays:0,events:0,first:e.t,firstDay:e.day};m.set(id,v)}\n  v.ms+=e.ms;v.plays+=+qual(e);v.events++;v.last=e.t;v.lastDay=e.day\n }\n return [...m.values()].sort((a,b)=>(order==='first'?a.first-b.first:b[order]-a[order])||b.ms-a.ms||a.name.localeCompare(b.name))\n}\nfunction sessions(a){\n const out=[]\n for(const e of a){\n  if(!e.ms)continue\n  const start=e.t-e.ms\n  let v=out.at(-1)\n  if(!v||start-v.end>1800000){v={start,end:e.t,ms:0,count:0,day:e.day,clock:e.clock};out.push(v)}\n  v.end=e.t;v.ms+=e.ms;v.count++;v.clock=e.clock\n }\n return out\n}\nfunction totals(a,order='ms'){\n const m=music(a),days=new Map()\n let streak=0,run=0,prev,maxDay=['',0],ms=0,plays=0\n for(const e of a)if(e.ms){\n  ms+=e.ms;plays+=+qual(e)\n  if(e.day!==prev){run=Date.parse(e.day)-Date.parse(prev)===DAY?run+1:1;streak=Math.max(run,streak);prev=e.day}\n  const val=(days.get(e.day)||0)+e.ms;days.set(e.day,val)\n  if(val>maxDay[1])maxDay=[e.day,val]\n }\n const track=rank(m,'track',order),artist=rank(m,'artist',order),album=rank(m,'album',order)\n return {a,m,ms,plays,days,streak,maxDay,track,artist,album,first:a[0]?.day,last:a.at(-1)?.day}\n}\nconst knownRate=(a,k)=>{let n=0,b=0;for(const e of a)if(typeof e[k]==='boolean'){n++;if(e[k])b++}return {n,b,rate:n?100*b/n:null}}\nconst shift=(day,n)=>iso(Date.parse(day)+n*DAY)\nfunction period(e,step){\n return step==='week'?shift(e.day,-e.weekday):e.day.slice(0,step==='year'?4:step==='month'?7:10)\n}\nfunction query(q,base){\n let l=clean(q).replace(/[?!.]+$/,''),a=base\n const title=l.match(/(?:listen(?:ed)? to|play(?:ed)?|plays of)\\s+(.+)$/)\n const specific=title&&/how many times|plays of|play count/.test(l)\n if(specific){\n  let term=title[1].replace(/^[\"“]|[\"”]$/g,'')\n  let hits=music(a).filter(e=>clean(e.track)===term)\n  if(!hits.length){\n   const match=term.match(/^(.+) in (\\d{4})$/)\n   if(match){term=match[1];a=a.filter(e=>e.day.startsWith(match[2]))}\n   hits=music(a).filter(e=>clean(e.track)===term||clean(e.track+' by '+e.artist)===term)\n  }\n  if(!hits.length)return {label:'No exact track match in this selection',a:[]}\n  if(new Set(hits.map(e=>e.key)).size>1)return {label:'Multiple tracks match. Choose an artist or recording below.',a:hits}\n  const n=hits.filter(qual).length\n  return {label:n+' qualified play'+(n===1?'':'s')+' of '+hits[0].track,a:hits}\n }\n const forgotten=l.match(/(?:over|more than) (\\d+) times.*(?:haven.t|not|didn.t).*?(this year|\\d{4})/)\n if(forgotten){\n  const year=forgotten[2]==='this year'?String(new Date().getFullYear()):forgotten[2]\n  if(!a.some(e=>e.day.startsWith(year)))return {label:'No coverage for '+year,a:[]}\n  const played=new Set(music(a).filter(e=>e.day.startsWith(year)).map(e=>e.key))\n  const ids=new Set(rank(music(a)).filter(v=>v.plays>Number(forgotten[1])&&!played.has(v.id)).map(v=>v.id))\n  return {label:ids.size+' songs above '+forgotten[1]+' plays with no events in '+year,a:music(a).filter(e=>ids.has(e.key))}\n }\n if(l.includes('compare')||l.includes('before and after'))return {label:'Use Compare periods in Analytics to choose two date ranges.',a:[]}\n const date=l.match(/\\b(\\d{4}-\\d{2}-\\d{2}|(?:19|20)\\d\\d)\\b/)\n if(/\\b(?:19|20)\\d\\d-\\d{2}-\\d{2}/.test(l)&&(!Number.isFinite(Date.parse(date[1]))||iso(Date.parse(date[1]))!==date[1]))return {label:'Invalid calendar date',a:[]}\n const longDate=l.match(/\\b(\\d{1,2} [a-z]+ \\d{4})\\b/)\n if(longDate){const t=Date.parse(longDate[1]+' UTC');if(!Number.isFinite(t)||new Date(t).getUTCDate()!==parseInt(longDate[1]))return {label:'Invalid calendar date',a:[]};const day=iso(t);a=a.filter(e=>e.day===day)}\n else if(date)a=a.filter(e=>e.day.startsWith(date[1]))\n if(/after midnight|late night/.test(l))a=a.filter(e=>e.hour<6)\n if(!a.length)return {label:'No events in this selection',a}\n if(/top |most (listened|played)/.test(l)){\n  const k=l.includes('artist')?'artist':l.includes('album')?'album':'track'\n  const v=rank(music(a),k,l.includes('played')?'plays':'ms')[0]\n  return {label:v?v.name+' · '+(l.includes('played')?'by qualified plays':'by listening time'):'No ranked music',a:v?music(a).filter(e=>keyOf(e,k)===v.id):[]}\n }\n if(/first|last song/.test(l)){const e=music(a).at(l.includes('first')?0:-1);return {label:e?e.track+' · '+e.artist:'No music',a:e?[e]:[]}}\n if(l.includes('streak'))return {label:totals(a).streak+' consecutive active days',a}\n if(l.includes('skip')){const r=knownRate(a,'skipped');return {label:r.n?Math.round(r.rate)+'% skipped · '+r.n+' known flags':'Skip data unavailable',a:a.filter(e=>e.skipped)}}\n if(/stopped|stop listening|forgotten/.test(l)){\n  const ids=new Set(rank(music(a),'artist').filter(r=>r.last<a.at(-1).t-180*DAY&&r.plays>=3).map(r=>r.id))\n  return {label:ids.size+' artists · 3+ plays and absent for 180 days',a:music(a).filter(e=>ids.has(clean(e.artist)))}\n }\n if(date||/minute|hour|listening time|after midnight/.test(l))return {label:l.includes('minute')?Math.round(sum(a)/60000)+' minutes':(sum(a)/3600000).toFixed(2)+' hours',a}\n return {label:'Try an example or use the timeline filters for a custom search.',a:[]}\n}\n\nonmessage=async({data:{files,base,zone,overview=false,order='ms'}})=>{\n try{\n const d=await readFiles(files,base,(n,total)=>postMessage({n,total}))\n indexDates(d,zone)\n // The structured clone preserves shared event references inside this single message.\n const stats=overview&&d.events.length?totals(d.events,order):null\n postMessage({d,stats,order})\n }catch(err){postMessage({error:String(err.message)})}\n}";
async function unzip(buf,budget=350e6){const v=new DataView(buf),b=new Uint8Array(buf);
let e=-1;
for(let i=b.length-22;
i>=Math.max(0,b.length-65557);
i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===b.length){e=i;
break}if(e<0)throw Error('ZIP end record not found');
let count=v.getUint16(e+10,true),p=v.getUint32(e+16,true),out=[],total=0;
const directory=p
if(p+v.getUint32(e+12,true)!==e||count!==v.getUint16(e+8,true))throw Error("Invalid ZIP directory bounds");
if(count===65535||v.getUint32(e+4,true)!==0||count>5000)throw Error('Split, ZIP64 or too many entries');
for(let i=0;
i<count;
i++){if(p+46>e||v.getUint32(p,true)!==0x02014b50)throw Error('Invalid ZIP directory');
let expected=v.getUint32(p+16,true),flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),raw=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),ex=v.getUint16(p+30,true),co=v.getUint16(p+32,true),loc=v.getUint32(p+42,true),name=new TextDecoder().decode(b.subarray(p+46,p+46+nl));
p+=46+nl+ex+co;
if(p>e)throw Error('Truncated ZIP directory');
if(!/\.json$/i.test(name)||name.includes('__MACOSX'))continue;
if(flags&1)throw Error('Encrypted ZIP is unsupported');
if(size===4294967295||loc===4294967295)throw Error("ZIP64 unsupported");
if(raw>160e6||total+raw>budget)throw Error('Archive exceeds local processing size limit');
if(loc+30>directory||v.getUint32(loc,true)!==0x04034b50)throw Error('Invalid ZIP entry');
let pos=loc+30+v.getUint16(loc+26,true)+v.getUint16(loc+28,true);
if(v.getUint16(loc+8,true)!==method||v.getUint16(loc+6,true)&1)throw Error('Inconsistent ZIP entry');
if(pos+size>directory)throw Error('Truncated ZIP entry');
if(method===0&&size!==raw)throw Error('ZIP size mismatch')
let bytes=b.subarray(pos,pos+size);
if(method===8){if(typeof DecompressionStream==='undefined')throw Error('ZIP decompression unsupported, extract the JSON files first');
bytes=await inflate(bytes,raw)}else if(method!==0)throw Error('Unsupported ZIP compression');
if(bytes.length!==raw)throw Error('ZIP size mismatch');
if(crc(bytes)!==expected)throw Error('Damaged entry');
total+=raw;
out.push({name,raw,text:new TextDecoder().decode(bytes)})}
if(p!==e)throw Error('Invalid ZIP entry count')
return out}
const crcTable=Uint32Array.from({length:256},(_,n)=>{
 for(let i=0;i<8;i++) n=(n&1)?(0xedb88320^(n>>>1)):n>>>1
 return n
})
function crc(bytes){
 let n=-1
 for(const b of bytes)n=(n>>>8)^crcTable[(n^b)&255]
 return (n^-1)>>>0
}
async function inflate(bytes,length){
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
 const result=new Uint8Array(length)
 let offset=0
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  if(offset+value.length>length){await reader.cancel();throw Error('Invalid size')}
  result.set(value,offset);offset+=value.length
 }
 if(offset!==length)throw Error('Incomplete compressed data')
 return result
}

;
function normTrack(x){if(!x||typeof x!=='object')return null;
let q=x.track&&typeof x.track==='object'?x.track:x;
let track=q.trackName||q.name||q.master_metadata_track_name||q.track,artist=q.artistName||q.artist||q.master_metadata_album_artist_name||(Array.isArray(q.artists)?q.artists.map(a=>a.name).join(', '):''),album=q.albumName||q.album?.name||q.album||q.master_metadata_album_album_name||'',id=q.trackUri||q.uri||q.trackURI||q.spotify_track_uri||q.id||'';
if(typeof track!=='string'||!track)return null;
let stamp=q.added_at||q.addedAt||x.addedDate||q.addedDate;
return {saved:typeof stamp==='string'&&/^\d{4}-\d{2}-\d{2}/.test(stamp)&&Number.isFinite(Date.parse(stamp))?stamp.slice(0,10):null,track,artist:String(artist||'Unknown artist'),album:typeof album==='string'?album:'',id:typeof id==='string'?id:''}}
function normalEvent(x){if(!x||typeof x!=='object')return null;
let t=x.ts||x.endTime||x.timestamp||x.time;
let raw=x.ms_played??x.msPlayed??x.ms;
if(!t||raw==null||typeof raw==="boolean"||typeof raw==="object"||!String(raw).trim()||!Number.isSafeInteger(Number(raw))||!Number.isFinite(Number(raw))||Number(raw)<0)return null;
if(typeof t==='string'&&/^\d{4}-\d\d-\d\d \d\d:\d\d(:\d\d)?$/.test(t))t=t.replace(' ','T')+'Z';
if(typeof t==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(t))t+='Z';
if(typeof t!=='number'&&(typeof t!=='string'||!/^\d{4}-\d{2}-\d{2}/.test(t)))return null;
let dt=new Date(t);
if(!Number.isFinite(+dt))return null;
let type=x.episode_name||x.episodeName?'podcast':x.audiobook_title||x.audiobook_chapter_title?'audiobook':x.video_title||x.videoTitle?'video':x.type&&['music','podcast','audiobook','video'].includes(x.type)?x.type:'music';
let track=x.master_metadata_track_name||x.trackName||x.track||x.episode_name||x.episodeName||x.audiobook_chapter_title||x.audiobook_title||x.video_title||x.videoTitle,artist=x.master_metadata_album_artist_name||x.artistName||x.artist||x.episode_show_name||x.podcastName||x.audiobook_title||x.showName||'Unknown artist';
if(typeof track!=='string'||!track)return null;
let platform=x.platform||'Unknown',platformStr=String(platform);
const families=[['Android',/android/i],['iOS',/iOS|iPhone|iPad/i],['Windows',/windows/i],['macOS',/mac os|os x|macos/i],['Linux',/linux/i],['Web player',/web|browser/i],['TV',/television|smart.?tv/i],['Console',/xbox|playstation/i]];
platformStr=families.find(pair=>pair[1].test(platformStr))?.[0]||(platformStr==='Unknown'?'Unknown':'Other');
if(dt.getUTCFullYear()<1900||dt.getUTCFullYear()>2200||Number(raw)>864000000)return null;

if(typeof t==='string' && /^\d{4}-\d{2}-\d{2}/.test(t)&&new Date(t.slice(0,10)+'T00:00:00Z').toISOString().slice(0,10)!==t.slice(0,10))return null;

return {basic:!!x.endTime&&!x.ts,ts:dt.toISOString(),ms:Number(raw),track,artist:String(artist),album:String(x.master_metadata_album_album_name||x.albumName||x.album||''),id:String(x.spotify_track_uri||x.spotify_episode_uri||x.audiobook_chapter_uri||x.uri||x.id||''),type,platform:platformStr,country:/^[A-Za-z]{2}$/.test(x.conn_country||x.country||'')?String(x.conn_country||x.country).toUpperCase():'Unknown',shuffle:typeof x.shuffle==='boolean'?x.shuffle:null,skipped:typeof x.skipped==='boolean'?x.skipped:null,offline:typeof x.offline==='boolean'?x.offline:null,private:typeof (x.incognito_mode??x.private)==='boolean'?(x.incognito_mode??x.private):null,start:String(x.reason_start||x.start||''),end:String(x.reason_end||x.end||''),duration:Number.isFinite(Number(x.duration))&&Number(x.duration)>0?Number(x.duration):null}}
function category(name){let n=name.toLowerCase();
if(/technical|logs?[_ .]|event/.test(n.split('/').pop())||n.includes('technicallog'))return 'Technical logs';
if(/search/.test(n))return 'Search history';
if(/payment|invoice/.test(n))return 'Payment metadata';
if(/inference|ads|advert/.test(n))return 'Advertising / inferences';
if(/voice/.test(n))return 'Voice interactions';
if(/location|ipaddress/.test(n))return 'Location / network';
if(/user|account|profile|identity/.test(n))return 'Account information';
if(/follow/.test(n))return 'Following';
if(/wrapped|taste/.test(n))return 'Taste / recap information';
return 'Other account data'}

;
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

;
const tracklist=[['Track 10','Charli xcx','Pop 2',318],['360','Charli xcx','BRAT',133],['505','Arctic Monkeys','Favourite Worst Nightmare',253],['After Hours','The Weeknd','After Hours',361],['Let It Happen','Tame Impala','Currents',467],['Supercut','Lorde','Melodrama',277],['Nights','Frank Ocean','Blonde',307],['Everything Is Romantic','Charli xcx','BRAT',203],['Ivy','Frank Ocean','Blonde',249],['The Less I Know the Better','Tame Impala','Currents',216],['Blinding Lights','The Weeknd','After Hours',200],['Ribs','Lorde','Pure Heroine',258],['Do I Wanna Know?','Arctic Monkeys','AM',272],['Von dutch','Charli xcx','BRAT',164],['Pink + White','Frank Ocean','Blonde',184],['Eventually','Tame Impala','Currents',319],['Hard Feelings/Loveless','Lorde','Melodrama',367],['Starboy','The Weeknd','Starboy',230],['Sofia','Clairo','Immunity',188],['Bags','Clairo','Immunity',260],['Space Song','Beach House','Depression Cherry',320],['Motion Sickness','Phoebe Bridgers','Stranger in the Alps',229],['Apocalypse','Cigarettes After Sex','Cigarettes After Sex',290],['Midnight City','M83','Hurry Up, We’re Dreaming',244]];
function randomSeed(seed){return ()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)}
function demo(seed=14){
 const d=blank(),rng=randomSeed(seed)
 d.demo=true
 const model=[.6,.9,.7,1.12,.93,1.22,.74,1.35,1.01,1.5,1.09,1.65]
 const tracks=tracklist.map(([track,artist,album],i)=>({track,artist,album,id:'demo:'+i}))
 for(let day=0;day<1078;day++){
  if(rng()<.18)continue
  const date=new Date(2024,0,1+day)
  let stamp=+new Date(2024,0,1+day,rng()<.75?18+Math.floor(rng()*4):Math.floor(rng()*17),Math.floor(rng()*60))
  const n=Math.floor((4+17*rng())*model[date.getMonth()]*(.7+day/2200))
  const platform=rng()<.7?'Android':rng()<.6?'Windows':'Web player'
  let i
  for(let j=0;j<n;j++){
   if(!j||rng()>.2)i=rng()<.33?[2,6,4,0,3,0][Math.floor(day/185)]:Math.floor(rng()*24)
   if(seed!==14&&[0,1,4,6,7,9,12,13,14,15].includes(i))i=seed%12+10
   if(day>720&&[19,21,22].includes(i))i=5
   const skipped=rng()<.12,ms=skipped?Math.floor(25000*rng()):Math.floor(1000*tracklist[i][3]*(.91+.09*rng()))
   stamp+=ms+Math.floor(2000*rng())
   d.events.push({...tracks[i],type:'music',country:'IN',ms,platform,skipped,shuffle:rng()<.37,offline:rng()<.08,private:false,start:j?'trackdone':'clickrow',end:skipped?'fwdbtn':'trackdone',ts:new Date(stamp).toISOString(),duration:tracklist[i][3]*1000,source:1})
  }
 }
 d.library=[...tracks,{track:'Midnight',artist:'The Midnight',album:'',id:'demo:25'}]
 d.playlists=['After dark','On repeat','Long drives','Study break'].map((name,i)=>({name,tracks:tracks.slice(i*4,i*4+11)}))
 d.files=[{kind:'Playback history',count:d.events.length},{kind:'Saved library',count:d.library.length},{kind:'Playlists',count:4}]
 inspect(d.events,'Playback history',d)
 return reconcile(d)
}

;
// Render an optical disc on-device. A cached texture doubles as a low-power fallback and print artwork.
let foil,foilKey
function discTexture(label='Audexify'){
 if(foil&&foilKey===label)return foil
 const canvas=document.createElement('canvas'),N=1080
 canvas.width=canvas.height=N
 const c=canvas.getContext('2d'),rand=randomSeed(968),pix=c.createImageData(N,N)
 const band=(v,w)=>Math.exp(-v*v/(w*w))
 const bands=[[71,1,110],[78,2,-78],[83,1,90],[124,1,62],[130,2,-55],[135,2,118],[142,2,-65],[147,2,112],[157,2,-70],[165,1,88],[170,2,-90],[521,1,65],[525,1,-90],[530,2,75],[535,1,110]]
 const grooves=Array.from({length:N*2},()=>rand()*11)
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k+=4){
  const dx=x-540,dy=y-540,r=Math.sqrt(dx*dx+dy*dy),t=Math.atan2(dy,dx)
  if(r>537||r<69)continue
  const a=Math.sin(t+.48),b=Math.sin(t-1.02),f=Math.sin(t+1.13)
  const ring=grooves[Math.floor(r*3)]+5*Math.sin(2.8*r)+2*Math.cos(.3*r)
  const streak=band(a,.26)+.82*band(b,.22)+.45*band(f,.11)
  const hue=9*a+1.7*r/540+2.25*Math.cos(t)
  let l=144+53*Math.sin(2*t-.68)+25*Math.cos(4*t-1.5)+20*Math.cos(t-1.4)+14*Math.sin(t*8)+65*streak
  l+=ring+(rand()-.5)*15+32*band(Math.sin(t-.18),.1)+60*band(Math.sin(t-1.87),.2)
  if(r<171||r>519){
   l=142+66*Math.cos(3*t)+43*Math.sin(7*t)+ring
   if(r<142)l=42+24*Math.sin(3*t)+28*Math.cos(t)+ring*.45
   if(r<79||r>533)l=165+110*Math.sin(t*2)+ring
   for(const [p,w,z] of bands)if(Math.abs(r-p)<6)l+=z*band(r-p,w)
  }
  const shine=(r>170&&r<520)?streak:0
  for(let channel=0;channel<3;channel++){
   const shift=channel*2.095
   pix.data[k+channel]=l+(channel-1)*6+shine*(76*Math.cos(hue-shift)+36*Math.sin(b*14+shift+.001*r)+12)
  }
  pix.data[k+3]=255
 }
 c.putImageData(pix,0,0)
 c.translate(540,540)
 c.strokeStyle='#100e0e66'
 for(const rad of [172,175,511,518,535]){
  c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.stroke()
 }
 c.fillStyle='#0c0c0e';c.textAlign='center'
 c.font='bold 64px Inter, sans-serif';c.letterSpacing='-4px';c.fillText(label,0,-333,490)
 c.font='bold 14px monospace';c.letterSpacing='3px';c.fillText('PERSONAL AUDIO ARCHIVE',0,-296)
 c.letterSpacing='0px';c.font='bold 28px Inter, sans-serif';c.fillText('A—01',-370,7)
 c.font='bold 17px monospace';c.fillText('DIGITAL',375,-4);c.fillText(' AUDIO ',375,15)
 for(let i=-3;i<=3;i++){
  const h=[18,40,73,96,73,40,18][i+3]
  c.save();c.translate(i*16,290);c.transform(1,0,-.45,1,0,0);c.beginPath();c.roundRect(-5,-h/2,10,h,6);c.fill();c.restore()
 }
 c.font='bold 13px monospace';c.letterSpacing='2px'
 c.fillText('STEREO   /   VOL. 01',0,379)
 const micro='A U D E X I F Y     ✦     YOUR MUSIC, DECODED     •     PERSONAL LISTENING ARCHIVE     •     44.1 kHz     •     '
 c.font='14px monospace'
 for(let i=0;i<micro.length*3;i++){
  c.save();c.rotate(i*Math.PI*2/(micro.length*3));c.fillText(micro[i%micro.length],0,-477);c.restore()
 }
 for(let i=0;i<172;i++){
  c.save();c.rotate(i*.013-1.11);c.fillStyle=i%3?'#eee8':'#3339';c.fillRect(-.5,-156,1,9);c.restore()
 }
 foil=canvas;foilKey=label;return canvas
}

;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=n=>Math.round(n).toLocaleString('en-US'),dur=n=>n>=3600000?(n/3600000).toFixed(1)+' h':n>=60000?fmt(n/60000)+' min':Math.round(n/1000)+' sec'
const date=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'—'
const percent=(x,n)=>!n?'—':x>0&&x/n<.005?'under 1%':x<n&&x/n>.995?'>99%':Math.round(100*x/n)+'%',pad=x=>String(x).padStart(2,'0')
const paths={
 story:'M4 3h16v18H4zM9 8l7 4-7 4z',queue:'M3 5h18M3 11h12M3 17h8M16 16v6l5-3z',arrow:'M4 12h16m-7-7 7 7-7 7',external:'M6 18 18 6M6 6h12v12',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3',
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 track:'M9 18V5l12-2v13M9 9l12-2M9 18a3.5 2.7 0 1 0-7 0 3.5 2.7 0 1 0 7 0M21 16a3.5 2.7 0 1 0-7 0 3.5 2.7 0 1 0 7 0',
 artist:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2q0-4 8-4t8 4v2',
 album:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12q0-4 4-6M19 12q0 4-4 6',
 timeline:'M3 12a9 9 0 1 0 2-6L3 8M3 3v5h5M12 7v5l3 2',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 analytics:'M4 20v-8M10 20V4M16 20V9M22 20V6',
 dna:'M5 2c0 10 14 10 14 20M19 2c0 10-14 10-14 20M6 5h12M6 19h12M9 9h6M9 15h6',
 library:'M4 4v16M9 4v16M14 5l5-1 3 15-5 1z',
 device:'M6 4q0-2 2-2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2zM11 18h2',
 privacy:'M12 2l9 4v6q-1 7-9 10-8-3-9-10V6zM8.5 12l2.5 2.5 5-5',
 studio:'M9 5Q9 13 1 13Q9 13 9 21Q9 13 17 13Q9 13 9 5ZM18 2v7M14.5 5.5h7M19 16v5M16.5 18.5h5',
 friends:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2q0-4 7-4t7 4v2M17 4q6 4 0 8M19 15q4 1 3 6',
 game:'M8 6h8q5-1 6 10 0 6-6 0H8q-6 6-6 0Q3 5 8 6M6 11h4M8 9v4M16 12h.1M18 10h.1',
 ask:'M4 4h16q2 0 2 2v10q0 2-2 2H8l-5 4V6q0-2 1-2M8 9h8M8 13h4',
 data:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0M3 6v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0',
 settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h4m4 0h10M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 up:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',down:'M12 3v13m-5-5 5 5 5-5M4 15v5h16v-5',
 menu:'M3 4h18v16H3zM9 4v16',close:'M6 6l12 12M6 18 18 6',check:'M4 12l5 5L20 6',
 date:'M3 5h18v16H3zM3 10h18M7 3v4M17 3v4',more:'M6 12h.1m6 0h.1m6 0h.1',
 plus:'M5 12h14M12 5v14',heart:'M12 21L3 12C-3 4 7 0 12 7 17 0 27 4 21 12z',
 play:'M6 3l14 9-14 9z',pause:'M8 4v16M16 4v16',
 headphones:'M3 14v-3a9 9 0 0 1 18 0v3M3 13h4v8H5q-2 0-2-2zM21 13h-4v8h2q2 0 2-2z',
 next:'M9 6l6 6-6 6',prev:'M15 6l-6 6 6 6',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-5M12 7v.2',
 fire:'M12 2q0 6-6 10-6 9 6 10 12-1 6-13l-2 3q0-6-4-10z',
 wave:'M2 10v4M6 6v12M10 3v18M14 7v10M18 5v14M22 10v4'
}
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]||paths.wave}"/></svg>`
const brand=`<svg viewBox="0 0 38 38" class="mark" aria-hidden="true"><path d="M3 23l4-9m2 16L20 5m-4 27 10-23m-2 20 7-15m1 10 3-6" stroke="currentColor" stroke-width="4.8" stroke-linecap="round"/></svg><span>Audexify</span>`
const names={queue:'Playlist builder',home:'Overview',track:'Tracks',artist:'Artists',album:'Albums',timeline:'Time machine',analytics:'Analytics',research:'Research mode',dna:'Music DNA',library:'Library',device:'Devices',privacy:'Privacy',studio:'Creative studio',story:'Listening story',friends:'Compare',game:'Music arcade',ask:'Ask Audexify',data:'Data centre',settings:'Settings'}
const groups=[['',['home','timeline','ask']],['Your music',['track','artist','album','library','queue']],['Intelligence',['analytics','dna','device','privacy','research']],['Play & create',['studio','story','friends','game']]]
const btn=(act,label,ic='',cls='btn',arg='')=>`<button type="button" class="${cls}" data-act="${act}" data-arg="${esc(arg)}">${ic?icon(ic):''}${esc(label)}</button>`
const sq=(act,ic,title,arg='',cls='')=>`<button class="square ${cls}" aria-label="${esc(title)}" title="${esc(title)}" data-act="${act}" data-arg="${esc(arg)}">${icon(ic)}</button>`
const goBtn=(k,label='View all')=>btn('go',label,'','plain',k)
const select=(id,options,val,label=id)=>`<select id="${id}" aria-label="${esc(label)}">${Object.entries(options).map(([v,t])=>`<option value="${esc(v)}" ${String(val)===v?'selected':''}>${esc(t)}</option>`).join('')}</select>`
const opts=a=>Object.fromEntries(a.map(x=>[x,x]))
const tabs=(action,obj,active)=>`<div class="tabs">${Object.entries(obj).map(([k,v])=>btn(action,v,'','tab '+(k===active?'active':''),k).replace('<button','<button aria-pressed="'+(k===active)+'"')).join('')}</div>`
const panel=(title,html,action='',cls='')=>`<section class="card ${cls}"><div class="head between"><h2>${esc(title)}</h2>${action}</div>${html}</section>`
const metric=(label,v,ic='wave',sub='')=>`<section class="card metric"><div class="line">${icon(ic)}${esc(label)}</div><b>${esc(v)}</b>${sub?'<small>'+esc(sub)+'</small>':''}</section>`
const grid=(html,cls='')=>`<div class="grid ${cls}">${html}</div>`
const statsGrid=rows=>grid(rows.map(v=>metric(...v)).join(''),rows.length===3?'three':'four')
const empty=(s='No events in this selection.')=>`<div class="empty">${esc(s)}</div>`
const note=s=>`<div class="note">${s}</div>`
const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.map(x=>'<th scope="col">'+(x?esc(x):'<span class="srOnly">Actions</span>')+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
const orderNames={ms:'Listening time',plays:'Qualified plays',events:'Playback events',first:'First heard',last:'Recently heard'}
const palette={Mono:['#f3f3f1','#171717','220,220,218'],Violet:['#b99cff','#6940be','166,128,255'],Azure:['#8abfff','#255ebe','93,165,255'],Rose:['#ffa9ce','#a82667','239,105,170'],Mint:['#6de4cf','#00735f','74,212,187'],Apricot:['#ffc693','#974100','234,147,80']}
let landing=true,slide=0,savedQueues=[],selectedTint='',data=blank(),friends=[],snapshot=null,page='home',range='all',from='',to='',order='ms',part=0,term='',step='auto',historyFilter={},favorites=new Set(),memories=[],draft=[],cache={},S,periodName,callbacks=[],timer,quiz=null,score=0,rounds=0,quizType='mix',askResult,importMode,worker=null,artType='press',ratio='9:16',design='Auto',subtitle='',hideTitles=false,artFont='Inter',replayIndex=0,sortMode='ms',libSearch='',playlistA=0,playlistB=1,chartUnit='month',focusArt='',eraIndex=0,comparePeriod='year',snapshotReport=null
const today=()=>{let dt=new Date();return iso(+dt-dt.getTimezoneOffset()*60000)}
const years=()=>[...new Set(data.events.map(e=>e.day.slice(0,4)))]
function scope(d){
 const last=data.events.at(-1)?.day
 return range==='all'?d.events:d.events.filter(e=>range==='custom'?(!from||e.day>=from)&&(!to||e.day<=to):range.startsWith('r')?last&&e.day>=shift(last,1-Number(range.slice(1)))&&e.day<=last:e.day.startsWith(range))
}
function getStats(){
 const k=[range,from,to,order].join('/')
 if(cache.key!==k)cache={key:k,s:totals(scope(data),order)}
 return cache.s
}
function theme(key=''){
 const b=document.body,colors=palette[config.accent]||palette.Mono
 b.classList.toggle('light',config.light&&!landing)
 b.classList.toggle('still',!config.motion||config.intensity==='Reduced')
 b.classList.toggle('compact',config.compact&&config.nerd)
 b.classList.toggle('minimal',!config.nerd)
 b.classList.toggle('immersive',config.intensity==='Immersive')
 const tint=config.adaptive&&!landing&&(key?artColour(key):playerTint||selectedTint)
 b.style.setProperty('--ac',tint?contrastTint(tint):colors[Number(config.light)])
 b.style.setProperty('--rgb',tint?hexRGB(tint).join(','):colors[2])
 b.classList.toggle('tinted',!!tint)
}
function nav(){
 if(!config.nerd)return minimalNav()
 const navItem=k=>`<button class="navbtn ${page===k?'active':''}" ${page===k?'aria-current="page"':''} data-act="go" data-arg="${k}" title="${names[k]}">${icon(k)}<span>${names[k]}</span></button>`
 $('#side').inert=innerWidth<=960&&!document.body.classList.contains('menu');$('#side').innerHTML=`<button class="brand" data-act="go" data-arg="home" aria-label="Audexify home">${brand}</button>${groups.map(([n,items])=>(n?'<div class="navtag">'+n+'</div>':'')+items.map(navItem).join('')).join('')}<div class="sidefoot"><div class="divider"></div>${navItem('data')}${navItem('settings')}</div>`
 $('#top').innerHTML=`<div class="line">${sq('menu','menu','Toggle sidebar')}<button class="brand mobile" data-act="go" data-arg="home">${brand}${data.demo?'<small class="demoTag">Demo</small>':''}</button><button class="search desktop" data-act="find">${icon('search')}<span class="grow cut">Search tracks, artists, albums…</span><kbd>Ctrl K</kbd></button></div><div class="line">${nerdToggle()}${sq('find','search','Search','','mobile')}<button class="badge ${data.demo?'':'wide'}" data-act="go" data-arg="data">${icon(data.demo?'wave':'privacy')}${data.demo?'Demo data':'Local data'}</button>${sq('guide','info','How to get your data','','wide')}<button class="btn primary" data-act="import">${icon('up')}<span>Import<span class="wide"> data</span></span></button></div>`
 $('#dock').innerHTML=['home','timeline','queue','studio','story','more'].map((k,i)=>`<button data-act="${i===5?'menu':'go'}" data-arg="${k}" class="${page===k?'active':''}">${icon(k)}${['Home','History','Playlist','Studio','Story','More'][i]}</button>`).join('')
}
function header(title,extra='',filters=true){
 const r={all:'All time',r7:'Last 7 days',r30:'Last 30 days',r90:'Last 90 days',r365:'Last 365 days',...opts(years()),custom:'Custom dates'}
 periodName=range==='custom'?[from||'Start',to||'End'].join(' – '):r[range]
 return `<div class="title between"><h1>${esc(title)}</h1><div class="wrap">${extra}${filters?`<div class="line">${select('range',r,range,'Listening period')}</div>`:''}</div></div>${filters&&range==='custom'?`<div class="wrap"><label>From <input type="date" id="from" value="${from}"></label><label>To <input type="date" id="to" value="${to}"></label>${from&&to&&from>to?'<span class="warn">Check date order</span>':''}</div>`:''}`
}
function toast(t){
 const el=$('#toast');el.innerHTML=icon('check')+esc(t);el.className='show'
 clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.className='',3100)
}
function modal(title,html){
 stopPlayer?.()
 let m=$('#modal');m.innerHTML=`<div class="between head"><h2 id="modalTitle" tabindex="-1">${esc(title)}</h2>${sq('close','close','Close')}</div><div class="stack">${html}</div>`
 if(!m.open)m.showModal()
 $('#modalTitle').focus({preventScroll:true})
 m.scrollTop=0
}
function closeModal(){stopPlayer?.();preparedFile=null;if(worker){worker.terminate();worker=null}$('#modal').close();clearTimeout(find.timer);$('#modal').innerHTML='';theme()}
function go(k){
 if(landing){stopLanding();landing=false}
 closeModal();hideMenu()
 page=k;part=0;term='';historyFilter={};quiz=null;askResult=null;replayIndex=0
 render();window.scrollTo(0,0)
 $('#main').focus({preventScroll:true})
}
function render(){
 const focused=document.activeElement
 stopPreview?.();basePrint=null;stageObserver?.disconnect();thumbObserver?.disconnect()
 disposeStory?.();disposeStory=null
 document.body.classList.toggle("landing",landing)
 $('#main').hidden=landing
 $('#welcome').hidden=!landing
 if(landing)return welcome()
 clearInterval(timer);timer=null;theme();S=getStats();nav()
 document.title='Audexify · '+names[page]
 const pages={home:config.nerd?home:journal,queue:queuePage,track:ranking,artist:ranking,album:ranking,timeline,analytics,research,dna,library,device,privacy,studio,story:listeningStory,friends:compare,game,ask,data:centre,settings}
 $('#main').innerHTML=`<div class="stack" id="page">${pages[page]()}<footer id="foot">${data.demo?'Synthetic demo':'On-device workspace'} · Independent of Spotify · ${btn('methods','How stats work','','plain').replace('class="plain"','class="plain" style="display:inline"')} · ${policyLinks()}</footer></div>`
 if(page==='home'&&config.nerd)applyLayout();if($('#moreStats'))$('#moreStats').ontoggle=()=>{if($('#moreStats')?.open)visualise()};visualise();if(page==='research')runLab();if(page==='analytics'&&S.a.length)periodResult();animateIn();mountCredits();mountRelease()
 // Restore focus after replacing a control, without interpolating an imported ID into CSS.
 if(focused&&!focused.isConnected&&!$('#modal').open){
  const next=focused.id?document.getElementById(focused.id):
   focused.dataset.act&&all('[data-act]').find(el=>el.dataset.act===focused.dataset.act&&el.dataset.arg===focused.dataset.arg&&el.getClientRects().length)
  ;(next||$('#main')).focus({preventScroll:true})
 }
}

;
function hash(s){let h=5381;for(const c of s)h=(h*33)^c.charCodeAt(0);return h>>>0}
const covers=new Map()
function image(name){
 if(covers.has(name))return covers.get(name)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=150
 const c=canvas.getContext('2d'),r=randomSeed(hash(name))
 const schemes=coverSchemes
 let [l,m,h]=schemes[hash(name)%schemes.length],g=c.createLinearGradient(0,0,45,155)
 g.addColorStop(0,l);g.addColorStop(.6,m);g.addColorStop(1,h);c.fillStyle=g;c.fillRect(0,0,150,150)
 c.fillStyle=h;c.beginPath();c.arc(30+r()*95,30+r()*62,9+r()*45,0,7);c.fill()
 if(r()>.4){
  for(let j=0;j<4;j++){
   c.fillStyle=l;c.globalAlpha=.45+j*.16;c.beginPath();c.moveTo(0,160)
   let phase=r()*10
   for(let i=0;i<=155;i+=2)c.lineTo(i,82+14*j+15*Math.sin(i*.036+phase)+4*Math.sin(i*.12+phase)+r()*4)
   c.lineTo(155,160);c.fill()
  }
 }else{
  c.translate(75,75);c.rotate(r()*3);c.strokeStyle=l;c.lineWidth=2.7
  for(let i=0;i<33;i++){c.beginPath();c.ellipse(5,i*3,110,25,.3,0,7);c.stroke()}
 }
 c.resetTransform();for(let i=0;i<4600;i++){c.globalAlpha=r()*.32;c.fillStyle=r()>.5?h:l;c.fillRect(r()*150,r()*150,1.5,1.5)}
 const url=canvas.toDataURL('image/jpeg',.85)
 if(covers.size>=170)covers.delete(covers.keys().next().value)
 covers.set(name,url);return url
}
function wave(canvas){
 let w=canvas.clientWidth,h=canvas.clientHeight;if(!w)return
 let scale=Math.min(devicePixelRatio*1.35,2.5);canvas.width=w*scale;canvas.height=h*scale
 const c=canvas.getContext('2d'),rand=randomSeed(78)
 c.scale(scale,scale);canvas.style.filter=config.accent==='Mono'?'grayscale(1)':'';c.globalCompositeOperation='lighter'
 const hue={Mono:222,Violet:252,Mint:171,Apricot:28,Azure:214,Rose:327}[config.accent]
 for(let layer=0;layer<3;layer++){
  for(let i=0;i<115;i++){
   let t=i/114,phase=t*1.25+layer*1.8
   let g=c.createLinearGradient(w*.26,0,w,0)
   const color=(hd,a)=>`hsla(${hue+hd},96%,${60+t*12}%,${a})`
   g.addColorStop(0,color(0,0));g.addColorStop(.27,color(4,.13));g.addColorStop(.55,color(-15,.36));g.addColorStop(.79,color(23,.47));g.addColorStop(.97,color(19,.26))
   c.strokeStyle=g;c.lineWidth=.58;c.beginPath()
   for(let j=0;j<=560;j++){
    let x=.22+j/710,z=(x-.22)/.78
    let y=.58+.06*Math.cos(13*x)-.14*z+Math.min(1,z*1.65)*(.21*Math.sin(13*x+phase*.79+1.4)+.14*Math.cos(21*x-phase*.65)+.125*(t-.5)*Math.cos(18*x+layer)+.05*Math.sin(30*x+t))
    c.lineTo(x*w,y*h)
   }
   c.globalAlpha=layer===0?.95:layer===1?.39:.21;c.stroke()
  }
 }
 for(let i=0;i<1750;i++){
  let x=.23+rand()*.78,y=rand(),size=rand()**4*1.15
  c.globalAlpha=rand()*.6*x;c.fillStyle='#d2baff';c.beginPath();c.arc(x*w,y*h,size,0,7);c.fill()
 }
}
function series(a,mode){
 const buckets=group(a,e=>period(e,mode))
 if(!a.length)return []
 let x=period(a[0],mode),end=period(a.at(-1),mode),out=[]
 while(x<=end&&out.length<112000){
  out.push([x,sum(buckets.get(x)||[])])
  if(mode==='month')x=iso(Date.UTC(+x.slice(0,4),+x.slice(5),1)).slice(0,7)
  else if(mode==='year')x=String(+x+1)
  else x=shift(x,mode==='week'?7:1)
 }
 return out
}
function chart(a,mode='auto',height=260){
 if(!a.length)return empty()
 if(mode==='auto'){let days=(a.at(-1).t-a[0].t)/DAY;mode=days<46?'day':days<125?'week':days>2200?'year':'month'}
 const pts=series(a,mode)
 const every=Math.max(1,Math.ceil(pts.length/420))
 const shown=pts.filter((p,i)=>!(i%every)||i===pts.length-1)
 return `<div class="chart" data-height="${height}" data-points="${esc(JSON.stringify(shown))}"></div>${every>1?'<small>Sampled every '+every+' periods for display</small>':''}`
}
function drawChart(el){
 const pts=JSON.parse(el.dataset.points),w=el.clientWidth||400,h=+el.dataset.height
 const max=Math.max(1,...pts.map(p=>p[1])),unit=max>=3600000?3600000:max>=60000?60000:1000
 const suffix=unit===3600000?'h':unit===60000?'m':'s',top=Math.ceil(max/unit/4)*4
 const x=i=>46+(w-69)*(pts.length===1?.5:i/(pts.length-1)),y=v=>h-30-(h-48)*v/(unit*top)
 let path='',labels='',lines=''
 for(let i=0;i<5;i++){let v=top*i/4,py=y(v*unit);lines+=`<text x="0" y="${py+4}">${v}${suffix}</text><path d="M42 ${py}H${w-10}" stroke="var(--line)" stroke-dasharray="4 5"/>`}
 let gap=Math.ceil(pts.length/Math.max(2,Math.floor(w/78)))
 pts.forEach(([k,v],i)=>{
  let px=x(i),py=y(v),c=(x(i-1)+px)/2
  path+=i?`C${c} ${y(pts[i-1][1])} ${c} ${py} ${px} ${py}`:`M${px} ${py}`
  const label=k.length===4?k:k.length===7?new Date(k+'-01T00:00Z').toLocaleDateString('en-GB',{month:'short',year:'2-digit',timeZone:'UTC'}):k.slice(5)
  if(i%gap===0)labels+=`<text x="${px}" y="${h-3}" text-anchor="middle">${esc(label)}</text>`
 })
 const id='grad'+Math.random().toString(36).slice(2)
 el.innerHTML=`<svg role="img" aria-label="Listening time by period" height="${h}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--ac)" stop-opacity=".42"/><stop offset="1" stop-color="var(--ac)" stop-opacity=".015"/></linearGradient></defs>${lines}${labels}<path fill="url(#${id})" d="${path}L${x(pts.length-1)} ${h-30}H${x(0)}Z"/><path class="trend" pathLength="1" d="${path}" fill="none" stroke="var(--ac)" stroke-width="2.6"/><circle r="5" fill="var(--ac)" stroke="var(--card)" stroke-width="2" cx="${x(pts.length-1)}" cy="${y(pts.at(-1)[1])}"/></svg><div class="tip" hidden></div>`
 const tip=el.lastChild,dot=el.querySelector('circle')
 let i=pts.length-1
 function show(n){
  i=Math.max(0,Math.min(pts.length-1,n))
  tip.hidden=false;tip.textContent=pts[i][0]+' · '+dur(pts[i][1])
  tip.style.left=Math.max(0,Math.min(x(i)-40,w-tip.offsetWidth))+'px'
  dot.setAttribute('cx',x(i));dot.setAttribute('cy',y(pts[i][1]))
 }
 el.tabIndex=0;el.onpointermove=e=>show(Math.round((e.clientX-el.getBoundingClientRect().left-46)/(w-69)*(pts.length-1)))
 el.onpointerleave=el.onblur=()=>{show(pts.length-1);tip.hidden=true}
 el.onfocus=()=>show(i);el.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')show(i+(e.key==='ArrowLeft'?-1:1))}
}
const bar=(label,n,max,right)=>`<div class="bar"><div class="between"><span class="cut">${esc(label)}</span><small style="white-space:nowrap">${esc(right)}</small></div><div class="track"><i style="width:${max?100*n/max:0}%"></i></div></div>`
function bars(a,k,limit=8){
 const pairs=[...group(a,e=>e[k]||'Unknown')].map(([k,v])=>[k,sum(v)]).sort((a,b)=>b[1]-a[1])
 return pairs.slice(0,limit).map(([n,v])=>bar(n,v,pairs[0][1],dur(v))).join('')||empty()
}
function visualise(){
 if($('#wave'))wave($('#wave'))
 all('.chart').forEach(drawChart)
 if($('#art')&&!basePrint)drawPosters()
 if($('#network'))drawNetwork()
}
let resize;window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(visualise,120)})

;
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

;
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

;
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

;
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

;
const templates={press:'Side A',halo:'Afterglow',signal:'Daily pulse',annual:'Year in sound',recap:'Personal Wrapped',receipt:'Listening receipt',festival:'Dream festival',passport:'Music passport',ticket:'Concert ticket',orbit:'Solar system',dna:'Music identity',bingo:'Song bingo',records:'Record book',timeline:'Music timeline',vinyl:'Vinyl sleeve',news:'Music newspaper',clock:'Listening clock',yearbook:'Yearbook',group:'Friendship recap',kyoto:'Kyoto listening room'}
function poster(canvas,type,s,tiny=false,book=false){
 if(['press','halo','signal'].includes(type))return sleevePoster(canvas,type,s,tiny)
 if(type==='annual')return annualPoster(canvas,annualDeck(s)[0],tiny)
 if(type==='kyoto')return chapterPoster(canvas,s,studioChapter,tiny,book)
 if(Object.hasOwn(editions,type))return drawEdition(canvas,type,s,tiny)
 const colors=editionColours(s)
 const [w,h]=(tiny?'1:1':ratio).split(':').map(Number)
 canvas.width=tiny?320:w/h>1?1920:1080;canvas.height=canvas.width*h/w
 const c=canvas.getContext('2d'),H=1000*h/w
 c.scale(canvas.width/1000,canvas.width/1000)
 const paper=['receipt','news','passport'].includes(type),light=type==='festival'||type==='ticket'
 const ac=colors[0],fg=paper||light?'#17151c':'#fcf9ff',bg=paper?'#f6efdd':light?ac:'#100e1b',ink=paper?colors[1]:light?'#30223a':ac
 c.fillStyle=bg;c.fillRect(0,0,1000,H)
 const hh=Math.min(1,H/1000)
 const text=(v,x,y,size,max=860,col=fg,weight=700,align='left')=>{
  if(hideStats&&(/\b(?:minutes?|plays?|min|tracks|sec|h)\b|%|^\d+([.,]\d+)*$/i.test(String(v))||x===940&&y>=.3&&y<.81||type==='clock'&&/^\d+$/.test(v)))return
  c.fillStyle=col;c.textAlign=align;c.font=weight+' '+size*hh+'px '+(type==='receipt'?'monospace':type==='news'?'Georgia':artFont)
  c.fillText(String(v),x,y*H,max)
 }
 const line=(x,y,b,z,color=fg,width=2)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y*H);c.lineTo(b,z*H);c.stroke()}
 const circle=(x,y,r,col,fill=true)=>{c.beginPath();c.arc(x,y*H,r*hh,0,Math.PI*2);if(fill){c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.stroke()}}
 if(!paper&&!light){
  let g=c.createRadialGradient(885,H*.2,20,850,H*.32,710)
  g.addColorStop(0,ink+'87');g.addColorStop(1,ink+'00');c.fillStyle=g;c.fillRect(0,0,1000,H)
  for(let i=0;i<60;i++){
   c.strokeStyle=ink+'47';c.lineWidth=1.7;c.beginPath()
   for(let x=0;x<=1000;x+=5)c.lineTo(x,H*(.71+.1*Math.sin(x/200+i/30)+i*.002))
   c.stroke()
  }
 }
 const track=i=>hideTitles?'Track '+(i+1):s.track[i]?.name||'—'
 const artist=i=>hideArtists?'Artist '+(i+1):s.artist[i]?.name||'—'
 const time=fmt(s.ms/60000),title=tiny||book?'':subtitle
 stamp(c,60,H*.081,39*hh,fg)
 text(hideDates?'Archive':periodName||'All time',940,.081,29,550,fg,400,'right')
 line(60,.115,940,.115)
 text(title||templates[type],60,.212,67)
 if(!s.a.length)text('No events',60,.5,70)
 else if(type==='festival'){
  text(artist(0),500,.39,125,885,fg,700,'center')
  for(let i=1;i<6&&i<s.artist.length;i++)text(artist(i),500,.44+.084*i,75-6*i,825,ink,700,'center')
 }else if(type==='orbit'||type==='clock'||type==='vinyl'){
  if(type==='vinyl'){
   lacquer(c,500,H*.51,244*hh,ink,'SIDE A')
  }else if(type==='clock'){
   const hours=Array(24).fill(0)
   s.a.forEach(e=>hours[e.hour]+=e.ms)
   hours.forEach((v,i)=>{
    const angle=i*Math.PI/12,a=Math.sin(angle),b=-Math.cos(angle),len=120+105*v/Math.max(1,...hours)
    line(500+a*105*hh,.52+b*105*hh/H,500+a*len*hh,.52+b*len*hh/H,i%6?ink:fg,15*hh)
    if(!(i%6))text(pad(i),500+a*252*hh,.52+(b*252+9)*hh/H,26,80,fg,700,'center')
   })
  }else{
   for(let i=0;i<4;i++)circle(500,.52,80+i*54,ink+'91',false)
   circle(500,.52,46,ink)
   s.artist.slice(0,5).forEach((v,i)=>{
    let x=500+Math.sin(i*2.5)*(110+30*i)*hh,y=.52+Math.cos(i*2.5)*(110+30*i)*hh/H
    circle(x,y,32-4*i,fg);text(artist(i),x,y+44*hh/H,24,220,fg,700,'center')
   })
  }
  text(type==='clock'?time+' minutes':type==='vinyl'?track(0):artist(0),500,.868,55,850,fg,700,'center')
 }else if(type==='bingo'||type==='yearbook'){
  for(let i=0;i<9;i++){
   let x=60+i%3*297,y=.27+Math.floor(i/3)*.205
   c.fillStyle=ac+'32';c.fillRect(x,y*H,275,H*.19)
   text(type==='bingo'?s.track[i]?track(i):'Free':s.artist[i]?artist(i):'—',x+137,y+.105,32,240,fg,700,'center')
   if(type==='yearbook'&&s.artist[i])text(dur(s.artist[i].ms),x+137,y+.15,24,205,ink,400,'center')
  }
 }else if(type==='ticket'||type==='passport'){
  text(artist(0),60,.41,111);text(track(0),60,.51,54,860,ink)
  if(!hideDates)text(date(s.first)+' – '+date(s.last),60,.63,39);if(!hideStats)text(time+' MIN  /  '+s.track.length+' TRACKS',60,.71,38)
  let r=randomSeed(253)
  for(let x=62;x<932;x+=5+r()*9)line(x,.77,x,.86,fg,2+r()*6)
 }else if(['receipt','timeline','news','dna','records','group'].includes(type)){
  let lines
  if(type==='receipt'||type==='news')lines=s.track.slice(0,7).map((r,i)=>[track(i),fmt(r.plays)+' plays'])
  if(type==='timeline')lines=[...group(s.m,e=>e.day.slice(0,4))].slice(-7).map(([y,a])=>[hideDates?'Year':y,hideTitles?dur(sum(a)):rank(a)[0]?.name])
  if(type==='records')lines=[['Active days',s.days.size],['Streak',s.streak+' days'],['Peak day',hideDates?'—':s.maxDay[0]||'—'],['Top song',track(0)],['Plays',fmt(s.plays)]]
  if(type==='group')lines=[['Listeners',friends.length+1],['Shared songs',groupSongs().length],['Minutes together¹',fmt((S.ms+friends.reduce((t,d)=>t+sum(scope(d)),0))/60000)],['¹ Combined listening time','']]
  if(type==='dna')lines=[['Tracks',fmt(s.track.length)],['Artists',s.artist.length],['Top artist',artist(0)],['Top song',track(0)],['Repeat events',percent(s.m.length-s.track.length,s.m.length)]]
  lines.forEach(([l,r],i)=>{let y=.3+i*.51/Math.max(lines.length,1);text(l,60,y,37,type==='timeline'?155:495);text(r,940,y,35,type==='timeline'?660:345,ink,700,'right')})
  line(60,.81,940,.81);text(time+' minutes'+(type==='group'?' · your history':''),60,.88,45)
 }else{
  text(time,53,.432,155,885);text('minutes of listening',60,.506,46,800,ink)
  text('TOP ARTIST',60,.64,27);text(artist(0),60,.723,67)
  text('TOP TRACK',60,.796,27);text(track(0),60,.875,56)
 }
 line(60,.916,940,.916)
 text(data.demo||type==='group'&&friends.some(f=>f.demo)?'SYNTHETIC DEMO':'PERSONAL LISTENING HISTORY',60,.962,22,550,fg,400)
 text('AUDEXIFY',940,.962,22,250,fg,700,'right')
}

;
// One PDF page per canvas, using JPEG streams so any rendered script and
// locally available typeface survives without a remote font service.
async function pdfBytes(canvases){
 const chunks=[],offsets=[0],encoder=new TextEncoder()
 let position=0
 function push(data){
  let b=typeof data==='string'?encoder.encode(data):data
  chunks.push(b);position+=b.length
 }
 function object(n,value){offsets[n]=position;push(n+' 0 obj\n'+value+'\nendobj\n')}
 push('%PDF-1.4\n')
 object(1,'<< /Type /Catalog /Pages 2 0 R >>')
 object(2,`<< /Type /Pages /Kids [${canvases.map((v,i)=>3+i*3+' 0 R').join(' ')}] /Count ${canvases.length} >>`)
 for(const [i,c] of canvases.entries()){
  const jpeg=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Encoding failed')),'image/jpeg',.96))
  const id=3+i*3,w=c.width/2,h=c.height/2
  object(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Artwork ${id+2} 0 R >> >> /Contents ${id+1} 0 R >>`)
  const content=`q ${w} 0 0 ${h} 0 0 cm /Artwork Do Q`
  object(id+1,`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
  offsets[id+2]=position
  push(`${id+2} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n`)
  push(new Uint8Array(await jpeg.arrayBuffer()))
  push('\nendstream\nendobj\n')
 }
 const xref=position
 push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
 for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n')
 push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
 return new Blob(chunks,{type:'application/pdf'})
}
async function recapPDF(full){
 const pages=[$('#art')]
 if(full){
  let s=S
  if(focusArt){
   let [k,id]=JSON.parse(focusArt)
   s=totals(S.m.filter(e=>keyOf(e,k)===id))
  }
  for(let type of ['recap','receipt','dna','records','clock','timeline'].filter(k=>k!==artType)){
   const c=document.createElement('canvas')
   poster(c,type,s,false,true);pages.push(c)
  }
 }
 const blob=await pdfBytes(pages)
 download(full?'listening-report.pdf':artType+'.pdf',blob)
 toast('PDF prepared · '+pages.length+(full?' pages':' page'))
}

;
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

;
const policyLinks=()=>['privacy','terms'].map((path,i)=>'<a class="plain" href="'+(hosted?'':'https://www.audexify.in')+'/'+path+'" target="_blank" rel="noopener noreferrer">'+(i?'Terms of use':'Privacy policy')+' ↗</a>').join(' ')
const coverSchemes=[['#171735','#887ac9','#ffb1da'],['#12070e','#b72027','#ffa261'],['#111523','#145992','#a8e9ee'],['#130f1c','#bd703d','#ffebae'],['#162622','#54887f','#e6edff'],['#050409','#464655','#eeedfa'],['#140c30','#9051fe','#ff87a1']]
const artColour=name=>coverSchemes[hash(name)%coverSchemes.length][1]
const hexRGB=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16))
const contrastTint=hex=>'rgb('+hexRGB(hex).map(v=>Math.round(config.light?v*.46:146+v*.42)).join(',')+')'
const spotifyMark=`<svg class="spmark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="currentColor"/><path d="M7 11 Q17 8 26 13M8 16 Q17 13 24 17.8M9 21 Q16 18.8 22.8 22" stroke="#101010" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>`
function instructions(){
 return `<ol class="guideSteps"><li><b>Open your Spotify account</b><p>Sign in on <a target="_blank" rel="noreferrer noopener" href="https://www.spotify.com/account/privacy/">Spotify’s privacy page ↗</a> and find “Download your data”.</p></li>
 <li><b>Request Extended streaming history</b><p>Choose this package for your full available history. Add Account data for saved music and playlists. Technical logs are optional.</p></li>
 <li><b>Check your email</b><p>Confirm the request if prompted. Preparation can take time. When Spotify emails you a download link, save the ZIP on this device.</p></li>
 <li><b>Open the ZIP here</b><p>Choose one listener’s files together. You can also extract the ZIP and select JSON files. They stay on this device.</p></li></ol>`
}
function stopLanding(){
 disposeDisc?.();$('#welcome')._observer?.disconnect();$('#welcome')._ctaObserver?.disconnect();stopSound();$('#welcome').replaceChildren()
}
function welcomeMarkup(resume=false){
 return `<div class="intro">
 <header class="landNav between"><button class="brand" data-act="toTop">${brand}</button>
 <nav aria-label="Get started" class="line">${btn('scrollGuide','How it works','','plain')+btn('features','Features','','plain')+btn('policy','Privacy','','plain')}</nav>
 ${connectButton()}</header>
 <div class="lead">
 <section class="pitch">
 <div class="kicker"><span class="equalizer">${[5,12,18,10,15,6].map(h=>`<i style="height:${h}px"></i>`).join('')}</span> Personal music intelligence</div>
 <h1>Your music,<br><em>decoded.</em></h1>
 <p>Audexify turns your Spotify listening history into personal stats, interactive timelines and shareable yearly recaps.</p>
 <div class="landActions">${btn('import','Upload Spotify data','up','btn primary')+btn(resume?'resume':'demo',resume?'Resume session':'Explore demo',resume?'arrow':'play','btn outline')}</div>
 <button class="privacyLink line" data-act="policy">${icon('lock')} Your files stay on your device</button>
 </section>
 <div class="discStage"><button data-act="spin" aria-label="Spin the disc" class="discPlane"><span id="disc">${hosted?'<picture><source media="(max-width:760px)" srcset="brand/disc-small.webp"><img alt="" width="1080" height="1080" fetchpriority="high" src="brand/disc.webp"></picture>':''}</span></button></div>
 </div>
 <div class="underHero between"><button class="line" data-act="scrollGuide">${icon('down')} How to get your data</button>
 <button id="sound" class="line" data-act="sound" title="Toggle original ambient sound">${soundLabel()}</button></div></div>
 <section class="walk section" id="guide"><div class="sticky"><div class="kicker">01 &nbsp; / &nbsp; Getting started</div><h2>Find your<br><em>listening history.</em></h2>
 <div class="wrap">${btn('import','Upload Spotify data','up','btn primary')+btn(resume?'resume':'demo',resume?'Resume session':'Explore demo','play')}</div></div>${instructions()}</section>
 <section id="features" class="section"><div class="kicker">02 &nbsp; / &nbsp; Explore Audexify</div><h2>A closer <em>listen.</em></h2>
 <div class="tour">${[['timeline','Time machine','Revisit the tracks you played on a birthday or the month you found a new favourite.'],['queue','Smart queues','Type “my songs at 2am” and build a queue from recorded listening times.'],['studio','Creative studio','Design a recap of your top songs and artists. Export a story, a video or a listening receipt.']].map(([k,title,copy],i)=>`<article class="card"><div class="featureVisual f${i}">${figure(i)}</div><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div>
 <div class="wrap">${btn('import','Upload Spotify data','up','btn primary')+btn(resume?'resume':'demo',resume?'Resume session':'Explore demo','play')}</div></section>
 <div class="mobileImport" hidden>${btn('import','Upload Spotify data','up','btn primary')}</div>
 <footer class="section wrap">${brand}<small class="grow">Free to use · Independent of Spotify</small>${policyLinks()+btn('restore','Restore snapshot','','plain')+select('landingMotion',opts(['Calm','Immersive','Reduced']),config.intensity,'Motion')}</footer>`
 }
const landingTitle=document.title
function welcome(){
 stopLanding();theme();document.title=landingTitle
 $('#welcome').innerHTML=welcomeMarkup(data.files.length>0)
 mountLanding()
 mountCredits()
}
function figure(i){
 if(i===0)return `<div class="spark">${Array.from({length:40},(_,i)=>`<i style="height:${10+65*Math.abs(Math.sin(i*.43)*Math.cos(i*.09))}%"></i>`).join('')}</div>`
 if(i===1)return `<div>${['Nights','Space Song','After Hours'].map((n,i)=>`<div class="line"><img class="cover" alt="" loading="lazy" width="42" height="42" src="${hosted?'brand/cover'+i+'.jpg':image(n)}">${n} ${icon('plus')}</div>`).join('')}</div>`
 return '<div class="miniPrint">04 / 12<br><em>On repeat.</em><br>MY MUSIC DIARY</div>'
}
const nerdToggle=()=>`<button class="nerdToggle line" role="switch" aria-checked="${config.nerd}" data-act="nerd">Nerd<span class="wide"> Mode</span><i></i></button>`
const simplePages=['home','timeline','queue','studio','story']
function minimalNav(){
 $('#side').inert=true;$('#side').replaceChildren()
 const navItem=(p,i)=>`<button class="navbtn ${p===page?'active':''}" data-act="go" ${p===page?'aria-current="page"':''} data-arg="${p}">${icon(p)}<span>${['Home','History','Playlist','Studio','Story'][i]}</span></button>`
 const links=simplePages.map(navItem).join('')
 $('#top').innerHTML=`<button class="brand" data-act="welcome" aria-description="Return to welcome page">${brand}${data.demo?'<small class="demoTag">Demo</small>':''}</button><nav aria-label="Workspace" class="line desktop">${links}</nav>
 <div class="line">${sq('find','search','Search or build a queue')+connectButton()+nerdToggle()+sq('moreMenu','menu','All tools','','desktop')}</div>`
 $('#dock').innerHTML=links+`<button data-act="moreMenu">${icon('more')}More</button>`
}
function journal(){
 const r=S.track[slide%S.track.length],a=S.artist[0],head=header(data.demo?'Demo archive':'Your archive',btn('import','Import','up'))
 if(!S.a.length)return head+homeSearchBar()+emptyPage()
 return head+homeSearchBar()+`<div class="liveSlot">${liveStatus()}</div>`+(r?`<section class="spotlight">
 <div class="storyCopy"><div class="kicker">${pad(slide%S.track.length+1)} / ${pad(S.track.length)} &nbsp; · &nbsp; ${orderNames[order]}</div>
 <h2>${esc(r.name)}</h2><p>${esc(r.artist)}${r.album?' · '+esc(r.album):''}</p><div class="wrap">${btn('detail','Track insights','wave','btn primary',itemKey(r))+addButton(r,true)+heart(itemKey(r))}</div><div class="wrap artActions">${artLinks(r)+btn('go','Listening story','arrow','plain','story')}</div></div>
 <button class="sleeve tilt" data-act="detail" data-arg="${esc(itemKey(r))}" aria-label="View track details">${cover(r)}</button>
 <div class="slideButtons line">${sq('slideTrack','prev','Previous track','-1')+sq('slideTrack','next','Next track','1')}</div>
 </section>`:'')+`<div class="quick">${[['Minutes listened',fmt(S.ms/60000),'analytics'],['Active days',fmt(S.days.size),'timeline'],['Tracks',fmt(S.track.length),'track'],['Leading artist',a?.name||'—','artist']].map(([k,v,p])=>`<button data-act="go" ${p===page?'aria-current="page"':''} data-arg="${p}"><small>${k}</small><b class="cut">${esc(v)}</b></button>`).join('')}</div>`+yearInvite()+
 `<div class="between wrap"><h2>In rotation</h2>${tabs('listView',{track:'Tracks',artist:'Artists',album:'Albums'},listView)}</div><div class="rotation">${rows(S[listView],5)}</div>${goBtn(listView,'View all '+names[listView].toLowerCase())}`+
 journalExtras()+`<details class="card" id="moreStats"><summary>More listening insights</summary>${date(S.first)} – ${date(S.last)} · ${fmt(S.plays)} qualified plays${chart(S.a)}<div class="wrap">${goBtn('dna','Music DNA')+goBtn('analytics','Analytics')+goBtn('ask','Ask Audexify')}</div></details>`
}
let listView='track'
function monthJourney(){
 const months=[...group(S.m,e=>period(e,'month'))]
 if(!months.length)return ''
 return `<div class="travel" tabindex="0" aria-label="Monthly highlights">${months.slice(-120).map(([m,a])=>{
 const r=rank(a)[0]
 return `<button class="card" data-act="month" data-arg="${m}">${cover(r)}<small>${m} · ${dur(sum(a))}</small><b class="cut">${esc(r.name)}</b><small class="cut">${esc(r.artist)}</small></button>`
 }).join('')}</div>`
}
const experienceActions={
 welcome:()=>{disposeStory?.();disposeStory=null;closeModal();landing=true;render();window.scrollTo(0,0);$('#welcome').focus({preventScroll:true})},
 ...landingActions,resume:()=>go('home'),
 policy:()=>modal('Your data, your choice',`<p>Audexify reads ZIP and JSON files locally. Reloading clears this session. An optional snapshot saves your history and memories unencrypted in this browser until cleared or evicted. Snapshots belong to the site address where you saved them. Other users of this browser profile can restore them.</p><p>Hosting providers receive normal page requests. No tracking or cloud analysis is built in. External links open other sites. File inventories can include field names. Downloaded graphics and even redacted files can reveal your listening habits.</p><p>Spotify sign-in opens separate controls. Spotify receives active feature requests, chosen track IDs and catalogue queries. Artwork loads from Spotify when you request it or view the player. Your own cover images stay in memory. Hiding the controls keeps the connection active. Disconnect there to clear the local Spotify session.</p><div class="wrap">${policyLinks()}</div>${btn('restore','Restore snapshot','timeline')}${btn('clear','Clear workspace','close')}`),
 nerd:()=>{config.nerd=!config.nerd;go('home')},
 moreMenu:()=>modal('Your tools',`<div class="toolGrid">${Object.entries(names).filter(([k])=>!simplePages.includes(k)).map(([k,v])=>btn('go',v,k,'btn',k)).join('')}</div>${btn('connect','Connect Spotify','headphones')+btn('import','Import data','up','btn primary')+btn('welcome','Welcome page','prev','plain')}`),
 slideTrack:n=>{slide=(slide+Number(n)+S.track.length)%S.track.length;const v=S.track[slide];selectedTint=artColour(v.album||v.name);render()},
 listView:k=>{listView=k;render()},
 month:m=>{from=[m+'-01',S.first].sort().at(-1);to=[iso(Date.UTC(+m.slice(0,4),+m.slice(5),0)),S.last].sort()[0];range='custom';go('timeline')},
 pin:k=>{const r=JSON.parse(k),v=S.track.find(t=>t.id===r[1]);actions.addNote();$('#memo').value=v.name+' — '+v.artist+' · ';$('#day').value=v.lastDay;$('#memo').focus()}
}

;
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

;
const editions={chrome:'Heavy rotation',stack:'Top five',nocturne:'2 AM club',wall:'Album wall',mix:'Queue cover',artist:'Artist spotlight',rewind:'Monthly rewind',print:'Mono receipt'}
const formats={'9:16':'Instagram / Snapchat story · 9:16','4:5':'Feed post · 4:5','1:1':'Square · 1:1','16:9':'Wallpaper · 16:9'}
let hideDates=false,hideStats=false,hideArtists=false,editionStats,preparedFile
function resetStudio(){
 hideDates=hideStats=hideArtists=hideTitles=false;editionStats=null;design='Auto';artType='press';ratio='9:16'
}
function editionColours(s){
 if(design!=='Auto')return palette[design]
 const v=s.track[0],scheme=coverSchemes[hash(v?.album||v?.name||'Audio')%coverSchemes.length]
 return [scheme[2],scheme[1]]
}
function drawEdition(canvas,type,stats,tiny,slideNo){
 const [w,h]=(tiny?'1:1':ratio).split(':').map(Number)
 canvas.width=tiny?240:w>h?1920:1080;canvas.height=canvas.width*h/w
 const c=canvas.getContext('2d'),H=1000*h/w,L=Math.min(1,H/1000)
 c.scale(canvas.width/1000,canvas.width/1000)
 const monthly=type==='rewind',night=type==='nocturne',mix=type==='mix',receipt=type==='print',wall=type==='wall'
 const s=monthly?totals(stats.a.filter(e=>period(e,'month')===stats.last.slice(0,7))):night?totals(stats.m.filter(e=>e.hour===2)):stats
 const tracks=mix?localQueue.map(t=>({...t,name:t.track})):s===S&&order!=='ms'?rank(s.m):s.track
 const v=tracks[slideNo]||tracks[0],top=s===S&&order!=='ms'?rank(s.m,'artist')[0]:s.artist[0]
 const [light,dark]=editionColours(v?{track:[v]}:s),paper=receipt||type==='artist'
 const ink=paper?'#101011':'#f7f6f2',accent=paper?'#282729':light
 c.fillStyle=receipt?'#efece4':paper?light:'#080809';c.fillRect(0,0,1000,H)
 const text=(str,x,y,px,width=856,col=ink,weight=700,align='left',font=artFont)=>{
  c.fillStyle=col;c.textAlign=align;c.font=weight+' '+(px*L)+'px '+(receipt?'monospace':font)
  c.fillText(str,x,H*y,width)
 }
 const line=(y,colour=ink)=>{c.fillStyle=colour;c.fillRect(70,H*y,860,1.6)}
 if(!paper){
  const g=c.createRadialGradient(620,.38*H,5,620,.38*H,Math.min(H*.59,720))
  g.addColorStop(0,light+'db');g.addColorStop(.48,dark+'c5');g.addColorStop(1,dark+'00')
  c.fillStyle=g;c.fillRect(0,0,1000,H)
  const rng=randomSeed(742)
  c.fillStyle='#ffffff26'
  for(let i=0;i<(tiny?1600:36000);i++)c.fillRect(rng()*1000,rng()*H,1.6,1.6)
 }
 const title=slideNo!=null?'No. '+pad(slideNo+1)+(subtitle?' / '+subtitle:''):(!tiny&&subtitle)||editions[type]
 const track=(v,i)=>!v?'—':hideTitles?'Track '+pad(i+1):v.name
 const artist=v=>!v||!v.artist?'':hideArtists?'Artist':v.artist
 const artistName=!top?'—':hideArtists?'Top artist':top.name
 stamp(c,70,H*.086,36*L,ink)
 text(hideDates||mix?'PERSONAL EDITION':monthly?stats.last.slice(0,7):periodName,930,.086,24,530,ink,400,'right','monospace')
 line(.112)
 if(!v&&!receipt){
  text(night?'No 2 AM plays':'No music here',70,.52,94)
 }else if(type==='chrome'||night||mix||type==='artist'){
  const wide=H<900,sz=wide?420:Math.min(810,H*.425),x=wide?268:500,y=H*(wide?.51:.427)
  c.save();c.translate(x,y);c.rotate(-.32)
  if(night){
   c.fillStyle=light;c.beginPath();c.arc(0,0,.44*sz,0,7);c.fill()
   c.fillStyle='#14131d';c.beginPath();c.arc(.17*sz,-.11*sz,.39*sz,0,7);c.fill()
  }else rotor(c,(g,a)=>{g.save();g.rotate(a);g.drawImage(discTexture(),-sz/2,-sz/2,sz,sz);g.restore()})
  c.restore()
  const ox=wide?510:70,ww=wide?417:860
  text(title,ox,wide?.32:.185,46,ww,accent,400)
  text(type==='artist'?artistName:track(v,slideNo||0),ox,wide?.51:.755,102,ww)
  text(type==='artist'?'By listening time':artist(v),ox,wide?.63:.815,45,ww,ink,400)
  if(!hideStats&&!(type==='artist'&&!top))text(mix?fmt(tracks.length)+' TRACKS':fmt((type==='artist'?top:v)?.plays||0)+' QUALIFIED PLAYS',ox,wide?.76:.871,26,ww,accent,700,'left','monospace')
 }else if(wall){
  text(title,70,.214,75)
  const count=Math.min(9,s.album.length),size=Math.min(275,H*.198)
  for(let i=0;i<count;i++){
   const x=500+(i%3-1)*size-size/2,y=.26*H+Math.floor(i/3)*size
   const [a,b,d]=coverSchemes[hash(s.album[i].name)%coverSchemes.length],g=c.createLinearGradient(x,y,x+size,y+size)
   g.addColorStop(0,a);g.addColorStop(.58,b);g.addColorStop(1,d);c.fillStyle=g;c.fillRect(x,y,size-4,size-4)
   c.fillStyle='#ffffff88';c.beginPath();c.arc(x+size*.52,y+size*.43,size*.275,0,7);c.fill()
   c.fillStyle='#111b';c.fillRect(x,y+size*.72,size-4,.28*size-4)
   text(hideTitles?'Album '+(i+1):s.album[i].name,x+size*.49,(y+size*.895)/H,20,size*.88,'white',700,'center')
  }
  if(!count)text('Album data unavailable',70,.53,52)
 }else{
  text(title,70,.229,88)
  const rows=tracks.slice(0,receipt?7:5)
  rows.forEach((t,i)=>{
   const y=.316+i*.48/(receipt?7:5)
   text(pad(i+1),70,y,30,70,accent,400,'left','monospace')
   text(track(t,i),155,y,receipt?33:49,560)
   if(!receipt)text(artist(t),156,y+.031,24,560,ink,400)
   if(!hideStats)text(receipt?fmt(t.plays)+' plays':dur(t.ms),930,y,28,195,accent,400,'right')
  })
  line(.802)
  text(hideStats?'PERSONAL ARCHIVE':fmt(s.ms/60000)+' minutes',70,.87,49)
  if(receipt){let r=randomSeed(767);for(let i=665;i<926;i+=r()*10+3)c.fillRect(i,.825*H,1+r()*5,H*.044)}
 }
 line(.906)
 text(data.demo?'SYNTHETIC DEMO':'MY LISTENING ARCHIVE',70,.944,21,540,ink,400,'left','monospace')
 text('AUD / 03',930,.944,21,255,ink,400,'right','monospace')
}
function pngBlob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG unavailable'))))}
async function shareCard(){
 const file=new File([await pngBlob($('#art'))],'Audexify.png',{type:'image/png'})
 try{
  if(navigator.canShare?.({files:[file]}))return await navigator.share({files:[file]})
 }catch(e){if(e.name==='AbortError')return}
 download(file.name,file);toast('Saved PNG for sharing')
}
// Store compressed images without re-compressing them.
function slideZip(entries){
 const chunks=[],index=[]
 let size=0
 for(const [name,png] of entries){
  const filename=new TextEncoder().encode(name)
  for(const dir of [true,false]){
   const n=dir?46:30,b=new Uint8Array(n+filename.length),v=new DataView(b.buffer),off=dir?6:4
   v.setUint32(0,dir?0x02014b50:0x04034b50,true);v.setUint16(4,20,true);v.setUint16(off,20,true)
   v.setUint16(off+8,33,true);v.setUint32(off+10,crc(png),true)
   for(const p of [14,18])v.setUint32(off+p,png.length,true)
   v.setUint16(off+22,filename.length,true);b.set(filename,n)
   if(dir){v.setUint32(42,size,true);index.push(b)}
   else{chunks.push(b,png);size+=b.length+png.length}
  }
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer)
 v.setUint32(0,0x06054b50,true);v.setUint16(8,index.length,true);v.setUint16(10,index.length,true)
 v.setUint32(12,index.reduce((a,b)=>a+b.length,0),true);v.setUint32(16,size,true)
 return new Blob([...chunks,...index,end],{type:'application/zip'})
}
async function carousel(){
 const s=editionStats
 if(!s.track.length)return toast('Select a range with music first')
 const frames=[],c=document.createElement('canvas')
 modal('Creating top track slides','<div class="loading"></div><div id="packing"></div>'+btn('close','Cancel'))
 const target=$('#packing')
 for(let i=0;i<Math.min(s.track.length,10);i++){
  if(!target.isConnected)return
  target.textContent='Slide '+(i+1)
  drawEdition(c,'chrome',s,false,i)
  const frame=await new Promise((resolve,reject)=>c.toBlob(v=>v?resolve(v):reject(Error('Encoding failed')),'image/jpeg',.94))
  frames.push([pad(i+1)+'.jpg',new Uint8Array(await frame.arrayBuffer())])
 }
 if(!target.isConnected)return
 readyToSave('slides.zip',slideZip(frames))
}
async function clip(allScenes=false){
 stopPreview?.()
 const src=$('#art'),c=document.createElement('canvas')
 if(!c.captureStream||!window.MediaRecorder)return toast('Video unavailable here. Use PNG.')
 const mimeType=['video/mp4;codecs=avc1.42E028','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
 if(!mimeType)return toast('No supported video encoder. Use PNG.')
 const seconds=motion.seconds,n=allScenes?(artType==='annual'?yearSlides().length:6):1,length=n*seconds
 let scene=-1,paint
 c.width=src.width;c.height=src.height
 const stream=c.captureStream(24),chunks=[]
 try{
  const encoder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:5500000})
  modal('Rendering a silent motion clip','<progress max="'+length+'" id="recording"></progress>'+btn('close','Cancel'))
  const target=$('#recording'),start=performance.now()
  encoder.ondataavailable=e=>chunks.push(e.data)
  encoder.onstop=()=>{
   stream.getTracks().forEach(t=>t.stop())
   if(!target.isConnected)return
   closeModal()
   if(!chunks.some(b=>b.size))return toast('Video unavailable. Use PNG.')
   readyToSave((allScenes?'listening-story.':'motion.')+(mimeType.includes('mp4')?'mp4':'webm'),new Blob(chunks,{type:mimeType}))
  }
  encoder.onerror=()=>{stream.getTracks().forEach(t=>t.stop());if(!target.isConnected)return;closeModal();toast('Video encoder failed. Try a smaller format.')}
  function draw(){
   if(encoder.state!=='recording')return
   const elapsed=(performance.now()-start)/1000
   if(!target.isConnected||elapsed>=length){encoder.stop();return}
   const i=Math.min(n-1,Math.floor(elapsed/seconds))
   if(i!==scene){scene=i;paint=framePainter(node=>printScene(node,allScenes?i:undefined))}
   target.value=elapsed
   paint(c,elapsed,elapsed%seconds/seconds,i>0)
   requestAnimationFrame(draw)
  }
  encoder.start();draw()
 }catch{stream.getTracks().forEach(t=>t.stop());closeModal();toast('Video encoder unavailable. Use PNG.')}
}
function readyToSave(name,blob){
 preparedFile={name,blob}
 modal('Ready to save',`<p>${esc(name)} · ${(blob.size/1e6).toFixed(1)} MB</p>`+btn('savePrepared','Download file','down','btn primary'))
}
const editionActions={savePrepared:()=>{if(preparedFile){download(preparedFile.name,preparedFile.blob);closeModal();confetti()}},video:()=>clip(),storyFilm:()=>clip(true),carousel,shareCard,surprise:()=>{artType=Object.keys(editions).filter(k=>k!=='mix'&&k!==artType&&k!=='nocturne')[Math.floor(Math.random()*5)];design=Object.keys(palette)[Math.floor(Math.random()*6)];render()}}

;
// Only requested cover results and current playback cross into the interface. Tokens stay in the player.
let pendingQuery='',playerOpener
let playerTint='',playerReady=false,pendingUris=[]
function openPlayer(uris=[]){
 closeModal();stopSound()
 if($('#sound'))$('#sound').innerHTML=soundLabel()
 if(location.protocol==='file:')return modal('Connect Spotify',note('Open the hosted version for optional Spotify features. Your local files and queues will stay in this window.')+'<a href="https://www.audexify.in/" target="_blank" rel="noopener noreferrer">Open hosted Audexify ↗</a>')
 playerOpener=document.activeElement
 const host=$('#playerHost')
 host.hidden=false
 playerButton();pendingUris=uris
 if(!host.firstChild)host.innerHTML='<iframe title="Optional Spotify controls" src="/player.html" referrerpolicy="no-referrer"></iframe>'
 if(playerReady)deliverUris()
 host.firstChild.focus()
}
function deliverUris(){
 if(pendingUris.length)$('#playerHost iframe').contentWindow.postMessage({uris:pendingUris},location.origin)
 if(pendingQuery)$('#playerHost iframe').contentWindow.postMessage({action:'prefill',query:pendingQuery},location.origin)
 pendingUris=[];pendingQuery=''
}
function playerButton(){
 const existing=$('#playerShortcut')
 if(existing)existing.remove()
 if(!$('#playerHost').firstChild||!$('#playerHost').hidden)return
 const el=document.createElement('button')
 el.id='playerShortcut';el.className='btn';el.dataset.act='connect';el.innerHTML=spotifyMark+'Spotify'
 document.body.append(el)
}
function restorePlayerFocus(){
 const next=playerOpener?.isConnected?playerOpener:$('#playerShortcut')||$('.accountButton')
 if(next&&next!==document.body)next.focus({preventScroll:true})
 playerOpener=null
}
function disconnectPlayer(){
 connectedSpotify=false;liveTrack=null;pendingQuery='';clearCovers();refreshAccount()
 $('#playerHost').hidden=true;$('#playerHost').replaceChildren();playerReady=false;pendingUris=[];playerTint='';playerButton();theme()
}
window.addEventListener('message',e=>{
 const f=$('#playerHost iframe')
 if(!f||e.source!==f.contentWindow||e.origin!==location.origin)return
 switch(e.data?.action){
  case 'ready':playerReady=true;deliverUris();break
  case 'hide':$('#playerHost').hidden=true;playerButton();restorePlayerFocus();break
  case 'connected':connectedSpotify=true;refreshAccount();toast('Connected to Spotify');break
  case 'playing':liveTrack=/^[a-zA-Z0-9]{22}$/.test(e.data.value?.id)?e.data.value:null;refreshAccount();break
  case 'artResults':artworkResponse(e.data.value);break
  case 'expired':connectedSpotify=false;liveTrack=null;clearCovers();refreshAccount();if(!landing)render();break
  case 'disconnect':disconnectPlayer();if(!landing)render();restorePlayerFocus();toast('Spotify disconnected');break
  case 'tint':playerTint=/^#[0-9a-f]{6}$/i.test(e.data.value)?e.data.value:'';theme();break
 }
})
const bridgeActions={
 connect:()=>openPlayer(),
 sendQueue:()=>{
  const ids=[...new Set(localQueue.map(t=>spotifyTrackId(t)||artworkCache.get(artworkKey(t))?.id).filter(Boolean).map(id=>'spotify:track:'+id))]
  if(!ids.length)return modal('No linked tracks',note('Match a recording from its Album art menu first. Basic histories and demo tracks can lack Spotify IDs. Search the Spotify catalogue in the player or import extended history.')+btn('connect','Open Spotify controls','headphones'))
  modal('Send tracks to Spotify?',note(ids.length+' of '+localQueue.length+' tracks have Spotify IDs. Only those IDs go to the player. Review and confirm playback or playlist creation there. Your archive stays private.')+btn('reviewSend','Review tracks','external','btn primary',JSON.stringify(ids)))
 },
 reviewSend:arg=>openPlayer(JSON.parse(arg))
}

;
// Audexify 3.0 additions. Spotify art remains live-linked and never enters exports.
let connectedSpotify=false,artTimer
const creditMarkup=()=>`<div class="v3-credit"><span>Made with 💖 from Sambalpur<br><b>By A Sumit Ranjan</b></span><nav aria-label="Creator profiles"><a href="https://www.instagram.com/asumit_30/" target="_blank" rel="noopener noreferrer" aria-label="Sumit on Instagram">Instagram ↗</a><a href="https://www.linkedin.com/in/a-sumit-ranjan-338206442" target="_blank" rel="noopener noreferrer" aria-label="Sumit on LinkedIn">LinkedIn ↗</a></nav></div>`
const connectButton=()=>`<button class="btn spotifyBtn accountButton" data-act="connect" aria-label="${connectedSpotify?'Connected to Spotify. Open player':'Connect Spotify'}">${spotifyMark}${connectedSpotify?'<i class="statusDot"></i>Connected':'Connect Spotify'}</button>`
function mountCredits(){const foot=$(landing?'#welcome footer':'#foot');if(foot&&!foot.querySelector('.v3-credit'))foot.insertAdjacentHTML('beforeend',creditMarkup())}
function homeSearchBar(){
 return `<section class="homeFind"><div><span class="kicker">Search your archive</span><label class="homeFindBox">${icon('search')}<input id="homeSearch" type="search" autocomplete="off" placeholder="Try ‘Radiohead’, ‘my late night songs’…" aria-label="Search your music"><button data-act="runHomeSearch" class="square" aria-label="Search and queue">${icon('arrow')}</button></label><div id="homeSearchResults" aria-live="polite"></div></div><div class="homeFindActions">${btn('find','Ask or queue','ask','btn')+btn('go','Compare','friends','btn','friends')}</div></section>`
}
document.addEventListener('keydown',e=>{if(e.target.id==='homeSearch'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();actions.runHomeSearch()}})
document.addEventListener('input',e=>{if(e.target.id==='homeSearch'){clearTimeout(artTimer);artTimer=setTimeout(()=>homeSearch(false),160)}})

let coverRequest=0, artMatches=[], artRecord, liveTrack
const customCovers=new Map(),artworkCache=new Map()
const artworkKey=v=>JSON.stringify([clean(v.artist||''),clean(v.name||v.track||''),clean(v.album||'')])
function spotifyTrackId(v){
 const value=v.id||''
 return /^(?:spotify:track:)?[A-Za-z0-9]{22}$/.test(value)?value.slice(-22):''
}
const validArt=x=>x&&/^https:\/\/i\.scdn\.co\/image\/[A-Za-z0-9]+$/.test(x.url)&&/^[A-Za-z0-9]{22}$/.test(x.id)
function cover(v,cls=''){
 const key=artworkKey(v),src=v.k!=='artist'&&(customCovers.get(key)||artworkCache.get(key)?.url)
 return `<img alt="" class="cover ${cls} ${v.k==='artist'?'circle':''} ${src?'actual-cover':''}" src="${src||image(v.album&&v.k!=='artist'?v.album:v.name||v.track||'Music')}" referrerpolicy="no-referrer">`
}
const spotifyLink=(v,label='Open Spotify')=>`<a class="spotifyArtworkCredit" href="https://open.spotify.com/track/${v.id}" target="_blank" rel="noopener noreferrer">${spotifyMark}${esc(label)} ↗</a>`
function artLinks(v){
 const key=artworkKey(v),remote=artworkCache.get(key)
 return `<span class="artworkControls">${remote?spotifyLink(remote):''}${btn('lookupArt',customCovers.has(key)||remote?'Change cover':'Album art','album','plain',v.id)}</span>`
}
function clearCovers(all=false){
 coverRequest++;artMatches=[];artRecord=null;artworkCache.clear()
 if(all)customCovers.clear()
}
function refreshAccount(){
 for(const b of all('.accountButton'))b.outerHTML=connectButton()
 for(const b of all('.liveSlot'))b.innerHTML=liveStatus()
}
function liveStatus(){
 if(!liveTrack)return ''
 const v=liveTrack
 return `<section class="nowStrip">${validArt(v)?`<img alt="" width="52" height="52" referrerpolicy="no-referrer" src="${v.url}">`:''}<div class="grow"><small>${v.playing?'Now playing':'Paused'} · Spotify</small><b class="cut">${esc(v.name)} · ${esc(v.artist)}</b></div>${spotifyLink(v,'Listen')}${sq('connect','headphones','Player controls')}</section>`
}
function lookupArtwork(id){
 const v=(page==='studio'?editionStats:S).track.find(r=>r.id===id)
 if(!v)return toast('Select a track first')
 const key=artworkKey(v),direct=spotifyTrackId(v)
 coverRequest++;artRecord=v;artMatches=[]
 modal('Album art',`<div class="line">${cover(v,'bigcover')}<div class="grow"><b>${esc(v.album||v.name)}</b><p>${esc(v.artist)}</p></div></div>
 <p>Only this ${direct?'track ID':'title and artist'} will be sent to Spotify when you request artwork. The cover stays in this session and is excluded from exports.</p>
 ${connectedSpotify?btn('enableArtwork',direct?'Get Spotify cover':'Search Spotify','search','btn primary'):btn('connect','Connect Spotify','headphones','btn primary')}
 <div id="artResults" aria-live="polite"></div>
 <label>Use your own image<input id="uploadArtwork" type="file" accept="image/jpeg,image/png,image/webp"></label>
 <small>Your own image can also be used in Studio. Up to 8 MB.</small>
 ${customCovers.has(key)||artworkCache.has(key)?btn('clearArtwork','Reset artwork','close'):''}`)
 $('#uploadArtwork').onchange=e=>loadPhoto(e.target.files[0],url=>applyArt(v,url))
}
async function loadPhoto(file,done){
 if(!file)return
 const token=coverRequest,dialog=$('#modal .stack')
 try{
  if(file.size>8e6||!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error()
  const bmp=await createImageBitmap(file),c=document.createElement('canvas')
  const scale=Math.min(1,1920/Math.max(bmp.width,bmp.height))
  c.width=Math.max(1,Math.round(bmp.width*scale));c.height=Math.max(1,Math.round(bmp.height*scale))
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close()
  if(token===coverRequest&&(!dialog||dialog.isConnected))done(c.toDataURL(file.type==='image/png'?'image/png':'image/jpeg',.93))
 }catch{if(dialog?.isConnected&&$('#artResults'))$('#artResults').textContent='Choose a valid JPEG, PNG or WebP under 8 MB.';else toast('Choose a valid JPEG, PNG or WebP under 8 MB.')}
}
function applyArt(v,entry){
 const key=artworkKey(v)
 customCovers.delete(key);artworkCache.delete(key)
 if(typeof entry==='string')customCovers.set(key,entry)
 else if(validArt(entry))artworkCache.set(key,entry)
 coverRequest++;artMatches=[];artRecord=null;closeModal();render();toast(entry?'Artwork updated':'Artwork reset')
}
function fetchCover(){
 const frame=$('#playerHost iframe'),v=artRecord
 if(!frame||!connectedSpotify||!v)return
 const id=spotifyTrackId(v)
 $('#artResults').innerHTML='<div class="loading"></div>Looking up this recording…'
 frame.contentWindow.postMessage({action:'lookupArtwork',key:String(++coverRequest),...(id?{uri:'spotify:track:'+id}:{query:[v.name,v.artist].join(' ')})},location.origin)
}
function artworkResponse(r){
 const out=$('#artResults')
 if(!out||!artRecord||!connectedSpotify||r?.key!==String(coverRequest))return
 artMatches=(r.items||[]).filter(validArt)
 if(r.exact&&artMatches[0]&&artMatches[0].id===spotifyTrackId(artRecord))return applyArt(artRecord,artMatches[0])
 out.innerHTML=artMatches.length?'<h3>Choose the right recording</h3>'+artMatches.map((x,i)=>`<div class="wrap"><button class="line artMatch grow" data-act="pickArtwork" data-arg="${i}"><img class="cover actual-cover" alt="" src="${x.url}"><span>${esc(x.name)}<small>${esc(x.artist)} · ${esc(x.album)}</small></span></button>${spotifyLink(x)}</div>`).join(''):esc(r.error||'No matching cover found. Try your own image.')
}
function homeSearch(submit=true){
 clearTimeout(artTimer)
 const q=$('#homeSearch')?.value.trim(),out=$('#homeSearchResults')
 if(!out)return
 if(!q){homeSearch.last=null;out.replaceChildren();return}
 const {hits,label}=planQueue(q,S)
 if(submit&&hits.length)return addMix(homeSearch.last?.q===q&&homeSearch.last.stats===S?homeSearch.last.hits:hits)
 homeSearch.last={q,stats:S,hits}
 out.innerHTML=`<div class="homeSearchPanel"><small>${esc(label)} · ${hits.length} match${hits.length===1?'':'es'}</small>
 ${hits.slice(0,5).map(v=>`<div class="line">${row(v,-1,'ms')}${addButton(v)}</div>`).join('')}
 <div class="wrap">${hits.length?btn('runHomeSearch','Queue '+hits.length+(hits.length===1?' track':' tracks'),'plus','btn primary'):''}${btn('askSearch','Ask about plays','ask','btn',q)}${btn('catalogue','Search on Spotify','external','plain',q)}</div></div>`
}
function addMix(hits){
 const n=enqueueMany(hits.map(toTrack));go('queue');toast(n?n+(n===1?' track added':' tracks added'):'Already in your queue')
}
const creatorActions={
 runHomeSearch:()=>homeSearch(),lookupArt:lookupArtwork,enableArtwork:fetchCover,
 pickArtwork:i=>{if(artMatches[i])applyArt(artRecord,artMatches[i])},
 clearArtwork:()=>applyArt(artRecord,null),
 catalogue:q=>{pendingQuery=q.slice(0,160);openPlayer()},
}

;
// Procedural illustration, shared by the interactive story and the export renderer.
const skies=[
 ['#795d74','#ffcd97','#fff1bd','#ac7064','#321e28'],
 ['#416e87','#c3e6da','#fff2c9','#679895','#122b35'],
 ['#b34e35','#ffb876','#ffe1a0','#bf593c','#351821'],
 ['#0d1737','#726b99','#f9e9ce','#444575','#101024'],
 ['#5b5468','#dd9f87','#ffeacc','#8f6871','#211e32'],
 ['#10122a','#3e5972','#fff1c9','#284358','#090f1f']
]
function room(c,scene,offset=0,accent='',tiny=false){
 const [sky,horizon,sun,ridge,ink]=skies[scene],rand=randomSeed(342)
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const disc=(x,y,r,col,h=r)=>{c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
 const path=(col,...pts)=>{c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill()}
 const grad=(a,b,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 c.save();c.beginPath();c.rect(0,0,1000,900);c.clip()
 rect(0,0,1000,665,grad(sky,horizon,590))
 const x=[610,384,715,524,370,685][scene]+offset*22,y=[367,205,404,224,320,194][scene]
 if(scene===3||scene===5)for(let i=0;i<135;i++)disc(rand()*1000,rand()*402,rand()*1.7,'#fffc')
 c.shadowColor=sun;c.shadowBlur=tiny?0:43
 disc(x,y,scene===3||scene===5?61:108,sun);c.shadowBlur=0
 for(let i=0;i<24;i++)disc(rand()*1000,245+rand()*235,rand()*285, '#fff2df28',rand()*6)
 for(let i=0;i<4;i++){
  c.beginPath();c.moveTo(0,680)
  for(let j=0;j<=1000;j+=4){
   const k=j+offset*(i+1)*15
   c.lineTo(j,414+50*i+50*Math.sin(k*.008+i*2)+26*Math.sin(k*.023+i)+7*Math.cos(k*.044)+rand()*6)
  }
  c.lineTo(1000,680);c.fillStyle=i<2?ridge:ink;c.globalAlpha=[.45,.83,.56,.92][i];c.fill()
 }
 c.globalAlpha=1
 c.save();c.translate(262+offset*41,564)
 rect(-2,-232,4,212,ink)
 for(let i=0;i<5;i++){
  const w=89-i*8,t=-37*i
  rect(-w*.42,t-36,w*.84,42,ink)
  path(ink,[-w,t-20],[-w*.7,t-17],[0,t-43],[w*.7,t-17],[w,t-20],[w*.79,t-9],[-w*.79,t-9])
  for(let j=-2;j<=2;j++)rect(j*10-3,t-6,5,7,horizon)
 }
 c.restore()
 for(let i=0;i<4;i++){
  const a=442+i*37+offset*33,b=286-12*i+Math.sin(i*3)*16
  path(ink,[a-12,b-6],[a,b],[a+12,b-7],[a,b+4])
 }
 // Cedar tracery, sliding screens, and the recessed window ledge.
 rect(0,636,1000,264,ink);rect(0,644,1000,256,grad(ink,sky,920))
 for(const side of [0,1]){
  c.save();if(side){c.translate(1000,0);c.scale(-1,1)}
  const edge=side?136+offset*34:86-offset*34
  rect(0,0,edge,644,ink);rect(0,34,edge-14,572,grad(ridge,horizon,720))
  for(let i=edge-18;i>=0;i-=40)rect(i,32,6,600,ink)
  for(let j=52;j<614;j+=68)rect(0,j,edge,7,ink)
  rect(edge-4,0,3,640,horizon)
  c.restore()
 }
 rect(0,0,1000,35,ink);rect(0,48,1000,11,ink);rect(0,615,1000,20,ink);rect(0,638,1000,4,horizon)
 for(let j=0;j<20;j++)rect(0,650+rand()*245,1000,rand()*4,'#0002')
 for(let j=0;j<9;j++)path('#120d1699',[j*123,642],[j*123+2,642],[j*170-190,900],[j*170-196,900])
 // A cut branch in a ceramic vase.
 c.save();c.translate(825-offset*26,655)
 disc(0,0,69,'#0005',10);disc(0,-47,42,ink,54);rect(-16,-117,32,47,ink)
 for(let i=0;i<4;i++){
  let a=0,b=-101
  for(let j=0;j<7;j++){
   const d=a+rand()*37-29,f=b-rand()*35-13
   path(ink,[a-2,b],[d-1,f],[d+1,f],[a+2,b])
   const l=rand()>.5?1:-1
   path(ink,[d,f],[d+l*24,f-24],[d+l*42,f-27],[d+l*23,f-11])
   if(scene===0||scene===4)disc(d,f,5+rand()*6,'#ffbea8')
   a=d;b=f
  }
 }
 c.restore()
 c.save();c.translate(500+offset*42,716)
 disc(0,63,330,'#0006',63)
 path('#171317',[-315,63],[315,63],[315,96],[-315,96])
 path('#a56b46',[-315,63],[315,63],[315,83],[-315,83])
 path('#30242a',[-315,63],[-235,-98],[235,-98],[315,63])
 c.scale(1,.35)
 disc(-36,-60,205,'#cfbb98');disc(-36,-65,201,'#090a10')
 for(let i=77;i<196;i+=5){c.strokeStyle='#fff2';c.lineWidth=1.5;c.beginPath();c.arc(-36,-65,i,0,7);c.stroke()}
 rotor(c,(g,a)=>recordFace(g,-36,-65,199,accent||horizon,a,'A'))
 rotor(c,(g)=>{
 const c=g
 const disc=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=col;c.fill()}
 const path=(col,...pts)=>{c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.fillStyle=col;c.fill()}
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 disc(191,-185,28,'#99938a');disc(191,-185,19,ink)
 path('#c6bdac',[185,-186],[196,-184],[168,8],[98,60],[91,50],[156,0])
 rect(73,43,37,26,'#f0e8dd');disc(-260,98,10,'#ff7956')
 })
 c.restore()
 if(!tiny)for(let i=0;i<8500;i++)rect(rand()*1000,rand()*900,1.8,1.8,rand()>.5?'#fff1':'#1111')
 c.restore()
}
function drawRoom(canvas,i,x=0){
 const c=canvas.getContext('2d')
 c.setTransform(canvas.width/1000,0,0,canvas.height/900,0,0)
 room(c,i,x,'',true)
}

;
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
 <nav aria-label="Story chapters">${cards.map(([title],i)=>`<button data-act="chapter" data-arg="${i}" aria-label="Chapter ${pad(i+1)} · ${esc(title)}">${pad(i+1)}</button>`).join('')}</nav></div>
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
 stamp(c,x,H*.093,wide?25:38,'#fff8eb')
 text(pad(index+1)+'   /   06',wide?340:794,H*.093,wide?15:21,142,tone,'monospace')
 text((!tiny&&!book&&subtitle||tag).toUpperCase(),x,y,wide?18:26,w,tone,'monospace')
 text(title,x,y+H*.103,wide?53:H*.078,w,'#fff8eb',artFont,700)
 text(subtitleText,x,y+H*.165,wide?23:35,w)
 text(extra,x,y+H*.21,wide?18:28,w,tone)
 text(data.demo?'SYNTHETIC DEMO':'LISTENING DIARY',x,H*.93,wide?15:21,w,tone,'monospace')
}
const storyActions={
 chapter:i=>$('#chapter'+i).scrollIntoView({behavior:noMotion()?'instant':'smooth',block:'center'}),
 editStory:()=>{focusArt='';artType='kyoto';studioChapter=storyIndex;ratio='9:16';go('studio')}
}

;
let activeLayer,layers,layerOrder,layerHistory,layerFuture,layerSerial,layerBoxes=[],editingKey=''
function newLayer(type){
 const common={type,x:50,y:50,opacity:100,rotation:0}
 if(type==='photo')return {...common,y:38,size:36,shape:'soft',zoom:100,panX:50,panY:50,filter:'none'}
 if(type==='sticker')return {...common,size:14,y:29,symbol:'spark',color:'#fff4bf'}
 return {...common,text:'',size:6,color:'#ffffff',align:'center',panel:'none',face:'Theme',spacing:0,weight:'700',shadow:true}
}
function resetDesign(){
 layers={caption:newLayer('caption'),photo:newLayer('photo')}
 activeLayer='caption';studioChapter=1;layerOrder=['photo','caption'];layerHistory=[];layerFuture=[];layerSerial=0;editingKey='';layerBoxes=[]
}
resetDesign()
function layerSnapshot(){
 return {activeLayer,layerOrder:[...layerOrder],layers:Object.fromEntries(Object.entries(layers).map(([id,v])=>[id,{...v}]))}
}
function rememberLayer(k=''){
 if(k&&editingKey===k)return
 editingKey=k;layerHistory.push(layerSnapshot());layerFuture=[]
 if(layerHistory.length>20)layerHistory.shift()
}
function restoreLayers(from,to){
 if(!from.length)return
 to.push(layerSnapshot());editingKey=''
 ;({activeLayer,layerOrder,layers}=from.pop());refreshLayers()
}
const layerVisible=v=>v.type==='photo'?!!v.image:v.type==='caption'?!!v.text.trim():true
function layerUI(){
 const v=layers[activeLayer],kind=v.type
 const slider=(p,label,min,max)=>`<label>${label}<input type="range" aria-label="${label}" min="${min}" max="${max}" value="${v[p]}" data-field="${p}"><output>${Math.round(v[p])}</output></label>`
 const choose=(p,label,opts)=>`<label>${label}${select('layer_'+p,opts,v[p],label)}</label>`
 const color=`<label>Ink<input type="color" value="${v.color||'#ffffff'}" id="layer_color"></label>`
 const tools=kind==='caption'?`<textarea rows="2" maxlength="180" id="layer_text" aria-label="Caption" placeholder="Write a memory…">${esc(v.text)}</textarea>
 ${choose('face','Font',opts(['Theme','Inter','Georgia','monospace','cursive']))}
 ${choose('align','Alignment',{left:'Left',center:'Centre',right:'Right'})}
 ${choose('panel','Background',{none:'None',dark:'Ink',light:'Paper',glass:'Translucent'})}
 ${color}
 <details><summary>Typography</summary>${choose('weight','Weight',{'400':'Regular','700':'Bold'})}${slider('spacing','Letter spacing',-4,18)}
 <label>Shadow<input type="checkbox" id="layer_shadow" ${v.shadow?'checked':''}></label></details>`:
 kind==='sticker'?choose('symbol','Mark',{spark:'Starburst',wave:'Audexify',heart:'Heart',ring:'Target',notes:'Music notes'})+color:
 `<label class="imagePick">${v.image?'Replace':'Add'} photo<input type="file" id="layerFile" accept="image/jpeg,image/png,image/webp"></label>
 <small>JPEG, PNG or WebP up to 8 MB. Stays on this device.</small>
 ${choose('shape','Crop',{rectangle:'Original',soft:'Rounded',circle:'Circle',square:'Square',frame:'Instant print'})}
 ${choose('filter','Treatment',{none:'Original','grayscale(1)':'Monochrome','sepia(.8)':'Sepia','contrast(1.3) saturate(1.6)':'Vivid','grayscale(1) contrast(1.7)':'Ink'})}
 ${slider('zoom','Zoom',100,300)}${slider('panX','Focal X',0,100)}${slider('panY','Focal Y',0,100)}`
 const keys=layerOrder.slice().reverse()
 return `<div class="layerEdit stack"><div class="between"><h2>Layers</h2><div class="line">${btn('undoLayer','Undo','','plain')+btn('redoLayer','Redo','','plain')}</div></div>
 <div class="line toolsAdd">${['caption','photo','sticker'].map((k,i)=>btn('addLayer',['Text','Photo','Sticker'][i],'plus','btn',k)).join('')}</div>
 <div class="layerList">${keys.map(id=>`<button aria-pressed="${id===activeLayer}" data-act="layer" data-arg="${id}">${icon(({caption:'ask',photo:'album',sticker:'studio'})[layers[id].type])}<span class="cut">${esc(layers[id].text||layers[id].type)} ${id.match(/\d+/)?.[0]||''}</span></button>`).join('')}</div>
 <div class="between layerOrder">${btn('lift','Forward','up','plain','1')+btn('lift','Back','down','plain','-1')+sq('cloneLayer','plus','Duplicate layer')+sq('deleteLayer','close','Delete layer')}</div>
 ${tools}${slider('size','Size',kind==='caption'?2:5,kind==='caption'?22:100)}${slider('rotation','Rotation',-180,180)}${slider('opacity','Opacity',5,100)}
 <details><summary>Position</summary>${slider('x','Horizontal',0,100)}${slider('y','Vertical',0,100)}</details>
 <small>Drag a layer to move it. Use the round handle to turn and resize it. Layers are shared across story slides.</small>
 ${btn('resetLayers','Clear layers','close','plain')}</div>`
}
function textLayout(c,v,W,H){
 let px=Math.min(W,H)*v.size/100,lines,w,h
 const face=v.face==='Theme'?artFont:v.face
 for(let pass=0;pass<32;pass++){
  c.font=v.weight+' '+px+'px '+face
  if('letterSpacing' in c)c.letterSpacing=px*v.spacing/100+'px'
  lines=[]
  for(const part of v.text.split('\n')){
   let line=''
   for(const word of part.split(/\s+/)){
    if(line&&c.measureText(line+' '+word).width>W*.81){lines.push(line);line=''}
    line+=(line?' ':'')+word
   }
   lines.push(line)
  }
  h=px*(lines.length*1.15+.4);w=Math.min(W*.94,Math.max(...lines.map(t=>c.measureText(t).width))+px*.55)
  if(h<=H*.92)break
  px*=.84
 }
 return {w,h,px,lines}
}
function paintLayers(canvas,track=false){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 if(track)layerBoxes=[]
 for(const id of layerOrder){
  const v=layers[id]
  if(!layerVisible(v))continue
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=v.opacity/100
  let w=Math.min(W,H)*v.size/100,h=w,layout
  if(v.type==='caption'){layout=textLayout(c,v,W,H);w=layout.w;h=layout.h}
  if(v.type==='photo'&&['rectangle','soft'].includes(v.shape)){
   const scale=Math.min(W/v.image.width,H/v.image.height)*v.size/100
   w=v.image.width*scale;h=v.image.height*scale
  }
  const angle=v.rotation*Math.PI/180,co=Math.abs(Math.cos(angle)),si=Math.abs(Math.sin(angle))
  const scale=Math.min(1,W/(co*w+si*h),H/(si*w+co*h))
  const bw=(co*w+si*h)*scale,bh=(si*w+co*h)*scale
  const x=bw/2+(W-bw)*v.x/100,y=bh/2+(H-bh)*v.y/100
  if(track)layerBoxes.push({id,x,y,w:w*scale,h:h*scale,angle,bw,bh})
  c.translate(x,y);c.rotate(angle);c.scale(scale,scale);c.translate(-w/2,-h/2)
  if(v.type==='photo'){
   const img=v.image,fr=v.shape==='frame',inset=fr?w*.046:0
   if(fr){c.fillStyle='#fffbf4';c.fillRect(0,0,w,h);c.translate(inset,inset);w-=2*inset;h-=inset*4}
   c.beginPath()
   if(v.shape==='circle')c.arc(w/2,h/2,w/2,0,7)
   else c.roundRect(0,0,w,h,v.shape==='soft'?Math.min(w,h)*.09:0)
   c.clip();c.filter=v.filter
   const z=Math.max(w/img.width,h/img.height)*v.zoom/100,sw=w/z,sh=h/z
   c.drawImage(img,(img.width-sw)*v.panX/100,(img.height-sh)*v.panY/100,sw,sh,0,0,w,h)
  }else if(v.type==='caption'){
   const {px,lines}=layout
   if(v.panel!=='none'){
    c.fillStyle=({dark:'#111113',light:'#fffaf0',glass:'#19192188'})[v.panel];c.beginPath();c.roundRect(0,0,w,h,px*.18);c.fill()
   }
   c.textBaseline='middle';c.textAlign=v.align;c.fillStyle=v.color
   if(v.shadow){c.shadowBlur=px*.19;c.shadowColor='#000a'}
   const margin=px*.25
   lines.forEach((line,i)=>c.fillText(line,v.align==='left'?margin:v.align==='right'?w-margin:w/2,(i+.5)*1.15*px+px*.2,w-2*margin))
  }else{
   c.fillStyle=c.strokeStyle=v.color
   if(v.symbol==='wave')waveMark(c,0,0,w,v.color)
   else if(v.symbol==='ring'){c.lineWidth=w*.038;for(let r=.12;r<.5;r+=.09){c.beginPath();c.arc(w/2,w/2,w*r,0,7);c.stroke()}}
   else if(v.symbol==='spark'){
    c.translate(w/2,w/2);for(let j=0;j<12;j++){c.rotate(Math.PI/12);c.fillRect(-.02*w,-w/2,.04*w,w)}
   }else{c.font='bold '+w*.86+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(v.symbol==='heart'?'♥':'♫',w*.5,w*.5,w)}
  }
  c.restore()
 }
}
function positionHandle(){
 const box=layerBoxes.find(v=>v.id===activeLayer),el=$('#bounds'),canvas=$('#art')
 if(!el)return
 el.hidden=deskTab!=='Layers'||!box
 if(el.hidden)return
 Object.assign(el.style,{left:box.x/canvas.width*100+'%',top:box.y/canvas.height*100+'%',width:box.w/canvas.width*100+'%',height:box.h/canvas.height*100+'%',transform:'translate(-50%,-50%) rotate('+box.angle+'rad)'})
}
function refreshLayers(){
 $('.layerEdit').outerHTML=layerUI();mountLayers();drawPosters(true)
}
function selectLayer(id){activeLayer=id;editingKey='';refreshLayers()}
function setPhoto(url,id=activeLayer){
 const img=new Image(),target=$('#art')
 img.onload=()=>{if(target.isConnected&&layers[id]?.type==='photo'){rememberLayer();layers[id].image=img;activeLayer=id;refreshLayers()}}
 img.onerror=()=>toast('Could not open this image')
 img.src=url
}
function mountLayers(){
 const canvas=$('#art')
 if(!canvas)return
 canvas.classList.toggle('dragLayer',deskTab==='Layers'&&layerOrder.some(id=>layerVisible(layers[id])))
 if($('#layerFile'))$('#layerFile').onchange=e=>{const id=activeLayer;loadPhoto(e.target.files[0],url=>{if(canvas.isConnected)setPhoto(url,id)})}
 $('.layerEdit').oninput=e=>{
  const el=e.target,field=el.dataset.field||el.id.replace(/^layer_/,'')
  if(!Object.hasOwn(layers[activeLayer],field))return
  rememberLayer(activeLayer+field)
  layers[activeLayer][field]=el.type==='checkbox'?el.checked:el.dataset.field?Number(el.value):el.value
  if(el.dataset.field)el.nextElementSibling.textContent=el.value
  if(field==='text')$('.layerList [aria-pressed=true] span').textContent=el.value||'Caption'
  canvas.classList.toggle('dragLayer',layerOrder.some(id=>layerVisible(layers[id])))
  drawPosters(true)
 }
 $('.layerEdit').onchange=()=>{editingKey=''}
 const handle=$('#grip')
 function begin(e){
  if(deskTab!=='Layers')return
  const r=canvas.getBoundingClientRect(),factor=canvas.width/r.width,px=(e.clientX-r.left)*factor,py=(e.clientY-r.top)*factor
  const box=layerBoxes.slice().reverse().find(b=>{
   if(e.target===handle)return b.id===activeLayer
   const x=px-b.x,y=py-b.y,a=b.angle
   return Math.abs(x*Math.cos(a)+y*Math.sin(a))<=b.w/2&&Math.abs(y*Math.cos(a)-x*Math.sin(a))<=b.h/2
  })
  if(!box)return
  e.preventDefault()
  if(activeLayer!==box.id)selectLayer(box.id)
  rememberLayer()
  const v=layers[activeLayer],start={...v},target=e.currentTarget
  target.setPointerCapture(e.pointerId)
  const clip=(x,min=0,max=100)=>Math.max(min,Math.min(max,x))
  target.onpointermove=ev=>{
   const dx=(ev.clientX-e.clientX)*factor,dy=(ev.clientY-e.clientY)*factor
   if(target===handle){
    const x=px-box.x,y=py-box.y
    v.rotation=(start.rotation+(Math.atan2(y+dy,x+dx)-Math.atan2(y,x))*180/Math.PI+540)%360-180
    v.size=clip(start.size*Math.hypot(x+dx,y+dy)/Math.max(1,Math.hypot(x,y)),v.type==='caption'?2:5,v.type==='caption'?22:100)
   }else{
    v.x=clip(start.x+dx*100/Math.max(1,canvas.width-box.bw))
    v.y=clip(start.y+dy*100/Math.max(1,canvas.height-box.bh))
   }
   for(const key of ['x','y','size','rotation']){
    const input=$('.layerEdit [data-field="'+key+'"]');input.value=v[key];input.nextElementSibling.textContent=Math.round(v[key])
   }
   drawPosters(true)
  }
  target.onlostpointercapture=()=>target.onpointermove=null
 }
 canvas.onpointerdown=handle.onpointerdown=begin
 positionHandle()
}
function insertLayer(type,copy){
 if(layerOrder.length>=10)return toast('Up to ten layers per design')
 rememberLayer()
 const id=type+(++layerSerial)
 layers[id]=copy?{...copy,y:(copy.y+8)%101}:newLayer(type)
 layerOrder.push(id);selectLayer(id)
 if(type==='caption')$('#layer_text').focus()
}
const layerActions={
 layer:selectLayer,undoLayer:()=>restoreLayers(layerHistory,layerFuture),redoLayer:()=>restoreLayers(layerFuture,layerHistory),
 addLayer:k=>insertLayer(k),cloneLayer:()=>insertLayer(layers[activeLayer].type,layers[activeLayer]),
 deleteLayer:()=>{
  rememberLayer()
  if(layerOrder.length===1)layers[activeLayer]=newLayer(layers[activeLayer].type)
  else{delete layers[activeLayer];layerOrder.splice(layerOrder.indexOf(activeLayer),1);activeLayer=layerOrder.at(-1)}
  refreshLayers()
 },
 lift:d=>{const i=layerOrder.indexOf(activeLayer),j=i+Number(d);if(j<0||j>=layerOrder.length)return
  rememberLayer();layerOrder.splice(i,1);layerOrder.splice(j,0,activeLayer);refreshLayers()},
 resetLayers:()=>{rememberLayer();layers={caption:newLayer('caption'),photo:newLayer('photo')};layerOrder=['photo','caption'];selectLayer('caption')},
 useCover:()=>{
  const url=customCovers.get(artworkKey(editionStats.track[0]))
  if(!url)return
  switchDesk('Layers')
  if(layers[activeLayer].type!=='photo'){
   const id=layerOrder.find(i=>layers[i].type==='photo'&&!layers[i].image)
   if(id)selectLayer(id);else insertLayer('photo')
  }
  if(layers[activeLayer].type==='photo')setPhoto(url)
 }
}

;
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

;
// Draw the same moving parts into stills, preview frames and recordings.
// Recording saves the stationary artwork once per scene.
let movingParts=null
function rotor(g,paint){
 if(!movingParts)return paint(g,0)
 const m=g.getTransform()
 movingParts.push((ctx,angle,offset=0)=>{
  ctx.save();ctx.setTransform(m.a,m.b,m.c,m.d,m.e+offset,m.f);paint(ctx,angle);ctx.restore()
 })
}
function waveMark(c,x,y,size,color){
 c.save();c.translate(x,y);c.scale(size/38,size/38);c.lineCap='round';c.lineWidth=4.8;c.strokeStyle=color;c.beginPath()
 for(const [a,b,d,e] of [[3,23,7,14],[9,30,20,5],[16,32,26,9],[24,29,31,14],[32,24,35,18]]){
  c.moveTo(a,b);c.lineTo(d,e)
 }
 c.stroke();c.restore()
}
function stamp(c,x,y,size,ink){
 waveMark(c,x,y-size*.88,size*1.16,ink)
 c.save();c.fillStyle=ink;c.font='700 '+size+'px Inter, sans-serif';c.textAlign='left'
 c.fillText('Audexify',x+size*1.43,y);c.restore()
}
function recordFace(g,x,y,r,tone,angle,label='SIDE A'){
 g.save();g.translate(x,y);g.scale(r/400,r/400)
 const circle=(r,color)=>{g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=color;g.fill()}
 circle(400,'#19181b');circle(396,'#050506')
 const gloss=g.createLinearGradient(-360,-100,360,100)
 for(const [offset,color] of [[0,'#09090a'],[.29,'#313035'],[.42,'#101011'],[.69,'#0a0a0b'],[.82,'#28272d'],[1,'#070708']])gloss.addColorStop(offset,color)
 circle(387,gloss)
 for(let i=149;i<387;i+=4){
  g.strokeStyle=i%36===5?'#0009':'#ffffff20';g.lineWidth=1.1;g.beginPath();g.arc(0,0,i,0,7);g.stroke()
 }
 g.rotate(angle-.3)
 for(const a of [.1,3.26]){
  g.beginPath();g.arc(0,0,340,a,a+.58);g.strokeStyle='#ffffff0d';g.lineWidth=84;g.stroke()
  g.beginPath();g.arc(0,0,378,a,a+.28);g.strokeStyle='#ffffff4d';g.lineWidth=2;g.stroke()
 }
 circle(137,'#070707');circle(128,tone)
 const ink=hexRGB(tone).reduce((a,x)=>a+x,0)<360?'#fff':'#111'
 waveMark(g,-34,-98,68,ink)
 g.fillStyle=ink;g.font='bold 19px monospace';g.textAlign='center';g.fillText(label,0,68,170)
 g.fillRect(-73,79,146,2);circle(14,'#eee');circle(10,'#080808')
 g.restore()
}
function lacquer(c,x,y,r,tone,label){
 rotor(c,(g,a)=>recordFace(g,x,y,r,tone,a,label))
}
function ribbons(c,x,y,r,tone,phase=0){
 c.save();c.translate(x,y);c.lineWidth=Math.max(1,r*.009)
 for(let j=0;j<56;j++){
  const k=j/55
  c.strokeStyle=k<.52?tone:'#f8f7ef';c.globalAlpha=.4+.54*Math.sin(Math.PI*k)
  c.beginPath();c.ellipse(0,0,r*(.63+k*.37),r*(.23+k*.56),k*1.95+phase,0,7);c.stroke()
 }
 c.restore()
}
function printTitle(c,text,x,y,w,size,color,face=artFont,weight=700){
 c.fillStyle=color;c.font=weight+' '+size+'px '+face
 const measured=c.measureText(text).width
 if(measured>w)c.font=weight+' '+Math.max(size*.57,size*w/measured)+'px '+face
 c.fillText(text,x,y,w)
}
function sleevePoster(canvas,type,s,tiny){
 const [a,b]=(tiny?'1:1':ratio).split(':').map(Number),H=1000*b/a,wide=H<850
 canvas.width=tiny?300:a>b?1920:1080;canvas.height=canvas.width*b/a
 const c=canvas.getContext('2d'),v=s.track[0],paper=type==='press',pulse=type==='signal'
 const tone=design==='Auto'?(paper?'#c6b4fe':pulse?'#faac79':'#a3efdb'):editionColours(s)[0]
 const ink=paper?'#111115':'#faf9f5',bg=paper?'#f3f0e8':'#0b0b0d'
 c.scale(canvas.width/1000,canvas.width/1000)
 c.fillStyle=bg;c.fillRect(0,0,1000,H)
 const unit=Math.min(1,H/1000),title=(str,x,y,w,size,col=ink,font=artFont,wt=700)=>printTitle(c,str,x,H*y,w,size*unit,col,font,wt)
 stamp(c,58,H*.084,36*unit,ink)
 c.textAlign='right';title(hideDates?'ARCHIVE':periodName||'All time',942,.084,530,26,ink,'monospace',400);c.textAlign='left'
 c.fillStyle=ink;c.fillRect(58,.111*H,884,2);c.fillRect(58,.905*H,884,2)
 const cx=wide?717:500,cy=H*(wide?.5:.43),r=wide?195:Math.min(H*.247,408)
 if(pulse){
  const h=Array(24).fill(0);for(const e of s.a)h[e.hour]+=e.ms
  const max=Math.max(...h,1)
  for(let j=0;j<24;j++){
   const len=r*(.07+.88*(hideStats?.48+.4*Math.sin(j*.7):h[j]/max))
   c.fillStyle=j%6===0?ink:tone;c.beginPath()
   c.roundRect(cx-r+j*r/12,cy-len,r*.059,len*2,8);c.fill()
  }
 }else{
  if(!paper)ribbons(c,cx,cy,r*1.17,tone,-.8)
  lacquer(c,cx,cy,paper?r:r*.68,tone,paper?'SIDE   A':'SIDE   B')
 }
 const tag=!tiny&&subtitle|| (pulse?'Listening by hour':paper?'Side A  /  In rotation':'Afterglow')
 title(tag,58,wide?.31:.16,wide?420:878,32,paper?ink:tone,'monospace',400)
 title(pulse?(hideStats?'Daily rhythm':fmt(s.ms/60000)+' min'):!v||hideTitles?'On repeat':v.name,53,wide?.52:.79,wide?425:888,104)
 title(pulse?'By playback end time':v&&!hideArtists?v.artist:'My listening archive',58,wide?.635:.858,wide?410:866,46,ink,artFont,400)
 title(data.demo?'SYNTHETIC DEMO':'AUDEXIFY  /  PERSONAL EDITION',58,.95,560,22,ink,'monospace',400)
 c.textAlign='right';title(!v||hideStats||pulse?'A — 01':fmt(v.plays)+' PLAYS ≥30s',942,.95,330,23,ink,'monospace',400)
}

;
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

;
let thumbObserver,stageObserver,deskTab='Design',stopPreview,motion={seconds:4,rpm:12,transition:'Fade'},basePrint
function resetDesk(){
 resetAnnual();stopPreview?.();deskTab='Design';basePrint=null;motion={seconds:4,rpm:12,transition:'Fade'};artFont='Inter'
}
function switchDesk(k){
 stopPreview?.();deskTab=k
 for(const el of all('[data-desk]'))el.hidden=el.dataset.desk!==k
 for(const el of all('[data-act=desk]'))el.setAttribute('aria-pressed',String(el.dataset.arg===k))
 $('#art').classList.toggle('dragLayer',k==='Layers'&&layerOrder.some(id=>layerVisible(layers[id])))
 positionHandle()
}
const motionTemplates=new Set(['press','halo','vinyl','mix','artist','chrome','kyoto','annual'])
function studio(){
 const annual=artType==='annual'
 if(!annual&&!S.a.length&&data.events.length)return header('Creative studio')+emptyPage()+yearInvite()
 const filters=header('Creative studio','',!annual)
 if(!data.events.length)return filters+emptyPage()
 if(artType==='group'&&!friends.length||artType==='mix'&&!localQueue.length)artType='press'
 const subject=!annual&&focusArt?JSON.parse(focusArt):null
 editionStats=annual?annualStats().s:subject?totals(S.m.filter(e=>keyOf(e,subject[0])===subject[1])):S
 if(!editionStats.a.length)return filters+btn('clearFocus','Clear selection')
 const list=Object.fromEntries(Object.entries({press:templates.press,halo:templates.halo,annual:templates.annual,signal:templates.signal,kyoto:templates.kyoto,...editions,...templates}).filter(([k])=>(k!=='group'||friends.length)&&(k!=='mix'||localQueue.length)))
 const toggle=(k,v,l)=>`<label><input type="checkbox" id="${k}" ${v?'checked':''}>${l}</label>`
 const n=annual?yearSlides().length:artType==='kyoto'?6:0
 const v=editionStats.track[0],key=v&&artworkKey(v),match=artworkCache.get(key)
 return filters+`<div class="studioLayout workbench">
 <div class="stage"><div class="between proofs"><span>${icon('studio')} ${esc(list[artType])}</span><small id="dimensions"></small></div>
 <div class="paperArea"><div class="paper"><canvas class="poster" id="art" aria-label="Live story preview"></canvas><div id="bounds" hidden><span id="grip" title="Drag to turn and resize"></span></div></div></div>
 <div class="wrap stageTools">${btn('motionPreview','Preview','play')+btn('desk','Export','down','btn primary','Export')}</div></div>
 <section class="editor">
 <div class="deskTabs">${['Design','Layers','Motion','Export'].map((k,i)=>`<button data-act="desk" data-arg="${k}" aria-pressed="${deskTab===k}">${icon(['studio','library','play','down'][i])}${k}</button>`).join('')}</div>
 <div class="deskContent">
 ${subject?note('Focused on '+esc(S[subject[0]].find(v=>v.id===subject[1])?.name||'selection')+' '+btn('clearFocus','Reset','','plain')):''}
 <div class="stack" data-desk="Design" ${deskTab==='Design'?'':'hidden'}>
 <div class="between"><h2>Choose a look</h2>${btn('surprise','Shuffle','studio','plain')}</div>
 <div class="thumbs">${Object.entries(list).map(([k,n])=>`<button data-act="template" data-arg="${k}" aria-pressed="${k===artType}"><canvas data-style="${k}" class="poster"></canvas><span>${n}</span></button>`).join('')}</div>
 <label>Template ${select('artType',list,artType,'Template')}</label>
 ${annual?chapterEditor():`<label>Format ${select('ratio',formats,ratio,'Format')}</label>`}
 ${artType==='kyoto'?`<label>Chapter ${select('chapterSelect',Object.fromEntries(chapters(editionStats).map(([tag],i)=>[i,pad(i+1)+' · '+tag])),studioChapter,'Chapter')}</label>`:''}
 <div class="between"><small>Palette</small><div class="line swatches">${['Auto',...Object.keys(palette)].map(n=>`<button data-act="tone" data-arg="${n}" aria-label="${n} palette" title="${n}" aria-pressed="${design===n}" style="--swatch:${palette[n]?.[0]||'conic-gradient(#ffba92,#ad9aff,#a8fbbc,#ffba92)'}"></button>`).join('')}</div></div>
 <label>Type ${select('artFont',opts(['Inter','Georgia','monospace']),artFont,'Typography')}</label>
 ${annual?'':`<input id="subtitle" placeholder="Write your own headline" aria-label="Custom headline" maxlength="48" value="${esc(subtitle)}">`}
 ${v?`<div class="coverShelf"><div class="line">${cover(v,'bigcover')}<div class="grow"><b class="cut">${esc(v.name)}</b><small class="cut">${esc(v.artist)}</small></div>${btn('lookupArt','Album art','album','plain',v.id)}</div>
 <small>${match?spotifyLink(match,'View on Spotify')+' · Preview only. ':''}Spotify covers stay outside downloads. Add your own image to the design.</small>
 ${customCovers.has(key)?btn('useCover','Add my cover','plus'):btn('addPhoto','Add a photo','plus','plain')}</div>`:''}
 </div>
 <div data-desk="Layers" ${deskTab==='Layers'?'':'hidden'}>${layerUI()}</div>
 <div class="stack" data-desk="Motion" ${deskTab==='Motion'?'':'hidden'}>
 <h2>Motion settings</h2>
 <label>Seconds per slide ${select('seconds',opts([3,4,5,6,8]),motion.seconds,'Seconds per slide')}</label>
 <label>Transition ${select('transition',opts(['Fade','Slide','Cut']),motion.transition,'Transition')}</label>
 ${motionTemplates.has(artType)?`<label>Record speed ${select('rpm',{0:'Still',6:'Slow · 6 rpm',12:'Calm · 12 rpm',24:'Fast · 24 rpm',33:'Turntable · 33 rpm'},motion.rpm,'Record speed')}</label><small>Only slides with a record spin. Text stays upright.</small>`:`<small>This design uses a gentle zoom. Choose Side A to spin a record.</small>${btn('template','Try Side A','album','btn','press')}`}
 ${annual?btn('playYear','Preview full recap','play'):''}
 ${btn('video','Record this slide','play')}
 <small>Videos are silent. Keep the tab visible while recording. Your browser chooses MP4 or WebM.</small></div>
 <div class="stack" data-desk="Export" ${deskTab==='Export'?'':'hidden'}>
 <h2>Review & save</h2><small>The preview shows your download. Review custom text and photos before sharing.</small>
 <details id="shareOptions" open><summary>Share settings${hideTitles||hideDates||hideStats||hideArtists?' · masked':''}</summary>
 <div class="wrap">${toggle('hideTitles',hideTitles,'Hide song & album names')+toggle('hideArtists',hideArtists,'Hide artist names')+toggle('hideDates',hideDates,'Hide dates')+toggle('hideStats',hideStats,'Hide precise stats')}</div></details>
 <div class="stack exportActions">${btn('png','Download PNG','down','btn primary')+btn('shareCard','Share image','external')+btn('video','Video · this slide','play')+btn('pdf','Save as PDF','down')}</div>
 ${n?`<h2>Full story</h2>${btn('packStory','All '+n+' slides · ZIP','album')+btn('storyFilm','Story video · '+n*motion.seconds+'s','play')}`:''}
 ${annual?'':`<details><summary>More from this selection</summary><small>Separate layouts. Custom layers appear only on the book cover.</small><div class="wrap">${btn('carousel','Top 10 slides · ZIP','album')+btn('book','Recap book','album')}</div></details>`}
 </div></div></section></div>`
}
function printScene(canvas,index){
 if(artType==='annual'){
  const cards=yearSlides();annualIndex=Math.min(annualIndex,cards.length-1)
  return annualPoster(canvas,cards[index??annualIndex])
 }
 if(artType==='kyoto')return chapterPoster(canvas,editionStats,index??studioChapter)
 poster(canvas,artType,editionStats)
}
function drawPosters(onlyMain=false){
 const s=editionStats||S,c=$('#art')
 if(!c)return
 stopPreview?.()
 if(!onlyMain||!basePrint){
  basePrint=document.createElement('canvas');printScene(basePrint)
 }
 if(c.width!==basePrint.width||c.height!==basePrint.height){c.width=basePrint.width;c.height=basePrint.height}
 const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.drawImage(basePrint,0,0);paintLayers(c,true);positionHandle()
 $('#dimensions').textContent=c.width+' × '+c.height+' px'
 if(!onlyMain){
  thumbObserver?.disconnect()
  const thumbs=all('[data-style]')
  const draw=canvas=>poster(canvas,canvas.dataset.style,s,true)
  if('IntersectionObserver' in window){
   thumbObserver=new IntersectionObserver((entries,observer)=>{
    for(const entry of entries)if(entry.isIntersecting&&entry.target.isConnected&&observer===thumbObserver){
     observer.unobserve(entry.target);draw(entry.target)
    }
   },{root:$('.thumbs'),rootMargin:'0px 140px'})
   thumbs.forEach(canvas=>thumbObserver.observe(canvas))
  }else thumbs.forEach(draw)
  const active=$('.thumbs [aria-pressed=true]');if(active)active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-20
 }
}
function framePainter(draw,personal=true){
 const base=document.createElement('canvas'),parts=[]
 movingParts=parts
 try{draw(base)}finally{movingParts=null}
 const overlay=document.createElement('canvas')
 overlay.width=base.width;overlay.height=base.height
 if(personal)paintLayers(overlay)
 return (canvas,seconds,t,enter=false)=>{
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
  c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle='#0a0a0a';c.fillRect(0,0,W,H)
  const ease=Math.min(1,t*10)
  if(enter&&motion.transition==='Fade')c.globalAlpha=.28+.72*ease
  if(enter&&motion.transition==='Slide')c.translate(W*Math.pow(1-ease,3),0)
  c.save()
  const z=parts.length?1:1+.022*Math.sin(Math.PI*t)**2
  c.translate(W/2,H/2);c.scale(z,z);c.translate(-W/2,-H/2);c.drawImage(base,0,0,W,H);c.restore()
  const offset=c.getTransform().e
  for(const part of parts)part(c,seconds*motion.rpm*Math.PI/30,offset)
  c.drawImage(overlay,0,0,W,H);c.restore()
 }
}
function motionPreview(){
 if(stopPreview){stopPreview();return}
 const canvas=$('#art'),button=$('[data-act=motionPreview]'),paint=framePainter(c=>printScene(c)),start=performance.now()
 let frame,last=-Infinity
 $('#bounds').hidden=true;button.innerHTML=icon('pause')+'Stop'
 stopPreview=()=>{
  cancelAnimationFrame(frame);stopPreview=null;button.innerHTML=icon('play')+'Preview'
  if(canvas.isConnected){canvas.getContext('2d').drawImage(basePrint,0,0);paintLayers(canvas,true);positionHandle()}
 }
 function run(now){
  if(!canvas.isConnected||now-start>=motion.seconds*1000){stopPreview?.();return}
  if(now-last>=38){last=now;paint(canvas,(now-start)/1000,(now-start)/1000/motion.seconds,true)}
  frame=requestAnimationFrame(run)
 }
 frame=requestAnimationFrame(run)
}
async function exportScenes(){
 const n=artType==='annual'?yearSlides().length:6,c=document.createElement('canvas'),frames=[]
 modal('Preparing your story','<div id="packing" role="status"></div>'+btn('close','Cancel'))
 const out=$('#packing')
 for(let i=0;i<n&&out.isConnected;i++){
  out.textContent='Rendering '+(i+1)+' of '+n
  printScene(c,i);paintLayers(c)
  frames.push([pad(i+1)+'.png',new Uint8Array(await (await pngBlob(c)).arrayBuffer())])
 }
 if(out.isConnected)readyToSave('Audexify-story.zip',slideZip(frames))
}
const deskActions={desk:switchDesk,motionPreview,tone:n=>{design=n;render()},
 addPhoto:()=>{switchDesk('Layers');const id=layerOrder.find(k=>layers[k].type==='photo'&&!layers[k].image);if(id)selectLayer(id);else insertLayer('photo');$('#layerFile')?.click()},
 packStory:exportScenes}
document.addEventListener('change',e=>{
 const k=e.target.id
 if(['rpm','seconds','transition'].includes(k)){motion[k]=k==='transition'?e.target.value:Number(e.target.value);render()}
})
document.addEventListener('keydown',e=>{
 if(page!=='studio'||landing||$('#modal').open||e.target.closest('input,textarea,select'))return
 if(deskTab==='Layers'&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();actions[e.shiftKey?'redoLayer':'undoLayer']()}
})

;
function confetti(){
 if(noMotion())return
 for(let i=0;i<45;i++){
  const el=document.createElement('span')
  el.style.cssText='position:fixed;left:50%;top:44%;z-index:55;width:7px;height:11px;pointer-events:none;background:'+Object.values(palette)[i%5][0]
  document.body.append(el)
  const x=300*(Math.random()-.5),y=240*Math.random()
  el.animate([{transform:'translate(0,0)'},{transform:`translate(${x}px,${-y}px) rotate(215deg)`,offset:.38},{transform:`translate(${x*2}px,280px) rotate(610deg)`,opacity:0}],{duration:950+Math.random()*600}).onfinish=()=>el.remove()
 }
}
function showImport(){modal('Import Spotify data',drop()+note('Select files from one listener. This replaces your active workspace. Use Merge to add another package. Data stays on this device.')+`<div class="wrap">${btn('merge','Merge files','plus','btn add')}${btn('guide','How to get your data','info')}</div>`)}
function refreshMatches(){
 const el=$('#matches')
 if(el)el.innerHTML=page==='queue'?queueRows(localQueue.slice(part*50,part*50+50)):page==='timeline'?historyMatches():page==='library'?libResults():rankTable()
}
function splitExport(){
 if(draft.length<2)return toast('Choose at least two tracks')
 let half=Math.ceil(draft.length/2)
 saveJSON('split-playlist',{playlists:[draft.slice(0,half),draft.slice(half)].map((a,i)=>({name:'Part '+(i+1),tracks:a.map(t=>({...t,uri:t.id}))}))})
}
function downloadPNG(){
 $('#art').toBlob(blob=>{
  if(!blob)return toast('Could not generate PNG')
  download(artType+'.png',blob);toast('PNG prepared');confetti()
 })
}
const actions={...annualActions,...deskActions,...experienceActions,...queueActions,...editionActions,...bridgeActions,...creatorActions,...layerActions,...storyActions,...releaseActions,pdf:()=>recapPDF(false),book:()=>recapPDF(true),arrange,moveBlock:(n)=>swapLayout(...n.split(',').map(Number)),
 runLab,clearLab:()=>{labFilters={};render()},labCsv:()=>recordsCsv(labRows),saveLab:()=>saveJSON('research',{filters:labFilters,range,from,to,timezone:config.zone,groups:labAgg}),
 plannedQueue:q=>{enqueueMany(planQueue(q,S).hits.map(toTrack));go('queue')},
 go:go,menu:()=>{if(innerWidth<=960){if(document.body.classList.contains('menu'))hideMenu();else openMenu()}else{config.compact=!config.compact;theme();visualise()}},
 close:closeModal,guide,methods,import:showImport,choose:()=>choose(),merge:()=>choose('merge'),retry:mode=>choose(mode),
 erase:id=>{const el=$('#'+id);if(!noMotion())el.animate([{filter:'blur(4px)',opacity:.3},{filter:'blur(0)',opacity:1}],240);el.value='';el.dispatchEvent(new Event('input',{bubbles:true}));el.focus()},
 detail,
 favorite:(k,el)=>{if(favorites.has(k))favorites.delete(k);else favorites.add(k);el.classList.toggle('active',favorites.has(k));refreshMatches()},
 exportRank:()=>saveCsv(page,[['Name','Artist','Listening ms','Plays','Events','First','Last'],...rankResults().map(v=>[v.name,v.artist,v.ms,v.plays,v.events,v.firstDay,v.lastDay])]),
 forward:()=>{part++;refreshMatches();$('#matches').scrollIntoView({block:'start'})},back:()=>{part=Math.max(0,part-1);refreshMatches();$('#matches').scrollIntoView({block:'start'})},
 trace:key=>{go('timeline');historyFilter.entity=JSON.parse(key);render()},
 trackReport:()=>window.print(),print:()=>window.print(),report:()=>{go('analytics');window.print()},
 goArt:key=>{focusArt=key==='dna'?'':key;artType=key==='dna'?'dna':'chrome';go('studio')},
 clearFocus:()=>{focusArt='';render()},
 resetDates:()=>{range='all';from=to='';part=0;render()},
 resetHistory:()=>go('timeline'),
 historyCsv:()=>recordsCsv(historyList()),playlistFrom:()=>build(historyTracks(historyList())),
 onDay:()=>modal('Birthday or anniversary',`<label>Calendar date <input type="date" id="ann" value="${today()}"></label>${btn('anniversary','Show every year','date','btn primary')}`),
 anniversary:()=>{let val=$('#ann').value;if(!val)return;historyFilter={md:val.slice(5)};term='';range='all';part=0;closeModal();render()},
 addNote:()=>modal('Add a music memory',`<input type="date" id="day" value="${S.last||today()}" aria-label="Memory date"><textarea id="memo" placeholder="What did this song mean to you?" maxlength="2000"></textarea><label>Optional photo · up to 3 MB<input type="file" accept="image/jpeg,image/png,image/webp" id="photo"></label><p class="warn" id="memoError"></p>${btn('saveNote','Save memory','check','btn primary')}`),
 saveNote:async()=>{
  let text=$('#memo').value.trim(),day=$('#day').value,photo=$('#photo').files[0]
  if(!day||!text||photo&&(photo.size>3000000||!['image/jpeg','image/png','image/webp'].includes(photo.type)))return $('#memoError').textContent='Add a date and a note. Use JPEG, PNG or WebP under 3 MB.'
  let uri=photo?await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(photo)}):''
  if(!$('#memo'))return
  memories.push({text,day,photo:uri});closeModal();render()
 },
 removeNote:i=>{memories.splice(+i,1);render()},
 periods:periodResult,
 raceUnit:k=>{chartUnit=k;replayIndex=0;render()},
 run:(arg,el)=>{
  if(timer){clearInterval(timer);timer=null;el.innerHTML=icon('play');return}
  if(replayIndex>=race.length-1)replayIndex=0
  showRace();el.innerHTML=icon('pause')
  timer=setInterval(()=>{if(replayIndex>=race.length-1){clearInterval(timer);timer=null;el.innerHTML=icon('play');return}replayIndex++;showRace()},1400)
 },
 capsule:()=>{let p=race[replayIndex][0];from=chartUnit==='week'?p:p+'-01';to=chartUnit==='week'?shift(p,6):iso(Date.UTC(+p.slice(0,4),+p.slice(5),0));range='custom';go('timeline')},
 grave:()=>{let ids=new Set(S.track.filter(r=>r.plays>=3&&S.m.at(-1).t-r.last>180*DAY).map(t=>t.id));build(historyTracks(S.m.filter(e=>ids.has(e.key))))},
 loadList:()=>build(data.playlists[playlistA].tracks),
 mergeList:()=>build([...data.playlists[playlistA].tracks,...data.playlists[playlistB].tracks]),
 intersect:()=>{let b=new Set(data.playlists[playlistB].tracks.map(uid));build(data.playlists[playlistA].tracks.filter(t=>b.has(uid(t))))},
 addTrack:arg=>{let [track,artist,album,id]=JSON.parse(arg);draft=uniq([...draft,{track,artist,album,id}]);render();toast('Playlist · '+draft.length+' tracks')},
 pickTop:()=>{const top=rank(S.m).slice(0,25),list=new Map(S.m.map(e=>[e.key,e]));build(historyTracks(top.map(r=>list.get(r.id))))},
 splitList:splitExport,sortDraft:()=>{draft.sort((a,b)=>a.track.localeCompare(b.track));render()},
 clearDraft:()=>{draft=[];render()},removeDraft:i=>{draft.splice(+i,1);render()},
 listCsv:i=>exportTracks(data.playlists[i].tracks),unheard:()=>exportTracks(unheard()),exportList:k=>exportTracks(draft,k),
 mask:()=>{config.mask=!config.mask;render()},
 sanitize:()=>{
  const a=S.a.filter(e=>!$('#noPrivate').checked||e.private!==true)
  saveJSON('redacted',$('#aggregate').checked?[...group(a,e=>e.day)].map(([day,items])=>({day,played_ms:sum(items),events:items.length})):reduced(a,$('#redact').checked))
 },
 snapshot:()=>choose('snapshot'),friend:()=>choose('friend'),
 demoFriend:()=>{friends.push(indexDates(demo(79+friends.length),config.zone));render()},
 removeFriend:i=>{friends.splice(+i,1);render()},commonList:()=>build(groupSongs()),
 groupCard:()=>{focusArt='';artType='group';go('studio')},
 query:q=>answer(q||$('#question').value),answersCsv:()=>recordsCsv(askResult.a),queryList:()=>build(historyTracks(askResult.a)),
 start:nextQuiz,choice:i=>{if(quiz.done)return;quiz.done=true;rounds++;quiz.win=quiz.options[i]===quiz.correct;if(quiz.win){score++;confetti()}render()},
 template:k=>{artType=k;deskTab='Design';render()},png:downloadPNG,
 csv:()=>recordsCsv(S.a),reduced:()=>saveJSON('history',reduced(S.a)),summary:()=>saveJSON('summary',{demo:!!data.demo,zone:config.zone,coverage:[S.first,S.last],played_ms:S.ms,events:S.a.length,qualified:S.plays,tracks:S.track.length,artists:S.artist.length,albums:S.album.length,activeDays:S.days.size,streak:S.streak}),
 demo:()=>{reset(indexDates(demo(),config.zone));go('home')},
 save:()=>modal('Save this workspace?',note('This writes a local copy including your listening history and memories. It replaces any previous snapshot on this browser.')+btn('confirmSave','Save locally','data','btn primary')),
 confirmSave:async()=>{await storage('save');closeModal();toast('Snapshot saved on this device')},
 restore:async()=>restoreSnapshot(await storage('get')),
 diagnostics:showDiagnostics,
 backup:()=>data.events.length?modal('Back up all listening history?',note('Downloads an unencrypted JSON file with all dates, listening times, titles, artists, albums and recording IDs. Anyone with the file can read it. Re-import it with Upload Spotify data. Keep your original archive for device details, flags and library data. This backup excludes notes, queues, preferences and other listeners.')+btn('confirmBackup','Download history','down','btn primary')):toast('Import a listening history first.'),
 confirmBackup:()=>{
  const file=new Blob([JSON.stringify(reduced(data.events))],{type:'application/json'})
  if(file.size>160e6)return modal('History exceeds the import limit',note('Keep your original Spotify files. This backup would exceed the 160 MB single-file limit. Export shorter periods as Reduced JSON in Data centre instead.')+btn('close','Done'))
  download('history-backup.json',file);closeModal()
 },
 clear:()=>modal('Clear your workspace?',note('Removes this tab’s session, Spotify connection, comparisons, memories and saved browser snapshot. Close other open tabs separately. Downloads and Spotify playlists are unchanged.')+btn('confirmClear','Clear all','close','btn primary')),
 confirmClear:async()=>{
  disconnectPlayer();reset(blank());diagnostics.reset();go('data')
  try{await storage('clear');toast('Workspace cleared')}
  catch{modal('Browser storage could not be cleared',note('This session is clear. A saved snapshot may remain. Close other Audexify tabs and try again, or remove this site’s data in browser settings.')+btn('confirmClear','Try again','close'))}
 }
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act]')
 if(!el)return
 try{if(stopPreview&&el.dataset.act!=='motionPreview')stopPreview();await actions[el.dataset.act](el.dataset.arg,el)}
 catch(err){diagnostics.record('action');closeModal();toast('This action failed. Check browser permissions and available storage.')}
})
let menuOpener
function openMenu(){
 menuOpener=document.activeElement
 document.body.classList.add('menu');$('#side').inert=false
 for(const el of all('#main,#top,#dock'))el.inert=true
 $('#side button')?.focus()
}
function hideMenu(){
 const open=document.body.classList.contains('menu')
 document.body.classList.remove('menu');$('#side').inert=innerWidth<=960
 if(open){
  for(const el of all('#main,#top,#dock'))el.inert=false
  menuOpener?.focus({preventScroll:true});menuOpener=null
 }
}
window.addEventListener('resize',()=>{if(innerWidth>960||!document.body.classList.contains('menu'))hideMenu()})
$('#backdrop').onclick=hideMenu
$('#modal').oncancel=e=>{e.preventDefault();closeModal()}
$('#modal').onclick=e=>{if(e.target===$('#modal')&&!worker){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}}
$('#files').onchange=e=>{let files=[...e.target.files];e.target.value='';ingest(files,importMode)}
document.addEventListener('keydown',e=>{
 if($('#modal').open&&e.key==='Escape')return
 if(e.key==='Escape')hideMenu()
 if(document.body.classList.contains('menu'))return
 if(stopPlayer||landing||preparedFile||$("#recording")||$("#packing"))return
 if(!$('#modal').open&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!worker){e.preventDefault();actions.find()}
 if(e.key==='Enter'&&e.target.id==='question')answer(e.target.value)
})
document.addEventListener('input',e=>{
 const v=e.target.value
 switch(e.target.id){
 case 'term':term=v;part=0;refreshMatches();break
 case 'libSearch':libSearch=v;part=0;refreshMatches();break
 case 'find':clearTimeout(find.timer);find.timer=setTimeout(()=>find(v),90);break
 case 'scrub':replayIndex=+v;showRace();break
 case 'subtitle':subtitle=v;basePrint=null;drawPosters(true);break
 }
})
document.addEventListener('change',e=>{
 let id=e.target.id,v=e.target.value
 if(id.startsWith('opt-'))config[id.slice(4)]=e.target.checked
 else if(id.startsWith('hist-')){historyFilter[id.slice(5)]=v;part=0}
 else if(['hideTitles','hideArtists','hideDates','hideStats'].includes(id)){
  const flags={hideTitles:v=>hideTitles=v,hideArtists:v=>hideArtists=v,hideDates:v=>hideDates=v,hideStats:v=>hideStats=v}
  flags[id](e.target.checked);drawPosters();$('#shareOptions summary').textContent='Share settings'+(hideTitles||hideArtists||hideDates||hideStats?' · masked':'');return
 }else switch(id){
  case 'range':slide=0;selectedTint='';range=v;part=0;quiz=null;focusArt='';break
  case 'from':slide=0;selectedTint='';from=v;part=0;quiz=null;focusArt='';break
  case 'to':slide=0;selectedTint='';to=v;part=0;quiz=null;focusArt='';break
  case 'onlyFav':historyFilter.fav=e.target.checked;part=0;break
  case 'order':slide=0;selectedTint='';order=v;part=0;break
  case 'step':step=v;break
  case 'accent':config.accent=v;break
  case 'zone':config.zone=v;cache={};[data,...friends].forEach(d=>indexDates(d,v));break
  case 'playlistA':playlistA=+v;return
  case 'playlistB':playlistB=+v;return
  case 'quizType':quizType=v;quiz=null;break
  case 'chapterSelect':studioChapter=+v;drawPosters();return
  case 'artType':artType=v;deskTab='Design';break
  case 'ratio':ratio=v;break
  case 'intensity':config.intensity=v;config.motion=v!=='Reduced';break
  case 'design':design=v;break
  case 'artFont':artFont=v;break
  case 'a0':case 'a1':case 'b0':case 'b1':periodResult();return
  default:return
 }
 render()
})
for(const event of ['dragover','dragleave','drop'])document.addEventListener(event,e=>{
 if(!e.dataTransfer?.types.includes('Files'))return
 e.preventDefault()
 const self=e.target.closest('#drop')
 if(self){self.classList.toggle('over',event==='dragover');if(event==='drop')ingest([...e.dataTransfer.files],'replace')}
})
document.addEventListener('pointermove',e=>{
 let c=e.target.closest('.tilt')
 if(!c||c.classList.contains('dragLayer')||noMotion()||e.pointerType!=='mouse')return
 const r=c.getBoundingClientRect()
 c.style.transform=`perspective(900px) rotateX(${(0.5-(e.clientY-r.top)/r.height)*9}deg) rotateY(${((e.clientX-r.left)/r.width-.5)*9}deg)`
 c.onpointerleave=()=>c.style.transform=''
})
let touchX,touchY
document.addEventListener('touchstart',e=>{touchX=e.touches[0].clientX;touchY=e.touches[0].clientY},{passive:true})
document.addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-touchX,dy=e.changedTouches[0].clientY-touchY
 if(landing||!e.target.isConnected||e.target.closest('[data-qindex],.tour,.travel,.universe')||innerWidth>960||Math.abs(dy)>60||$('#modal').open)return
 if(config.nerd&&touchX<25&&dx>75)openMenu()
 if(dx<-75)hideMenu()
 if(!config.nerd&&page==='home'&&e.target.closest('.spotlight')&&Math.abs(dx)>70)actions.slideTrack(dx<0?'1':'-1')
},{passive:true})

