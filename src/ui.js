const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=n=>Math.round(n).toLocaleString('en-US'),dur=n=>n>=3600000?(n/3600000).toFixed(1)+' h':n>=60000?fmt(n/60000)+' min':Math.round(n/1000)+' sec'
const date=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'—'
const percent=(x,n)=>!n?'—':x>0&&x/n<.005?'under 1%':x<n&&x/n>.995?'>99%':Math.round(100*x/n)+'%',pad=x=>String(x).padStart(2,'0')
const paths={
 story:'M4 3h16v18H4zM9 8l7 4-7 4z',queue:'M3 5h18M3 11h12M3 17h8M16 16v6l5-3z',arrow:'M4 12h16m-7-7 7 7-7 7',external:'M6 18 18 6M6 6h12v12',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3',
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 track:'M9 18V5l12-2v13M9 9l12-2M9 18a3.5 2.7 0 1 0-7 0 3.5 2.7 0 1 0 7 0M21 16a3.5 2.7 0 1 0-7 0 3.5 2.7 0 1 0 7 0',
 artist:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2q0-4 8-4t8 4v2',
 album:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12q0-4 4-6M19 12q0 4-4 6',
 timeline:'M3 12a9 9 0 1 0 2-6L3 8M3 3v5h5M12 7v5l3 2',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 analytics:'M4 20v-8M10 20V4M16 20V9M22 20V6',
 dna:'M5 2c0 10 14 10 14 20M19 2c0 10-14 10-14 20M6 5h12M6 19h12M9 9h6M9 15h6',
 library:'M4 4v16M9 4v16M14 5l5-1 3 15-5 1z',
 device:'M6 4q0-2 2-2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2zM11 18h2',
 privacy:'M12 2l9 4v6q-1 7-9 10-8-3-9-10V6zM8.5 12l2.5 2.5 5-5',
 studio:'M9 5Q9 13 1 13Q9 13 9 21Q9 13 17 13Q9 13 9 5ZM18 2v7M14.5 5.5h7M19 16v5M16.5 18.5h5',
 friends:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2q0-4 7-4t7 4v2M17 4q6 4 0 8M19 15q4 1 3 6',
 game:'M8 6h8q5-1 6 10 0 6-6 0H8q-6 6-6 0Q3 5 8 6M6 11h4M8 9v4M16 12h.1M18 10h.1',
 ask:'M4 4h16q2 0 2 2v10q0 2-2 2H8l-5 4V6q0-2 1-2M8 9h8M8 13h4',
 data:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0M3 6v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0',
 settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h4m4 0h10M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 up:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',down:'M12 3v13m-5-5 5 5 5-5M4 15v5h16v-5',
 menu:'M3 4h18v16H3zM9 4v16',close:'M6 6l12 12M6 18 18 6',check:'M4 12l5 5L20 6',
 date:'M3 5h18v16H3zM3 10h18M7 3v4M17 3v4',more:'M6 12h.1m6 0h.1m6 0h.1',
 plus:'M5 12h14M12 5v14',heart:'M12 21L3 12C-3 4 7 0 12 7 17 0 27 4 21 12z',
 play:'M6 3l14 9-14 9z',pause:'M8 4v16M16 4v16',
 headphones:'M3 14v-3a9 9 0 0 1 18 0v3M3 13h4v8H5q-2 0-2-2zM21 13h-4v8h2q2 0 2-2z',
 next:'M9 6l6 6-6 6',prev:'M15 6l-6 6 6 6',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-5M12 7v.2',
 fire:'M12 2q0 6-6 10-6 9 6 10 12-1 6-13l-2 3q0-6-4-10z',
 wave:'M2 10v4M6 6v12M10 3v18M14 7v10M18 5v14M22 10v4'
}
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]||paths.wave}"/></svg>`
const brand=`<svg viewBox="0 0 38 38" class="mark" aria-hidden="true"><path d="M3 23l4-9m2 16L20 5m-4 27 10-23m-2 20 7-15m1 10 3-6" stroke="currentColor" stroke-width="4.8" stroke-linecap="round"/></svg><span>Audexify</span>`
const names={queue:'Playlist builder',home:'Overview',track:'Tracks',artist:'Artists',album:'Albums',timeline:'Time machine',analytics:'Analytics',research:'Research mode',dna:'Music DNA',library:'Library',device:'Devices',privacy:'Privacy',studio:'Creative studio',story:'Listening story',friends:'Compare',game:'Music arcade',ask:'Ask Audexify',data:'Data centre',settings:'Settings'}
const groups=[['',['home','timeline','ask']],['Your music',['track','artist','album','library','queue']],['Intelligence',['analytics','dna','device','privacy','research']],['Play & create',['studio','story','friends','game']]]
const btn=(act,label,ic='',cls='btn',arg='')=>`<button type="button" class="${cls}" data-act="${act}" data-arg="${esc(arg)}">${ic?icon(ic):''}${esc(label)}</button>`
const sq=(act,ic,title,arg='',cls='')=>`<button class="square ${cls}" aria-label="${esc(title)}" title="${esc(title)}" data-act="${act}" data-arg="${esc(arg)}">${icon(ic)}</button>`
const goBtn=(k,label='View all')=>btn('go',label,'','plain',k)
const select=(id,options,val,label=id)=>`<select id="${id}" aria-label="${esc(label)}">${Object.entries(options).map(([v,t])=>`<option value="${esc(v)}" ${String(val)===v?'selected':''}>${esc(t)}</option>`).join('')}</select>`
const opts=a=>Object.fromEntries(a.map(x=>[x,x]))
const tabs=(action,obj,active)=>`<div class="tabs">${Object.entries(obj).map(([k,v])=>btn(action,v,'','tab '+(k===active?'active':''),k).replace('<button','<button aria-pressed="'+(k===active)+'"')).join('')}</div>`
const panel=(title,html,action='',cls='')=>`<section class="card ${cls}"><div class="head between"><h2>${esc(title)}</h2>${action}</div>${html}</section>`
const metric=(label,v,ic='wave',sub='')=>`<section class="card metric"><div class="line">${icon(ic)}${esc(label)}</div><b>${esc(v)}</b>${sub?'<small>'+esc(sub)+'</small>':''}</section>`
const grid=(html,cls='')=>`<div class="grid ${cls}">${html}</div>`
const statsGrid=rows=>grid(rows.map(v=>metric(...v)).join(''),rows.length===3?'three':'four')
const empty=(s='No events in this selection.')=>`<div class="empty">${esc(s)}</div>`
const note=s=>`<div class="note">${s}</div>`
const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.map(x=>'<th scope="col">'+(x?esc(x):'<span class="srOnly">Actions</span>')+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
const orderNames={ms:'Listening time',plays:'Qualified plays',events:'Playback events',first:'First heard',last:'Recently heard'}
const palette={Mono:['#f3f3f1','#171717','220,220,218'],Violet:['#b99cff','#6940be','166,128,255'],Azure:['#8abfff','#255ebe','93,165,255'],Rose:['#ffa9ce','#a82667','239,105,170'],Mint:['#6de4cf','#00735f','74,212,187'],Apricot:['#ffc693','#974100','234,147,80']}
let landing=true,slide=0,savedQueues=[],selectedTint='',data=blank(),friends=[],snapshot=null,page='home',range='all',from='',to='',order='ms',part=0,term='',step='auto',historyFilter={},favorites=new Set(),memories=[],draft=[],cache={},S,periodName,callbacks=[],timer,quiz=null,score=0,rounds=0,quizType='mix',askResult,importMode,worker=null,artType='press',ratio='9:16',design='Auto',subtitle='',hideTitles=false,artFont='Inter',replayIndex=0,sortMode='ms',libSearch='',playlistA=0,playlistB=1,chartUnit='month',focusArt='',eraIndex=0,comparePeriod='year',snapshotReport=null
const today=()=>{let dt=new Date();return iso(+dt-dt.getTimezoneOffset()*60000)}
const years=()=>[...new Set(data.events.map(e=>e.day.slice(0,4)))]
function scope(d){
 const last=data.events.at(-1)?.day
 return range==='all'?d.events:d.events.filter(e=>range==='custom'?(!from||e.day>=from)&&(!to||e.day<=to):range.startsWith('r')?last&&e.day>=shift(last,1-Number(range.slice(1)))&&e.day<=last:e.day.startsWith(range))
}
function getStats(){
 const k=[range,from,to,order].join('/')
 if(cache.key!==k)cache={key:k,s:totals(scope(data),order)}
 return cache.s
}
function theme(key=''){
 const b=document.body,colors=palette[config.accent]||palette.Mono
 b.classList.toggle('light',config.light&&!landing)
 b.classList.toggle('still',!config.motion||config.intensity==='Reduced')
 b.classList.toggle('compact',config.compact&&config.nerd)
 b.classList.toggle('minimal',!config.nerd)
 b.classList.toggle('immersive',config.intensity==='Immersive')
 const tint=config.adaptive&&!landing&&(key?artColour(key):playerTint||selectedTint)
 b.style.setProperty('--ac',tint?contrastTint(tint):colors[Number(config.light)])
 b.style.setProperty('--rgb',tint?hexRGB(tint).join(','):colors[2])
 b.classList.toggle('tinted',!!tint)
}
function nav(){
 if(!config.nerd)return minimalNav()
 const navItem=k=>`<button class="navbtn ${page===k?'active':''}" ${page===k?'aria-current="page"':''} data-act="go" data-arg="${k}" title="${names[k]}">${icon(k)}<span>${names[k]}</span></button>`
 $('#side').inert=innerWidth<=960&&!document.body.classList.contains('menu');$('#side').innerHTML=`<button class="brand" data-act="go" data-arg="home" aria-label="Audexify home">${brand}</button>${groups.map(([n,items])=>(n?'<div class="navtag">'+n+'</div>':'')+items.map(navItem).join('')).join('')}<div class="sidefoot"><div class="divider"></div>${navItem('data')}${navItem('settings')}</div>`
 $('#top').innerHTML=`<div class="line">${sq('menu','menu','Toggle sidebar')}<button class="brand mobile" data-act="go" data-arg="home">${brand}${data.demo?'<small class="demoTag">Demo</small>':''}</button><button class="search desktop" data-act="find">${icon('search')}<span class="grow cut">Search tracks, artists, albums…</span><kbd>Ctrl K</kbd></button></div><div class="line">${nerdToggle()}${sq('find','search','Search','','mobile')}<button class="badge ${data.demo?'':'wide'}" data-act="go" data-arg="data">${icon(data.demo?'wave':'privacy')}${data.demo?'Demo data':'Local data'}</button>${sq('guide','info','How to get your data','','wide')}<button class="btn primary" data-act="import">${icon('up')}<span>Import<span class="wide"> data</span></span></button></div>`
 $('#dock').innerHTML=['home','timeline','queue','studio','story','more'].map((k,i)=>`<button data-act="${i===5?'menu':'go'}" data-arg="${k}" class="${page===k?'active':''}">${icon(k)}${['Home','History','Playlist','Studio','Story','More'][i]}</button>`).join('')
}
function header(title,extra='',filters=true){
 const r={all:'All time',r7:'Last 7 days',r30:'Last 30 days',r90:'Last 90 days',r365:'Last 365 days',...opts(years()),custom:'Custom dates'}
 periodName=range==='custom'?[from||'Start',to||'End'].join(' – '):r[range]
 return `<div class="title between"><h1>${esc(title)}</h1><div class="wrap">${extra}${filters?`<div class="line">${select('range',r,range,'Listening period')}</div>`:''}</div></div>${filters&&range==='custom'?`<div class="wrap"><label>From <input type="date" id="from" value="${from}"></label><label>To <input type="date" id="to" value="${to}"></label>${from&&to&&from>to?'<span class="warn">Check date order</span>':''}</div>`:''}`
}
function toast(t){
 const el=$('#toast');el.innerHTML=icon('check')+esc(t);el.className='show'
 clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.className='',3100)
}
function modal(title,html){
 stopPlayer?.()
 let m=$('#modal');m.innerHTML=`<div class="between head"><h2 id="modalTitle" tabindex="-1">${esc(title)}</h2>${sq('close','close','Close')}</div><div class="stack">${html}</div>`
 if(!m.open)m.showModal()
 $('#modalTitle').focus({preventScroll:true})
 m.scrollTop=0
}
function closeModal(){stopPlayer?.();preparedFile=null;if(worker){worker.terminate();worker=null}$('#modal').close();clearTimeout(find.timer);$('#modal').innerHTML='';theme()}
function go(k){
 if(landing){stopLanding();landing=false}
 closeModal();hideMenu()
 page=k;part=0;term='';historyFilter={};quiz=null;askResult=null;replayIndex=0
 render();window.scrollTo(0,0)
 $('#main').focus({preventScroll:true})
}
function render(){
 const focused=document.activeElement
 stopPreview?.();basePrint=null;stageObserver?.disconnect();thumbObserver?.disconnect()
 disposeStory?.();disposeStory=null
 document.body.classList.toggle("landing",landing)
 $('#main').hidden=landing
 $('#welcome').hidden=!landing
 if(landing)return welcome()
 clearInterval(timer);timer=null;theme();S=getStats();nav()
 document.title='Audexify · '+names[page]
 const pages={home:config.nerd?home:journal,queue:queuePage,track:ranking,artist:ranking,album:ranking,timeline,analytics,research,dna,library,device,privacy,studio,story:listeningStory,friends:compare,game,ask,data:centre,settings}
 $('#main').innerHTML=`<div class="stack" id="page">${pages[page]()}<footer id="foot">${data.demo?'Synthetic demo':'On-device workspace'} · Independent of Spotify · ${btn('methods','How stats work','','plain').replace('class="plain"','class="plain" style="display:inline"')} · ${policyLinks()}</footer></div>`
 if(page==='home'&&config.nerd)applyLayout();if($('#moreStats'))$('#moreStats').ontoggle=()=>{if($('#moreStats')?.open)visualise()};visualise();if(page==='research')runLab();if(page==='analytics'&&S.a.length)periodResult();animateIn();mountCredits();mountRelease()
 // Restore focus after replacing a control, without interpolating an imported ID into CSS.
 if(focused&&!focused.isConnected&&!$('#modal').open){
  const next=focused.id?document.getElementById(focused.id):
   focused.dataset.act&&all('[data-act]').find(el=>el.dataset.act===focused.dataset.act&&el.dataset.arg===focused.dataset.arg&&el.getClientRects().length)
  ;(next||$('#main')).focus({preventScroll:true})
 }
}
