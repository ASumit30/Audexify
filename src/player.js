'use strict'
const client='PUBLIC_CLIENT_ID',redirect=location.origin+'/callback',el=id=>document.getElementById(id)
const ids=/^spotify:track:[a-zA-Z0-9]{22}$/
const send=(action,value)=>parent.postMessage({action,value},location.origin)
const note=t=>el('status').textContent=t
let access='',expires=0,queue=[],login=null,ticker,blocked=0,writing=false,shown='',lastRequest=0
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('')
const scopes={now:'user-read-playback-state',control:'user-modify-playback-state',lists:'playlist-modify-private',library:'user-library-read playlist-read-private'}
// Only these operations may use the in-memory token. Spotify remains the authority.
const endpoints=[
 ['GET',/^me\/player$/,'now'],
 ['PUT',/^me\/player\/(?:play|pause)$/,'control'],
 ['POST',/^me\/player\/(?:previous|next)$/,'control'],
 ['POST',/^me\/player\/queue\?uri=spotify%3Atrack%3A[A-Za-z0-9]{22}$/,'control'],
 ['GET',/^me\/(?:tracks|playlists)\?limit=10&offset=\d+$/,'library'],
 ['POST',/^me\/playlists$/,'lists'],
 ['POST',/^playlists\/[A-Za-z0-9]{22}\/items$/,'lists'],
 ['GET',/^tracks\/[A-Za-z0-9]{22}$/],
 ['GET',/^search\?type=track&(?:limit=5&q=[^&#]+|q=[^&#]+&limit=10&offset=\d+)$/]
]
const requests=[],signIns=[]
function limit(bucket,max,period){
 const now=Date.now()
 while(bucket.length&&bucket[0]<=now-period)bucket.shift()
 if(bucket.length>=max)throw Error('Slow down. Retry in '+Math.ceil((bucket[0]+period-now)/1000)+' seconds.')
 bucket.push(now)
}
// Cover both headers and the body. Never automatically repeat an uncertain write.
async function exchange(url,options,consume){
 const controller=new AbortController(),signal=options.signal
 const cancel=()=>controller.abort()
 signal.throwIfAborted()
 signal.addEventListener('abort',cancel,{once:true})
 const timer=setTimeout(cancel,15000)
 try{
  const res=await fetch(url,{...options,signal:controller.signal,cache:'no-store',redirect:'error',credentials:'omit'})
  signal.throwIfAborted()
  if(res.status===429){
   const wait=Number(res.headers.get('Retry-After'))
   blocked=Math.max(blocked,Date.now()+(Number.isFinite(wait)&&wait>0?Math.ceil(wait):30)*1000)
   throw Error('Spotify rate limit reached. Please wait before retrying.')
  }
  if(res.status>=500)throw Error('Spotify is temporarily unavailable. Your local archive still works. Check Spotify before repeating any changes.')
  const result=await consume(res)
  signal.throwIfAborted()
  return result
 }catch(e){
  signal.throwIfAborted()
  if(controller.signal.aborted||e instanceof TypeError)throw Error('Spotify did not respond. Your local archive still works. Check Spotify before repeating any changes.')
  if(e instanceof SyntaxError)throw Error('Unexpected response from Spotify. Try again later.')
  throw e
 }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
}
function checkCooldown(){
 if(Date.now()<blocked)throw Error('Rate limited. Retry in '+Math.ceil((blocked-Date.now())/1000)+' seconds.')
}
let allowed={},expiryTimer,session=new AbortController(),transportTimer
function endSession(){
 session.abort()
 session=new AbortController()
 clearTimeout(expiryTimer);clearTimeout(transportTimer);clearInterval(ticker)
 closeLogin();access='';expires=0;queue=[];shown='';allowed={};lastRequest++
 el('search').value=''
 for(const key of ['playing','transport','tabs','results','writes'])el(key).replaceChildren()
 el('active').hidden=true;el('intro').hidden=false
 tint('');review()
}
function closeLogin(){
 if(!login)return
 clearTimeout(login.timeout);login.channel.close();login=null
}
function disconnect(){
 endSession();send('disconnect')
}
function run(fn){
 return async()=>{try{await fn()}catch(e){if(e.name==='AbortError')return;note(e instanceof TypeError?'Check your connection and try again.':e.message)}}
}
function button(parent,label,fn){
 const b=document.createElement('button')
 b.textContent=label;b.onclick=run(async()=>{b.disabled=true;try{await fn()}finally{b.disabled=false}})
 parent.append(b)
}
async function authorize(){
 if(!window.isSecureContext||!window.BroadcastChannel)throw Error('Use a current browser on HTTPS or a loopback address.')
 checkCooldown();limit(signIns,5,60000)
 closeLogin()
 const popup=window.open('about:blank','_blank','popup,width=540,height=760')
 if(!popup)throw Error('Allow the Spotify sign-in window and retry.')
 popup.opener=null
 const {signal}=session
 const verifier=random(48),state=random(24),channel=new BroadcastChannel('audexify-'+state)
 const scope=Object.entries(scopes).filter(([id])=>el(id).checked).map(([,v])=>v).join(' ')
 login={channel,timeout:setTimeout(()=>{closeLogin();note('Login timed out. Please retry.')},300000)}
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
 if(signal.aborted||login?.channel!==channel){popup.close();return}
 const challenge=btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
 channel.onmessage=({data})=>{
  if(data?.state!==state||login?.channel!==channel)return
  channel.postMessage('received');closeLogin()
  if(data.error||typeof data.code!=='string'||!data.code||data.code.length>4096)return note('Sign-in cancelled. Local features stay available.')
  el('authorize').disabled=true
  run(async()=>{
   const token=await exchange('https://accounts.spotify.com/api/token',{method:'POST',signal,body:new URLSearchParams({grant_type:'authorization_code',client_id:client,code_verifier:verifier,redirect_uri:redirect,code:data.code})},res=>{
    if(!res.ok)throw Error('Could not finish sign-in. Check the registered /callback URL and invite list.')
    return res.json()
   })
   if(signal.aborted)return
   const ttl=Number(token.expires_in)
   if(typeof token?.access_token!=='string'||!token.access_token||/\s/.test(token.access_token)||
      (token.token_type!=null&&String(token.token_type).toLowerCase()!=='bearer')||!Number.isFinite(ttl)||ttl<=0||ttl>86400||
      (token.scope!=null&&typeof token.scope!=='string'))throw Error('Invalid session. Try again.')
   access=token.access_token;expires=Date.now()+ttl*1000
   expiryTimer=setTimeout(expired,ttl*1000)
   allowed=Object.fromEntries(Object.entries(scopes).map(([k,v])=>[k,v.split(' ').every(t=>scope.split(' ').includes(t)&&(token.scope??scope).split(' ').includes(t))]))
   connected()
  })().finally(()=>el('authorize').disabled=false)
 }
 const query=new URLSearchParams({client_id:client,redirect_uri:redirect,response_type:'code',state,code_challenge_method:'S256',code_challenge:challenge})
 if(scope)query.set('scope',scope)
 popup.location.replace('https://accounts.spotify.com/authorize?'+query)
 note('Finish sign-in in the Spotify window. If the redirect is rejected, ask the owner to register '+redirect)
}
async function api(path,method='GET',body){
 if(!access||Date.now()>=expires){expired();throw Error('Session expired. Reconnect to continue.')}
 const route=endpoints.find(([verb,re])=>verb===method&&typeof path==='string'&&re.test(path))
 if(!route||route[2]&&!allowed[route[2]])throw Error('Operation unavailable. Check the permissions you chose.')
 if(path==='me/playlists'&&body?.public!==false)throw Error('Only private playlists are supported.')
 checkCooldown()
 limit(requests,45,30000)
 const {signal}=session
 const text=await exchange('https://api.spotify.com/v1/'+path,{method,signal,headers:{Authorization:'Bearer '+access,...body?{'Content-Type':'application/json'}:{}},body:body?JSON.stringify(body):undefined},res=>{
  if(res.status===401){expired();return ''}
  if(!res.ok)throw Error(({403:'Access denied. Check permissions, Premium and the app’s invite list.',404:'Item or active device unavailable. Open Spotify and play a track.'})[res.status]||'Spotify could not complete that request.')
  return res.text()
 })
 signal.throwIfAborted()
 if(Date.now()>=expires){expired();throw Error('Session expired. Reconnect.')}
 try{return text?JSON.parse(text):null}catch{throw Error('Unexpected response from Spotify. Check Spotify before retrying.')}
}
function expired(){
 endSession();send('expired');note('Session expired. Reconnect to continue.')
}
function tint(value){document.body.style.setProperty('--tint',value?value+'66':'#282828');send('tint',value)}
function sampleArt(img){
 try{
  const c=document.createElement('canvas'),g=c.getContext('2d');c.width=c.height=12;g.drawImage(img,0,0,12,12)
  const p=g.getImageData(0,0,12,12).data,channels=[0,0,0]
  let sum=0
  for(let i=0;i<p.length;i+=4){
   const rgb=p.slice(i,i+3),w=10+Math.max(...rgb)-Math.min(...rgb)
   sum+=w;channels.forEach((v,j)=>channels[j]+=p[i+j]*w)
  }
  tint('#'+channels.map(n=>Math.round(n/sum).toString(16).padStart(2,'0')).join(''))
 }catch{tint('')}
}
function item(v,host,current=false){
 if(!v||!v.id||!/^[a-zA-Z0-9]+$/.test(v.id)||!['track','playlist','episode'].includes(v.type))return
 const row=document.createElement('div');row.className='row item'
 const link=document.createElement('a');link.href='https://open.spotify.com/'+v.type+'/'+v.id;link.target='_blank';link.rel='noreferrer';link.className='grow'
 link.textContent=(v.explicit?'[E] ':'')+v.name+(v.artists?' — '+v.artists.map(a=>a.name).join(', '):'')+' ↗'
 const src=(v.album?.images||v.images)?.[0]?.url
 if(typeof Image!=='undefined'&&/^https:\/\/i\.scdn\.co\/image\/[a-zA-Z0-9]+$/.test(src)){
  const img=new Image();img.alt='Album artwork';img.crossOrigin='anonymous'
  img.onload=()=>{if(img.isConnected&&current==='playing'&&access)sampleArt(img)}
  img.onerror=()=>{img.onload=null;img.onerror=null;img.removeAttribute('crossorigin');img.src=src}
  img.src=src;row.append(img)
 }
 row.append(link)
 if(!current&&ids.test(v.uri)){
  if(allowed.control)button(row,'Queue',async()=>{await api('me/player/queue?uri='+encodeURIComponent(v.uri),'POST');note('Queue request accepted.')})
  if(allowed.lists)button(row,'Select',()=>{if(!queue.includes(v.uri))queue.push(v.uri);review();note('Selected '+queue.length+' tracks below.')})
 }
 host.append(row)
}
async function nowPlaying(){
 const data=await api('me/player')
 const key=(data?.item?.uri||'none')+Boolean(data?.is_playing)
 if(shown===key||!access)return
 shown=key;tint('')
 const host=el('playing')
 host.textContent=data?.item?data.is_playing?'Now playing':'Paused':'No active track. Start playback in Spotify.'
 const v=data?.item
 send('playing',v?.type==='track'?{id:v.id,name:v.name,artist:(v.artists||[]).map(a=>a.name).join(', '),url:v.album?.images?.[0]?.url||'',playing:!!data.is_playing}:null)
 if(v)item(v,host,data.is_playing?'playing':'paused')
}
async function browse(path,label,offset=0){
 const request=++lastRequest
 const payload=await api(path+(path.includes('?')?'&':'?')+'limit=10&offset='+offset)
 if(request!==lastRequest||!access)return
 const results=el('results');results.replaceChildren()
 const block=payload.tracks||payload
 const title=document.createElement('h2');title.textContent=label;results.append(title)
 for(const v of block.items||[])item(v?.track||v,results)
 if(!results.querySelector('a'))note('No matches.');else note('')
 if(offset)button(results,'Previous',()=>browse(path,label,offset-10))
 if(block.next)button(results,'Next',()=>browse(path,label,offset+10))
}
function connected(){
 send('connected')
 el('intro').hidden=true;el('active').hidden=false;note('Connected to Spotify.')
 const t=el('transport'),tabs=el('tabs')
 t.replaceChildren();tabs.replaceChildren()
 if(el('search').value)el('search').focus()
 if(allowed.control){
  for(const [label,path,method] of [['Previous','previous','POST'],['Play','play','PUT'],['Pause','pause','PUT'],['Next','next','POST']]){
   button(t,label,async()=>{await api('me/player/'+path,method);note('Request accepted.');if(allowed.now){clearTimeout(transportTimer);transportTimer=setTimeout(run(nowPlaying),650)}})
  }
 }
 if(allowed.now){
  button(tabs,'Refresh player',nowPlaying);run(nowPlaying)()
  ticker=setInterval(()=>{if(!document.hidden&&access&&Date.now()>blocked)run(nowPlaying)()},20000)
 }
 if(allowed.library){
  button(tabs,'Saved songs',()=>browse('me/tracks','Saved tracks'))
  button(tabs,'Playlists',()=>browse('me/playlists','My playlists'))
 }
 review()
}
function review(){
 el('send').hidden=!queue.length
 el('count').textContent=queue.length+(queue.length===1?' selected track':' selected tracks')
 const host=el('writes');host.replaceChildren()
 if(!queue.length)return
 if(!access||!allowed.control&&!allowed.lists)host.textContent='Enable playback controls or private playlists when connecting.'
 else{
  if(allowed.control)button(host,'Queue next '+Math.min(queue.length,25),async()=>{
   if(writing)return
   writing=true;let count=0
   try{
    while(queue.length&&count<25){
     await api('me/player/queue?uri='+encodeURIComponent(queue[0]),'POST')
     queue.shift();count++
    }
    note(count+' queue requests accepted. Order depends on the player.')
   }catch(e){note(count+' accepted. '+e.message)}
   finally{writing=false;review()}
  })
  if(allowed.lists){
   const name=document.createElement('input');name.type='text';name.placeholder='Private playlist name';name.maxLength=80;name.setAttribute('aria-label','Playlist name');host.append(name)
   button(host,'Create private playlist',async()=>{
    if(writing)return
    if(!name.value.trim())return note('Enter a playlist name.')
    writing=true;let playlist,count=0
    const selected=queue.slice()
    try{
     playlist=await api('me/playlists','POST',{name:name.value.trim(),public:false})
     if(!/^[a-zA-Z0-9]{22}$/.test(playlist?.id))throw Error('No valid playlist ID returned.')
     item(playlist,el('results'))
     while(count<selected.length){
      const uris=selected.slice(count,count+100)
      await api('playlists/'+encodeURIComponent(playlist.id)+'/items','POST',{uris});count+=uris.length
     }
     note('Private playlist created with '+count+' tracks.');queue=[];review()
    }catch(e){note((playlist?'Playlist created with '+count+' confirmed items. Check Spotify before retrying. ':'')+e.message)}
    finally{writing=false}
   })
  }
 }
 button(host,'Clear selection',()=>{if(!writing){queue=[];review()}})
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent||!Array.isArray(e.data?.uris)||writing)return
 queue=e.data.uris.filter(v=>typeof v==='string'&&ids.test(v));review()
})
window.addEventListener('message',async e=>{
 if(e.origin!==location.origin||e.source!==parent)return
 if(e.data?.action==='prefill'&&typeof e.data.query==='string'){
  el('search').value=e.data.query.slice(0,160)
  if(access)el('search').focus()
  return
 }
 if(e.data?.action!=='lookupArtwork'||!access)return
 const query=typeof e.data.query==='string'?e.data.query.slice(0,160):'',key=typeof e.data.key==='string'?e.data.key.slice(0,240):''
 if(!key||(!query&&!ids.test(e.data.uri)))return
 try{
  let items=[],exact=false
  if(/^spotify:track:[A-Za-z0-9]{22}$/.test(e.data.uri||'')){
   const t=await api('tracks/'+encodeURIComponent(e.data.uri.slice(14)))
   if(t){items=[t];exact=true}
  }
  if(!items.length&&query){const result=await api('search?type=track&limit=5&q='+encodeURIComponent(query));items=result?.tracks?.items||[]}
  send('artResults',{key,exact,items:items.slice(0,5).map(t=>({id:t.id,name:t.name,artist:(t.artists||[]).map(a=>a.name).join(', '),album:t.album?.name||'',url:t.album?.images?.[0]?.url||''}))})
 }catch(err){send('artResults',{key,items:[],error:err.message})}
})
window.addEventListener('pagehide',endSession)
window.addEventListener('keydown',e=>{if(e.key==='Escape')send('hide')})
el('authorize').onclick=run(authorize)
el('disconnect').onclick=disconnect
el('close').onclick=()=>send('hide')
el('submit').onclick=run(()=>{const q=el('search').value.trim().slice(0,160);if(q)return browse('search?type=track&q='+encodeURIComponent(q),'Spotify results')})
el('search').onkeydown=e=>{if(e.key==='Enter')el('submit').click()}
send('ready')
