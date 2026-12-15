function confetti(){
 if(noMotion())return
 for(let i=0;i<45;i++){
  const el=document.createElement('span')
  el.style.cssText='position:fixed;left:50%;top:44%;z-index:55;width:7px;height:11px;pointer-events:none;background:'+Object.values(palette)[i%5][0]
  document.body.append(el)
  const x=300*(Math.random()-.5),y=240*Math.random()
  el.animate([{transform:'translate(0,0)'},{transform:`translate(${x}px,${-y}px) rotate(215deg)`,offset:.38},{transform:`translate(${x*2}px,280px) rotate(610deg)`,opacity:0}],{duration:950+Math.random()*600}).onfinish=()=>el.remove()
 }
}
function showImport(){modal('Import Spotify data',drop()+note('Select files from one listener. This replaces your active workspace. Use Merge to add another package. Data stays on this device.')+`<div class="wrap">${btn('merge','Merge files','plus','btn add')}${btn('guide','How to get your data','info')}</div>`)}
function refreshMatches(){
 const el=$('#matches')
 if(el)el.innerHTML=page==='queue'?queueRows(localQueue.slice(part*50,part*50+50)):page==='timeline'?historyMatches():page==='library'?libResults():rankTable()
}
function splitExport(){
 if(draft.length<2)return toast('Choose at least two tracks')
 let half=Math.ceil(draft.length/2)
 saveJSON('split-playlist',{playlists:[draft.slice(0,half),draft.slice(half)].map((a,i)=>({name:'Part '+(i+1),tracks:a.map(t=>({...t,uri:t.id}))}))})
}
function downloadPNG(){
 $('#art').toBlob(blob=>{
  if(!blob)return toast('Could not generate PNG')
  download(artType+'.png',blob);toast('PNG prepared');confetti()
 })
}
const actions={...annualActions,...deskActions,...experienceActions,...queueActions,...editionActions,...bridgeActions,...creatorActions,...layerActions,...storyActions,...releaseActions,pdf:()=>recapPDF(false),book:()=>recapPDF(true),arrange,moveBlock:(n)=>swapLayout(...n.split(',').map(Number)),
 runLab,clearLab:()=>{labFilters={};render()},labCsv:()=>recordsCsv(labRows),saveLab:()=>saveJSON('research',{filters:labFilters,range,from,to,timezone:config.zone,groups:labAgg}),
 plannedQueue:q=>{enqueueMany(planQueue(q,S).hits.map(toTrack));go('queue')},
 go:go,menu:()=>{if(innerWidth<=960){if(document.body.classList.contains('menu'))hideMenu();else openMenu()}else{config.compact=!config.compact;theme();visualise()}},
 close:closeModal,guide,methods,import:showImport,choose:()=>choose(),merge:()=>choose('merge'),retry:mode=>choose(mode),
 erase:id=>{const el=$('#'+id);if(!noMotion())el.animate([{filter:'blur(4px)',opacity:.3},{filter:'blur(0)',opacity:1}],240);el.value='';el.dispatchEvent(new Event('input',{bubbles:true}));el.focus()},
 detail,
 favorite:(k,el)=>{if(favorites.has(k))favorites.delete(k);else favorites.add(k);el.classList.toggle('active',favorites.has(k));refreshMatches()},
 exportRank:()=>saveCsv(page,[['Name','Artist','Listening ms','Plays','Events','First','Last'],...rankResults().map(v=>[v.name,v.artist,v.ms,v.plays,v.events,v.firstDay,v.lastDay])]),
 forward:()=>{part++;refreshMatches();$('#matches').scrollIntoView({block:'start'})},back:()=>{part=Math.max(0,part-1);refreshMatches();$('#matches').scrollIntoView({block:'start'})},
 trace:key=>{go('timeline');historyFilter.entity=JSON.parse(key);render()},
 trackReport:()=>window.print(),print:()=>window.print(),report:()=>{go('analytics');window.print()},
 goArt:key=>{focusArt=key==='dna'?'':key;artType=key==='dna'?'dna':'chrome';go('studio')},
 clearFocus:()=>{focusArt='';render()},
 resetDates:()=>{range='all';from=to='';part=0;render()},
 resetHistory:()=>go('timeline'),
 historyCsv:()=>recordsCsv(historyList()),playlistFrom:()=>build(historyTracks(historyList())),
 onDay:()=>modal('Birthday or anniversary',`<label>Calendar date <input type="date" id="ann" value="${today()}"></label>${btn('anniversary','Show every year','date','btn primary')}`),
 anniversary:()=>{let val=$('#ann').value;if(!val)return;historyFilter={md:val.slice(5)};term='';range='all';part=0;closeModal();render()},
 addNote:()=>modal('Add a music memory',`<input type="date" id="day" value="${S.last||today()}" aria-label="Memory date"><textarea id="memo" placeholder="What did this song mean to you?" maxlength="2000"></textarea><label>Optional photo · up to 3 MB<input type="file" accept="image/jpeg,image/png,image/webp" id="photo"></label><p class="warn" id="memoError"></p>${btn('saveNote','Save memory','check','btn primary')}`),
 saveNote:async()=>{
  let text=$('#memo').value.trim(),day=$('#day').value,photo=$('#photo').files[0]
  if(!day||!text||photo&&(photo.size>3000000||!['image/jpeg','image/png','image/webp'].includes(photo.type)))return $('#memoError').textContent='Add a date and a note. Use JPEG, PNG or WebP under 3 MB.'
  let uri=photo?await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(photo)}):''
  if(!$('#memo'))return
  memories.push({text,day,photo:uri});closeModal();render()
 },
 removeNote:i=>{memories.splice(+i,1);render()},
 periods:periodResult,
 raceUnit:k=>{chartUnit=k;replayIndex=0;render()},
 run:(arg,el)=>{
  if(timer){clearInterval(timer);timer=null;el.innerHTML=icon('play');return}
  if(replayIndex>=race.length-1)replayIndex=0
  showRace();el.innerHTML=icon('pause')
  timer=setInterval(()=>{if(replayIndex>=race.length-1){clearInterval(timer);timer=null;el.innerHTML=icon('play');return}replayIndex++;showRace()},1400)
 },
 capsule:()=>{let p=race[replayIndex][0];from=chartUnit==='week'?p:p+'-01';to=chartUnit==='week'?shift(p,6):iso(Date.UTC(+p.slice(0,4),+p.slice(5),0));range='custom';go('timeline')},
 grave:()=>{let ids=new Set(S.track.filter(r=>r.plays>=3&&S.m.at(-1).t-r.last>180*DAY).map(t=>t.id));build(historyTracks(S.m.filter(e=>ids.has(e.key))))},
 loadList:()=>build(data.playlists[playlistA].tracks),
 mergeList:()=>build([...data.playlists[playlistA].tracks,...data.playlists[playlistB].tracks]),
 intersect:()=>{let b=new Set(data.playlists[playlistB].tracks.map(uid));build(data.playlists[playlistA].tracks.filter(t=>b.has(uid(t))))},
 addTrack:arg=>{let [track,artist,album,id]=JSON.parse(arg);draft=uniq([...draft,{track,artist,album,id}]);render();toast('Playlist · '+draft.length+' tracks')},
 pickTop:()=>{const top=rank(S.m).slice(0,25),list=new Map(S.m.map(e=>[e.key,e]));build(historyTracks(top.map(r=>list.get(r.id))))},
 splitList:splitExport,sortDraft:()=>{draft.sort((a,b)=>a.track.localeCompare(b.track));render()},
 clearDraft:()=>{draft=[];render()},removeDraft:i=>{draft.splice(+i,1);render()},
 listCsv:i=>exportTracks(data.playlists[i].tracks),unheard:()=>exportTracks(unheard()),exportList:k=>exportTracks(draft,k),
 mask:()=>{config.mask=!config.mask;render()},
 sanitize:()=>{
  const a=S.a.filter(e=>!$('#noPrivate').checked||e.private!==true)
  saveJSON('redacted',$('#aggregate').checked?[...group(a,e=>e.day)].map(([day,items])=>({day,played_ms:sum(items),events:items.length})):reduced(a,$('#redact').checked))
 },
 snapshot:()=>choose('snapshot'),friend:()=>choose('friend'),
 demoFriend:()=>{friends.push(indexDates(demo(79+friends.length),config.zone));render()},
 removeFriend:i=>{friends.splice(+i,1);render()},commonList:()=>build(groupSongs()),
 groupCard:()=>{focusArt='';artType='group';go('studio')},
 query:q=>answer(q||$('#question').value),answersCsv:()=>recordsCsv(askResult.a),queryList:()=>build(historyTracks(askResult.a)),
 start:nextQuiz,choice:i=>{if(quiz.done)return;quiz.done=true;rounds++;quiz.win=quiz.options[i]===quiz.correct;if(quiz.win){score++;confetti()}render()},
 template:k=>{artType=k;deskTab='Design';render()},png:downloadPNG,
 csv:()=>recordsCsv(S.a),reduced:()=>saveJSON('history',reduced(S.a)),summary:()=>saveJSON('summary',{demo:!!data.demo,zone:config.zone,coverage:[S.first,S.last],played_ms:S.ms,events:S.a.length,qualified:S.plays,tracks:S.track.length,artists:S.artist.length,albums:S.album.length,activeDays:S.days.size,streak:S.streak}),
 demo:()=>{reset(indexDates(demo(),config.zone));go('home')},
 save:()=>modal('Save this workspace?',note('This writes a local copy including your listening history and memories. It replaces any previous snapshot on this browser.')+btn('confirmSave','Save locally','data','btn primary')),
 confirmSave:async()=>{await storage('save');closeModal();toast('Snapshot saved on this device')},
 restore:async()=>restoreSnapshot(await storage('get')),
 diagnostics:showDiagnostics,
 backup:()=>data.events.length?modal('Back up all listening history?',note('Downloads an unencrypted JSON file with all dates, listening times, titles, artists, albums and recording IDs. Anyone with the file can read it. Re-import it with Upload Spotify data. Keep your original archive for device details, flags and library data. This backup excludes notes, queues, preferences and other listeners.')+btn('confirmBackup','Download history','down','btn primary')):toast('Import a listening history first.'),
 confirmBackup:()=>{
  const file=new Blob([JSON.stringify(reduced(data.events))],{type:'application/json'})
  if(file.size>160e6)return modal('History exceeds the import limit',note('Keep your original Spotify files. This backup would exceed the 160 MB single-file limit. Export shorter periods as Reduced JSON in Data centre instead.')+btn('close','Done'))
  download('history-backup.json',file);closeModal()
 },
 clear:()=>modal('Clear your workspace?',note('Removes this tab’s session, Spotify connection, comparisons, memories and saved browser snapshot. Close other open tabs separately. Downloads and Spotify playlists are unchanged.')+btn('confirmClear','Clear all','close','btn primary')),
 confirmClear:async()=>{
  disconnectPlayer();reset(blank());diagnostics.reset();go('data')
  try{await storage('clear');toast('Workspace cleared')}
  catch{modal('Browser storage could not be cleared',note('This session is clear. A saved snapshot may remain. Close other Audexify tabs and try again, or remove this site’s data in browser settings.')+btn('confirmClear','Try again','close'))}
 }
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act]')
 if(!el)return
 try{if(stopPreview&&el.dataset.act!=='motionPreview')stopPreview();await actions[el.dataset.act](el.dataset.arg,el)}
 catch(err){diagnostics.record('action');closeModal();toast('This action failed. Check browser permissions and available storage.')}
})
let menuOpener
function openMenu(){
 menuOpener=document.activeElement
 document.body.classList.add('menu');$('#side').inert=false
 for(const el of all('#main,#top,#dock'))el.inert=true
 $('#side button')?.focus()
}
function hideMenu(){
 const open=document.body.classList.contains('menu')
 document.body.classList.remove('menu');$('#side').inert=innerWidth<=960
 if(open){
  for(const el of all('#main,#top,#dock'))el.inert=false
  menuOpener?.focus({preventScroll:true});menuOpener=null
 }
}
window.addEventListener('resize',()=>{if(innerWidth>960||!document.body.classList.contains('menu'))hideMenu()})
$('#backdrop').onclick=hideMenu
$('#modal').oncancel=e=>{e.preventDefault();closeModal()}
$('#modal').onclick=e=>{if(e.target===$('#modal')&&!worker){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}}
$('#files').onchange=e=>{let files=[...e.target.files];e.target.value='';ingest(files,importMode)}
document.addEventListener('keydown',e=>{
 if($('#modal').open&&e.key==='Escape')return
 if(e.key==='Escape')hideMenu()
 if(document.body.classList.contains('menu'))return
 if(stopPlayer||landing||preparedFile||$("#recording")||$("#packing"))return
 if(!$('#modal').open&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!worker){e.preventDefault();actions.find()}
 if(e.key==='Enter'&&e.target.id==='question')answer(e.target.value)
})
document.addEventListener('input',e=>{
 const v=e.target.value
 switch(e.target.id){
 case 'term':term=v;part=0;refreshMatches();break
 case 'libSearch':libSearch=v;part=0;refreshMatches();break
 case 'find':clearTimeout(find.timer);find.timer=setTimeout(()=>find(v),90);break
 case 'scrub':replayIndex=+v;showRace();break
 case 'subtitle':subtitle=v;basePrint=null;drawPosters(true);break
 }
})
document.addEventListener('change',e=>{
 let id=e.target.id,v=e.target.value
 if(id.startsWith('opt-'))config[id.slice(4)]=e.target.checked
 else if(id.startsWith('hist-')){historyFilter[id.slice(5)]=v;part=0}
 else if(['hideTitles','hideArtists','hideDates','hideStats'].includes(id)){
  const flags={hideTitles:v=>hideTitles=v,hideArtists:v=>hideArtists=v,hideDates:v=>hideDates=v,hideStats:v=>hideStats=v}
  flags[id](e.target.checked);drawPosters();$('#shareOptions summary').textContent='Share settings'+(hideTitles||hideArtists||hideDates||hideStats?' · masked':'');return
 }else switch(id){
  case 'range':slide=0;selectedTint='';range=v;part=0;quiz=null;focusArt='';break
  case 'from':slide=0;selectedTint='';from=v;part=0;quiz=null;focusArt='';break
  case 'to':slide=0;selectedTint='';to=v;part=0;quiz=null;focusArt='';break
  case 'onlyFav':historyFilter.fav=e.target.checked;part=0;break
  case 'order':slide=0;selectedTint='';order=v;part=0;break
  case 'step':step=v;break
  case 'accent':config.accent=v;break
  case 'zone':config.zone=v;cache={};[data,...friends].forEach(d=>indexDates(d,v));break
  case 'playlistA':playlistA=+v;return
  case 'playlistB':playlistB=+v;return
  case 'quizType':quizType=v;quiz=null;break
  case 'chapterSelect':studioChapter=+v;drawPosters();return
  case 'artType':artType=v;deskTab='Design';break
  case 'ratio':ratio=v;break
  case 'intensity':config.intensity=v;config.motion=v!=='Reduced';break
  case 'design':design=v;break
  case 'artFont':artFont=v;break
  case 'a0':case 'a1':case 'b0':case 'b1':periodResult();return
  default:return
 }
 render()
})
for(const event of ['dragover','dragleave','drop'])document.addEventListener(event,e=>{
 if(!e.dataTransfer?.types.includes('Files'))return
 e.preventDefault()
 const self=e.target.closest('#drop')
 if(self){self.classList.toggle('over',event==='dragover');if(event==='drop')ingest([...e.dataTransfer.files],'replace')}
})
document.addEventListener('pointermove',e=>{
 let c=e.target.closest('.tilt')
 if(!c||c.classList.contains('dragLayer')||noMotion()||e.pointerType!=='mouse')return
 const r=c.getBoundingClientRect()
 c.style.transform=`perspective(900px) rotateX(${(0.5-(e.clientY-r.top)/r.height)*9}deg) rotateY(${((e.clientX-r.left)/r.width-.5)*9}deg)`
 c.onpointerleave=()=>c.style.transform=''
})
let touchX,touchY
document.addEventListener('touchstart',e=>{touchX=e.touches[0].clientX;touchY=e.touches[0].clientY},{passive:true})
document.addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-touchX,dy=e.changedTouches[0].clientY-touchY
 if(landing||!e.target.isConnected||e.target.closest('[data-qindex],.tour,.travel,.universe')||innerWidth>960||Math.abs(dy)>60||$('#modal').open)return
 if(config.nerd&&touchX<25&&dx>75)openMenu()
 if(dx<-75)hideMenu()
 if(!config.nerd&&page==='home'&&e.target.closest('.spotlight')&&Math.abs(dx)>70)actions.slideTrack(dx<0?'1':'-1')
},{passive:true})

