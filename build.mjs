import {createHash} from 'node:crypto'
import {documents} from './info.mjs'
// Permit only the exact embedded program, including the standalone offline edition.
function seal(html){
 const source=html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
 if(!source||!html.includes("script-src 'unsafe-inline'"))throw Error('Expected inline app and CSP')
 const hash=createHash('sha256').update(source.replace(/\r\n?/g,'\n')).digest('base64')
 return html.replace("script-src 'unsafe-inline'", "script-src 'sha256-"+hash+"'")
}
import fs from 'node:fs'
import vm from 'node:vm'
const read=file=>fs.readFileSync('src/'+file,'utf8')
const code=files=>files.map(f=>read(f+'.js')).join('\n;\n')
const engine=code(['zip','normalize','engine'])
const worker=engine+`
onmessage=async({data:{files,base,zone,overview=false,order='ms'}})=>{
 try{
 const d=await readFiles(files,base,(n,total)=>postMessage({n,total}))
 indexDates(d,zone)
 // The structured clone preserves shared event references inside this single message.
 const stats=overview&&d.events.length?totals(d.events,order):null
 postMessage({d,stats,order})
 }catch(err){postMessage({error:String(err.message)})}
}`
const shared=code(['landing','diagnostics','disc'])
const archive=code(['texture','ui','charts','explore','insights','tools','research','studio','pdf','workspace','experience','queue','editions','bridge','v3','room','story','layers','release','press','annual','desk','events'])
const core="const workerSource="+JSON.stringify(worker)+';\n'+engine+'\n;\n'+code(['demo'])+'\n;\n'
const offline="'use strict';\nconst hosted=false;\n"+core+shared+'\n;\n'+archive+'\n;\nrender()'
const landing="'use strict';\nconst hosted=true;\n"+shared+'\n;\n'+read('boot.js')
const workspace="'use strict';\n"+core+archive
for(const js of [worker,offline,landing,workspace])new vm.Script(js)
const weights=['400Regular','700Bold']
const font=hosted=>weights.map((s,i)=>'@font-face{font-family:Inter;font-weight:'+(i?'600 900':'100 500')+';font-display:swap;src:url('+(hosted?'brand/'+s+'.woff':'data:font/woff;base64,'+fs.readFileSync('assets/'+s+'.woff').toString('base64'))+') format("woff")}').join('')
const notices=fs.readFileSync('assets/OFL.txt','utf8').replaceAll('--','- -')
// Pre-render only the public landing page, with no account, archive or browser storage.
const shell=vm.runInNewContext("const hosted=true;"+shared+"\n;\n"+workspace+
 "\n;welcomeMarkup().replace('</footer>',creditMarkup()+'</footer>')",
 {window:{addEventListener(){}},document:{querySelector:()=>({}),addEventListener(){}},TextEncoder,Blob,setTimeout,clearTimeout})
const css=['style','v2','v3','desk'].map(f=>read(f+'.css')).join('\n')
const homeCSS=[...css.matchAll(/\/\* home:start \*\/([\s\S]*?)\/\* home:end \*\//g)].map(m=>m[1]).join('')
const template=read('app.html').replace('</head>',()=>'<!-- '+notices+' -->\n</head>')
const html=template.replace('<!--WELCOME-->',()=>shell)
 .replace("script-src 'unsafe-inline'","script-src 'self'").replace("style-src 'unsafe-inline'","style-src 'self' 'unsafe-inline'")
 .replace("font-src data:","font-src 'self'")
 .replace('<style>',()=>weights.map(w=>'<link rel="preload" as="font" type="font/woff" crossorigin href="brand/'+w+'.woff">').join('')+'<style>')
 .replace('/*CSS*/',()=>font(true)+homeCSS)
 .replace('<script>/*APP*/</script>','<script defer src="landing.js"></script>')
const standalone=template.replace(/<meta name="google-site-verification".*\n/,'<meta name="robots" content="noindex, nofollow, nosnippet">\n')
 .replace(/<link rel="(?:icon|apple-touch-icon|manifest)".*\n/g,'')
 .replace('</head>',()=>'<link rel="icon" href="data:image/png;base64,'+fs.readFileSync('assets/brand/wave-32.png').toString('base64')+'"></head>')
 .replace('<!--WELCOME-->','').replace('/*CSS*/',()=>font(false)+css).replace('/*APP*/',()=>offline)
fs.mkdirSync('dist',{recursive:true})
for(const f of ['robots.txt','sitemap.xml'])fs.copyFileSync('src/'+f,'dist/'+f)
fs.cpSync('assets/brand','dist/brand',{recursive:true})
for(const w of weights)fs.copyFileSync('assets/'+w+'.woff','dist/brand/'+w+'.woff')
fs.writeFileSync('dist/index.html',html)
fs.writeFileSync('dist/offline.html',seal(standalone))
for(const [path,doc] of documents())fs.writeFileSync('dist/'+path+'.html',doc)
fs.writeFileSync('dist/landing.js',landing)
fs.writeFileSync('dist/workspace.js',workspace)
fs.writeFileSync('dist/workspace.css',css)
const client=process.env.VITE_SPOTIFY_CLIENT_ID||'20f11580f0424b31959ad89372a9184d'
if(!/^[a-f0-9]{32}$/.test(client))throw Error('Expected the public Spotify Client ID')
new vm.Script(read('player.js'))
fs.writeFileSync('dist/player.html',seal(read('player.html').replace('/*APP*/',()=>read('player.js').replace('PUBLIC_CLIENT_ID',client))))
fs.writeFileSync('dist/callback.html',seal(read('callback.html')))
console.log('Audexify built',Buffer.byteLength(html),'bytes')

