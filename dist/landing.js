'use strict';
const hosted=true;
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
let config={zone:'local',light:false,adaptive:true,nerd:false,intensity:'Calm',accent:'Mono',motion:true,compact:false,mask:true}
const noMotion=()=>!config.motion||config.intensity==='Reduced'||matchMedia('(prefers-reduced-motion: reduce)').matches
const soundLabel=()=>`<span class="equalizer">${[7,13,19,10,16,8].map((n,i)=>`<i style="height:${n}px;animation-delay:-${i/3}s"></i>`).join('')}</span> Sound ${ambient?'on':'off'}`
const scrollToSection=id=>{
 const section=$(id)
 section.tabIndex=-1
 section.focus({preventScroll:true})
 section.scrollIntoView({behavior:noMotion()?'instant':'smooth'})
}
const landingActions={
 toTop:()=>scrollToSection('#welcome'),scrollGuide:()=>scrollToSection('#guide'),features:()=>scrollToSection('#features'),
 sound:soundscape,spin:()=>{if(!noMotion())spinDisc()},
}
function spinDisc(){
 const el=$('#disc')
 el.getAnimations().filter(a=>a.id==='spin').forEach(a=>a.cancel())
 el.animate([{rotate:'0deg'},{rotate:'360deg'}],{id:'spin',duration:1400,easing:'cubic-bezier(.22,.7,.1,1)'})
}
function mountLanding(){
 setupDisc()
 $('#landingMotion').onchange=e=>{
  config.intensity=e.target.value
  config.motion=config.intensity!=='Reduced'
  document.body.classList.toggle('still',!config.motion)
  document.body.classList.toggle('immersive',config.intensity==='Immersive')
  disposeDisc?.()
  setupDisc()
 }
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{for(const e of entries)e.target.classList.toggle('current',e.isIntersecting)},{rootMargin:'-12% 0px -18%'})
  all('.walk li,.tour article').forEach(el=>observer.observe(el))
  const mobileImport=$('.mobileImport'), heroActions=$('.landActions')
  if(mobileImport&&heroActions){
   const ctaObserver=new IntersectionObserver(entries=>{mobileImport.hidden=entries[0].isIntersecting})
   ctaObserver.observe(heroActions)
   $('#welcome')._ctaObserver?.disconnect();$('#welcome')._ctaObserver=ctaObserver
  }

 $('#welcome')._observer?.disconnect();$('#welcome')._observer=observer
 }
}

;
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

