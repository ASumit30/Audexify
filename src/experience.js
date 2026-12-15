const coverSchemes=[['#171735','#887ac9','#ffb1da'],['#12070e','#b72027','#ffa261'],['#111523','#145992','#a8e9ee'],['#130f1c','#bd703d','#ffebae'],['#162622','#54887f','#e6edff'],['#050409','#464655','#eeedfa'],['#140c30','#9051fe','#ff87a1']]
const artColour=name=>coverSchemes[hash(name)%coverSchemes.length][1]
const hexRGB=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16))
const contrastTint=hex=>'rgb('+hexRGB(hex).map(v=>Math.round(config.light?v*.46:146+v*.42)).join(',')+')'
const soundLabel=()=>`<span class="equalizer">${[7,13,19,10,16,8].map((n,i)=>`<i style="height:${n}px;animation-delay:-${i/3}s"></i>`).join('')}</span> Sound ${ambient?'on':'off'}`
const spotifyMark=`<svg class="spmark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="currentColor"/><path d="M7 11 Q17 8 26 13M8 16 Q17 13 24 17.8M9 21 Q16 18.8 22.8 22" stroke="#101010" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>`
function instructions(){
 return `<ol class="guideSteps"><li><b>Open your Spotify account</b><p>Sign in on <a target="_blank" rel="noreferrer noopener" href="https://www.spotify.com/account/privacy/">Spotify’s privacy page ↗</a> and find “Download your data”.</p></li>
 <li><b>Request Extended streaming history</b><p>Choose this package for your full available history. Add Account data for saved music and playlists. Technical logs are optional.</p></li>
 <li><b>Check your email</b><p>Confirm the request if prompted. Preparation can take time. When Spotify emails you a download link, save the ZIP on this device.</p></li>
 <li><b>Open the ZIP here</b><p>Choose one listener’s files together. You can also extract the ZIP and select JSON files. They stay on this device.</p></li></ol>`
}
function stopLanding(){
 disposeDisc?.();$('#welcome')._observer?.disconnect();stopSound();$('#welcome').replaceChildren()
}
function welcomeMarkup(resume=false){
 return `<div class="intro">
 <header class="landNav between"><button class="brand" data-act="toTop">${brand}</button>
 <nav class="line">${btn('scrollGuide','How it works','','plain')+btn('features','Features','','plain')+btn('policy','Privacy','','plain')}</nav>
 ${connectButton()}</header>
 <div class="lead">
 <section class="pitch">
 <div class="kicker"><span class="equalizer">${[5,12,18,10,15,6].map(h=>`<i style="height:${h}px"></i>`).join('')}</span> Personal music intelligence</div>
 <h1>Your music,<br><em>decoded.</em></h1>
 <p>Audexify turns your Spotify listening history into personal stats, interactive timelines and shareable yearly recaps.</p>
 <div class="landActions">${btn('import','Upload Spotify data','up','btn primary')+btn(resume?'resume':'demo',resume?'Resume session':'Explore demo',resume?'arrow':'play','btn outline')}</div>
 <button class="privacyLink line" data-act="policy">${icon('lock')} Your files stay on your device</button>
 </section>
 <div class="discStage"><button data-act="spin" aria-label="Spin the disc" class="discPlane"><canvas id="disc" width="1080" height="1080"></canvas></button></div>
 </div>
 <div class="underHero between"><button class="line" data-act="scrollGuide">${icon('down')} How to get your data</button>
 <button id="sound" class="line" data-act="sound" title="Toggle original ambient sound">${soundLabel()}</button></div></div>
 <section class="walk section" id="guide"><div class="sticky"><div class="kicker">01 &nbsp; / &nbsp; Getting started</div><h2>Find your<br><em>listening history.</em></h2>
 <div class="wrap">${btn('import','Upload Spotify data','up','btn primary')+btn(resume?'resume':'demo',resume?'Resume session':'Explore demo','play')}</div></div>${instructions()}</section>
 <section id="features" class="section"><div class="kicker">02 &nbsp; / &nbsp; Explore Audexify</div><h2>A closer <em>listen.</em></h2>
 <div class="tour">${[['timeline','Time machine','Revisit the tracks you played on a birthday or the month you found a new favourite.'],['queue','Smart queues','Type “my songs at 2am” and build a queue from recorded listening times.'],['studio','Creative studio','Design a recap of your top songs and artists. Export a story, a video or a listening receipt.']].map(([k,title,copy],i)=>`<article class="card"><div class="featureVisual f${i}">${figure(i)}</div><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div>
 <div class="wrap">${btn('import','Upload Spotify data','up','btn primary')+btn(resume?'resume':'demo',resume?'Resume session':'Explore demo','play')}</div></section>
 <footer class="section wrap">${brand}<small class="grow">Free to use · Independent of Spotify</small>${btn('policy','Privacy','','plain')+btn('restore','Restore snapshot','','plain')+select('landingMotion',opts(['Calm','Immersive','Reduced']),config.intensity,'Motion')}</footer>`
 }
const landingTitle=document.title
function welcome(){
 stopLanding();theme();document.title=landingTitle
 $('#welcome').innerHTML=welcomeMarkup(data.files.length>0)
 const disc=$('#disc');document.fonts.ready.then(()=>{if(disc.isConnected)setupDisc()})
 $('#landingMotion').onchange=e=>{config.intensity=e.target.value;config.motion=config.intensity!=='Reduced';theme();disposeDisc?.();$('#disc').replaceWith($('#disc').cloneNode());setupDisc()}
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{for(const e of entries)e.target.classList.toggle('current',e.isIntersecting)},{rootMargin:'-12% 0px -18%'})
  all('.walk li,.tour article').forEach(el=>observer.observe(el))

 $('#welcome')._observer?.disconnect();$('#welcome')._observer=observer
 }
 mountCredits()
}
function figure(i){
 if(i===0)return `<div class="spark">${Array.from({length:40},(_,i)=>`<i style="height:${10+65*Math.abs(Math.sin(i*.43)*Math.cos(i*.09))}%"></i>`).join('')}</div>`
 if(i===1)return `<div>${['Nights','Space Song','After Hours'].map((n,i)=>`<div class="line"><img class="cover" alt="" src="${image(n)}">${n} ${icon('plus')}</div>`).join('')}</div>`
 return '<div class="miniPrint">04 / 12<br><em>On repeat.</em><br>MY MUSIC DIARY</div>'
}
const nerdToggle=()=>`<button class="nerdToggle line" role="switch" aria-checked="${config.nerd}" data-act="nerd">Nerd<span class="wide"> Mode</span><i></i></button>`
const simplePages=['home','timeline','queue','studio','story']
function minimalNav(){
 $('#side').inert=true;$('#side').replaceChildren()
 const navItem=(p,i)=>`<button class="navbtn ${p===page?'active':''}" data-act="go" data-arg="${p}">${icon(p)}<span>${['Home','History','Playlist','Studio','Story'][i]}</span></button>`
 const links=simplePages.map(navItem).join('')
 $('#top').innerHTML=`<button class="brand" data-act="welcome" aria-label="Welcome page">${brand}${data.demo?'<small class="demoTag">Demo</small>':''}</button><nav class="line desktop">${links}</nav>
 <div class="line">${sq('find','search','Search or build a queue')+connectButton()+nerdToggle()+sq('moreMenu','menu','All tools','','desktop')}</div>`
 $('#dock').innerHTML=links+`<button data-act="moreMenu">${icon('more')}More</button>`
}
function journal(){
 const r=S.track[slide%S.track.length],a=S.artist[0],head=header(data.demo?'Demo archive':'Your archive',btn('import','Import','up'))
 if(!S.a.length)return head+homeSearchBar()+emptyPage()
 return head+homeSearchBar()+`<div class="liveSlot">${liveStatus()}</div>`+(r?`<section class="spotlight">
 <div class="storyCopy"><div class="kicker">${pad(slide%S.track.length+1)} / ${pad(S.track.length)} &nbsp; · &nbsp; ${orderNames[order]}</div>
 <h2>${esc(r.name)}</h2><p>${esc(r.artist)}${r.album?' · '+esc(r.album):''}</p><div class="wrap">${btn('detail','Track insights','wave','btn primary',itemKey(r))+addButton(r,true)+heart(itemKey(r))}</div><div class="wrap artActions">${artLinks(r)+btn('go','Listening story','arrow','plain','story')}</div></div>
 <button class="sleeve tilt" data-act="detail" data-arg="${esc(itemKey(r))}" aria-label="View track details">${cover(r)}</button>
 <div class="slideButtons line">${sq('slideTrack','prev','Previous track','-1')+sq('slideTrack','next','Next track','1')}</div>
 </section>`:'')+`<div class="quick">${[['Minutes listened',fmt(S.ms/60000),'analytics'],['Active days',fmt(S.days.size),'timeline'],['Tracks',fmt(S.track.length),'track'],['Leading artist',a?.name||'—','artist']].map(([k,v,p])=>`<button data-act="go" data-arg="${p}"><small>${k}</small><b class="cut">${esc(v)}</b></button>`).join('')}</div>`+yearInvite()+
 `<div class="between wrap"><h2>In rotation</h2>${tabs('listView',{track:'Tracks',artist:'Artists',album:'Albums'},listView)}</div><div class="rotation">${rows(S[listView],5)}</div>${goBtn(listView,'View all '+names[listView].toLowerCase())}`+
 journalExtras()+`<details class="card" id="moreStats"><summary>More listening insights</summary>${date(S.first)} – ${date(S.last)} · ${fmt(S.plays)} qualified plays${chart(S.a)}<div class="wrap">${goBtn('dna','Music DNA')+goBtn('analytics','Analytics')+goBtn('ask','Ask Audexify')}</div></details>`
}
let listView='track'
function monthJourney(){
 const months=[...group(S.m,e=>period(e,'month'))]
 if(!months.length)return ''
 return `<div class="travel" tabindex="0" aria-label="Monthly highlights">${months.slice(-120).map(([m,a])=>{
 const r=rank(a)[0]
 return `<button class="card" data-act="month" data-arg="${m}">${cover(r)}<small>${m} · ${dur(sum(a))}</small><b class="cut">${esc(r.name)}</b><small class="cut">${esc(r.artist)}</small></button>`
 }).join('')}</div>`
}
const scrollToSection=id=>$(id).scrollIntoView({behavior:noMotion()?'instant':'smooth'})
const experienceActions={
 welcome:()=>{disposeStory?.();disposeStory=null;closeModal();landing=true;render();window.scrollTo(0,0)},
 toTop:()=>scrollToSection('#welcome'),scrollGuide:()=>scrollToSection('#guide'),features:()=>scrollToSection('#features'),
 sound:soundscape,resume:()=>go('home'),spin:()=>{if(!noMotion())$('#disc').animate([{rotate:'0deg'},{rotate:'360deg'}],{duration:1400,easing:'cubic-bezier(.22,.7,.1,1)'})},
 policy:()=>modal('Your data, your choice',`<p>Audexify reads ZIP and JSON files locally. Reloading clears this session. An optional snapshot saves your history and memories unencrypted in this browser until cleared or evicted.</p><p>Hosting providers receive normal page requests. No tracking or cloud analysis is built in. Downloaded graphics and even redacted files can reveal your listening habits.</p><p>Spotify sign-in opens separate controls. Spotify receives active feature requests, chosen track IDs and catalogue queries. Artwork loads from Spotify when you request it or view the player. Your own cover images stay in memory. Disconnect there to clear the session.</p>${btn('restore','Restore snapshot','timeline')}${btn('clear','Clear workspace','close')}`),
 nerd:()=>{config.nerd=!config.nerd;go('home')},
 moreMenu:()=>modal('Your tools',`<div class="toolGrid">${Object.entries(names).filter(([k])=>!simplePages.includes(k)).map(([k,v])=>btn('go',v,k,'btn',k)).join('')}</div>${btn('connect','Connect Spotify','headphones')+btn('import','Import data','up','btn primary')+btn('welcome','Welcome page','prev','plain')}`),
 slideTrack:n=>{slide=(slide+Number(n)+S.track.length)%S.track.length;const v=S.track[slide];selectedTint=artColour(v.album||v.name);render()},
 listView:k=>{listView=k;render()},
 month:m=>{from=[m+'-01',S.first].sort().at(-1);to=[iso(Date.UTC(+m.slice(0,4),+m.slice(5),0)),S.last].sort()[0];range='custom';go('timeline')},
 pin:k=>{const r=JSON.parse(k),v=S.track.find(t=>t.id===r[1]);actions.addNote();$('#memo').value=v.name+' — '+v.artist+' · ';$('#day').value=v.lastDay;$('#memo').focus()}
}
