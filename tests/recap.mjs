import vm from 'node:vm'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const code=fs.readFileSync('dist/offline.html','utf8').split('<script>')[1].split('</script>')[0]
const c=createCanvas(1080,1920),ctx=vm.createContext({document:{addEventListener(){},querySelector(){return {}},createElement:()=>createCanvas(1,1)},window:{addEventListener(){}},console,setTimeout,clearTimeout,TextEncoder,Blob,canvas:c})
const run=s=>vm.runInContext(s,ctx)
run(code.slice(0,code.lastIndexOf('render()')))
run("reset(indexDates(demo(),'UTC'));landing=false;S=getStats();artType='annual';studio()")
assert.ok(run('annualState.s.a.every(e=>e.day.startsWith(recapYear))'))
assert.ok(run('yearSlides().some(v=>v.key==="delta")'))
assert.match(run('studio()'),/Recap slide/)
assert.equal(run('annualState.s.ms'),run('sum(data.events.filter(e=>e.day.startsWith(recapYear)))'))
const emit=(key)=>{if(process.env.VISUAL_DIR)fs.writeFileSync(process.env.VISUAL_DIR+'/'+key+'.png',c.toBuffer('image/png'))}
for(let i=0;i<run('yearSlides().length');i++){
 run('printScene(canvas,'+i+')')
 assert.deepEqual([c.width,c.height],[1080,1920])
 emit('year'+i)
}
run("annualState.hidden.add('time');annualState.labels.intro='My favourite records'")
assert.equal(run('yearSlides()[0].tag'),'My favourite records')
assert.equal(run("yearSlides().some(v=>v.key==='time')"),false)
run('hideTitles=hideStats=hideArtists=hideDates=true')
assert.doesNotMatch(run('JSON.stringify(yearSlides().map(({big,sub,foot,rows})=>[big,sub,foot,rows]))'),/202[456]|Track 10|Charli xcx|Pop 2/)
run("hideTitles=hideStats=hideArtists=hideDates=false; artType='press';studio();const drawFrame=framePainter(c=>printScene(c));drawFrame(canvas,0,0)")
const pixels=(x,y,w,h)=>Buffer.from(c.getContext('2d').getImageData(x,y,w,h).data)
const before=pixels(240,600,600,430),top=pixels(0,0,1080,240)
emit('sideA')
run('drawFrame(canvas,1,.25)')
assert.ok(!before.equals(pixels(240,600,600,430)))
assert.deepEqual(top,pixels(0,0,1080,240))
for(const k of ['chrome','halo','signal','kyoto','vinyl']){
 run("artType='"+k+"'")
 run('framePainter(c=>printScene(c))(canvas,1,.25)')
 emit(k)
}
run("layers.caption.text='Long caption with more than four lines. '.repeat(4); layers.caption.size=18;layers.caption.rotation=33;layers.caption.y=100;paintLayers(canvas,true)")
assert.ok(run('layerBoxes[0].y+layerBoxes[0].bh/2<=1920.01'))
run("reset(blank())")
assert.ok(run("!annualState&&!layerHistory.length&&!layers.caption.text"))
console.log('PASS yearly filtering, chapter editing and masking, separate rotation, caption bounds and reset')
