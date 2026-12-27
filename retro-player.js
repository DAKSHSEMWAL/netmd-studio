// Tactile retro Hi-Fi / MiniDisc-inspired local audio player wrapping the existing <audio> element.
(()=>{
const dock=document.querySelector('aside.player');
if(!dock||typeof audio==='undefined')return;

// Keep native <audio> hidden so all existing src/play/pause/error hooks work seamlessly.
audio.controls=false;
audio.hidden=true;

const coverBox=node('div',undefined,'rp-cover');
const coverImg=node('img');coverImg.alt='';coverImg.hidden=true;
const discFallback=node('div',undefined,'rp-disc');
discFallback.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#2c2a27"/><circle cx="20" cy="20" r="13" fill="none" stroke="#4d4841" stroke-width="0.8"/><circle cx="20" cy="20" r="9" fill="none" stroke="#4d4841" stroke-width="0.8"/><circle cx="20" cy="20" r="5" fill="#d9d1c2"/><circle cx="20" cy="20" r="2" fill="#1a1917"/></svg>';
coverBox.append(discFallback,coverImg);

const transport=node('div',undefined,'rp-transport');
function svgBtn(label,pathD,cls=''){
  const b=node('button',undefined,'rp-btn '+cls);
  b.type='button';b.title=label;b.setAttribute('aria-label',label);
  b.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="'+pathD+'"/></svg>';
  return b;
}
const prevBtn=svgBtn('Previous local track','M6 6h2v12H6zm3.5 6 8.5 6V6z');
const playPath='M8 5v14l11-7z';
const pausePath='M7 5h4v14H7zm6 0h4v14h-4z';
const playBtn=svgBtn('Play / Pause',playPath,'rp-play');
const nextBtn=svgBtn('Next local track','M16 6h2v12h-2zM6 18l8.5-6L6 6z');
transport.append(prevBtn,playBtn,nextBtn);

// Classic olive-gray MiniDisc LCD strip
const lcd=node('div',undefined,'rp-lcd');
const lcdMetaRow=node('div',undefined,'rp-lcd-meta');
const lcdState=node('span','STOP','rp-lcd-state');
const lcdVu=node('span',undefined,'rp-vu');
for(let i=0;i<5;i++)lcdVu.append(node('i'));
const lcdTime=node('span','0:00 / 0:00','rp-lcd-time');
lcdMetaRow.append(lcdState,lcdVu,lcdTime);

const lcdViewport=node('div',undefined,'rp-lcd-viewport');
const lcdTrack=node('div',undefined,'rp-lcd-track');
const lcdTitle=node('span','Select a song','rp-lcd-title');
const lcdCopy=node('span','','rp-lcd-title');lcdCopy.hidden=true;
lcdTrack.append(lcdTitle,lcdCopy);
lcdViewport.append(lcdTrack);

const scrub=node('input');
scrub.type='range';scrub.min=0;scrub.max=1000;scrub.value=0;scrub.step=1;
scrub.className='rp-scrub';scrub.setAttribute('aria-label','Seek audio');
lcd.append(lcdMetaRow,lcdViewport,scrub);

// Volume & Close
const rightCtrl=node('div',undefined,'rp-right');
const volIcon=svgBtn('Mute / Unmute','M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z');
const volSlider=node('input');
volSlider.type='range';volSlider.min=0;volSlider.max=1;volSlider.step=0.02;
const savedVol=Number(localStorage.getItem('netmd-local-vol'));
const initVol=Number.isFinite(savedVol)&&savedVol>0?Math.min(1,savedVol):0.85;
volSlider.value=String(initVol);
audio.volume=initVol;
audio.muted=false;
volSlider.className='rp-vol';volSlider.setAttribute('aria-label','Local preview volume');
const closeBtn=svgBtn('Close player','M18 6 6 18M6 6l12 12','rp-close');
closeBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
rightCtrl.append(volIcon,volSlider,closeBtn);

dock.classList.add('retro-player');
dock.replaceChildren(coverBox,transport,lcd,rightCtrl,audio);

let lastFile='',lastTitle='',seeking=false;

function currentFileFromSrc(){
  try{
    if(!audio.src)return '';
    const u=new URL(audio.src,location.origin);
    return u.searchParams.get('file')||'';
  }catch(_){return ''}
}

function playableList(){
  // Prefer the active Collection volume playlist if current file belongs to it, then queue, then visible library.
  const cur=currentFileFromSrc();
  if(Array.isArray(window.__netmdActivePlaylist)&&window.__netmdActivePlaylist.length&&window.__netmdActivePlaylist.some(x=>x.file===cur)){
    return window.__netmdActivePlaylist;
  }
  if(Array.isArray(queue)&&queue.length&&queue.some(q=>q.file===cur)){
    return queue.map(q=>({file:q.file,title:q.title}));
  }
  if(Array.isArray(library)&&library.length){
    const vis=typeof visible==='function'?visible():library;
    const list=vis.length?vis:library;
    return list.map(l=>({file:l.file,title:l.name}));
  }
  return [];
}

function playTrackItem(item){
  if(!item||!item.file)return;
  previewLabel.textContent=item.title;
  audio.src='/api/audio?token='+encodeURIComponent(token)+'&file='+encodeURIComponent(item.file);
  audio.play().catch(e=>{if(e.name!=='AbortError')notice(e.message)});
}

function stepTrack(delta){
  const list=playableList();
  if(!list.length)return;
  const cur=currentFileFromSrc();
  const idx=list.findIndex(x=>x.file===cur);
  const nextIdx=idx<0?0:(idx+delta+list.length)%list.length;
  playTrackItem(list[nextIdx]);
}

function updateMarquee(text){
  const clean=String(text||'Local track').replace(/\s*—\s*local source file$/i,'').trim();
  if(clean===lastTitle)return;
  lastTitle=clean;
  lcdTrack.classList.remove('marquee');
  lcdTitle.textContent=clean;
  lcdCopy.textContent=clean;
  lcdCopy.hidden=true;
  requestAnimationFrame(()=>{
    const vpW=lcdViewport.clientWidth||220;
    const textW=lcdTitle.getBoundingClientRect().width;
    if(textW>vpW-6){
      const gap=36;
      const shift=Math.ceil(textW+gap);
      lcdCopy.style.marginLeft=gap+'px';
      lcdCopy.hidden=false;
      lcdTrack.style.setProperty('--rp-shift','-'+shift+'px');
      lcdTrack.style.setProperty('--rp-dur',Math.max(7,(shift/28)+2).toFixed(2)+'s');
      lcdTrack.classList.add('marquee');
    }
  });
}

function updateCover(file){
  if(file===lastFile)return;
  lastFile=file;
  if(!file){coverImg.hidden=true;discFallback.hidden=false;return}
  coverImg.hidden=true;discFallback.hidden=false;
  coverImg.onload=()=>{coverImg.hidden=false;discFallback.hidden=true};
  coverImg.onerror=()=>{coverImg.hidden=true;discFallback.hidden=false};
  coverImg.src='/api/local-cover?token='+encodeURIComponent(token)+'&file='+encodeURIComponent(file);
}

function syncPlayState(){
  const playing=!audio.paused&&!audio.ended&&Boolean(audio.src);
  playBtn.querySelector('path').setAttribute('d',playing?pausePath:playPath);
  lcdState.textContent=playing?'PLAY':(audio.ended?'END':(audio.src?'PAUSE':'STOP'));
  dock.classList.toggle('is-playing',playing);
  const list=playableList();
  prevBtn.disabled=list.length<2;
  nextBtn.disabled=list.length<2;
}

function syncTime(){
  if(seeking)return;
  const cur=audio.currentTime||0,dur=audio.duration||0;
  lcdTime.textContent=fmt(cur)+' / '+(Number.isFinite(dur)&&dur>0?fmt(dur):'—');
  const ratio=Number.isFinite(dur)&&dur>0?Math.round((cur/dur)*1000):0;
  scrub.value=String(ratio);
  scrub.style.setProperty('--pct',(ratio/10)+'%');
}

playBtn.onclick=()=>{
  if(!audio.src){stepTrack(0);return}
  if(audio.paused)audio.play().catch(e=>{if(e.name!=='AbortError')notice(e.message)});
  else audio.pause();
};
prevBtn.onclick=()=>stepTrack(-1);
nextBtn.onclick=()=>stepTrack(1);
closeBtn.onclick=()=>{
  audio.pause();audio.removeAttribute('src');audio.load();
  lastFile='';lastTitle='';dock.hidden=true;syncPlayState();
};
volIcon.onclick=()=>{
  audio.muted=!audio.muted;
  volIcon.classList.toggle('muted',audio.muted);
};
volSlider.oninput=()=>{
  audio.volume=Number(volSlider.value);
  audio.muted=audio.volume===0;
  volIcon.classList.toggle('muted',audio.muted);
  localStorage.setItem('netmd-local-vol',String(audio.volume));
};
scrub.oninput=()=>{
  seeking=true;
  scrub.style.setProperty('--pct',(Number(scrub.value)/10)+'%');
  const dur=audio.duration||0;
  if(Number.isFinite(dur)&&dur>0)lcdTime.textContent=fmt((Number(scrub.value)/1000)*dur)+' / '+fmt(dur);
};
scrub.onchange=()=>{
  const dur=audio.duration||0;
  if(Number.isFinite(dur)&&dur>0)audio.currentTime=(Number(scrub.value)/1000)*dur;
  seeking=false;
};

audio.addEventListener('loadstart',()=>{
  dock.hidden=false;
  const f=currentFileFromSrc();
  updateCover(f);
  updateMarquee(previewLabel.textContent||f.split(/[\\/]/).pop()||'Local track');
  syncPlayState();
  syncTime();
});
audio.addEventListener('play',()=>{updateMarquee(previewLabel.textContent);syncPlayState()});
audio.addEventListener('pause',syncPlayState);
audio.addEventListener('loadedmetadata',syncTime);
audio.addEventListener('timeupdate',syncTime);
audio.addEventListener('error',()=>{
  const err=audio.error;
  lcdState.textContent='ERR';
  lastTitle='';
  lcdTitle.textContent=err?'Cannot decode audio (code '+err.code+')':'Audio load error';
  dock.classList.remove('is-playing');
});
audio.addEventListener('ended',()=>{
  const list=playableList();
  const cur=currentFileFromSrc();
  const idx=list.findIndex(x=>x.file===cur);
  if(idx>=0&&idx+1<list.length)playTrackItem(list[idx+1]);
  else syncPlayState();
});
syncPlayState();
})();
