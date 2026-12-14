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
