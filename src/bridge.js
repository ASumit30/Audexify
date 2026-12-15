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
