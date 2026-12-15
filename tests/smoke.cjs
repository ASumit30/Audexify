// Exercise the deployed app in a new, empty browser context. No Spotify login.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const local=process.argv.includes('--local')
if(local)require('./lab.cjs')
const origin=local?'http://127.0.0.1:8183':'https://www.audexify.in'
async function smoke(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'})
  const page=await context.newPage()
  let blocked=0,failures=0
  page.on('pageerror',()=>failures++)
  await context.route('**/*',route=>{
   const url=new URL(route.request().url())
   if(url.origin===origin||['data:','blob:'].includes(url.protocol))return route.continue()
   blocked++
   return route.abort()
  })
  page.setDefaultTimeout(15000)
  await page.goto(origin)
  await page.locator('[data-act=demo]').first().click()
  await page.waitForSelector('.spotlight')
  assert.ok(await page.evaluate(()=>!!data.demo&&S.a.length>0))
  await page.setInputFiles('#files','tests/synthetic.zip')
  await page.waitForFunction(()=>!data.demo&&S.a.length===3&&S.ms===445000)
  const summary=await page.evaluate(()=>diagnostics.read())
  console.log('Synthetic mobile timings (ms)',{paint:summary.paint,opening:summary.opening})
  assert.equal(summary.load+summary.script+summary.promise+summary.action+summary.worker,0)
  assert.equal(failures,0,'Unexpected browser error')
  assert.equal(blocked,0,'Unexpected third-party request')
  console.log('PASS demo and synthetic mobile import without connecting to Spotify')
 }finally{await browser.close()}
}
smoke().catch(error=>{console.error(error);process.exitCode=1})
