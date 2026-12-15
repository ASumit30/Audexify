// Procedural illustration, shared by the interactive story and the export renderer.
const skies=[
 ['#795d74','#ffcd97','#fff1bd','#ac7064','#321e28'],
 ['#416e87','#c3e6da','#fff2c9','#679895','#122b35'],
 ['#b34e35','#ffb876','#ffe1a0','#bf593c','#351821'],
 ['#0d1737','#726b99','#f9e9ce','#444575','#101024'],
 ['#5b5468','#dd9f87','#ffeacc','#8f6871','#211e32'],
 ['#10122a','#3e5972','#fff1c9','#284358','#090f1f']
]
function room(c,scene,offset=0,accent='',tiny=false){
 const [sky,horizon,sun,ridge,ink]=skies[scene],rand=randomSeed(342)
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const disc=(x,y,r,col,h=r)=>{c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
 const path=(col,...pts)=>{c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill()}
 const grad=(a,b,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 c.save();c.beginPath();c.rect(0,0,1000,900);c.clip()
 rect(0,0,1000,665,grad(sky,horizon,590))
 const x=[610,384,715,524,370,685][scene]+offset*22,y=[367,205,404,224,320,194][scene]
 if(scene===3||scene===5)for(let i=0;i<135;i++)disc(rand()*1000,rand()*402,rand()*1.7,'#fffc')
 c.shadowColor=sun;c.shadowBlur=tiny?0:43
 disc(x,y,scene===3||scene===5?61:108,sun);c.shadowBlur=0
 for(let i=0;i<24;i++)disc(rand()*1000,245+rand()*235,rand()*285, '#fff2df28',rand()*6)
 for(let i=0;i<4;i++){
  c.beginPath();c.moveTo(0,680)
  for(let j=0;j<=1000;j+=4){
   const k=j+offset*(i+1)*15
   c.lineTo(j,414+50*i+50*Math.sin(k*.008+i*2)+26*Math.sin(k*.023+i)+7*Math.cos(k*.044)+rand()*6)
  }
  c.lineTo(1000,680);c.fillStyle=i<2?ridge:ink;c.globalAlpha=[.45,.83,.56,.92][i];c.fill()
 }
 c.globalAlpha=1
 c.save();c.translate(262+offset*41,564)
 rect(-2,-232,4,212,ink)
 for(let i=0;i<5;i++){
  const w=89-i*8,t=-37*i
  rect(-w*.42,t-36,w*.84,42,ink)
  path(ink,[-w,t-20],[-w*.7,t-17],[0,t-43],[w*.7,t-17],[w,t-20],[w*.79,t-9],[-w*.79,t-9])
  for(let j=-2;j<=2;j++)rect(j*10-3,t-6,5,7,horizon)
 }
 c.restore()
 for(let i=0;i<4;i++){
  const a=442+i*37+offset*33,b=286-12*i+Math.sin(i*3)*16
  path(ink,[a-12,b-6],[a,b],[a+12,b-7],[a,b+4])
 }
 // Cedar tracery, sliding screens, and the recessed window ledge.
 rect(0,636,1000,264,ink);rect(0,644,1000,256,grad(ink,sky,920))
 for(const side of [0,1]){
  c.save();if(side){c.translate(1000,0);c.scale(-1,1)}
  const edge=side?136+offset*34:86-offset*34
  rect(0,0,edge,644,ink);rect(0,34,edge-14,572,grad(ridge,horizon,720))
  for(let i=edge-18;i>=0;i-=40)rect(i,32,6,600,ink)
  for(let j=52;j<614;j+=68)rect(0,j,edge,7,ink)
  rect(edge-4,0,3,640,horizon)
  c.restore()
 }
 rect(0,0,1000,35,ink);rect(0,48,1000,11,ink);rect(0,615,1000,20,ink);rect(0,638,1000,4,horizon)
 for(let j=0;j<20;j++)rect(0,650+rand()*245,1000,rand()*4,'#0002')
 for(let j=0;j<9;j++)path('#120d1699',[j*123,642],[j*123+2,642],[j*170-190,900],[j*170-196,900])
 // A cut branch in a ceramic vase.
 c.save();c.translate(825-offset*26,655)
 disc(0,0,69,'#0005',10);disc(0,-47,42,ink,54);rect(-16,-117,32,47,ink)
 for(let i=0;i<4;i++){
  let a=0,b=-101
  for(let j=0;j<7;j++){
   const d=a+rand()*37-29,f=b-rand()*35-13
   path(ink,[a-2,b],[d-1,f],[d+1,f],[a+2,b])
   const l=rand()>.5?1:-1
   path(ink,[d,f],[d+l*24,f-24],[d+l*42,f-27],[d+l*23,f-11])
   if(scene===0||scene===4)disc(d,f,5+rand()*6,'#ffbea8')
   a=d;b=f
  }
 }
 c.restore()
 c.save();c.translate(500+offset*42,716)
 disc(0,63,330,'#0006',63)
 path('#171317',[-315,63],[315,63],[315,96],[-315,96])
 path('#a56b46',[-315,63],[315,63],[315,83],[-315,83])
 path('#30242a',[-315,63],[-235,-98],[235,-98],[315,63])
 c.scale(1,.35)
 disc(-36,-60,205,'#cfbb98');disc(-36,-65,201,'#090a10')
 for(let i=77;i<196;i+=5){c.strokeStyle='#fff2';c.lineWidth=1.5;c.beginPath();c.arc(-36,-65,i,0,7);c.stroke()}
 rotor(c,(g,a)=>recordFace(g,-36,-65,199,accent||horizon,a,'A'))
 rotor(c,(g)=>{
 const c=g
 const disc=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=col;c.fill()}
 const path=(col,...pts)=>{c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.fillStyle=col;c.fill()}
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 disc(191,-185,28,'#99938a');disc(191,-185,19,ink)
 path('#c6bdac',[185,-186],[196,-184],[168,8],[98,60],[91,50],[156,0])
 rect(73,43,37,26,'#f0e8dd');disc(-260,98,10,'#ff7956')
 })
 c.restore()
 if(!tiny)for(let i=0;i<8500;i++)rect(rand()*1000,rand()*900,1.8,1.8,rand()>.5?'#fff1':'#1111')
 c.restore()
}
function drawRoom(canvas,i,x=0){
 const c=canvas.getContext('2d')
 c.setTransform(canvas.width/1000,0,0,canvas.height/900,0,0)
 room(c,i,x,'',true)
}
