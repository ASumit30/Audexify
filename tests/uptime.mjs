// Read-only synthetic checks. Never sign in or send a listener's data.
import {appendFileSync, readFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const local=process.argv.includes('--local')
const release=process.argv.includes('--release')
const origin=local?'http://127.0.0.1:8183':'https://www.audexify.in'
if(local)await import('./lab.cjs')
const paths=[
 ['/', 'index.html', 'Audexify turns your Spotify listening history'],
 ['/landing.js','landing.js','mountLanding'],
 ['/workspace.js','workspace.js','restoreSnapshot'],
 ['/workspace.css','workspace.css','.spotlight'],
 ['/privacy','privacy.html','Delete your data'],
 ['/terms','terms.html','Terms of use'],
 ['/player',null,'Continue with Spotify'],
 ['/callback','callback.html','Spotify sign-in'],
 ['/audexify-404-check', '404.html','Page not found',404]
]
function log(line){
 console.log(line)
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,line+'\n')
}
async function check([path,file,marker,expected=200]){
 const start=performance.now()
 const response=await fetch(origin+path,{signal:AbortSignal.timeout(12000),redirect:'error',credentials:'omit'})
 const ttfb=Math.round(performance.now()-start)
 const html=await response.text()
 const ms=Math.round(performance.now()-start)
 log('| '+path+' | '+response.status+' | '+ttfb+' | '+ms+' |')
 assert.equal(response.status,expected,path+' status')
 assert.ok(html.includes(marker),path+' unexpected response')
 if(path==='/'){
  assert.ok(ms<5000,'Homepage took 5 seconds or more')
  if(!local)assert.ok(response.headers.get('strict-transport-security'),'HSTS missing')
  assert.ok(response.headers.get('content-security-policy')?.includes("frame-ancestors 'self'"),'Frame protection missing')
  assert.equal(response.headers.get('referrer-policy'),'no-referrer')
  assert.equal(response.headers.get('x-content-type-options'),'nosniff')
 }
 if(path==='/callback'||path==='/player'){
  assert.match(response.headers.get('cache-control')||'',/no-store/)
  assert.match(response.headers.get('x-robots-tag')||'',/noindex/)
 }
 // Keep failure logs free of response bodies. Hosting may customize the error document.
 if(release&&file&&expected===200)assert.ok(html===readFileSync('dist/'+file,'utf8'),path+' release differs from Git')
}
async function probe(){
 log('| Route | HTTP | First byte (ms) | Total (ms) |\n|---|---:|---:|---:|')
 if(!local){
  const apex=await fetch('https://audexify.in/',{signal:AbortSignal.timeout(12000),redirect:'manual'})
  await apex.body?.cancel()
  assert.ok([301,302,307,308].includes(apex.status),'Expected HTTPS apex redirect')
  assert.equal(new URL(apex.headers.get('location'),'https://audexify.in/').href,origin+'/')
 }
 for(const path of paths)await check(path)
}
const attempts=local?1:release?5:2
for(let attempt=1;attempt<=attempts;attempt++){
 try{
  await probe()
  console.log('PASS',local?'local routes':'HTTPS and public routes',release?'with release comparison':'')
  break
 }catch(error){
  if(attempt===attempts)throw error
  console.warn(error.message)
  await wait(release?25000:10000)
 }
}
