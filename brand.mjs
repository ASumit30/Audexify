// Run locally with @napi-rs/canvas when the header mark changes. No build dependency.
import {createRequire} from 'node:module'
const {createCanvas, Path2D, GlobalFonts}=createRequire(import.meta.url)('@napi-rs/canvas')
import fs from 'node:fs'
GlobalFonts.registerFromPath('assets/700Bold.woff','Inter')
const mark=fs.readFileSync('src/ui.js','utf8').match(/class="mark"[^>]+><path d="([^"]+)/)[1]
const dir='assets/brand/'
fs.mkdirSync(dir,{recursive:true})
function wave(g,x,y,size){
 g.save();g.translate(x,y);g.scale(size/38,size/38)
 g.lineCap='round';g.strokeStyle='#faf9f4';g.lineWidth=4.8;g.stroke(new Path2D(mark));g.restore()
}
function save(c,name){fs.writeFileSync(dir+name+'.png',c.toBuffer('image/png'))}
fs.writeFileSync(dir+'wave.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 44 44"><rect x="-3" y="-3" width="44" height="44" rx="12" fill="#090909"/><path d="${mark}" stroke="#fff" fill="none" stroke-width="4.8" stroke-linecap="round"/></svg>`)
for(const n of [32,180,192,512]){
 const c=createCanvas(n,n),g=c.getContext('2d'),pad=n===32?.07:.125
 g.fillStyle='#090909';g.beginPath();g.roundRect(0,0,n,n,n===180?0:n*.25);g.fill()
 wave(g,n*pad,n*pad,n*(1-2*pad));save(c,'wave-'+n)
 if(n===512){g.fillRect(0,0,n,n);wave(g,n*.163,n*.163,n*.674);save(c,'maskable')}
}
const c=createCanvas(1200,630),g=c.getContext('2d')
g.fillStyle='#090909';g.fillRect(0,0,1200,630)
for(let i=0;i<64;i++){
 g.strokeStyle='hsl('+(15+i*4)+',89%,78%)';g.lineWidth=3.4;g.beginPath()
 g.ellipse(1050,300,200+i*4,120+i*4,i*.029,0,Math.PI*2);g.stroke()
}
wave(g,72,72,106)
g.fillStyle='#faf9f4';g.font='bold 116px Inter, sans-serif';g.fillText('Audexify',65,374,551)
g.font='bold 39px Inter, sans-serif';g.fillText('Your listening archive.',73,456)
save(c,'preview')
