import fs from 'node:fs'
import vm from 'node:vm'
const read=file=>fs.readFileSync('src/'+file,'utf8')
const code=files=>files.map(f=>read(f+'.js')).join('\n;\n')
const engine=code(['zip','normalize','engine'])
const worker=engine+`
onmessage=async({data:{files,base,zone}})=>{
 try{
 const d=await readFiles(files,base,(n,total)=>postMessage({n,total}))
 postMessage({d:indexDates(d,zone)})
 }catch(err){postMessage({error:String(err.message)})}
}`
const app="'use strict';\nconst workerSource="+JSON.stringify(worker)+';\n'+engine+'\n;\n'+code(['demo','ui','charts','explore','insights','tools','research','studio','pdf','workspace','disc','experience','queue','editions','bridge','v3','room','story','layers','release','press','annual','desk','events'])
new vm.Script(worker); new vm.Script(app)
const font=['400Regular','700Bold'].map((s,i)=>'@font-face{font-family:Inter;font-weight:'+(i?'600 900':'100 500')+';font-display:swap;src:url(data:font/woff;base64,'+fs.readFileSync('assets/'+s+'.woff').toString('base64')+') format("woff")}').join('')
const notices=fs.readFileSync('assets/OFL.txt','utf8').replaceAll('--','- -')
// Pre-render only the public landing page, with no account, archive or browser storage.
const shell=vm.runInNewContext(app.slice(0,app.lastIndexOf('render()'))+
 "\n;image=()=> 'brand/wave-32.png'; welcomeMarkup().replace('</footer>',creditMarkup()+'</footer>')",
 {window:{addEventListener(){}},document:{querySelector:()=>({}),addEventListener(){}},TextEncoder,Blob,setTimeout,clearTimeout})
const html=read('app.html').replace('<!--WELCOME-->',()=>shell).replace('</head>',()=>'<!-- '+notices+' -->\n</head>').replace('/*CSS*/',()=>font+read('style.css')+read('v2.css')+read('v3.css')+read('desk.css')).replace('/*APP*/',()=>app)
fs.mkdirSync('dist',{recursive:true})
for(const f of ['robots.txt','sitemap.xml'])fs.copyFileSync('src/'+f,'dist/'+f)
fs.cpSync('assets/brand','dist/brand',{recursive:true})
fs.writeFileSync('dist/index.html',html)
const client=process.env.VITE_SPOTIFY_CLIENT_ID||'20f11580f0424b31959ad89372a9184d'
if(!/^[a-f0-9]{32}$/.test(client))throw Error('Expected the public Spotify Client ID')
new vm.Script(read('player.js'))
fs.writeFileSync('dist/player.html',read('player.html').replace('/*APP*/',()=>read('player.js').replace('PUBLIC_CLIENT_ID',client)))
fs.writeFileSync('dist/callback.html',read('callback.html'))
console.log('Audexify built',Buffer.byteLength(html),'bytes')

