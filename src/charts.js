function hash(s){let h=5381;for(const c of s)h=(h*33)^c.charCodeAt(0);return h>>>0}
const covers=new Map()
function image(name){
 if(covers.has(name))return covers.get(name)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=150
 const c=canvas.getContext('2d'),r=randomSeed(hash(name))
 const schemes=[['#171735','#887ac9','#ffb1da'],['#12070e','#b72027','#ffa261'],['#111523','#145992','#a8e9ee'],['#130f1c','#bd703d','#ffebae'],['#162622','#54887f','#e6edff'],['#050409','#464655','#eeedfa'],['#140c30','#9051fe','#ff87a1']]
 let [l,m,h]=schemes[hash(name)%schemes.length],g=c.createLinearGradient(0,0,45,155)
 g.addColorStop(0,l);g.addColorStop(.6,m);g.addColorStop(1,h);c.fillStyle=g;c.fillRect(0,0,150,150)
 c.fillStyle=h;c.beginPath();c.arc(30+r()*95,30+r()*62,9+r()*45,0,7);c.fill()
 if(r()>.4){
  for(let j=0;j<4;j++){
   c.fillStyle=l;c.globalAlpha=.45+j*.16;c.beginPath();c.moveTo(0,160)
   let phase=r()*10
   for(let i=0;i<=155;i+=2)c.lineTo(i,82+14*j+15*Math.sin(i*.036+phase)+4*Math.sin(i*.12+phase)+r()*4)
   c.lineTo(155,160);c.fill()
  }
 }else{
  c.translate(75,75);c.rotate(r()*3);c.strokeStyle=l;c.lineWidth=2.7
  for(let i=0;i<33;i++){c.beginPath();c.ellipse(5,i*3,110,25,.3,0,7);c.stroke()}
 }
 c.resetTransform();for(let i=0;i<4600;i++){c.globalAlpha=r()*.32;c.fillStyle=r()>.5?h:l;c.fillRect(r()*150,r()*150,1.5,1.5)}
 const url=canvas.toDataURL('image/jpeg',.85)
 if(covers.size>=170)covers.delete(covers.keys().next().value)
 covers.set(name,url);return url
}
function cover(v,cls=''){return `<img alt="" class="cover ${cls} ${v.k==='artist'?'circle':''}" src="${image(v.album&&v.k!=='artist'?v.album:v.name)}">`}
function wave(canvas){
 let w=canvas.clientWidth,h=canvas.clientHeight;if(!w)return
 let scale=Math.min(devicePixelRatio*1.35,2.5);canvas.width=w*scale;canvas.height=h*scale
 const c=canvas.getContext('2d'),rand=randomSeed(78)
 c.scale(scale,scale);c.globalCompositeOperation='lighter'
 const hue={Violet:252,Mint:171,Apricot:28,Azure:214,Rose:327}[config.accent]
 for(let layer=0;layer<3;layer++){
  for(let i=0;i<115;i++){
   let t=i/114,phase=t*1.25+layer*1.8
   let g=c.createLinearGradient(w*.26,0,w,0)
   const color=(hd,a)=>`hsla(${hue+hd},96%,${60+t*12}%,${a})`
   g.addColorStop(0,color(0,0));g.addColorStop(.27,color(4,.13));g.addColorStop(.55,color(-15,.36));g.addColorStop(.79,color(23,.47));g.addColorStop(.97,color(19,.26))
   c.strokeStyle=g;c.lineWidth=.58;c.beginPath()
   for(let j=0;j<=560;j++){
    let x=.22+j/710,z=(x-.22)/.78
    let y=.58+.06*Math.cos(13*x)-.14*z+Math.min(1,z*1.65)*(.21*Math.sin(13*x+phase*.79+1.4)+.14*Math.cos(21*x-phase*.65)+.125*(t-.5)*Math.cos(18*x+layer)+.05*Math.sin(30*x+t))
    c.lineTo(x*w,y*h)
   }
   c.globalAlpha=layer===0?.95:layer===1?.39:.21;c.stroke()
  }
 }
 for(let i=0;i<1750;i++){
  let x=.23+rand()*.78,y=rand(),size=rand()**4*1.15
  c.globalAlpha=rand()*.6*x;c.fillStyle='#d2baff';c.beginPath();c.arc(x*w,y*h,size,0,7);c.fill()
 }
}
function series(a,mode){
 const buckets=group(a,e=>period(e,mode))
 if(!a.length)return []
 let x=period(a[0],mode),end=period(a.at(-1),mode),out=[]
 while(x<=end&&out.length<112000){
  out.push([x,sum(buckets.get(x)||[])])
  if(mode==='month')x=iso(Date.UTC(+x.slice(0,4),+x.slice(5),1)).slice(0,7)
  else if(mode==='year')x=String(+x+1)
  else x=shift(x,mode==='week'?7:1)
 }
 return out
}
function chart(a,mode='auto',height=260){
 if(!a.length)return empty()
 if(mode==='auto'){let days=(a.at(-1).t-a[0].t)/DAY;mode=days<46?'day':days<125?'week':days>2200?'year':'month'}
 const pts=series(a,mode)
 const every=Math.max(1,Math.ceil(pts.length/420))
 const shown=pts.filter((p,i)=>!(i%every)||i===pts.length-1)
 return `<div class="chart" data-height="${height}" data-points="${esc(JSON.stringify(shown))}"></div>${every>1?'<small>Sampled every '+every+' periods for display</small>':''}`
}
function drawChart(el){
 const pts=JSON.parse(el.dataset.points),w=el.clientWidth||400,h=+el.dataset.height
 const max=Math.max(1,...pts.map(p=>p[1])),unit=max>=3600000?3600000:max>=60000?60000:1000
 const suffix=unit===3600000?'h':unit===60000?'m':'s',top=Math.ceil(max/unit/4)*4
 const x=i=>46+(w-69)*(pts.length===1?.5:i/(pts.length-1)),y=v=>h-30-(h-48)*v/(unit*top)
 let path='',labels='',lines=''
 for(let i=0;i<5;i++){let v=top*i/4,py=y(v*unit);lines+=`<text x="0" y="${py+4}">${v}${suffix}</text><path d="M42 ${py}H${w-10}" stroke="var(--line)" stroke-dasharray="4 5"/>`}
 let gap=Math.ceil(pts.length/Math.max(2,Math.floor(w/78)))
 pts.forEach(([k,v],i)=>{
  let px=x(i),py=y(v),c=(x(i-1)+px)/2
  path+=i?`C${c} ${y(pts[i-1][1])} ${c} ${py} ${px} ${py}`:`M${px} ${py}`
  const label=k.length===4?k:k.length===7?new Date(k+'-01T00:00Z').toLocaleDateString('en-GB',{month:'short',year:'2-digit',timeZone:'UTC'}):k.slice(5)
  if(i%gap===0)labels+=`<text x="${px}" y="${h-3}" text-anchor="middle">${label}</text>`
 })
 const id='grad'+Math.random().toString(36).slice(2)
 el.innerHTML=`<svg role="img" aria-label="Listening time by period" height="${h}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--ac)" stop-opacity=".42"/><stop offset="1" stop-color="var(--ac)" stop-opacity=".015"/></linearGradient></defs>${lines}${labels}<path fill="url(#${id})" d="${path}L${x(pts.length-1)} ${h-30}H${x(0)}Z"/><path class="trend" pathLength="1" d="${path}" fill="none" stroke="var(--ac)" stroke-width="2.6"/><circle r="5" fill="var(--ac)" stroke="var(--card)" stroke-width="2" cx="${x(pts.length-1)}" cy="${y(pts.at(-1)[1])}"/></svg><div class="tip" hidden></div>`
 const tip=el.lastChild,dot=el.querySelector('circle')
 let i=pts.length-1
 function show(n){
  i=Math.max(0,Math.min(pts.length-1,n))
  tip.hidden=false;tip.textContent=pts[i][0]+' · '+dur(pts[i][1])
  tip.style.left=Math.max(0,Math.min(x(i)-40,w-tip.offsetWidth))+'px'
  dot.setAttribute('cx',x(i));dot.setAttribute('cy',y(pts[i][1]))
 }
 el.tabIndex=0;el.onpointermove=e=>show(Math.round((e.clientX-el.getBoundingClientRect().left-46)/(w-69)*(pts.length-1)))
 el.onpointerleave=el.onblur=()=>{show(pts.length-1);tip.hidden=true}
 el.onfocus=()=>show(i);el.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')show(i+(e.key==='ArrowLeft'?-1:1))}
}
const bar=(label,n,max,right)=>`<div class="bar"><div class="between"><span class="cut">${esc(label)}</span><small style="white-space:nowrap">${esc(right)}</small></div><div class="track"><i style="width:${max?100*n/max:0}%"></i></div></div>`
function bars(a,k,limit=8){
 const pairs=[...group(a,e=>e[k]||'Unknown')].map(([k,v])=>[k,sum(v)]).sort((a,b)=>b[1]-a[1])
 return pairs.slice(0,limit).map(([n,v])=>bar(n,v,pairs[0][1],dur(v))).join('')||empty()
}
function visualise(){
 if($('#wave'))wave($('#wave'))
 all('.chart').forEach(drawChart)
 if($('#art'))drawPosters()
 if($('#network'))drawNetwork()
}
let resize;window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(visualise,120)})
