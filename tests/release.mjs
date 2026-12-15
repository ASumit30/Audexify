import vm from 'node:vm'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const code=fs.readFileSync('dist/offline.html','utf8').split('<script>')[1].split('</script>')[0]
const origin='https://example.test',messages=[],listeners=[],target={},elements={
 '#playerHost iframe':{contentWindow:{postMessage:(payload,to)=>messages.push({payload,to})}},
 '#modalTitle':{focus(options){this.focused=options.preventScroll}},
 '#artResults':target,'#uploadArtwork':{},'#modal':{showModal(){},close(){}}
}
const c=createCanvas(1,1)
const context=vm.createContext({console,canvas:c,location:{origin},setTimeout,clearTimeout,TextEncoder,Blob,
 document:{addEventListener(){},querySelector:k=>elements[k]||{},querySelectorAll:()=>[],createElement:()=>createCanvas(1,1)},
 window:{addEventListener:(type,fn)=>{if(type==='message')listeners.push(fn)}}})
const run=q=>vm.runInContext(q,context)
run(code.slice(0,code.lastIndexOf('render()')))
run("reset(indexDates(demo(),'UTC'));landing=false;S=getStats();editionStats=S")
assert.match(run('journal()'),/Your rhythm/)
assert.match(run('compare()'),/Compare periods/)
assert.match(run("friends.push(indexDates(demo(90),'UTC'));compare()"),/Queue shared tracks/)
assert.match(run('listeningStory()'),/Longest listening streak/)
assert.equal(run("planQueue('surprise me',S).hits.length"),15)
assert.ok(run("planQueue('weekday evenings',S).hits.every(t=>t.ms===sum(S.m.filter(e=>e.key===t.id&&e.hour>=18&&e.weekday<5)))"))
assert.equal(messages.length,0)
const id='1234567890123456789012'
const fire=(action,value,site=origin)=>listeners.forEach(fn=>fn({source:elements['#playerHost iframe'].contentWindow,origin:site,data:{action,value}}))
fire('connected',null,'https://external.test')
assert.equal(run('connectedSpotify'),false)
run('toast=()=>{};render=()=>{};theme=()=>{}')
fire('connected')
run('actions.lookupArt(S.track[0].id);actions.enableArtwork()')
assert.equal(elements['#modalTitle'].focused,true)
assert.equal(messages[0].payload.query,'Track 10 Charli xcx')
assert.equal(messages[0].to,origin)
const items=[{id,url:'https://i.scdn.co/image/abc',name:'Track 10',artist:'Charli xcx'}]
fire('artResults',{key:'old',items})
assert.doesNotMatch(target.innerHTML,/pickArtwork/)
fire('artResults',{key:messages[0].payload.key,items})
assert.match(target.innerHTML,/pickArtwork/)
run("actions.pickArtwork('0')")
assert.match(run('cover(S.track[0])'),/scdn/)
assert.equal(run("artworkCache.has(artworkKey(S.track.find(r=>r.name==='Ivy')))"),false)
run("S.track[0].id='spotify:track:"+id+"';actions.lookupArt(S.track[0].id);actions.enableArtwork()")
assert.equal(messages[1].payload.uri,'spotify:track:'+id)
assert.equal('query' in messages[1].payload,false)
fire('artResults',{key:messages[1].payload.key,items,exact:true})
assert.equal(run("artRecord"),null)
run("artType='kyoto';layers.caption.text='Example';layers.photo.size=44")
assert.match(run('studio()'),/packStory/)
for(let i=0;i<6;i++){
 run('chapterPoster(canvas,S,'+i+');paintLayers(canvas)')
 assert.equal(c.height,1920)
 if(process.env.VISUAL_DIR)fs.writeFileSync(process.env.VISUAL_DIR+'/scene'+i+'.png',c.toBuffer('image/png'))
}
run("hideTitles=hideArtists=hideDates=hideStats=true")
assert.doesNotMatch(run("JSON.stringify(chapters(S,true))"),/Track 10|Charli|Pop 2|202[456]|44,486|1,548/)
run('reset(blank())')
assert.equal(run('artworkCache.size+customCovers.size+layers.caption.text.length'),0)
console.log('PASS dashboard, comparison, mix filters, opt-in artwork request and response, chapter rendering, masking and reset')
