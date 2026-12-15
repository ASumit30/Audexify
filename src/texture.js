// Render an optical disc on-device. A cached texture doubles as a low-power fallback and print artwork.
let foil,foilKey
function discTexture(label='Audexify'){
 if(foil&&foilKey===label)return foil
 const canvas=document.createElement('canvas'),N=1080
 canvas.width=canvas.height=N
 const c=canvas.getContext('2d'),rand=randomSeed(968),pix=c.createImageData(N,N)
 const band=(v,w)=>Math.exp(-v*v/(w*w))
 const bands=[[71,1,110],[78,2,-78],[83,1,90],[124,1,62],[130,2,-55],[135,2,118],[142,2,-65],[147,2,112],[157,2,-70],[165,1,88],[170,2,-90],[521,1,65],[525,1,-90],[530,2,75],[535,1,110]]
 const grooves=Array.from({length:N*2},()=>rand()*11)
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k+=4){
  const dx=x-540,dy=y-540,r=Math.sqrt(dx*dx+dy*dy),t=Math.atan2(dy,dx)
  if(r>537||r<69)continue
  const a=Math.sin(t+.48),b=Math.sin(t-1.02),f=Math.sin(t+1.13)
  const ring=grooves[Math.floor(r*3)]+5*Math.sin(2.8*r)+2*Math.cos(.3*r)
  const streak=band(a,.26)+.82*band(b,.22)+.45*band(f,.11)
  const hue=9*a+1.7*r/540+2.25*Math.cos(t)
  let l=144+53*Math.sin(2*t-.68)+25*Math.cos(4*t-1.5)+20*Math.cos(t-1.4)+14*Math.sin(t*8)+65*streak
  l+=ring+(rand()-.5)*15+32*band(Math.sin(t-.18),.1)+60*band(Math.sin(t-1.87),.2)
  if(r<171||r>519){
   l=142+66*Math.cos(3*t)+43*Math.sin(7*t)+ring
   if(r<142)l=42+24*Math.sin(3*t)+28*Math.cos(t)+ring*.45
   if(r<79||r>533)l=165+110*Math.sin(t*2)+ring
   for(const [p,w,z] of bands)if(Math.abs(r-p)<6)l+=z*band(r-p,w)
  }
  const shine=(r>170&&r<520)?streak:0
  for(let channel=0;channel<3;channel++){
   const shift=channel*2.095
   pix.data[k+channel]=l+(channel-1)*6+shine*(76*Math.cos(hue-shift)+36*Math.sin(b*14+shift+.001*r)+12)
  }
  pix.data[k+3]=255
 }
 c.putImageData(pix,0,0)
 c.translate(540,540)
 c.strokeStyle='#100e0e66'
 for(const rad of [172,175,511,518,535]){
  c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.stroke()
 }
 c.fillStyle='#0c0c0e';c.textAlign='center'
 c.font='bold 64px Inter, sans-serif';c.letterSpacing='-4px';c.fillText(label,0,-333,490)
 c.font='bold 14px monospace';c.letterSpacing='3px';c.fillText('PERSONAL AUDIO ARCHIVE',0,-296)
 c.letterSpacing='0px';c.font='bold 28px Inter, sans-serif';c.fillText('A—01',-370,7)
 c.font='bold 17px monospace';c.fillText('DIGITAL',375,-4);c.fillText(' AUDIO ',375,15)
 for(let i=-3;i<=3;i++){
  const h=[18,40,73,96,73,40,18][i+3]
  c.save();c.translate(i*16,290);c.transform(1,0,-.45,1,0,0);c.beginPath();c.roundRect(-5,-h/2,10,h,6);c.fill();c.restore()
 }
 c.font='bold 13px monospace';c.letterSpacing='2px'
 c.fillText('STEREO   /   VOL. 01',0,379)
 const micro='A U D E X I F Y     ✦     YOUR MUSIC, DECODED     •     PERSONAL LISTENING ARCHIVE     •     44.1 kHz     •     '
 c.font='14px monospace'
 for(let i=0;i<micro.length*3;i++){
  c.save();c.rotate(i*Math.PI*2/(micro.length*3));c.fillText(micro[i%micro.length],0,-477);c.restore()
 }
 for(let i=0;i<172;i++){
  c.save();c.rotate(i*.013-1.11);c.fillStyle=i%3?'#eee8':'#3339';c.fillRect(-.5,-156,1,9);c.restore()
 }
 foil=canvas;foilKey=label;return canvas
}
