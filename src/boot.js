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
