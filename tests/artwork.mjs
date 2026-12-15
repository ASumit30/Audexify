// Render through a real 2D canvas and inspect the strings drawn across all designs.
// Optional test dependency: @napi-rs/canvas
import fs from 'node:fs'
import vm from 'node:vm'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const text=fs.readFileSync('dist/offline.html','utf8').split('<script>')[1].split('</script>')[0]
const ctx=vm.createContext({document:{addEventListener(){},querySelector(){return {}},createElement:()=>createCanvas(1,1)},window:{addEventListener(){}},console,setTimeout,clearTimeout,TextEncoder,Blob})
vm.runInContext(text.slice(0,text.lastIndexOf('render()')),ctx)
const evaluate=src=>vm.runInContext(src,ctx)
evaluate(`data=indexDates(demo(),'UTC');S=totals(data.events);editionStats=S;friends=[data];localQueue=S.track.slice(0,10).map(toTrack);periodName='2024 – 2026'`)
const keys=evaluate('Object.keys({...editions,...templates})')
const c=createCanvas(1000,1000),g=c.getContext('2d'),strings=[]
const draw=g.fillText.bind(g)
g.fillText=(s,...args)=>{strings.push(String(s));draw(s,...args)}
ctx.canvas=c
const labels=evaluate('[...S.track,...S.artist,...S.album].map(t=>t.name)')
for(const mask of [false,true]){
 evaluate('hideTitles=hideDates=hideArtists=hideStats='+mask)
 for(const [ratio,w,h] of [['9:16',1080,1920],['1:1',1080,1080],['4:5',1080,1350],['16:9',1920,1080]]){
  ctx.size=ratio
  for(const type of keys){
   if(type==='annual'&&ratio!=='9:16')continue // The story player only exports portrait.
   ctx.template=type
   strings.length=0
   evaluate('ratio=size;poster(canvas,template,S)')
   assert.equal(c.width,w);assert.equal(c.height,h)
   assert.ok(strings.length>=3,type)
   if(mask){
    assert.ok(!strings.some(t=>labels.includes(t)||/202[456]|44,486|1,54[0-9]|9,657/.test(t)),type+': '+strings.join(' '))
   }
  }
 }
}
console.log('PASS '+(keys.length-1)+' multi-format designs and the portrait recap, unmasked and masked')
