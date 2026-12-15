// Preload with the Lighthouse CLI to serve one build on loopback during the audit.
// The Vercel edge, TLS, DNS, HTTP/2 and CDN caching are outside this lab.
const http=require('node:http')
const fs=require('node:fs')
const {gzipSync}=require('node:zlib')
const {headers}=require('../vercel.json')
const root=process.env.LAB_DIST||'dist'
const types={html:'text/html',js:'text/javascript',css:'text/css',woff:'font/woff',png:'image/png',svg:'image/svg+xml',jpg:'image/jpeg',webp:'image/webp',webmanifest:'application/manifest+json',txt:'text/plain',xml:'application/xml'}
http.createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 let file=path==='/'?'/index.html':/^\/(player|callback|offline|privacy|terms|404|500)$/.test(path)?path+'.html':path
 if(!/^\/[\w.\/-]+$/.test(file)||file.includes('..')||!fs.statSync(root+file,{throwIfNoEntry:false})?.isFile()){
  res.statusCode=404
  file='/404.html'
 }
 const ext=file.split('.').pop()
 res.setHeader('Content-Type',types[ext]||'application/octet-stream')
 for(const row of headers)if(row.source==='/(.*)'||row.source===path){
  for(const {key,value} of row.headers)res.setHeader(key,value)
 }
 let buf=fs.readFileSync(root+file)
 if(['html','js','css'].includes(ext)&&req.headers['accept-encoding']?.includes('gzip')){
  buf=gzipSync(buf)
  res.setHeader('Content-Encoding','gzip')
 }
 res.setHeader('Content-Length',buf.length)
 res.end(buf)
}).listen(8183,'127.0.0.1').unref()
