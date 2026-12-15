// Hosted cold start, keyboard, fallback, local exports and portable mode. No account required.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const origin='http://127.0.0.1:8181'
const zip='tests/synthetic.zip'
const json='tests/synthetic-basic.json'
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
  for(const hosted of [true,false]){
   const context=await browser.newContext({reducedMotion:'reduce',offline:!hosted})
   const page=await context.newPage(),requests=[],errors=[]
   page.setDefaultTimeout(10000)
   const faults=[]
   let failOnce=hosted
   page.on('pageerror',err=>errors.push(err.message))
   page.on('request',r=>{
    if(/^https?:/.test(r.url())&&(!hosted||new URL(r.url()).origin!==origin))faults.push('unexpected remote request')
   })
   if(hosted)await context.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.origin!==origin)return route.abort()
    const file=url.pathname==='/'?'/index.html':url.pathname
    requests.push(file)
    if(file==='/workspace.js'&&failOnce){failOnce=false;return route.abort()}
    return route.fulfill({path:'dist'+file})
   })
   await page.goto(hosted?origin:pathToFileURL('dist/offline.html').href)
   await page.waitForSelector('#disc')
   assert.equal(await page.getByRole('main').count(),1)
   assert.ok(!requests.some(f=>f.startsWith('/workspace')))
   await page.locator('[data-act=spin]').click()
   assert.equal(await page.evaluate(()=>document.getAnimations().length),0)
   const first=page.locator('[data-act=import]').first()
   if(hosted){
    await first.click()
    await page.getByText(/Could not load Audexify/).waitFor()
   }
   await first.focus()
   await page.keyboard.press('Enter')
   await page.getByRole('dialog',{name:'Import Spotify data'}).waitFor()
   assert.equal(await page.evaluate(()=>document.activeElement.id),'modalTitle')
   await page.keyboard.press('Escape')
   await page.waitForSelector('dialog',{state:'hidden'})
   assert.ok(await first.evaluate(el=>document.activeElement===el))
   await first.click()
   await page.setInputFiles('#files',[zip,json])
   await page.waitForSelector('.spotlight')
   assert.equal(await page.getByRole('main').count(),1)
   assert.equal(await page.evaluate(()=>S.a.length),3)
   assert.ok(await page.evaluate(()=>S.a===data.events))
   await page.keyboard.press('Control+k')
   await page.locator('#find').waitFor()
   assert.equal(await page.evaluate(()=>document.activeElement.id),'find')
   await page.keyboard.press('Escape')
   const download=async(action,arg)=>{
    const [d]=await Promise.all([page.waitForEvent('download'),page.evaluate(([a,v])=>actions[a](v),[action,arg])])
    return fs.readFileSync(await d.path(),'utf8')
   }
   assert.equal(JSON.parse(await download('summary')).events,3)
   assert.equal(JSON.parse(await download('reduced')).length,3)
   assert.match(await download('csv'),/End UTC/)
   await page.evaluate(()=>{localQueue=[{track:'=Fixture',artist:'Artist',album:'Test',id:'spotify:track:abcdefghijklmnopqrstuv'}]})
   assert.match(await download('queueExport','CSV'),/'=Fixture/)
   assert.equal(JSON.parse(await download('queueExport','JSON')).playlists[0].tracks.length,1)
   assert.match(await download('queueExport','M3U'),/^#EXTM3U/)
   assert.match(await download('queueExport','TXT'),/^spotify:track:/)
   if(hosted){
    assert.equal(await page.evaluate(()=>diagnostics.read().load),1)
    await page.evaluate(()=>{
     go('settings')
     favorites.add('fixture');memories.push({day:'2024-01-10',text:'fixture note'})
     savedQueues.push({name:'Personal',items:localQueue})
     friends.push(indexDates(demo(3),'UTC'))
     config.mask=false
    })
    await page.locator('[data-act=diagnostics]').click()
    await page.getByText('Largest contentful paint').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('[data-act=save]').click()
    await page.locator('[data-act=confirmSave]').click()
    await page.getByText('Snapshot saved on this device').waitFor()
    await page.evaluate(()=>{range='custom';from='2099-01-01';to='2099-01-02';render()})
    await page.locator('[data-act=backup]').click()
    const backup=await download('confirmBackup')
    assert.equal(JSON.parse(backup).length,3)
    assert.doesNotMatch(backup,/fixture note|Personal|platform|country|access_token/)
    await page.reload()
    await page.locator('[data-act=restore]').click()
    await page.waitForSelector('.spotlight')
    assert.deepEqual(await page.evaluate(()=>[data.events.length,S.ms,friends.length,config.mask,
      favorites.has('fixture'),memories[0].text,savedQueues[0].name]),[3,445000,0,true,true,'fixture note','Personal'])
    await page.evaluate(()=>restoreSnapshot({schema:999}))
    await page.getByText('Snapshot unavailable').waitFor()
    assert.equal(await page.evaluate(()=>data.events.length),3)
    await page.keyboard.press('Escape')
    await page.evaluate(()=>go('settings'))
    await page.locator('[data-act=clear]').click()
    await page.locator('[data-act=confirmClear]').click()
    await page.getByText('Workspace cleared').waitFor()
    assert.ok(await page.evaluate(async()=>!data.events.length&&!(await storage('get'))&&
      !memories.length&&!favorites.size&&!savedQueues.length&&!localQueue.length&&!connectedSpotify))
    await page.reload()
    await page.locator('[data-act=restore]').click()
    await page.getByText('No saved snapshot',{exact:true}).waitFor()
    await page.keyboard.press('Escape')
    await first.click()
    await page.setInputFiles('#files',{name:'Audexify-history-backup.json',mimeType:'application/json',buffer:Buffer.from(backup)})
    await page.waitForSelector('.spotlight')
    assert.deepEqual(await page.evaluate(()=>[data.events.length,S.ms,memories.length]),[3,445000,0])
    console.log('PASS snapshot across reload, comparison exclusion, verified deletion, portable history restore')

   }
   await page.evaluate(()=>go('data'))
   const text='Song <test-tag> & "quotes"'
   const fixture=[{ts:'2026-01-02T01:00:00Z',ms_played:60000,master_metadata_track_name:text,master_metadata_album_artist_name:'Artist'}]
   await page.setInputFiles('#files',{name:'StreamingHistory.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))})
   await page.waitForSelector('.spotlight')
   assert.ok((await page.innerText('#main')).includes(text))
   assert.equal(await page.locator('test-tag').count(),0)
   if(!hosted){
    await page.evaluate(()=>openPlayer())
    await page.getByText('Open hosted Audexify ↗').waitFor()
   }
   assert.deepEqual(errors,[])
   assert.deepEqual(faults,[])
   console.log('PASS',hosted?'hosted + retry + snapshot':'standalone offline','keyboard, landmarks, worker import, escaped text, CSV, JSON, M3U, URI text and request isolation')
   await context.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
