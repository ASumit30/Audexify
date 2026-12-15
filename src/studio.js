const templates={recap:'Personal Wrapped',receipt:'Listening receipt',festival:'Dream festival',passport:'Music passport',ticket:'Concert ticket',orbit:'Solar system',dna:'Music identity',bingo:'Song bingo',records:'Record book',timeline:'Music timeline',vinyl:'Vinyl sleeve',news:'Music newspaper',clock:'Listening clock',yearbook:'Yearbook',group:'Friendship recap',kyoto:'Kyoto listening room'}
function poster(canvas,type,s,tiny=false,book=false){
 if(Object.hasOwn(editions,type))return drawEdition(canvas,type,s,tiny)
 const colors=editionColours(s)
 const [w,h]=(tiny?'1:1':ratio).split(':').map(Number)
 canvas.width=tiny?320:w/h>1?1920:1080;canvas.height=canvas.width*h/w
 const c=canvas.getContext('2d'),H=1000*h/w
 c.scale(canvas.width/1000,canvas.width/1000)
 const paper=['receipt','news','passport'].includes(type),light=type==='festival'||type==='ticket'
 const ac=colors[0],fg=paper||light?'#17151c':'#fcf9ff',bg=paper?'#f6efdd':light?ac:'#100e1b',ink=paper?colors[1]:light?'#30223a':ac
 c.fillStyle=bg;c.fillRect(0,0,1000,H)
 const hh=Math.min(1,H/1000)
 const text=(v,x,y,size,max=860,col=fg,weight=700,align='left')=>{
  if(hideStats&&(/\b(?:minutes?|plays?|min|tracks|sec|h)\b|%|^\d+([.,]\d+)*$/i.test(String(v))||x===940&&y>=.3&&y<.81||type==='clock'&&/^\d+$/.test(v)))return
  c.fillStyle=col;c.textAlign=align;c.font=weight+' '+size*hh+'px '+(type==='receipt'?'monospace':type==='news'?'Georgia':artFont)
  c.fillText(String(v),x,y*H,max)
 }
 const line=(x,y,b,z,color=fg,width=2)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y*H);c.lineTo(b,z*H);c.stroke()}
 const circle=(x,y,r,col,fill=true)=>{c.beginPath();c.arc(x,y*H,r*hh,0,Math.PI*2);if(fill){c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.stroke()}}
 if(!paper&&!light){
  let g=c.createRadialGradient(885,H*.2,20,850,H*.32,710)
  g.addColorStop(0,ink+'87');g.addColorStop(1,ink+'00');c.fillStyle=g;c.fillRect(0,0,1000,H)
  for(let i=0;i<60;i++){
   c.strokeStyle=ink+'47';c.lineWidth=1.7;c.beginPath()
   for(let x=0;x<=1000;x+=5)c.lineTo(x,H*(.71+.1*Math.sin(x/200+i/30)+i*.002))
   c.stroke()
  }
 }
 const track=i=>hideTitles?'Track '+(i+1):s.track[i]?.name||'—'
 const artist=i=>hideArtists?'Artist '+(i+1):s.artist[i]?.name||'—'
 const time=fmt(s.ms/60000),title=tiny||book?'':subtitle
 text('Audexify',60,.081,39,300)
 text(hideDates?'Archive':periodName||'All time',940,.081,29,550,fg,400,'right')
 line(60,.115,940,.115)
 text(title||templates[type],60,.212,67)
 if(!s.a.length)text('No events',60,.5,70)
 else if(type==='festival'){
  text(artist(0),500,.39,125,885,fg,700,'center')
  for(let i=1;i<6&&i<s.artist.length;i++)text(artist(i),500,.44+.084*i,75-6*i,825,ink,700,'center')
 }else if(type==='orbit'||type==='clock'||type==='vinyl'){
  if(type==='vinyl'){
   circle(500,.51,244,'#09090b')
   for(let i=105;i<240;i+=5)circle(500,.51,i,'#393443',false)
   circle(500,.51,91,ink);circle(500,.51,13,bg)
  }else if(type==='clock'){
   const hours=Array(24).fill(0)
   s.a.forEach(e=>hours[e.hour]+=e.ms)
   hours.forEach((v,i)=>{
    const angle=i*Math.PI/12,a=Math.sin(angle),b=-Math.cos(angle),len=120+105*v/Math.max(1,...hours)
    line(500+a*105*hh,.52+b*105*hh/H,500+a*len*hh,.52+b*len*hh/H,i%6?ink:fg,15*hh)
    if(!(i%6))text(pad(i),500+a*252*hh,.52+(b*252+9)*hh/H,26,80,fg,700,'center')
   })
  }else{
   for(let i=0;i<4;i++)circle(500,.52,80+i*54,ink+'91',false)
   circle(500,.52,46,ink)
   s.artist.slice(0,5).forEach((v,i)=>{
    let x=500+Math.sin(i*2.5)*(110+30*i)*hh,y=.52+Math.cos(i*2.5)*(110+30*i)*hh/H
    circle(x,y,32-4*i,fg);text(artist(i),x,y+44*hh/H,24,220,fg,700,'center')
   })
  }
  text(type==='clock'?time+' minutes':type==='vinyl'?track(0):artist(0),500,.868,55,850,fg,700,'center')
 }else if(type==='bingo'||type==='yearbook'){
  for(let i=0;i<9;i++){
   let x=60+i%3*297,y=.27+Math.floor(i/3)*.205
   c.fillStyle=ac+'32';c.fillRect(x,y*H,275,H*.19)
   text(type==='bingo'?s.track[i]?track(i):'Free':s.artist[i]?artist(i):'—',x+137,y+.105,32,240,fg,700,'center')
   if(type==='yearbook'&&s.artist[i])text(dur(s.artist[i].ms),x+137,y+.15,24,205,ink,400,'center')
  }
 }else if(type==='ticket'||type==='passport'){
  text(artist(0),60,.41,111);text(track(0),60,.51,54,860,ink)
  if(!hideDates)text(date(s.first)+' – '+date(s.last),60,.63,39);if(!hideStats)text(time+' MIN  /  '+s.track.length+' TRACKS',60,.71,38)
  let r=randomSeed(253)
  for(let x=62;x<932;x+=5+r()*9)line(x,.77,x,.86,fg,2+r()*6)
 }else if(type==='kyoto'){
  c.fillStyle='#e6dfd1';c.fillRect(0,0,1000,H)
  c.fillStyle='#d8ceb9';c.fillRect(44,H*.14,912,H*.66)
  c.strokeStyle='#725d43';c.lineWidth=14;c.strokeRect(68,H*.18,364,H*.43)
  c.strokeStyle='#816d50';c.lineWidth=7
  for(let x=118;x<430;x+=62){c.beginPath();c.moveTo(x,H*.18);c.lineTo(x,H*.61);c.stroke()}
  for(let y=.23;y<.62;y+=.095){c.beginPath();c.moveTo(68,H*y);c.lineTo(432,H*y);c.stroke()}
  const beam=c.createLinearGradient(320,H*.22,760,H*.76);beam.addColorStop(0,'#efd69a88');beam.addColorStop(1,'#efd69a00');c.fillStyle=beam;c.beginPath();c.moveTo(310,H*.22);c.lineTo(650,H*.33);c.lineTo(815,H*.76);c.lineTo(418,H*.72);c.fill()
  c.fillStyle='#604b32';c.fillRect(400,H*.66,460,H*.038);c.fillRect(462,H*.70,20,H*.08);c.fillRect(790,H*.70,20,H*.08)
  c.fillStyle='#171715';c.beginPath();c.arc(633,H*.59,H*.11,0,Math.PI*2);c.fill()
  for(let r=.028;r<.105;r+=.012){c.beginPath();c.arc(633,H*.59,H*r,0,Math.PI*2);c.strokeStyle='#74716a';c.lineWidth=2;c.stroke()}
  c.fillStyle=ac;c.beginPath();c.arc(633,H*.59,H*.018,0,Math.PI*2);c.fill()
  text('A SOUNDTRACK OF YOUR DAYS',70,.845,24,600,ink,400,'left')
  text(track(0),70,.895,53,660,fg,700)
  if(!hideArtists)text(artist(0),930,.895,26,330,ink,400,'right')
  if(!hideStats)text(fmt(s.ms/60000)+' MIN · '+fmt(s.track.length)+' TRACKS',70,.93,20,720,ink,400,'left','monospace')
 }else if(['receipt','timeline','news','dna','records','group'].includes(type)){
  let lines
  if(type==='receipt'||type==='news')lines=s.track.slice(0,7).map((r,i)=>[track(i),fmt(r.plays)+' plays'])
  if(type==='timeline')lines=[...group(s.m,e=>e.day.slice(0,4))].slice(-7).map(([y,a])=>[hideDates?'Year':y,hideTitles?dur(sum(a)):rank(a)[0]?.name])
  if(type==='records')lines=[['Active days',s.days.size],['Streak',s.streak+' days'],['Peak day',hideDates?'—':s.maxDay[0]||'—'],['Top song',track(0)],['Plays',fmt(s.plays)]]
  if(type==='group')lines=[['Listeners',friends.length+1],['Shared songs',groupSongs().length],['Minutes together¹',fmt((S.ms+friends.reduce((t,d)=>t+sum(scope(d)),0))/60000)],['¹ Combined listening time','']]
  if(type==='dna')lines=[['Tracks',fmt(s.track.length)],['Artists',s.artist.length],['Top artist',artist(0)],['Top song',track(0)],['Repeat events',percent(s.m.length-s.track.length,s.m.length)]]
  lines.forEach(([l,r],i)=>{let y=.3+i*.51/Math.max(lines.length,1);text(l,60,y,37,type==='timeline'?155:495);text(r,940,y,35,type==='timeline'?660:345,ink,700,'right')})
  line(60,.81,940,.81);text(time+' minutes'+(type==='group'?' · your history':''),60,.88,45)
 }else{
  text(time,53,.432,155,885);text('minutes of listening',60,.506,46,800,ink)
  text('TOP ARTIST',60,.64,27);text(artist(0),60,.723,67)
  text('TOP TRACK',60,.796,27);text(track(0),60,.875,56)
 }
 line(60,.916,940,.916)
 text(data.demo||type==='group'&&friends.some(f=>f.demo)?'SYNTHETIC DEMO':'PERSONAL LISTENING HISTORY',60,.962,22,550,fg,400)
 text('AUDEXIFY',940,.962,22,250,fg,700,'right')
}
