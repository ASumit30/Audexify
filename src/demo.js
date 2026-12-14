const tracklist=[['Track 10','Charli xcx','Pop 2',318],['360','Charli xcx','BRAT',133],['505','Arctic Monkeys','Favourite Worst Nightmare',253],['After Hours','The Weeknd','After Hours',361],['Let It Happen','Tame Impala','Currents',467],['Supercut','Lorde','Melodrama',277],['Nights','Frank Ocean','Blonde',307],['Everything Is Romantic','Charli xcx','BRAT',203],['Ivy','Frank Ocean','Blonde',249],['The Less I Know the Better','Tame Impala','Currents',216],['Blinding Lights','The Weeknd','After Hours',200],['Ribs','Lorde','Pure Heroine',258],['Do I Wanna Know?','Arctic Monkeys','AM',272],['Von dutch','Charli xcx','BRAT',164],['Pink + White','Frank Ocean','Blonde',184],['Eventually','Tame Impala','Currents',319],['Hard Feelings/Loveless','Lorde','Melodrama',367],['Starboy','The Weeknd','Starboy',230],['Sofia','Clairo','Immunity',188],['Bags','Clairo','Immunity',260],['Space Song','Beach House','Depression Cherry',320],['Motion Sickness','Phoebe Bridgers','Stranger in the Alps',229],['Apocalypse','Cigarettes After Sex','Cigarettes After Sex',290],['Midnight City','M83','Hurry Up, We’re Dreaming',244]];
function randomSeed(seed){return ()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)}
function demo(seed=14){
 const d=blank(),rng=randomSeed(seed)
 d.demo=true
 const model=[.6,.9,.7,1.12,.93,1.22,.74,1.35,1.01,1.5,1.09,1.65]
 const tracks=tracklist.map(([track,artist,album],i)=>({track,artist,album,id:'demo:'+i}))
 for(let day=0;day<1078;day++){
  if(rng()<.18)continue
  const date=new Date(2024,0,1+day)
  let stamp=+new Date(2024,0,1+day,rng()<.75?18+Math.floor(rng()*4):Math.floor(rng()*17),Math.floor(rng()*60))
  const n=Math.floor((4+17*rng())*model[date.getMonth()]*(.7+day/2200))
  const platform=rng()<.7?'Android':rng()<.6?'Windows':'Web player'
  let i
  for(let j=0;j<n;j++){
   if(!j||rng()>.2)i=rng()<.33?[2,6,4,0,3,0][Math.floor(day/185)]:Math.floor(rng()*24)
   if(seed!==14&&[0,1,4,6,7,9,12,13,14,15].includes(i))i=seed%12+10
   if(day>720&&[19,21,22].includes(i))i=5
   const skipped=rng()<.12,ms=skipped?Math.floor(25000*rng()):Math.floor(1000*tracklist[i][3]*(.91+.09*rng()))
   stamp+=ms+Math.floor(2000*rng())
   d.events.push({...tracks[i],type:'music',country:'IN',ms,platform,skipped,shuffle:rng()<.37,offline:rng()<.08,private:false,start:j?'trackdone':'clickrow',end:skipped?'fwdbtn':'trackdone',ts:new Date(stamp).toISOString(),duration:tracklist[i][3]*1000,source:1})
  }
 }
 d.library=[...tracks,{track:'Midnight',artist:'The Midnight',album:'',id:'demo:25'}]
 d.playlists=['After dark','On repeat','Long drives','Study break'].map((name,i)=>({name,tracks:tracks.slice(i*4,i*4+11)}))
 d.files=[{kind:'Playback history',count:d.events.length},{kind:'Saved library',count:d.library.length},{kind:'Playlists',count:4}]
 inspect(d.events,'Playback history',d)
 return reconcile(d)
}
