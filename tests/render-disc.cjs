// Optional release asset regeneration. Run after building dist/offline.html.
// Uses the exact standalone renderer and embedded fonts, with no external images.
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
  const page=await browser.newPage()
  await page.goto(pathToFileURL(process.argv[2]||'dist/offline.html').href)
  const images=await page.evaluate(async()=>{
   await document.fonts.ready
   const original=discTexture()
   const mobile=document.createElement('canvas')
   mobile.width=mobile.height=640
   const c=mobile.getContext('2d')
   c.imageSmoothingQuality='high'
   c.drawImage(original,0,0,640,640)
   return {'disc.webp':original.toDataURL('image/webp',.86),'disc-small.webp':mobile.toDataURL('image/webp',.84),
    ...Object.fromEntries(['Nights','Space Song','After Hours'].map((name,i)=>['cover'+i+'.jpg',image(name)]))}
  })
  for(const [file,url] of Object.entries(images)){
   if(!url.startsWith('data:image/'+(file.endsWith('jpg')?'jpeg':'webp')+';'))throw Error(file)
   fs.writeFileSync('assets/brand/'+file,Buffer.from(url.split(',')[1],'base64'))
  }
 }finally{await browser.close()}
})()
