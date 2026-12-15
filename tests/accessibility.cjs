// Optional axe-core checks against local synthetic views.
require('./lab.cjs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
 const p=await browser.newPage({reducedMotion:'reduce'})
 await p.goto('http://127.0.0.1:8183/')
 await p.evaluate(require('axe-core').source)
 const scan=async label=>{
  const violations=await p.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}})).violations.map(v=>[v.id,v.nodes.length,v.nodes.slice(0,2).map(n=>n.target[0])]))
  assert.deepEqual(violations,[],label+' accessibility')
  console.log('PASS',label)
 }
 await scan('welcome')
 await p.locator('[data-act=import]').first().click()
 await p.waitForSelector('#drop')
 await scan('import')
 await p.keyboard.press('Escape')
 await p.locator('[data-act=demo]').first().click()
 await p.waitForSelector('.spotlight')
 for(let k of ['home','timeline','studio','story','queue','library','analytics','privacy','research','settings','data']){
  await p.evaluate(k=>go(k),k);await scan(k)
 }
 await p.setViewportSize({width:320,height:820})
 for(const path of ['privacy','terms','404','500','player','callback']){
  await p.goto('http://127.0.0.1:8183/'+path)
  await p.evaluate(require('axe-core').source)
  await scan('/'+path)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,path+' mobile overflow')
 }
 }finally{await browser.close()}
})()
