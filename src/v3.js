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
