// Draw the same moving parts into stills, preview frames and recordings.
// Recording saves the stationary artwork once per scene.
let movingParts=null
function rotor(g,paint){
 if(!movingParts)return paint(g,0)
 const m=g.getTransform()
 movingParts.push((ctx,angle,offset=0)=>{
  ctx.save();ctx.setTransform(m.a,m.b,m.c,m.d,m.e+offset,m.f);paint(ctx,angle);ctx.restore()
 })
}
function waveMark(c,x,y,size,color){
 c.save();c.translate(x,y);c.scale(size/38,size/38);c.lineCap='round';c.lineWidth=4.8;c.strokeStyle=color;c.beginPath()
 for(const [a,b,d,e] of [[3,23,7,14],[9,30,20,5],[16,32,26,9],[24,29,31,14],[32,24,35,18]]){
  c.moveTo(a,b);c.lineTo(d,e)
 }
 c.stroke();c.restore()
}
function stamp(c,x,y,size,ink){
 waveMark(c,x,y-size*.88,size*1.16,ink)
 c.save();c.fillStyle=ink;c.font='700 '+size+'px Inter, sans-serif';c.textAlign='left'
 c.fillText('Audexify',x+size*1.43,y);c.restore()
}
function recordFace(g,x,y,r,tone,angle,label='SIDE A'){
 g.save();g.translate(x,y);g.scale(r/400,r/400)
 const circle=(r,color)=>{g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=color;g.fill()}
 circle(400,'#19181b');circle(396,'#050506')
 const gloss=g.createLinearGradient(-360,-100,360,100)
 for(const [offset,color] of [[0,'#09090a'],[.29,'#313035'],[.42,'#101011'],[.69,'#0a0a0b'],[.82,'#28272d'],[1,'#070708']])gloss.addColorStop(offset,color)
 circle(387,gloss)
 for(let i=149;i<387;i+=4){
  g.strokeStyle=i%36===5?'#0009':'#ffffff20';g.lineWidth=1.1;g.beginPath();g.arc(0,0,i,0,7);g.stroke()
 }
 g.rotate(angle-.3)
 for(const a of [.1,3.26]){
  g.beginPath();g.arc(0,0,340,a,a+.58);g.strokeStyle='#ffffff0d';g.lineWidth=84;g.stroke()
  g.beginPath();g.arc(0,0,378,a,a+.28);g.strokeStyle='#ffffff4d';g.lineWidth=2;g.stroke()
 }
 circle(137,'#070707');circle(128,tone)
 const ink=hexRGB(tone).reduce((a,x)=>a+x,0)<360?'#fff':'#111'
 waveMark(g,-34,-98,68,ink)
 g.fillStyle=ink;g.font='bold 19px monospace';g.textAlign='center';g.fillText(label,0,68,170)
 g.fillRect(-73,79,146,2);circle(14,'#eee');circle(10,'#080808')
 g.restore()
}
function lacquer(c,x,y,r,tone,label){
 rotor(c,(g,a)=>recordFace(g,x,y,r,tone,a,label))
}
function ribbons(c,x,y,r,tone,phase=0){
 c.save();c.translate(x,y);c.lineWidth=Math.max(1,r*.009)
 for(let j=0;j<56;j++){
  const k=j/55
  c.strokeStyle=k<.52?tone:'#f8f7ef';c.globalAlpha=.4+.54*Math.sin(Math.PI*k)
  c.beginPath();c.ellipse(0,0,r*(.63+k*.37),r*(.23+k*.56),k*1.95+phase,0,7);c.stroke()
 }
 c.restore()
}
function printTitle(c,text,x,y,w,size,color,face=artFont,weight=700){
 c.fillStyle=color;c.font=weight+' '+size+'px '+face
 const measured=c.measureText(text).width
 if(measured>w)c.font=weight+' '+Math.max(size*.57,size*w/measured)+'px '+face
 c.fillText(text,x,y,w)
}
function sleevePoster(canvas,type,s,tiny){
 const [a,b]=(tiny?'1:1':ratio).split(':').map(Number),H=1000*b/a,wide=H<850
 canvas.width=tiny?300:a>b?1920:1080;canvas.height=canvas.width*b/a
 const c=canvas.getContext('2d'),v=s.track[0],paper=type==='press',pulse=type==='signal'
 const tone=design==='Auto'?(paper?'#c6b4fe':pulse?'#faac79':'#a3efdb'):editionColours(s)[0]
 const ink=paper?'#111115':'#faf9f5',bg=paper?'#f3f0e8':'#0b0b0d'
 c.scale(canvas.width/1000,canvas.width/1000)
 c.fillStyle=bg;c.fillRect(0,0,1000,H)
 const unit=Math.min(1,H/1000),title=(str,x,y,w,size,col=ink,font=artFont,wt=700)=>printTitle(c,str,x,H*y,w,size*unit,col,font,wt)
 stamp(c,58,H*.084,36*unit,ink)
 c.textAlign='right';title(hideDates?'ARCHIVE':periodName||'All time',942,.084,530,26,ink,'monospace',400);c.textAlign='left'
 c.fillStyle=ink;c.fillRect(58,.111*H,884,2);c.fillRect(58,.905*H,884,2)
 const cx=wide?717:500,cy=H*(wide?.5:.43),r=wide?195:Math.min(H*.247,408)
 if(pulse){
  const h=Array(24).fill(0);for(const e of s.a)h[e.hour]+=e.ms
  const max=Math.max(...h,1)
  for(let j=0;j<24;j++){
   const len=r*(.07+.88*(hideStats?.48+.4*Math.sin(j*.7):h[j]/max))
   c.fillStyle=j%6===0?ink:tone;c.beginPath()
   c.roundRect(cx-r+j*r/12,cy-len,r*.059,len*2,8);c.fill()
  }
 }else{
  if(!paper)ribbons(c,cx,cy,r*1.17,tone,-.8)
  lacquer(c,cx,cy,paper?r:r*.68,tone,paper?'SIDE   A':'SIDE   B')
 }
 const tag=!tiny&&subtitle|| (pulse?'Listening by hour':paper?'Side A  /  In rotation':'Afterglow')
 title(tag,58,wide?.31:.16,wide?420:878,32,paper?ink:tone,'monospace',400)
 title(pulse?(hideStats?'Daily rhythm':fmt(s.ms/60000)+' min'):!v||hideTitles?'On repeat':v.name,53,wide?.52:.79,wide?425:888,104)
 title(pulse?'By playback end time':v&&!hideArtists?v.artist:'My listening archive',58,wide?.635:.858,wide?410:866,46,ink,artFont,400)
 title(data.demo?'SYNTHETIC DEMO':'AUDEXIFY  /  PERSONAL EDITION',58,.95,560,22,ink,'monospace',400)
 c.textAlign='right';title(!v||hideStats||pulse?'A — 01':fmt(v.plays)+' PLAYS ≥30s',942,.95,330,23,ink,'monospace',400)
}
