// Tab-only counters. Never retain messages, URLs, stack traces, user input or files.
const diagnostics=(()=>{
 const counts={script:0,promise:0,load:0,action:0,worker:0}
 let opening=null,paint=null
 try{
  if(typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('largest-contentful-paint')){
   new PerformanceObserver(list=>{paint=Math.round(list.getEntries().at(-1).startTime)})
    .observe({type:'largest-contentful-paint',buffered:true})
  }
 }catch{/* Timing support is optional. */}
 function record(kind){if(Object.hasOwn(counts,kind))counts[kind]++}
 function report(kind){
  record(kind)
  const status=$('#toast')
  if(!status)return
  status.textContent='Something went wrong. Save any open work before reloading.'
  status.className='show'
 }
 window.addEventListener('error',()=>report('script'))
 window.addEventListener('unhandledrejection',()=>report('promise'))
 return {
  record,
  opened(ms){opening=Math.round(ms)},
  reset(){for(const key of Object.keys(counts))counts[key]=0;opening=paint=null},
  read(){return {paint,opening,...counts}}
 }
})()