;
// The shader simulates a moving light along the grooves as the surface tilts.
function foilRenderer(canvas,texture){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,preserveDrawingBuffer:true,failIfMajorPerformanceCaveat:true})
 if(!gl)return null
 const pr=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,'attribute vec2 pos; varying vec2 uv; void main(){gl_Position=vec4(pos,0.,1.);uv=vec2(.5+.5*pos.x,.5-.5*pos.y);}'],[gl.FRAGMENT_SHADER,`precision mediump float;
 varying vec2 uv; uniform sampler2D disk; uniform vec2 angle;
 void main(){
 vec4 base=texture2D(disk,uv);
 vec2 p=uv-.5;
 float a=atan(p.y,p.x)+angle.x;
 float band=pow(max(0.,cos(2.*a+angle.y)),26.);
 float light=band*min(1.,length(angle)*2.);
 gl_FragColor=vec4(base.rgb+base.a*light*vec3(.16,.19,.23),base.a);
 }`]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(pr,shader)
 }
 gl.linkProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null
 gl.useProgram(pr)
 const loc=gl.getAttribLocation(pr,'pos'),light=gl.getUniformLocation(pr,'angle')
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,1,1,1,-1,-1,1,-1]),gl.STATIC_DRAW)
 gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture)
 return (x,y)=>{gl.uniform2f(light,x,y);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
}
let disposeDisc,ambient
function setupDisc(){
 const el=$('#disc'),stage=$('.discStage'),img=el.querySelector('img')
 let x=0,y=0,frame=0,texture,canvas,paint,disposed=false,lastScroll=-1
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 function update(){
  frame=0
  if(disposed||document.hidden)return
  const still=noMotion(),p=still?0:Math.max(0,Math.min(1,scrollY/innerHeight))
  if(still)x=y=0
  if(lastScroll!==p){
   stage.style.setProperty('--spin',(p*(config.intensity==='Immersive'?135:48))+'deg')
   stage.style.setProperty('--lift',p*90+'px')
   lastScroll=p
  }
  stage.style.setProperty('--tilt',y*16+'deg')
  stage.style.setProperty('--turn',x*22+'deg')
  // Allocate a context only for an actual lighting change. Keep the base art on context loss.
  if(!texture||p===1||still||innerWidth<=720||!(x+p||y)){
   el.classList.remove('lit')
   return
  }
  if(!canvas){
   canvas=document.createElement('canvas')
   canvas.width=canvas.height=1080
   canvas.onwebglcontextlost=()=>{paint=null;el.classList.remove('lit')}
   el.append(canvas)
   try{paint=foilRenderer(canvas,texture)}catch{paint=null}
  }
  if(paint){paint(x+p,y);el.classList.add('lit')}
 }
 const schedule=()=>{if(!disposed&&!frame&&!document.hidden)frame=requestAnimationFrame(update)}
 if(img){
  const ready=()=>{if(img.naturalWidth){texture=img;schedule()}}
  img.onload=ready
  if(img.complete)ready()
 }else{
  document.fonts.ready.then(()=>{
   if(disposed)return
   texture=discTexture()
   el.prepend(texture)
   schedule()
  })
 }
 stage.onpointermove=e=>{
  if(noMotion()||e.pointerType!=='mouse')return
  const b=stage.getBoundingClientRect()
  x=(e.clientX-b.left)/b.width-.5;y=.5-(e.clientY-b.top)/b.height;schedule()
 }
 stage.onpointerleave=()=>{if(x||y){x=y=0;schedule()}}
 function scroll(){if(!noMotion()&&(lastScroll<1||scrollY<innerHeight))schedule()}
 function visibility(){
  if(!document.hidden)schedule()
  for(const a of el.getAnimations())if(a.id==='spin'&&noMotion())a.cancel()
 }
 const events=[[window,'scroll',scroll],[window,'resize',schedule],[document,'visibilitychange',visibility],[motion,'change',visibility]]
 for(const [target,event,handler] of events)target.addEventListener(event,handler,{passive:true})
 update()
 disposeDisc=()=>{
  disposed=true;cancelAnimationFrame(frame)
  for(const [target,event,handler] of events)target.removeEventListener(event,handler)
  stage.onpointermove=stage.onpointerleave=null
  if(img)img.onload=null
  el.classList.remove('lit')
  el.getAnimations().filter(a=>a.id==='spin').forEach(a=>a.cancel())
  if(canvas){
   canvas.onwebglcontextlost=null
   if(paint)canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext()
   canvas.remove()
  }
  disposeDisc=null
 }
}
function stopSound(){
 ambient?.close();ambient=null;document.body.classList.remove('sounding')
}
async function soundscape(){
 if(ambient)stopSound()
 else{
  const audio=new AudioContext()
  ambient=audio;await audio.resume()
  if(ambient!==audio)return
  const master=audio.createGain()
  master.gain.setValueAtTime(0,audio.currentTime);master.gain.linearRampToValueAtTime(.075,audio.currentTime+1)
  master.connect(audio.destination)
  for(const [i,hz] of [110,164.81,220,329.63,415.3,493.88].entries()){
   const osc=audio.createOscillator(),level=audio.createGain(),lfo=audio.createOscillator(),depth=audio.createGain()
   osc.frequency.value=hz;lfo.frequency.value=.08+i*.047;depth.gain.value=level.gain.value=.5/(i+1)
   lfo.connect(depth).connect(level.gain);osc.connect(level).connect(master);lfo.start();osc.start()
  }
  document.body.classList.add('sounding')
 }
 if($('#sound'))$('#sound').innerHTML=soundLabel()
}

;
// The public HTML is already complete. Install the full workspace once, on demand.
{
 const welcomeRoot=$('#welcome')
 let loading=false,stylesReady
 function resource(tag,attrs){
  return new Promise((resolve,reject)=>{
   const node=Object.assign(document.createElement(tag),attrs)
   node.onload=resolve
   node.onerror=()=>{node.remove();reject(Error('Could not load '+tag))}
   document.head.append(node)
  })
 }
 async function activate(e){
  const button=e.target.closest('[data-act]')
  if(!button)return
  e.stopPropagation()
  const action=button.dataset.act
  if(Object.hasOwn(landingActions,action)){
   await landingActions[action]()
   return
  }
  if(loading)return
  loading=true
  const start=performance.now()
  welcomeRoot.setAttribute('aria-busy','true')
  const status=$('#toast')
  let preload
  const delay=setTimeout(()=>{status.textContent='Opening Audexify…';status.className='show'},220)
  try{
   stylesReady??=resource('link',{rel:'stylesheet',href:'workspace.css'}).catch(err=>{stylesReady=null;throw err})
   // Start downloading both files together. Execute only after the styles are ready.
   preload=document.createElement('link')
   Object.assign(preload,{rel:'preload',as:'script',href:'workspace.js'})
   document.head.append(preload)
   await stylesReady
   await resource('script',{src:'workspace.js'})
   welcomeRoot.removeEventListener('click',activate)
   status.textContent='';status.className=''
   diagnostics.opened(performance.now()-start)
   button.click()
  }catch{
   diagnostics.record('load')
   status.textContent='Could not load Audexify. Check your connection and try again.'
   status.className='show'
  }finally{
   preload?.remove()
   clearTimeout(delay)
   welcomeRoot.removeAttribute('aria-busy')
   loading=false
  }
 }
 welcomeRoot.addEventListener('click',activate)
 mountLanding()
}
