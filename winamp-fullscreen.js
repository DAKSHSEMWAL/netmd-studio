// Full-screen era-authentic 2004 Sony / Braun digital MiniDisc player with real Web Audio visualizer, 10-band EQ, and track list.
(()=>{
const dock=document.querySelector('aside.player.retro-player');
if(!dock||typeof audio==='undefined')return;

// Add expand button right next to the close button on the bottom retro player
const rightCtrl=dock.querySelector('.rp-right');
const closeSmall=dock.querySelector('.rp-close');
const expandBtn=node('button',undefined,'rp-btn rp-expand');
expandBtn.type='button';
expandBtn.title='Full-screen digital player (F)';
expandBtn.setAttribute('aria-label','Open full-screen digital player');
expandBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
if(rightCtrl&&closeSmall)rightCtrl.insertBefore(expandBtn,closeSmall);
else if(rightCtrl)rightCtrl.append(expandBtn);

// Overlay DOM
const overlay=node('div',undefined,'wa-overlay');
overlay.hidden=true;
overlay.setAttribute('role','dialog');
overlay.setAttribute('aria-modal','true');
overlay.setAttribute('aria-label','Digital MiniDisc full-screen player');

const rack=node('div',undefined,'wa-rack');

// --- Window 1: Main Brushed-Aluminum Digital Player Deck ---
const mainWin=node('section',undefined,'wa-win');
const mainBar=node('div',undefined,'wa-titlebar');
const titleText=node('span','NET MD · DIGITAL PLAYER','wa-tb-title');
const tbBtns=node('div',undefined,'wa-tb-btns');
const blBtn=node('button','LIGHT','wa-tb-light');blBtn.type='button';blBtn.title='Cycle LCD backlight (Reflective / Amber / Ice Blue)';blBtn.setAttribute('aria-label','Cycle LCD backlight');
const waClose=node('button','×','wa-tb-btn');waClose.type='button';waClose.title='Exit full-screen (Esc)';waClose.setAttribute('aria-label','Close full-screen player');
tbBtns.append(blBtn,waClose);
mainBar.append(titleText,tbBtns);

const displayRow=node('div',undefined,'wa-display-row');
const vizWrap=node('div',undefined,'wa-viz-wrap');
const timeBox=node('div','00:00','wa-time');
const canvas=node('canvas',undefined,'wa-canvas');canvas.width=192;canvas.height=56;
canvas.title='Click to toggle Spectrum / Oscilloscope';
vizWrap.append(timeBox,canvas);

const infoCol=node('div',undefined,'wa-info-col');
const marqueeBox=node('div',undefined,'wa-marquee-box');
const marqueeTrack=node('div',undefined,'wa-marquee-track');
const waTitle=node('span','READY','wa-marquee-text');
const waTitleCopy=node('span','','wa-marquee-text');waTitleCopy.hidden=true;
marqueeTrack.append(waTitle,waTitleCopy);
marqueeBox.append(marqueeTrack);

const specRow=node('div',undefined,'wa-spec-row');
const kbpsBadge=node('span','FLAC','wa-badge');
const khzBadge=node('span','48 kHz','wa-badge');
const stereoBadge=node('span','STEREO','wa-stereo');
const eqToggle=node('button','EQ','wa-mini-toggle');eqToggle.type='button';eqToggle.setAttribute('aria-pressed','false');
const plToggle=node('button','LIST','wa-mini-toggle');plToggle.type='button';plToggle.setAttribute('aria-pressed','true');
specRow.append(kbpsBadge,khzBadge,stereoBadge,eqToggle,plToggle);

const artThumb=node('div',undefined,'wa-art');
const artImg=node('img');artImg.alt='';artImg.hidden=true;
const artPlaceholder=node('span','MD','wa-art-empty');
artThumb.append(artPlaceholder,artImg);

const infoTop=node('div',undefined,'wa-info-top');
const infoText=node('div',undefined,'wa-info-text');
infoText.append(marqueeBox,specRow);
infoTop.append(infoText,artThumb);

const volBalRow=node('div',undefined,'wa-slider-row');
const volLabel=node('span','VOL','wa-sl-label');
const waVol=node('input');waVol.type='range';waVol.min=0;waVol.max=1;waVol.step=0.02;waVol.value=String(audio.volume);waVol.className='wa-slider wa-vol-sl';waVol.setAttribute('aria-label','Volume');
const waDur=node('span','00:00 / 00:00','wa-sl-label wa-dur');
volBalRow.append(volLabel,waVol,waDur);
infoCol.append(infoTop,volBalRow);
displayRow.append(vizWrap,infoCol);

const waScrub=node('input');waScrub.type='range';waScrub.min=0;waScrub.max=1000;waScrub.value=0;waScrub.step=1;waScrub.className='wa-scrub';waScrub.setAttribute('aria-label','Seek position');

const btnRow=node('div',undefined,'wa-btn-row');
const transportGroup=node('div',undefined,'wa-transport');
function waBtn(label,txt,cls=''){
  const b=node('button',txt,'wa-btn '+cls);b.type='button';b.title=label;b.setAttribute('aria-label',label);return b;
}
const bPrev=waBtn('Previous','|◄');
const bPlay=waBtn('Play','►');
const bPause=waBtn('Pause','||');
const bStop=waBtn('Stop','■');
const bNext=waBtn('Next','►|');
transportGroup.append(bPrev,bPlay,bPause,bStop,bNext);

const modeGroup=node('div',undefined,'wa-mode-group');
const bShuffle=waBtn('Shuffle','SHUF','wa-toggle');bShuffle.setAttribute('aria-pressed','false');
const bRepeat=waBtn('Repeat','REP','wa-toggle');bRepeat.setAttribute('aria-pressed','false');
modeGroup.append(bShuffle,bRepeat);
btnRow.append(transportGroup,modeGroup);

mainWin.append(mainBar,displayRow,waScrub,btnRow);

// --- Window 2: 10-Band Graphic Equalizer ---
const eqWin=node('section',undefined,'wa-win');
eqWin.hidden=true;
const eqBar=node('div',undefined,'wa-titlebar');
eqBar.append(node('span','EQUALIZER · 10-BAND','wa-tb-title'));
const eqBody=node('div',undefined,'wa-eq-body');
const eqCtrlRow=node('div',undefined,'wa-eq-ctrl');
const eqOnBtn=waBtn('Toggle EQ','ON','wa-toggle');eqOnBtn.setAttribute('aria-pressed','true');
const eqPresetsSel=node('select');eqPresetsSel.className='wa-eq-select';eqPresetsSel.setAttribute('aria-label','Equalizer preset');
const EQ_FREQS=[60,170,310,600,1000,3000,6000,12000,14000,16000];
const EQ_LABELS=['60','170','310','600','1K','3K','6K','12K','14K','16K'];
const EQ_PRESETS={
  'Flat':[0,0,0,0,0,0,0,0,0,0],
  'City Pop':[2,2,0,-1,0,2,3,3,2,1],
  'Warm Analog':[3,2,1,0,0,-1,-2,-2,-1,0],
  'Bass Boost':[6,5,3,1,0,0,0,0,0,0],
  'Vocal Crisp':[-1,-1,0,2,4,4,2,1,0,0],
  'Late Night':[2,1,0,0,0,0,-1,-2,-2,-3]
};
for(const name of Object.keys(EQ_PRESETS)){const o=node('option',name);o.value=name;eqPresetsSel.append(o)}
const eqResetBtn=waBtn('Flat preset','FLAT','wa-mini-toggle');
eqCtrlRow.append(eqOnBtn,eqPresetsSel,eqResetBtn);

const eqSlidersWrap=node('div',undefined,'wa-eq-sliders');
const preampWrap=node('div',undefined,'wa-eq-band wa-preamp');
const preampInp=node('input');preampInp.type='range';preampInp.min=-12;preampInp.max=12;preampInp.step=0.5;preampInp.value='0';preampInp.setAttribute('aria-label','Preamp gain');
preampWrap.append(preampInp,node('span','PRE'));
eqSlidersWrap.append(preampWrap);
const bandInputs=EQ_FREQS.map((freq,i)=>{
  const col=node('div',undefined,'wa-eq-band');
  const inp=node('input');inp.type='range';inp.min=-12;inp.max=12;inp.step=0.5;inp.value='0';
  inp.setAttribute('aria-label',EQ_LABELS[i]+' Hz');
  col.append(inp,node('span',EQ_LABELS[i]));
  eqSlidersWrap.append(col);
  return inp;
});
eqBody.append(eqCtrlRow,eqSlidersWrap);
eqWin.append(eqBar,eqBody);

// --- Window 3: Playlist Editor ---
const plWin=node('section',undefined,'wa-win');
const plBar=node('div',undefined,'wa-titlebar');
const plCount=node('span','TRACK LIST (0)','wa-tb-title');
plBar.append(plCount);
const plList=node('div',undefined,'wa-pl-list');
plWin.append(plBar,plList);

rack.append(mainWin,eqWin,plWin);
overlay.append(rack);
document.body.append(overlay);

// --- Web Audio Pipeline (Analyzer + 10-band EQ) ---
let audioCtx=null,analyser=null,sourceNode=null,preampNode=null,eqNodes=[],eqEnabled=true,vizMode='bars',rafId=0,lastPeaks=[],shuffle=false,repeat=false,seeking=false,lastTitleKey='',lastArtFile='';

function ensureWebAudio(){
  if(audioCtx){
    if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
    return true;
  }
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(!Ctx)return false;
  try{
    audioCtx=new Ctx();
    sourceNode=audioCtx.createMediaElementSource(audio);
    preampNode=audioCtx.createGain();
    preampNode.gain.value=dbToGain(Number(preampInp.value)||0);
    eqNodes=EQ_FREQS.map(f=>{
      const filter=audioCtx.createBiquadFilter();
      filter.type='peaking';filter.frequency.value=f;filter.Q.value=1.4;filter.gain.value=0;
      return filter;
    });
    analyser=audioCtx.createAnalyser();
    analyser.fftSize=128;
    analyser.smoothingTimeConstant=0.78;
    let chain=sourceNode;
    chain.connect(preampNode);chain=preampNode;
    for(const n of eqNodes){chain.connect(n);chain=n}
    chain.connect(analyser);
    analyser.connect(audioCtx.destination);
    applyEq();
    if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
    return true;
  }catch(_){return false}
}
function dbToGain(db){return Math.pow(10,db/20)}
function applyEq(){
  if(!preampNode)return;
  preampNode.gain.value=eqEnabled?dbToGain(Number(preampInp.value)||0):1;
  eqNodes.forEach((n,i)=>{n.gain.value=eqEnabled?(Number(bandInputs[i].value)||0):0});
}

let blMode=0; // 0 = reflective olive LCD, 1 = amber EL backlight, 2 = ice-blue EL backlight
const BL_CLASSES=['','bl-amber','bl-blue'];
const BL_PALETTES=[
  {bg:'#9ea896',grid:'#8f9a87',ink:'#283125',peak:'#1b2219'},
  {bg:'#e6c07b',grid:'#d8b068',ink:'#38230a',peak:'#241504'},
  {bg:'#9cc2d4',grid:'#8cb4c8',ink:'#102836',peak:'#091822'}
];
blBtn.onclick=()=>{
  blMode=(blMode+1)%3;
  mainWin.classList.remove('bl-amber','bl-blue');
  if(BL_CLASSES[blMode])mainWin.classList.add(BL_CLASSES[blMode]);
  blBtn.textContent=blMode===0?'LIGHT':(blMode===1?'AMBER':'BLUE');
};
// --- Visualizer (authentic monochrome LCD dot-matrix analyzer) ---
const g=canvas.getContext('2d');
function drawViz(){
  rafId=requestAnimationFrame(drawViz);
  if(overlay.hidden)return;
  const W=canvas.width,H=canvas.height;
  const pal=BL_PALETTES[blMode];
  g.fillStyle=pal.bg;
  g.fillRect(0,0,W,H);
  // Subtle dot-matrix horizontal grid
  g.fillStyle=pal.grid;
  for(let y=0;y<H;y+=4)g.fillRect(0,y,W,1);

  if(vizMode==='scope'){
    const len=analyser?analyser.fftSize:128;
    const buf=new Uint8Array(len);
    if(analyser&&!audio.paused)analyser.getByteTimeDomainData(buf);
    else buf.fill(128);
    g.strokeStyle=pal.ink;g.lineWidth=1.8;g.beginPath();
    for(let i=0;i<len;i++){
      const x=(i/(len-1))*W;
      const y=(buf[i]/255)*H;
      if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
    }
    g.stroke();
    return;
  }

  // Monochrome LCD segmented level bars with subtle peak hold
  const bars=16,bw=Math.floor((W-bars*3)/bars),step=bw+3;
  const data=new Uint8Array(analyser?analyser.frequencyBinCount:32);
  if(analyser&&!audio.paused)analyser.getByteFrequencyData(data);
  if(lastPeaks.length!==bars)lastPeaks=new Array(bars).fill(0);
  for(let i=0;i<bars;i++){
    const idx=Math.min(data.length-1,Math.floor(i*(data.length*0.65)/bars));
    const val=analyser&&!audio.paused?data[idx]/255:0;
    const segs=Math.round(val*11);
    if(segs>=lastPeaks[i])lastPeaks[i]=segs;
    else lastPeaks[i]=Math.max(0,lastPeaks[i]-0.16);
    const x=2+i*step;
    // Faint ghost segments like a real LCD panel
    g.fillStyle=pal.grid;
    for(let s=0;s<11;s++)g.fillRect(x,H-5-s*4.5,bw,3);
    g.fillStyle=pal.ink;
    for(let s=0;s<segs;s++)g.fillRect(x,H-5-s*4.5,bw,3);
    if(lastPeaks[i]>0.3){
      const py=H-5-Math.floor(lastPeaks[i])*4.5;
      g.fillStyle=pal.peak;
      g.fillRect(x,Math.max(2,py),bw,2);
    }
  }
}

function currentFile(){
  try{return audio.src?new URL(audio.src,location.origin).searchParams.get('file')||'':''}catch(_){return ''}
}
function activeList(){
  const cur=currentFile();
  if(Array.isArray(window.__netmdActivePlaylist)&&window.__netmdActivePlaylist.length&&window.__netmdActivePlaylist.some(x=>x.file===cur))return window.__netmdActivePlaylist;
  if(Array.isArray(queue)&&queue.length&&queue.some(q=>q.file===cur))return queue.map(q=>({file:q.file,title:q.title,duration:q.duration}));
  if(Array.isArray(library)&&library.length)return library.map(l=>({file:l.file,title:l.name}));
  return [];
}
function playItem(item){
  if(!item||!item.file)return;
  ensureWebAudio();
  previewLabel.textContent=item.title;
  audio.src='/api/audio?token='+encodeURIComponent(token)+'&file='+encodeURIComponent(item.file);
  audio.play().catch(e=>{if(e.name!=='AbortError')notice(e.message)});
  syncAll();
}
function step(delta){
  const list=activeList();if(!list.length)return;
  const cur=currentFile(),idx=list.findIndex(x=>x.file===cur);
  let nextIdx;
  if(shuffle&&list.length>1){do{nextIdx=Math.floor(Math.random()*list.length)}while(nextIdx===idx)}
  else nextIdx=idx<0?0:(idx+delta+list.length)%list.length;
  playItem(list[nextIdx]);
}
function renderPlaylist(){
  const list=activeList(),cur=currentFile();
  plCount.textContent='TRACK LIST ('+list.length+')';
  plList.replaceChildren();
  if(!list.length){plList.append(node('div','Play any song from Collection or Record to populate the playlist.','wa-pl-empty'));return}
  list.forEach((it,i)=>{
    const row=node('button',undefined,'wa-pl-row'+(it.file===cur?' active':''));row.type='button';
    const name=node('span',String(i+1).padStart(2,'0')+'. '+it.title,'wa-pl-name');
    const dur=node('span',Number.isFinite(it.duration)?fmt(it.duration):'','wa-pl-dur');
    row.append(name,dur);
    row.onclick=()=>playItem(it);
    plList.append(row);
  });
}
function syncMarquee(raw){
  const text=(String(raw||'READY').replace(/\s*—\s*local source file$/i,'').trim()||'READY').toUpperCase();
  if(text===lastTitleKey)return;
  lastTitleKey=text;
  marqueeTrack.classList.remove('marquee');
  waTitle.textContent=text;
  waTitleCopy.textContent=text;
  waTitleCopy.hidden=true;
  requestAnimationFrame(()=>{
    const vp=marqueeBox.clientWidth||220,tw=waTitle.getBoundingClientRect().width;
    if(tw>vp-6){
      const gap=40,shift=Math.ceil(tw+gap);
      waTitleCopy.style.marginLeft=gap+'px';
      waTitleCopy.hidden=false;
      marqueeTrack.style.setProperty('--wa-shift','-'+shift+'px');
      marqueeTrack.style.setProperty('--wa-dur',Math.max(7,(shift/30)+2).toFixed(2)+'s');
      marqueeTrack.classList.add('marquee');
    }
  });
}
function syncArt(file){
  if(file===lastArtFile)return;
  lastArtFile=file;
  if(!file){artImg.hidden=true;artPlaceholder.hidden=false;return}
  artImg.hidden=true;artPlaceholder.hidden=false;
  artImg.onload=()=>{artImg.hidden=false;artPlaceholder.hidden=true};
  artImg.onerror=()=>{artImg.hidden=true;artPlaceholder.hidden=false};
  artImg.src='/api/local-cover?token='+encodeURIComponent(token)+'&file='+encodeURIComponent(file);
}
function syncAll(){
  const cur=currentFile();
  const playing=!audio.paused&&!audio.ended&&Boolean(audio.src);
  const ext=(cur.split('.').pop()||'AUDIO').toUpperCase().slice(0,4);
  kbpsBadge.textContent=ext;
  syncArt(cur);
  syncMarquee(previewLabel.textContent||(cur?cur.split(/[\\/]/).pop():'READY'));
  waVol.value=String(audio.volume);
  const dur=audio.duration||0,ct=audio.currentTime||0;
  timeBox.textContent=fmt(ct).padStart(5,'0');
  waDur.textContent=fmt(ct)+' / '+(Number.isFinite(dur)&&dur>0?fmt(dur):'—');
  if(!seeking){
    const r=Number.isFinite(dur)&&dur>0?Math.round((ct/dur)*1000):0;
    waScrub.value=String(r);
  }
  bPlay.classList.toggle('active',playing);
  bPause.classList.toggle('active',!playing&&Boolean(audio.src)&&ct>0);
  renderPlaylist();
}

function openOverlay(){
  overlay.hidden=false;
  document.body.classList.add('wa-open');
  ensureWebAudio();
  lastTitleKey='';
  syncAll();
  if(!rafId)drawViz();
}
function closeOverlay(){
  overlay.hidden=true;
  document.body.classList.remove('wa-open');
}

// --- Events ---
expandBtn.onclick=openOverlay;
waClose.onclick=closeOverlay;
overlay.addEventListener('click',e=>{if(e.target===overlay)closeOverlay()});
canvas.onclick=()=>{vizMode=vizMode==='bars'?'scope':'bars'};
bPlay.onclick=()=>{ensureWebAudio();if(!audio.src)step(0);else audio.play().catch(e=>{if(e.name!=='AbortError')notice(e.message)})};
bPause.onclick=()=>audio.pause();
bStop.onclick=()=>{audio.pause();audio.currentTime=0;syncAll()};
bPrev.onclick=()=>step(-1);
bNext.onclick=()=>step(1);
bShuffle.onclick=()=>{shuffle=!shuffle;bShuffle.setAttribute('aria-pressed',String(shuffle))};
bRepeat.onclick=()=>{repeat=!repeat;audio.loop=repeat;bRepeat.setAttribute('aria-pressed',String(repeat))};
eqToggle.onclick=()=>{eqWin.hidden=!eqWin.hidden;eqToggle.setAttribute('aria-pressed',String(!eqWin.hidden))};
plToggle.onclick=()=>{plWin.hidden=!plWin.hidden;plToggle.setAttribute('aria-pressed',String(!plWin.hidden))};
eqOnBtn.onclick=()=>{eqEnabled=!eqEnabled;eqOnBtn.setAttribute('aria-pressed',String(eqEnabled));ensureWebAudio();applyEq()};
eqPresetsSel.onchange=()=>{const vals=EQ_PRESETS[eqPresetsSel.value]||EQ_PRESETS.Flat;vals.forEach((v,i)=>bandInputs[i].value=String(v));ensureWebAudio();applyEq()};
eqResetBtn.onclick=()=>{eqPresetsSel.value='Flat';bandInputs.forEach(i=>i.value='0');preampInp.value='0';ensureWebAudio();applyEq()};
preampInp.oninput=()=>{ensureWebAudio();applyEq()};
bandInputs.forEach(inp=>inp.addEventListener('input',()=>{ensureWebAudio();applyEq()}));
waVol.oninput=()=>{
  audio.volume=Number(waVol.value);
  audio.muted=audio.volume===0;
  localStorage.setItem('netmd-local-vol',String(audio.volume));
  const smallVol=dock.querySelector('.rp-vol');if(smallVol)smallVol.value=waVol.value;
};
waScrub.oninput=()=>{seeking=true;const dur=audio.duration||0;if(Number.isFinite(dur)&&dur>0)timeBox.textContent=fmt((Number(waScrub.value)/1000)*dur).padStart(5,'0')};
waScrub.onchange=()=>{const dur=audio.duration||0;if(Number.isFinite(dur)&&dur>0)audio.currentTime=(Number(waScrub.value)/1000)*dur;seeking=false};

audio.addEventListener('timeupdate',()=>{if(!overlay.hidden){const dur=audio.duration||0,ct=audio.currentTime||0;timeBox.textContent=fmt(ct).padStart(5,'0');waDur.textContent=fmt(ct)+' / '+(Number.isFinite(dur)&&dur>0?fmt(dur):'—');if(!seeking)waScrub.value=String(Number.isFinite(dur)&&dur>0?Math.round((ct/dur)*1000):0)}});
audio.addEventListener('play',()=>{if(!overlay.hidden)syncAll()});
audio.addEventListener('pause',()=>{if(!overlay.hidden)syncAll()});
audio.addEventListener('loadstart',()=>{if(!overlay.hidden)syncAll()});

document.addEventListener('keydown',e=>{
  if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(e.key==='Escape'&&!overlay.hidden)closeOverlay();
  if((e.key==='f'||e.key==='F')&&audio.src&&overlay.hidden)openOverlay();
});
})();
