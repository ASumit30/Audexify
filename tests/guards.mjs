// No packages or network required. Also runs inside the Vercel build.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const read=name=>readFileSync('dist/'+name,'utf8')
const limits={'index.html':15000,'landing.js':6000,'workspace.js':100000,'workspace.css':17500,'offline.html':190000}
for(const [name,limit] of Object.entries(limits)){
 const size=gzipSync(read(name)).length
 assert.ok(size<=limit,name+' exceeded '+limit+' gzip bytes')
 console.log(name,size,'gzip bytes')
}
for(const page of ['player','callback','offline']){
 const html=read(page+'.html'),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
 assert.equal(scripts.length,1)
 const digest=createHash('sha256').update(scripts[0][1].replace(/\r\n?/g,'\n')).digest('base64')
 assert.ok(html.includes("script-src 'sha256-"+digest+"';"),page+' script integrity')
 assert.ok(!html.includes("script-src 'unsafe-inline'"))
}
for(const page of ['privacy','terms','404','500']){
 const html=read(page+'.html')
 assert.match(html,/<h1>[^<]+<\/h1>/)
 assert.match(html,/href="\/"/)
 assert.doesNotMatch(html,/<script\b/i)
}
for(const page of ['index','player']){
 const html=read(page+'.html')
 for(const link of ['privacy','terms'])assert.ok(html.includes('href="/'+link+'"'))
}
for(const page of ['index','offline'])assert.ok(read(page+'.html').includes("connect-src 'none'"))
for(const name of ['landing.js','workspace.js','offline.html']){
 assert.doesNotMatch(read(name),/\b(?:fetch|sendBeacon|WebSocket|XMLHttpRequest|EventSource)\s*\(/)
}
assert.ok(read('player.html').includes("connect-src https://accounts.spotify.com https://api.spotify.com;"))
const {headers}=JSON.parse(readFileSync('vercel.json','utf8'))
for(const path of ['player','callback'])for(const ext of ['','.html']){
 const rule=headers.find(v=>v.source==='/'+path+ext)
 assert.ok(rule.headers.some(h=>h.key==='Cache-Control'&&h.value.includes('no-store')))
}
console.log('PASS performance budgets, script digests, policies, static errors, archive isolation and session headers')
