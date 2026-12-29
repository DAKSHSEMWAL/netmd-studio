// Group the existing controls into views. Device actions stay in the original handlers.
(()=>{
const main=document.querySelector('main'), one=s=>document.querySelector(s);
const icons={
  brand:'M3 2h18v20H3z M6 5h12v4H6z M16 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M12 15v2',
  Collection:'M3 4h4v16H3z M11 4v16 M15 5l4-1 3 15-4 1z',
  Fetch:'M12 3v12 M7 10l5 5 5-5 M4 16v4h16v-4',
  Record:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  Walkman:'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2 M8 6h8v4H8z M9 16h6 M12 13v6',
  Sessions:'M3 4v6h6 M3 10a9 9 0 1 1 2 8 M12 7v5l3 2',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  plus:'M3 5h13 M3 10h13 M3 15h7 M17 13v9 M12.5 17.5h9',
  download:'M12 3v12 M7 10l5 5 5-5 M4 16v4h16v-4',
  refresh:'M20 4v6h-6 M20 10a8 8 0 1 0-1 7',
  play:'M7.5 4.5l12 7.5-12 7.5z', close:'M6 6l12 12 M18 6L6 18',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',
  save:'M5 3h14v18l-7-5-7 5z', list:'M4 6h1 M9 6h11 M4 12h1 M9 12h11 M4 18h1 M9 18h11',
  image:'M4 5h16v14H4z M8 10h.01 M4 16l5-5 4 4 3-3 4 4'
};
function ico(k){
  const el=node('span',undefined,'ico');el.setAttribute('aria-hidden','true');
  el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';return el
}
function button(label,key,fn,cls=''){
  const b=node('button',undefined,cls);b.append(ico(key));if(!cls.includes('square'))b.append(label);
  b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;return b
}
// Original panoramic harbour illustration. Position each miniature independently.
function harbour(){
  let seed=3184;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  let art='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="xMidYMid slice"><defs>'+
  '<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#29245c"/><stop offset=".28" stop-color="#975b9b"/><stop offset=".52" stop-color="#fd8587"/><stop offset=".77" stop-color="#ffc087"/></linearGradient>'+
  '<linearGradient id="bay" x2="0" y2="1"><stop stop-color="#b56489"/><stop offset=".33" stop-color="#593e7d"/><stop offset="1" stop-color="#201f4b"/></linearGradient>'+
  '<linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fff4ba"/><stop offset="1" stop-color="#ff987b"/></linearGradient>'+
  '<radialGradient id="glow"><stop stop-color="#ffa177" stop-opacity=".88"/><stop offset="1" stop-color="#ff836c" stop-opacity="0"/></radialGradient></defs>';
  function rect(x,y,w,h,c,o=1){art+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" opacity="'+o+'"/>'}
  function line(x,y,a,b,c,w=1){art+='<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+c+'" stroke-width="'+w+'"/>'}
  function circle(x,y,r,c,s='none',w=1){art+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'}
  function path(d,c){art+='<path d="'+d+'" fill="'+c+'"/>'}
  rect(0,0,900,300,'url(#sky)');circle(567,148,214,'url(#glow)');
  for(let i=0;i<115;i++)circle(~~(rnd()*900),~~(rnd()*94),rnd()>.92?1:.48,'#ffe9d9');
  circle(567,144,70,'url(#sun)');
  for(let j=0;j<9;j++)rect(496,136+j*6,142,1+j*.24,'#fe8c83',.77);
  for(let i=0;i<37;i++){let x=~~(rnd()*900),y=~~(rnd()*106)+56;rect(x,y,~~(rnd()*107)+13,rnd()*1.6+.4,'#ffd6b8',.33)}
  for(let l=0;l<2;l++)for(let x=0;x<900;){
    let w=~~(rnd()*24)+6,h=~~(rnd()*49)+8+(l?0:14),y=227-h;
    rect(x,y,w,h,l?'#624070':'#ab597c');rect(x+w*.3,y-4,w*.5,5,l?'#624070':'#ab597c');
    if(rnd()>.5)line(x+3,y,x+3,y-10,'#884875');x+=w+1
  }
  // Bay bridge
  for(const x of [300,449,598]){
    path('M'+x+' 227l5 -98h4l5 98z','#352d59');
    for(let a=1;a<=9;a++)for(let d of [-1,1])line(x+7,129+a*3,x+7+8*a*d,202,'#42315f',.85);
    circle(x+7,129,1.6,'#ffdab0')
  }
  rect(205,201,484,5,'#2e2854');for(let x=242;x<656;x+=9)rect(x,200,2,1.4,'#ffcd9d');
  const tower=(x,y,w,c,style=0)=>{
    rect(x,y,w,229-y,c);rect(x+3,y-4,w*.55,5,c);
    if(style){rect(x+5,y-8,w-10,8,c);line(x+w/2,y,x+w/2,y-23,c,2);circle(x+w/2,y-23,1.3,'#ff7c8a')}
    rect(x+w-4,y,4,229-y,'#f87c95',.31);
    for(let yy=y+4;yy<224;yy+=6)for(let xx=x+3;xx<x+w-4;xx+=5)if(rnd()>.46)rect(xx,yy,3,1.7,['#ffce92','#f38094','#9084ce','#ffd4a9'][~~(rnd()*4)],.88);
  };
  for(let x=4;x<430;x+=26)tower(x,127+~~(rnd()*84),27,'#312b57',rnd()>.6);
  tower(754,116,41,'#382954',1);tower(801,73,38,'#25214c',1);tower(841,108,36,'#1e2148');tower(878,124,26,'#21224a',1);
  // Landmark Tower and stepped waterfront
  path('M702 223L711 70L716 68L716 55L744 55L744 68L749 70L757 223Z','#211e45');
  rect(723,60,14,156,'#463263');rect(716,55,28,2,'#f8a59a');
  for(let y=74;y<216;y+=5){rect(715,y,6,1.6,'#f6a58e',.8);rect(725,y,10,1.6,'#e28697',.6);if(rnd()>.28)rect(739,y,6,1.6,'#ffdb9e')}
  for(const x of [716,744]){line(x,55,x,45,'#281d4a',1.5);circle(x,45,1.5,'#ff8898')}
  for(let j=0;j<3;j++){let x=655+j*19,y=155-j*14;tower(x,y,20,'#31254f');rect(x,y,20,2,'#ffb399')}
  // Cosmo Clock wheel
  const cx=614,cy=165,r=49;
  for(let a=0;a<48;a++){
    const angle=a*Math.PI/24,x=cx+Math.cos(angle)*r,y=cy+Math.sin(angle)*r;
    line(cx,cy,x,y,a%3?'#80416c':'#f78a99',.95);
    circle(x,y,1.9,'#382350');circle(x,y-1,1.1,'#ffdfac')
  }
  for(let rr of [44,48,13])circle(cx,cy,rr,'none','#502754',1.6);
  circle(cx,cy,45.5,'none','#ffbe9b',1.2);circle(cx,cy,7,'#ffbf9e','#44234e',3);
  for(let d of [-1,1])line(cx,cy+3,cx+d*21,224,'#33234c',4);
  for(let x=380;x<900;x+=18)tower(x,207+~~(rnd()*18),20,'#201d43');
  rect(0,225,900,75,'url(#bay)');rect(0,224,900,5,'#171a37');
  for(let i=0;i<440;i++){
    const y=230+~~(rnd()*70),x=~~(rnd()*900),c=Math.abs(x-557)<(y-204)*.95?'#ffa18e':rnd()>.6?'#e07d9e':'#1d1c4a';
    rect(x,y,~~(rnd()*32)+2,rnd()*1.8+.4,c,rnd()*.65+.24)
  }
  for(let x of [422,468,528,562,587,613,674,727,806,851])for(let i=0;i<13;i++)rect(x+~~(rnd()*14),230+~~(rnd()*58),~~(rnd()*11)+2,1.6,'#ffc59a',.64);
  path('M900 259L852 265L830 270L789 270L776 276L739 277L727 285L679 286L653 300H900Z','#171732');
  for(let x of [815,865]){line(x,278,x,236,'#191731',2);line(x,236,x-9,236,'#191731',2);circle(x-9,238,2,'#ffcc95')}
  return art+'</svg>'
}
const artworkDefs=node('div');
artworkDefs.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
artworkDefs.innerHTML=harbour().replace('slice">','slice"><g id="skyline">').replace('</svg>','</g></svg>');
document.body.append(artworkDefs);
function artwork(i,cls){
  const el=node('div',undefined,cls);
  el.setAttribute('aria-hidden','true');
  el.innerHTML='<svg viewBox="0 0 900 300" preserveAspectRatio="none"><use href="#skyline"/></svg>';
  el.style.setProperty('--shift',[158,292,215,42,0][i%5]+'deg');
  el.style.setProperty('--crop',[45,93,65,79,74][i%5]+'%');return el
}
const nav=node('nav'),header=one('header'),brand=node('h1','NetMD'),device=node('button',undefined,'device');
brand.prepend(ico('brand'));brand.append(node('span','Studio'));header.replaceChildren(brand,nav,device);
const views={},tabs={};
function openView(name){
  for(const key of Object.keys(views)){views[key].hidden=key!==name;tabs[key].setAttribute('aria-pressed',String(key===name))}
  document.body.dataset.view=name;updateStatus();window.scrollTo(0,0);if(name==='Collection')revealVolume();if(name==='Walkman'&&typeof window.__netmdRefreshLcd==='function')window.__netmdRefreshLcd()
}
for(const key of ['Collection','Fetch','Record','Walkman','Sessions']){
  const v=views[key]=node('div',undefined,'view');v.id=key.toLowerCase()+'View';
  tabs[key]=button(key,key,()=>openView(key));nav.append(tabs[key]);main.append(v);
  if(key!=='Collection'&&key!=='Fetch')v.append(node('div',undefined,'view-head'));
  if(key!=='Collection'&&key!=='Fetch')v.firstChild.append(node('h2',key));
}
const fetchDot=node('span',undefined,'nav-dot');fetchDot.hidden=true;tabs.Fetch.append(fetchDot);
window.__netmdUpdateDownloadBadge=active=>{fetchDot.hidden=!active};
window.__netmdViews=views;
window.__netmdOpenView=openView;
window.__netmdIcon=ico;
device.onclick=()=>openView('Walkman');device.title='Walkman controls';
const hero=one('.hero'),contents=one('.disc-list'),log=one('.logbox');
main.prepend($('notice'),$('status'));contents.open=log.open=true;
const recDiscBar=node('div',undefined,'rec-disc-bar'),recDiscInfo=node('div',undefined,'rec-disc-info');
const recLcd=node('div',undefined,'rec-lcd'),recLcdTop=node('div','NET MD · LP2','rec-lcd-top'),recLcdVp=node('div',undefined,'rec-lcd-vp'),recLcdTrack=node('div',undefined,'rec-lcd-track'),recLcdMain=node('span','NO DISC','rec-lcd-main'),recLcdCopy=node('span','','rec-lcd-main');
recLcdCopy.hidden=true;recLcdTrack.append(recLcdMain,recLcdCopy);recLcdVp.append(recLcdTrack);recLcd.append(recLcdTop,recLcdVp);
const recDiscDot=node('span',undefined,'rec-disc-dot'),recDiscText=node('span','No disc connected');
const recDiscActions=node('div',undefined,'row');recDiscActions.style.gap='8px';
const recConnectBtn=node('button','Connect / reload disc','primary');recConnectBtn.type='button';recConnectBtn.onclick=()=>act('inspect');
const recDisconnectBtn=node('button','Disconnect','ghost');recDisconnectBtn.type='button';recDisconnectBtn.onclick=()=>act('disconnect');
recDiscInfo.append(recLcd,recDiscDot,recDiscText);
recDiscActions.append(recConnectBtn,recDisconnectBtn);
recDiscBar.append(recDiscInfo,recDiscActions);
views.Record.append(recDiscBar,one('.workspace'),diffPanel,one('.bottom'));
let lastRecLcdKey='';
function updateRecLcd(){
  const mode=($('mode')?.value||'lp2').toUpperCase();
  const top=disc?(disc.disc.trackCount+' TRK · '+fmt(disc.disc.left/512)):'NET MD · '+mode;
  const main=disc?((disc.disc.title||'UNTITLED').trim().toUpperCase()):'NO DISC';
  recLcdTop.textContent=top;
  if(main===lastRecLcdKey)return;
  lastRecLcdKey=main;
  recLcdTrack.classList.remove('marquee');
  recLcdMain.textContent=main;
  recLcdCopy.textContent=main;
  recLcdCopy.hidden=true;
  requestAnimationFrame(()=>{
    const vpW=recLcdVp.clientWidth||220;
    const w=recLcdMain.getBoundingClientRect().width;
    if(w>vpW-4){
      const gap=32,shift=Math.ceil(w+gap);
      recLcdCopy.style.marginLeft=gap+'px';
      recLcdCopy.hidden=false;
      recLcdTrack.style.setProperty('--rec-shift','-'+shift+'px');
      recLcdTrack.style.setProperty('--rec-dur',Math.max(5.5,(shift/26)+1.6).toFixed(2)+'s');
      recLcdTrack.classList.add('marquee');
    }
  });
}
views.Walkman.append(hero,playback,contents,$('ex610Shelf'));views.Sessions.append(recoveryPanel,log);
$('title').placeholder='Enter disc title';$('inspect').classList.add('primary');
one('.hero p').textContent='Close other NetMD apps before connecting via USB.';
$('add').classList.add('primary');
const player=node('aside',undefined,'player');
player.append(previewLabel,audio,button('Close preview','close',()=>{audio.pause();audio.removeAttribute('src');audio.load();player.hidden=true},'square'));
player.hidden=true;audio.addEventListener('loadstart',()=>player.hidden=false);document.body.append(player);
const panel=views.Collection,head=node('div',undefined,'collection-head'),search=node('input'),searchWrap=node('div',undefined,'finder');
search.type='search';search.placeholder='Search collection';search.setAttribute('aria-label','Search collection');searchWrap.append(ico('search'),search);
const save=button('Save disc','save',saveDisc),refresh=button('Refresh catalog','refresh',loadCatalog,'square');
save.id='catalogSave';save.disabled=true;head.append(node('h2','Collection'),searchWrap,refresh,save);
const feedback=node('p','','muted'),feature=node('section',undefined,'feature'),artDrawer=node('section',undefined,'art-drawer'),split=node('div',undefined,'split'),vols=node('div',undefined,'volumes'),detail=node('section',undefined,'detail');
artDrawer.hidden=true;
feedback.setAttribute('role','status');split.append(vols,detail);panel.append(head,feedback,feature,artDrawer,split);
let rows=[],current=null,active=null,libraryRef=null,queueButton=null,artOpenFor=null,artVersion=Date.now();
function coverUrl(v){return v&&v.coverFile?'/api/artwork?token='+encodeURIComponent(token)+'&id='+encodeURIComponent(v.id)+'&v='+artVersion:''}
function renderArtDrawer(v,localFiles){
  artDrawer.replaceChildren();
  if(artOpenFor!==v.id){artDrawer.hidden=true;return}
  artDrawer.hidden=false;
  const top=node('div',undefined,'row');top.style.justifyContent='space-between';
  top.append(node('h3','Fetch album art & metadata'),button('Close','close',()=>{artOpenFor=null;artDrawer.hidden=true},'ghost'));
  const form=node('div',undefined,'row');form.style.gap='8px';
  const input=node('input');input.type='search';input.style.flex='1 1 240px';input.placeholder='Artist, album, or track name';
  const first=v.tracks[0];
  input.value=first?(first.artist&&first.song?first.artist+' '+first.song:first.title):clean(v.title);
  const searchBtn=node('button','Search','primary');searchBtn.type='button';
  const status=node('small','Searches iTunes first, then MusicBrainz / Cover Art Archive. Saved locally for offline use.','muted');
  const resultsBox=node('div',undefined,'art-grid');
  form.append(input,searchBtn);
  if(localFiles.length){
    const embedBtn=node('button','Use embedded track art','ghost');embedBtn.type='button';
    embedBtn.onclick=async()=>{
      embedBtn.disabled=true;status.textContent='Extracting cover from '+localFiles[0].name+'…';
      try{
        const res=await api('metadata/apply-local-cover',{volumeId:v.id,file:localFiles[0].file});
        rows=res.catalog;artVersion=Date.now();artOpenFor=null;render();
        feedback.textContent='Saved embedded cover art for '+v.title+'.';
      }catch(e){status.textContent=e.message;embedBtn.disabled=false}
    };
    form.append(embedBtn);
  }
  async function runSearch(){
    const q=input.value.trim();if(!q)return;
    searchBtn.disabled=true;status.textContent='Searching album metadata…';resultsBox.replaceChildren();
    try{
      const data=await api('metadata/search',{query:q});
      if(!data.results?.length){status.textContent='No matching covers found. Try a shorter artist or album name.';return}
      status.textContent=data.results.length+' match'+(data.results.length===1?'':'es')+' found.';
      for(const r of data.results){
        const card=node('div',undefined,'art-card');
        const img=node('img');img.src=r.artworkUrl;img.alt=r.album||r.title||'Album cover';img.loading='lazy';
        img.onerror=()=>{img.style.visibility='hidden'};
        const meta=[r.artist,r.year,r.source].filter(Boolean).join(' · ');
        const useBtn=node('button','Use cover');useBtn.type='button';
        useBtn.onclick=async()=>{
          useBtn.disabled=true;useBtn.textContent='Saving…';
          try{
            const res=await api('metadata/apply-cover',{volumeId:v.id,artworkUrl:r.artworkUrl,source:r.source,album:r.album,artist:r.artist,year:r.year});
            rows=res.catalog;artVersion=Date.now();artOpenFor=null;render();
            feedback.textContent='Saved album art for '+v.title+'.';
          }catch(e){status.textContent=e.message;useBtn.disabled=false;useBtn.textContent='Use cover'}
        };
        card.append(img,node('strong',r.album||r.title||'Untitled'),node('small',meta),useBtn);
        resultsBox.append(card);
      }
    }catch(e){status.textContent=e.message}finally{searchBtn.disabled=false}
  }
  searchBtn.onclick=runSearch;
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();runSearch()}};
  artDrawer.append(top,form,status,resultsBox);
}
const clean=s=>s.replace(/^\d+\s*[-–—]\s*/,'').trim();
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s*[-–—]\s*unknown artist$/,'').replace(/[^\p{L}\p{N}]/gu,'');
const total=v=>v.tracks.every(t=>Number.isFinite(t.duration))?v.tracks.reduce((s,t)=>s+t.duration,0):NaN;
const runtime=v=>{const t=Math.round(total(v)/60)*60;return !Number.isFinite(t)?'':(t>=3600?Math.floor(t/3600)+'h ':'')+Math.floor(t%3600/60)+'m'};
const count=(n,word='track')=>n+' '+word+(n===1?'':'s');
function findFile(t,volumeTitle,trackIdx){
  const parts=t.title.split(/\s+[-–—]\s+/),keys=[norm(t.title)];
  if(parts.length===2)keys.push(norm(parts[1]+' '+parts[0]));
  if(t.song)keys.push(norm(t.song));
  const exact=library.filter(l=>keys.includes(norm(l.name))||keys.includes(norm(clean(l.name))));
  if(exact.length===1)return exact[0];
  if(volumeTitle){
    const folderKey=norm(clean(volumeTitle));
    const inFolder=library.filter(l=>norm(clean(l.folder))===folderKey);
    const hit=inFolder.filter(l=>keys.includes(norm(l.name))||keys.includes(norm(clean(l.name))));
    if(hit.length===1)return hit[0];
    if(t.song){
      const songKey=norm(t.song);
      const songHit=inFolder.filter(l=>norm(clean(l.name)).includes(songKey));
      if(songHit.length===1)return songHit[0];
    }
    if(Number.isInteger(trackIdx)){
      const prefix=String(trackIdx+1).padStart(2,'0');
      const numHit=inFolder.filter(l=>new RegExp('^0*'+String(trackIdx+1)+'\\s*[-._\\s]').test(l.name)&&!inFolder.some(x=>x!==l&&x.name.startsWith(prefix+' ')));
      if(numHit.length===1)return numHit[0];
    }
  }
  return null;
}
function preview(t,f,playlist){
  if(Array.isArray(playlist)&&playlist.length)window.__netmdActivePlaylist=playlist;
  previewLabel.textContent=t.title;audio.src='/api/audio?token='+encodeURIComponent(token)+'&file='+encodeURIComponent(f.file);audio.play().catch(e=>{if(e.name!=='AbortError')notice(e.message)})
}
async function enqueue(files){
  if(busy||adding)return;
  const fresh=[...new Set(files.map(f=>f.file))].filter(f=>!queue.some(q=>q.file===f));
  if(!fresh.length){openView('Record');return}
  try{
    adding=true;stats();const probed=await api('probe',{files:fresh});
    if(busy)throw Error('A recording started. Add the tracks when it finishes.');
    queue.push(...probed.filter(t=>!queue.some(q=>q.file===t.file)));persist();openView('Record')
  }catch(e){notice(e.message)}finally{adding=false;stats()}
}
function download(v){
  const text=[v.title,v.kind==='disc'?'Captured disc':'Playlist · estimated times','',...v.tracks.map((t,i)=>String(i+1).padStart(2,'0')+'. '+t.title+'   '+fmt(Math.round(t.duration)))].join('\n');
  const url=URL.createObjectURL(new Blob([text+'\n'],{type:'text/plain;charset=utf-8'})),a=node('a');
  a.href=url;a.download=v.title.replace(/[<>:"/\\|?*]/g,'')+' - Tracklist.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function revealVolume(){
  const selected=vols.querySelector('[aria-pressed=true]');
  if(selected&&vols.scrollWidth>vols.clientWidth)vols.scrollLeft=selected.offsetLeft-(vols.clientWidth-selected.offsetWidth)/2
}
vols.onscroll=()=>vols.style.setProperty('--scroll',vols.scrollLeft+'px');
const narrow=matchMedia('(max-width:740px)');
narrow.addEventListener('change',revealVolume);
function render(){
  const q=search.value.trim().toLowerCase(),match=s=>s.toLowerCase().includes(q);
  const filtered=rows.filter(v=>match(v.title)||v.tracks.some(t=>match(t.title)));
  active=filtered.find(v=>v.id===current)||filtered[0];queueButton=null;
  vols.replaceChildren();feature.replaceChildren();detail.replaceChildren();feature.hidden=split.hidden=!active;
  if(!active){feedback.textContent=q?'No matches. Try another artist, song or volume.':'Save a connected disc to start your collection.';return}
  feedback.textContent='';
  const vh=node('div',undefined,'sectionhead');vh.append(node('h3','Volumes'),node('span',String(filtered.length),'badge'));vols.append(vh);
  for(const v of filtered){
    const i=rows.indexOf(v),card=node('button',undefined,'volume'),label=node('span',undefined,'vlabel');
    label.append(node('strong',clean(v.title)),node('small',count(v.tracks.length)+' · '+runtime(v)));
    const thumb=coverUrl(v)?(()=>{const box=node('div',undefined,'cover'),img=node('img');img.src=coverUrl(v);img.alt='';box.append(img);return box})():artwork(i,'cover');
    card.append(thumb,label,node('span',String(i+1).padStart(2,'0'),'index'));
    card.setAttribute('aria-label','Open '+v.title);card.setAttribute('aria-pressed',String(active===v));
    card.onclick=()=>{current=v.id;if(artOpenFor&&artOpenFor!==v.id)artOpenFor=null;render()};vols.append(card)
  }
  revealVolume();
  const v=active,i=rows.indexOf(v),copy=node('div',undefined,'copy'),actions=node('div',undefined,'row');
  const tracks=v.tracks.map((t,idx)=>({t,i:idx,file:findFile(t,v.title,idx)})),local=tracks.filter(r=>r.file).map(r=>r.file);
  const localPlaylist=tracks.filter(r=>r.file).map(r=>({file:r.file.file,title:r.t.title}));
  const eyebrow=node('div','VOL. '+String(i+1).padStart(2,'0')+'  ·  '+(v.kind==='disc'?'Saved disc':'Playlist'),'eyebrow');
  copy.append(eyebrow,node('h2',clean(v.title)),node('div',[count(tracks.length),runtime(v),local.length+' on this PC'].filter(Boolean).join('   ·   '),'meta'));
  if(localPlaylist.length){
    const playAllBtn=button('Play','play',()=>preview({title:localPlaylist[0].title},{file:localPlaylist[0].file},localPlaylist),'primary');
    actions.append(playAllBtn);
  }
  queueButton=button('Queue '+local.length+' local '+(local.length===1?'track':'tracks'),'plus',()=>enqueue(local),localPlaylist.length?'glass':'primary');
  queueButton.disabled=busy||adding||!local.length;
  if(local.length)actions.append(queueButton);
  const importBtn=button('Import URLs','Fetch',()=>{
    if(typeof window.__netmdOpenFetchFolder==='function')window.__netmdOpenFetchFolder(v.title);
    else openView('Fetch');
  },v.kind==='playlist'&&!local.length?'primary':'glass');
  actions.append(importBtn);
  actions.append(button('Album art','image',()=>{artOpenFor=artOpenFor===v.id?null:v.id;renderArtDrawer(v,local)},'glass'));
  actions.append(button('Export list','download',()=>download(v),'glass'));copy.append(actions);
  feature.append(artwork(i,'panorama'),copy);
  if(coverUrl(v)){
    const hc=node('div',undefined,'hero-cover'),img=node('img');
    img.src=coverUrl(v);img.alt=clean(v.title)+' cover art';hc.append(img);feature.append(hc);
  }
  renderArtDrawer(v,local);
  const dh=node('div',undefined,'sectionhead'),legend=node('span','On this PC','legend');
  dh.append(node('h3','Tracklist'),legend);detail.append(dh);
  const table=node('div',undefined,'tracklist'),th=node('div',undefined,'columns');
  th.append(node('span','#'),node('span','Title'),node('span','Artist'),ico('clock'));table.append(th);
  for(const {t,i,file} of tracks){
    if(!match(v.title)&&!match(t.title))continue;
    const tr=node('div',undefined,'songline'),parts=t.title.replace(/ - Unknown Artist$/i,'').split(/\s+[-–—]\s+/);
    const reverse=file?norm(parts.at(-1)+parts[0])===norm(file.name):
      v.id==='01'&&!/^(Tears For Fears|Platinum Best)/.test(t.title)||v.id==='02'&&/^(SEXY ROBOT|First Light|Yume no Tsuzuki|Midnight Driver|Adventure|Tokai|Chinese Restaurant|I'm in Love)\b/i.test(t.title);
    const artist=t.artist||(parts.length>1?(reverse?parts.pop():parts.shift()):''),name=t.song||parts.join(' - ');
    const song=node('span',name,'songtitle');song.title=t.title;
    tr.append(node('span',String(i+1).padStart(2,'0'),'index'));
    if(file){tr.classList.add('local');song.append(button('Play '+t.title+' on PC','play',()=>preview(t,file,localPlaylist),'square listen'))}
    tr.append(song,node('span',artist||'—','artist'),node('span',fmt(Math.round(t.duration)),'time'));table.append(tr)
  }
  detail.append(table)
}
async function loadCatalog(){
  try{rows=await api('catalog');if(current===null)current=(rows.findLast(v=>v.kind==='playlist')||rows.at(-1))?.id;render()}
  catch(e){feedback.textContent='Catalog unavailable. '+e.message}
}
async function saveDisc(){
  if(busy||!disc)return;
  const d=disc.disc;let title=d.title?.trim();
  if(!title){openView('Walkman');notice('Name the connected disc before saving its list.');$('title').focus();return}
  if(rows.some(v=>v.kind==='playlist'&&norm(clean(v.title))===norm(clean(title))))title=title.slice(0,113)+' (disc)';
  save.disabled=true;
  try{
    rows=await api('catalog',{title,tracks:d.groups.flatMap(g=>g.tracks.map(t=>({title:t.title||'Untitled',duration:t.duration/512})))});
    search.value='';current=rows.find(v=>norm(clean(v.title))===norm(clean(title)))?.id;render();feedback.textContent='Saved '+title+' to this PC.'
  }catch(e){notice(e.message)}finally{save.disabled=busy||!disc}
}
search.oninput=render;
function updateStatus(){ $('status').hidden=!busy&&!$('status').classList.contains('error')&&(document.body.dataset.view==='Collection'||document.body.dataset.view==='Fetch') }
const oldStats=stats;stats=function(){
  oldStats();save.disabled=busy||!disc;
  device.classList.toggle('online',!!disc);device.textContent=disc?.device||'Connect Walkman';
  recDiscBar.classList.toggle('online',!!disc);
  recConnectBtn.disabled=busy;
  recConnectBtn.className=disc?'':'primary';
  recDisconnectBtn.hidden=!disc;
  recDisconnectBtn.disabled=busy||!disc;
  if(disc){
    const d=disc.disc;
    recDiscText.replaceChildren(node('strong',d.title||'Untitled MiniDisc'),document.createTextNode(' · '+d.trackCount+' track'+(d.trackCount===1?'':'s')+' · '+fmt(d.left/512)+' SP remaining'));
  }else{
    recDiscText.textContent='No disc connected';
  }
  updateRecLcd();
  if(library!==libraryRef){libraryRef=library;if(rows.length)render()}
  if(queueButton)queueButton.disabled=busy||adding;
  updateStatus();
};
openView('Collection');loadCatalog()
})();
