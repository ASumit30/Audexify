// Optional local CI test. No external connections, account or real user files.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const origin='http://127.0.0.1:8181'
const uid='1234567890123456789012'
const track={name:'Fixture song',artists:[{name:'Example'}],uri:'spotify:track:'+uid,id:uid,type:'track'}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
 try{
 for(const width of (process.env.WIDTHS||'390,320,820,1440').split(',').map(Number)){
  const ctx=await browser.newContext({viewport:{width,height:width===1440?900:844},reducedMotion:width===320?'reduce':'no-preference'})
  const errors=[],requests=[],api=[]
  let state
  ctx.setDefaultTimeout(7500)
  ctx.on('page',page=>{
   page.on('pageerror',e=>errors.push(e.message+' '+e.stack))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  })
  await ctx.route('**/*',async route=>{
   const r=route.request(),url=new URL(r.url())
   if(url.origin===origin){
    const name={'/':'index','/callback':'callback','/player.html':'player'}[url.pathname]
    if(url.pathname.startsWith('/brand/')||['/landing.js','/workspace.js','/workspace.css'].includes(url.pathname))return route.fulfill({path:'dist'+url.pathname})
    if(!name)return route.fulfill({status:204})
    requests.push(name)
    return route.fulfill({contentType:'text/html',body:fs.readFileSync('dist/'+name+'.html')})
   }
   if(url.origin==='https://accounts.spotify.com'&&url.pathname==='/authorize'){
    state=url.searchParams.get('state')
    assert.equal(url.searchParams.get('code_challenge_method'),'S256')
    assert.equal(url.searchParams.get('redirect_uri'),origin+'/callback')
    assert.equal(url.searchParams.get('code_challenge').length,43)
    return route.fulfill({contentType:'text/html',body:'<script>location.href="'+origin+'/callback?code=fixture&state='+state+'"</script>'})
   }
   if(url.origin==='https://accounts.spotify.com'&&url.pathname==='/api/token'){
    assert.ok(new URLSearchParams(r.postData()).get('code_verifier').length>42)
    return route.fulfill({json:{access_token:'test',expires_in:3600}})
   }
   if(url.origin==='https://api.spotify.com'){
    api.push([r.method(),url.pathname,r.postData()])
    assert.equal(r.headers().authorization,'Bearer test')
    if(url.pathname.endsWith('/me/player'))return route.fulfill({json:{is_playing:true,item:track}})
    if(url.pathname.endsWith('/search'))return route.fulfill({json:{tracks:{items:[track]}}})
    if(url.pathname.endsWith('/me/tracks'))return route.fulfill({json:{items:[{track}]}})
    if(url.pathname.endsWith('/me/playlists')&&r.method()==='GET')return route.fulfill({json:{items:[{type:'playlist',name:'Fixture playlist',id:uid}]}})
    if(url.pathname.endsWith('/me/playlists'))return route.fulfill({json:{type:'playlist',name:'Test',id:uid}})
    return route.fulfill({status:204})
   }
   errors.push('Unexpected network '+url.origin);return route.abort()
  })
  const page=await ctx.newPage(),click=sel=>page.locator(sel).first().click(),act=(a,arg)=>click('[data-act="'+a+'"]'+(arg?'[data-arg="'+arg+'"]':'')+':visible')
  async function shot(key){
   if(process.env.VISUAL_DIR)await page.screenshot({path:process.env.VISUAL_DIR+'/'+key+width+'.png',animations:'disabled'})
   const extra=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
   assert.ok(extra<=1,key+' '+width+'px overflow by '+extra)
   assert.deepEqual(errors,[])
  }
  try{
   await page.goto(origin)
   await page.waitForSelector('#disc')
   await shot('intro')
   assert.ok(await page.locator('#welcome footer small.grow').evaluate(el=>el.clientWidth>=170&&el.scrollWidth<=el.clientWidth),'Footer description must have room to wrap')
   await act('scrollGuide')
   await page.waitForSelector('#guide a')
   await act('demo')
   await page.waitForSelector('.spotlight')
   await shot('home')
   await act('slideTrack','1')
   await act('enqueue')
   await act('find')
   await page.locator('#find').fill('queue charli songs')
   await page.locator('#find').press('Enter')
   await page.waitForSelector('.queueRow')
   assert.ok(await page.locator('.queueRow').count()>2)
   await act('reorder')
   await act('nameQueue');await page.locator('#queueName').fill('Test');await act('storeQueue')
   await shot('queue')
   await act('go','home')
   await act('go','story');await page.waitForSelector('.roomView canvas')
   await act('chapter','2')
   await shot('story')
   await act('go','home')
   await act('playYear')
   await page.waitForSelector('#yearFrame')
   await shot('recap')
   await act('nextYearFrame')
   await act('designYear','current')
   await page.waitForSelector('#annualSlide')
   await shot('editYear')
   await page.selectOption('#artType','press')
   await act('desk','Layers')
   await page.locator('#layer_text').fill('A song for the ride home')
   await act('addLayer','sticker')
   await act('undoLayer')
   assert.equal(await page.locator('#layer_text').inputValue(),'A song for the ride home')
   await act('resetLayers')
   await act('desk','Design')
   await shot('studio')
   assert.equal(await page.locator('#art').getAttribute('height'),'1920')
   if(width===1440){
    await act('desk','Export')
    await page.getByText('More from this selection',{exact:true}).click()
    for(const a of ['png','pdf','book','carousel','video']){
     const prepare=['carousel','video'].includes(a)
     if(prepare)await act(a)
     const [d]=await Promise.all([page.waitForEvent('download',{timeout:24000}),prepare?page.locator('[data-act=savePrepared]').click({timeout:20000}):act(a)])
     const buffer=fs.readFileSync(await d.path())
     assert.ok(buffer.length>1000)
     if(a==='png')assert.equal(buffer.subarray(1,4).toString(),'PNG')
     if(['pdf','book'].includes(a))assert.equal(buffer.subarray(0,5).toString(),'%PDF-')
     if(a==='carousel')assert.equal(buffer.subarray(0,2).toString(),'PK')
     if(a==='video')assert.ok(buffer.subarray(4,8).toString()==='ftyp'||buffer.readUInt32BE()===0x1a45dfa3)
     if(process.env.VISUAL_DIR)await d.saveAs(process.env.VISUAL_DIR+'/'+d.suggestedFilename())
     console.log('Export',a,d.suggestedFilename(),buffer.length)
    }
    await act('desk','Design')
    for(const v of ['16:9','1:1','4:5','9:16'])await page.selectOption('#ratio',v)
    for(const v of await page.locator('#artType option').evaluateAll(opts=>opts.map(o=>o.value))){
     await page.selectOption('#artType',v)
     assert.equal(await page.locator('#art').getAttribute('width'),'1080')
    }
   }
   await act('nerd')
   await shot('nerd')
   if(width===1440||width===390){
    for(const p of ['track','artist','album','timeline','analytics','dna','library','device','privacy','research','studio','friends','game','ask','data','settings']){
     if(width===390)await act('menu')
     await click('#side [data-arg="'+p+'"]')
     await page.waitForSelector('h1')
     assert.ok(!(await page.locator('#toast').innerText()).includes('action failed'),p)
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p+' overflows')
    }
   }
   await act('nerd')
   assert.deepEqual(requests,['index'])
   await page.reload()
   await act('import');await page.waitForSelector('#drop');await page.setInputFiles('#files','tests/synthetic.zip')
   await page.waitForSelector('.spotlight')
   assert.equal(await page.locator('.quick b').first().textContent(),'7')
   assert.equal(await page.locator('.quick b').nth(2).textContent(),'3')
   await act('detail');await page.waitForSelector('#modal .chart');await act('close')
   await shot('imported')
   if(width===1440){
    await click('#top .brand');await act('connect')
    const f=page.frameLocator('#playerHost iframe')
    await f.locator('#control').check();await f.locator('#lists').check();await f.locator('#library').check()
    await f.locator('#authorize').click()
    await f.locator('#playing a').waitFor()
    await f.getByRole('button',{name:'Pause',exact:true}).click()
    await f.getByRole('button',{name:'Play',exact:true}).click()
    await f.getByRole('button',{name:'Saved songs'}).click()
    await f.locator('#results a').filter({hasText:'Fixture song'}).waitFor()
    await f.getByRole('button',{name:'Playlists',exact:true}).click()
    await f.locator('#results a').filter({hasText:'Fixture playlist'}).waitFor()
    assert.ok(api.some(a=>a[0]==='PUT'&&a[1]==='/v1/me/player/pause'))
    assert.ok(api.some(a=>a[0]==='PUT'&&a[1]==='/v1/me/player/play'))
    await f.locator('#search').fill('fixture');await f.locator('#submit').click()
    await f.getByRole('button',{name:'Queue',exact:true}).click()
    await f.getByRole('button',{name:'Select',exact:true}).click()
    await f.locator('#writes input').fill('My mix')
    await f.getByRole('button',{name:'Create private playlist'}).click()
    await f.getByText(/Private playlist created/).waitFor()
    assert.ok(api.some(a=>a[1]==='/v1/me/player/queue'))
    assert.ok(api.some(a=>a[0]==='POST'&&a[1]==='/v1/me/playlists'&&JSON.parse(a[2]).public===false))
    assert.ok(api.some(a=>a[1]==='/v1/playlists/'+uid+'/items'))
    await f.locator('#disconnect').click()
    await page.locator('#playerHost iframe').waitFor({state:'detached'})
    console.log('Passed mocked PKCE, playback, search, queue, playlist and disconnect')
   }
   assert.deepEqual(errors,[])
   console.log('Passed viewport',width)
  }catch(e){
   console.error('Failure at',width,errors,(await page.locator('body').innerText()).slice(0,900))
   throw e
  }finally{await ctx.close()}
 }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
