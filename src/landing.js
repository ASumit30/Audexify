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
