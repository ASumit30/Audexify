import vm from 'node:vm'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const host='https://example.test',location={origin:host}
const html=fs.readFileSync('dist/player.html','utf8')
const code=html.split('<script>')[1].split('</script>')[0]
const id='abcdefghijklmnopqrstuv'
const track={name:'Test',type:'track',id,uri:'spotify:track:'+id,artists:[{name:'Fixture'}],album:{name:'Fixture album',images:[{url:'https://i.scdn.co/image/ab67616d0000b273a123456789012345'}]}}
class Element{
 constructor(){this.children=[];this.checked=true;this.value='';this.textContent=''}
 append(c){this.children.push(c)}
 replaceChildren(){this.children=[]}
 setAttribute(){}
 querySelector(){return this.children[1]}
 button(t){const b=this.children.find(c=>c.textContent===t);assert.ok(b,t);return b.onclick()}
}
const controls=new Map()
function el(key){if(!controls.has(key))controls.set(key,new Element());return controls.get(key)}
let auth,channel,message,mode=0
const calls=[],signals=[],messages=[],parent={postMessage:m=>signals.push(m)}
class MockChannel{
 constructor(n){this.name=n;channel=this}
 postMessage(){}
 close(){}
}
const context=vm.createContext({window:{isSecureContext:true,BroadcastChannel:MockChannel,open:()=>({location:{replace:url=>auth=new URL(url)}}),addEventListener:(name,f)=>{if(name==='message')messages.push(f)}},
 parent,document:{getElementById:el,createElement:()=>new Element(),body:{style:{setProperty(){}}}},
 URLSearchParams,location,AbortController,crypto,TextEncoder,btoa,clearTimeout,setTimeout,clearInterval,setInterval:()=>1,BroadcastChannel:MockChannel,
 fetch:async(url,init)=>{
  assert.equal(init.cache,'no-store')
  assert.equal(init.redirect,'error')
  calls.push([url,init])
  if(url.endsWith('/token')){
   const verifier=init.body.get('code_verifier')
   assert.equal(createHash('sha256').update(verifier).digest('base64url'),auth.searchParams.get('code_challenge'))
   assert.equal(init.body.get('redirect_uri'),host+'/callback')
   assert.equal(init.body.get('code'),'fixture')
   assert.equal(init.body.get('client_secret'),null)
   return Response.json({access_token:'test',expires_in:3600})
  }
  assert.equal(init.headers.Authorization,'Bearer test')
  assert.ok(url.startsWith('https://api.spotify.com/v1/'))
  if(mode)return new Response(null,{status:mode})
  if(url.endsWith('/tracks/'+id))return Response.json(track)
  if(url.endsWith('/me/player'))return Response.json({is_playing:true,item:track})
  if(url.includes('/search?'))return Response.json({tracks:{items:[track]}})
  if(url.endsWith('/me/playlists'))return Response.json({type:'playlist',name:'Fixture',id})
  return new Response(null,{status:204})
 }})
vm.runInContext(code,context)
assert.equal(calls.length,0)
assert.equal(signals[0].action,'ready')
await el('authorize').onclick()
assert.equal(auth.origin,'https://accounts.spotify.com')
assert.equal(auth.searchParams.get('code_challenge_method'),'S256')
assert.ok(auth.searchParams.get('state').length>=48)
channel.onmessage({data:{state:'wrong',code:'fixture'}})
assert.equal(calls.length,0)
const valid={data:{state:auth.searchParams.get('state'),code:'fixture'}}
channel.onmessage(valid);channel.onmessage(valid)
await new Promise(resolve=>setImmediate(resolve))
assert.equal(calls.filter(([p])=>p.endsWith('/token')).length,1)
assert.equal(el('playing').textContent,'Now playing')
el('search').value='fixture & more'
await el('submit').onclick()
assert.ok(calls.at(-1)[0].includes('fixture%20%26%20more'))
const result=el('results').children[1]
await result.button('Queue')
assert.ok(calls.at(-1)[0].includes('/me/player/queue?uri=spotify%3Atrack%3A'))
 messages.forEach(message=>message({source:parent,origin:'https://invalid.test',data:{uris:[track.uri]}}))
assert.ok(el('send').hidden)
 messages.forEach(message=>message({source:parent,origin:host,data:{uris:['bad',track.uri]}}))
assert.equal(el('count').textContent,'1 selected track')
assert.equal(calls.length,4)
el('writes').children[1].value='Test playlist'
await el('writes').button('Create private playlist')
assert.deepEqual(JSON.parse(calls.at(-2)[1].body),{name:'Test playlist',public:false})
assert.deepEqual(JSON.parse(calls.at(-1)[1].body),{uris:[track.uri]})
assert.equal(calls.at(-1)[0],'https://api.spotify.com/v1/playlists/'+id+'/items')
for(const [status,re] of [[403,/Access denied/],[404,/device/],[429,/rate limit/i]]){
 mode=status;await el('submit').onclick();assert.match(el('status').textContent,re)
}
mode=0
vm.runInContext('blocked=0',context)
await Promise.all(messages.map(message=>message({source:parent,origin:host,data:{action:'lookupArtwork',query:'Fixture',key:'fixture-search'}})))
assert.ok(calls.at(-1)[0].includes('/search?type=track&limit=5&q=Fixture'))
assert.deepEqual(JSON.parse(JSON.stringify(signals.at(-1).value.items[0])),{id,name:'Test',artist:'Fixture',album:'Fixture album',url:'https://i.scdn.co/image/ab67616d0000b273a123456789012345'})
assert.equal(signals.at(-1).value.exact,false)
await Promise.all(messages.map(message=>message({source:parent,origin:host,data:{action:'lookupArtwork',query:'Fixture',key:'fixture-id',uri:track.uri}})))
assert.ok(calls.at(-1)[0].endsWith('/tracks/'+id))
assert.equal(signals.at(-1).value.exact,true)
// Late responses and expired sessions must not repopulate cleared account state.
const pending=vm.runInContext("api('me/player')",context)
const stale=calls.at(-1)[1].signal
el('disconnect').onclick()
assert.ok(stale.aborted)
await assert.rejects(pending,{name:'AbortError'})
assert.equal(el('results').children.length,0)
assert.equal(el('search').value,'')
vm.runInContext("access='test';expires=Date.now()-1",context)
await assert.rejects(vm.runInContext("api('me/player')",context),/expired/)
assert.equal(signals.at(-1).action,'expired')
el('disconnect').onclick()
assert.equal(signals.at(-1).action,'disconnect')
assert.equal(vm.runInContext('access',context),'')
console.log('PASS mocked PKCE, state replay protection, player/search/queue/playlist controls, Spotify artwork lookup, API errors and disconnect')
