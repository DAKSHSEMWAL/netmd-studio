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
const titleText=node('span','NETMD PLAYER.EXE','wa-tb-title');
const tbBtns=node('div',undefined,'wa-tb-btns');
const skinPillsWrap=node('div',undefined,'wa-skin-pills');
const skinPills={};
for(const [id,lbl] of [['pc','PC'],['md','MD'],['ex610','EX610'],['sb','SB727'],['cd','CD']]){
  const p=node('button',lbl,'wa-skin-pill');p.type='button';
  p.setAttribute('aria-pressed',id==='pc'?'true':'false');
  p.title='Switch to '+lbl+' player skin';
  p.onclick=()=>setSkin(id);
  skinPills[id]=p;skinPillsWrap.append(p);
}
const blBtn=node('button','LIGHT','wa-tb-light');blBtn.type='button';blBtn.title='Cycle LCD backlight (Reflective / Amber / Ice Blue)';blBtn.setAttribute('aria-label','Cycle LCD backlight');
const waClose=node('button','×','wa-tb-btn');waClose.type='button';waClose.title='Exit full-screen (Esc)';waClose.setAttribute('aria-label','Close full-screen player');
tbBtns.append(skinPillsWrap,blBtn,waClose);
mainBar.append(titleText,tbBtns);

// Interactive WM-EX610 dual-face cassette stage (shown when EX610 skin is active)
const exStage=node('div',undefined,'ex610-stage');exStage.hidden=true;
const tplFront=document.getElementById('tplEx610Front');
const tplBack=document.getElementById('tplEx610Back');
function cloneSvgUnique(tpl,prefix){
  const frag=tpl.content.cloneNode(true);
  const svg=frag.querySelector('svg');
  if(!svg)return frag;
  const ids=[];
  svg.querySelectorAll('[id]').forEach(el=>ids.push(el.id));
  if(ids.length){
    let html=svg.innerHTML;
    ids.forEach(oldId=>{
      const newId=prefix+oldId;
      html=html.replaceAll('id="'+oldId+'"','id="'+newId+'"')
               .replaceAll('url(#'+oldId+')','url(#'+newId+')')
               .replaceAll('href="#'+oldId+'"','href="#'+newId+'"');
    });
    svg.innerHTML=html;
  }
  return frag;
}
let exSlot=null,exCasEl=null,exCas3d=null,exCasLabelA=null,exCasLabelB=null,exCasArtA=null,exCasArtB=null,exEjectBtn=null,exFlipBtn=null,exHoldBtn=null,exVolToast=null,exVolToastTimer=0,exEjected=false,exSide='A',exHeld=false,exLastArtFile='',exAnimTimers=[];
function clearExTimers(){while(exAnimTimers.length)clearTimeout(exAnimTimers.pop())}
function playMechSound(kind){
  if(!ensureWebAudio()||!audioCtx||audioCtx.state!=='running')return;
  try{
    const now=audioCtx.currentTime;
    const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
    if(kind==='play'){osc.type='triangle';osc.frequency.setValueAtTime(240,now);osc.frequency.exponentialRampToValueAtTime(95,now+0.045);gain.gain.setValueAtTime(0.06,now);gain.gain.exponentialRampToValueAtTime(0.001,now+0.055)}
    else if(kind==='stop'){osc.type='square';osc.frequency.setValueAtTime(140,now);osc.frequency.exponentialRampToValueAtTime(52,now+0.06);gain.gain.setValueAtTime(0.05,now);gain.gain.exponentialRampToValueAtTime(0.001,now+0.07)}
    else if(kind==='eject'){osc.type='triangle';osc.frequency.setValueAtTime(180,now);osc.frequency.exponentialRampToValueAtTime(360,now+0.05);gain.gain.setValueAtTime(0.055,now);gain.gain.exponentialRampToValueAtTime(0.001,now+0.08)}
    else{osc.type='sine';osc.frequency.setValueAtTime(620,now);osc.frequency.exponentialRampToValueAtTime(280,now+0.025);gain.gain.setValueAtTime(0.035,now);gain.gain.exponentialRampToValueAtTime(0.001,now+0.03)}
    osc.connect(gain);gain.connect(audioCtx.destination);osc.start(now);osc.stop(now+0.09);
  }catch(_){}
}
function showExVolToast(vol){
  if(!exVolToast)return;
  exVolToast.textContent='VOL '+Math.round(vol*100)+'%';
  exVolToast.classList.add('show');
  clearTimeout(exVolToastTimer);
  exVolToastTimer=setTimeout(()=>exVolToast.classList.remove('show'),1050);
}
function sideBounds(){
  const list=activeList();
  const mid=Math.max(1,Math.ceil(list.length/2));
  return {list,mid};
}
function syncCassetteLabel(){
  const {list,mid}=sideBounds();
  const cur=currentFile();
  const idx=list.findIndex(x=>x.file===cur);
  if(idx>=0&&list.length>1)exSide=idx<mid?'A':'B';
  if(exCas3d)exCas3d.classList.toggle('is-side-b',exSide==='B');
  if(exFlipBtn)exFlipBtn.textContent='↺ SIDE '+exSide;
  const rawA=(idx>=0&&idx<mid?previewLabel.textContent:(list[0]?.title||previewLabel.textContent||'SIDE A · MIX'));
  const rawB=(idx>=mid?previewLabel.textContent:(list[mid]?.title||list[0]?.title||'SIDE B · MIX'));
  const clean=s=>String(s||'').replace(/\s*—\s*local source file$/i,'').trim();
  const cA=clean(rawA)||'SIDE A · MIX',cB=clean(rawB)||'SIDE B · MIX';
  if(exCasLabelA)exCasLabelA.textContent=cA.length>18?cA.slice(0,17)+'…':cA;
  if(exCasLabelB)exCasLabelB.textContent=cB.length>18?cB.slice(0,17)+'…':cB;
  const artFile=cur||list[0]?.file||'';
  if(artFile!==exLastArtFile){
    exLastArtFile=artFile;
    const applyArt=(img,f)=>{
      if(!img)return;
      if(!f){img.classList.remove('loaded');img.removeAttribute('src');return}
      img.classList.remove('loaded');
      img.onload=()=>img.classList.add('loaded');
      img.onerror=()=>img.classList.remove('loaded');
      img.src='/api/local-cover?token='+encodeURIComponent(token)+'&file='+encodeURIComponent(f);
    };
    applyArt(exCasArtA,list[0]?.file||artFile);
    applyArt(exCasArtB,list[mid]?.file||artFile);
  }
}
function runCassetteLoad(sound=true){
  if(!exSlot)return;
  clearExTimers();
  exEjected=false;
  syncCassetteLabel();
  if(exEjectBtn)exEjectBtn.textContent='⏏ EJECT';
  const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced){
    exSlot.className='ex610-back-slot tape-hidden'+(repeat?' is-repeat':'')+(exHeld?' is-held':'');
    return;
  }
  if(sound)playMechSound('eject');
  // Reset cleanly: open door, place cassette hovering outside, glide in, then close door
  exSlot.className='ex610-back-slot door-open tape-out'+(repeat?' is-repeat':'')+(exHeld?' is-held':'');
  void exSlot.offsetWidth;
  exAnimTimers.push(setTimeout(()=>{
    exSlot.classList.remove('tape-out');
    exSlot.classList.add('tape-in');
    if(sound)playMechSound('play');
  },360));
  exAnimTimers.push(setTimeout(()=>{
    exSlot.classList.remove('door-open');
  },1020));
  exAnimTimers.push(setTimeout(()=>{
    exSlot.classList.remove('tape-in');
    exSlot.classList.add('tape-hidden');
  },1620));
}
function ejectCassette(){
  if(!exSlot)return;
  clearExTimers();
  exEjected=true;
  audio.pause();
  playMechSound('eject');
  syncCassetteLabel();
  if(exEjectBtn)exEjectBtn.textContent='▼ LOAD';
  exSlot.className='ex610-back-slot door-open tape-in'+(repeat?' is-repeat':'')+(exHeld?' is-held':'');
  void exSlot.offsetWidth;
  exAnimTimers.push(setTimeout(()=>{
    exSlot.classList.remove('tape-in');
    exSlot.classList.add('tape-out');
  },260));
}
function flipCassetteSide(){
  if(!exSlot||exHeld)return;
  clearExTimers();
  const nextSide=exSide==='A'?'B':'A';
  const {list,mid}=sideBounds();
  const wasPlaying=!audio.paused&&Boolean(audio.src);
  exEjected=false;
  playMechSound('eject');
  exSlot.className='ex610-back-slot door-open tape-in'+(repeat?' is-repeat':'')+(exHeld?' is-held':'');
  void exSlot.offsetWidth;
  exAnimTimers.push(setTimeout(()=>{
    exSlot.classList.remove('tape-in');
    exSlot.classList.add('tape-out');
  },240));
  exAnimTimers.push(setTimeout(()=>{
    exSide=nextSide;
    if(exCas3d)exCas3d.classList.toggle('is-side-b',exSide==='B');
    if(exFlipBtn)exFlipBtn.textContent='↺ SIDE '+exSide;
    playMechSound('tick');
  },620));
  exAnimTimers.push(setTimeout(()=>{
    exSlot.classList.remove('tape-out');
    exSlot.classList.add('tape-in');
    if(list.length>1){
      const targetIdx=nextSide==='A'?0:mid;
      playItem(list[targetIdx]);
      if(!wasPlaying)audio.pause();
    }
    if(exEjectBtn)exEjectBtn.textContent='⏏ EJECT';
    playMechSound('play');
  },1460));
  exAnimTimers.push(setTimeout(()=>{
    exSlot.classList.remove('door-open');
  },2060));
  exAnimTimers.push(setTimeout(()=>{
    exSlot.classList.remove('tape-in');
    exSlot.classList.add('tape-hidden');
  },2620));
}
function buildTapeBaySvg(){
  return '<svg viewBox="0 0 228 318" aria-hidden="true">'
    +'<rect x="14" y="16" width="200" height="286" rx="10" fill="#181b1e" stroke="#2d3438" stroke-width="1.2"/>'
    +'<rect x="28" y="34" width="172" height="250" rx="6" fill="#101215" stroke="#262b2f"/>'
    +'<rect x="38" y="54" width="16" height="210" rx="3" fill="#23282c"/>'
    +'<rect x="174" y="54" width="16" height="210" rx="3" fill="#23282c"/>'
    // Lower spindle (aligned to WM-EX610 back peephole center)
    +'<circle cx="114" cy="108" r="24" fill="#23272a" stroke="#454d52" stroke-width="1.4"/>'
    +'<circle cx="114" cy="108" r="10" fill="#c9c4b8" stroke="#6d685d"/>'
    +'<circle cx="114" cy="108" r="3.5" fill="#1a1c1e"/>'
    // Secondary spindle
    +'<circle cx="114" cy="212" r="22" fill="#23272a" stroke="#454d52" stroke-width="1.4"/>'
    +'<circle cx="114" cy="212" r="9.5" fill="#c9c4b8" stroke="#6d685d"/>'
    +'<circle cx="114" cy="212" r="3.5" fill="#1a1c1e"/>'
    // Metallic head block + pinch roller along left edge
    +'<rect x="20" y="140" width="12" height="40" rx="2" fill="#8b9499"/>'
    +'<circle cx="32" cy="120" r="6" fill="#2b2d30" stroke="#7d8488" stroke-width="1.2"/>'
    +'<circle cx="32" cy="200" r="6" fill="#2b2d30" stroke="#7d8488" stroke-width="1.2"/>'
    +'<line x1="60" y1="68" x2="168" y2="68" stroke="#2c3236" stroke-width="1"/>'
    +'<line x1="60" y1="252" x2="168" y2="252" stroke="#2c3236" stroke-width="1"/>'
    +'</svg>';
}
function buildCassetteFaceSvg(side){
  const isB=side==='B';
  const stripe=isB?'#2a5c6d':'#c84b31';
  const stripe2=isB?'#4c8194':'#d97b5d';
  const gid='casShell_'+side;
  const lid='exCasLabelText_'+side;
  return '<svg viewBox="0 0 184 236" role="img" aria-label="Compact audio cassette Side '+side+'">'
    +'<defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="1" y2="1">'
    +'<stop offset="0%" stop-color="#3a454a" stop-opacity="0.96"/>'
    +'<stop offset="55%" stop-color="#20262a" stop-opacity="0.98"/>'
    +'<stop offset="100%" stop-color="#13171a"/>'
    +'</linearGradient></defs>'
    +'<rect x="4" y="4" width="176" height="228" rx="10" fill="url(#'+gid+')" stroke="#6c7d82" stroke-width="1.5"/>'
    +'<rect x="10" y="10" width="164" height="216" rx="7" fill="none" stroke="#ffffff22" stroke-width="1"/>'
    +'<circle cx="15" cy="15" r="3" fill="#8b9598"/><circle cx="169" cy="15" r="3" fill="#8b9598"/>'
    +'<circle cx="15" cy="221" r="3" fill="#8b9598"/><circle cx="169" cy="221" r="3" fill="#8b9598"/>'
    +'<rect x="6" y="34" width="16" height="168" rx="3" fill="#0d0f11" stroke="#464d52"/>'
    +'<rect x="10" y="40" width="4" height="156" fill="#5e3e28"/>'
    +'<rect x="28" y="22" width="136" height="192" rx="5" fill="#f3ede0"/>'
    +'<rect x="28" y="22" width="18" height="192" rx="4" fill="'+stripe+'"/>'
    +'<rect x="44" y="22" width="5" height="192" fill="'+stripe2+'"/>'
    +'<text x="38" y="118" text-anchor="middle" transform="rotate(-90 38 118)" font-family="Consolas,monospace" font-size="8.5" font-weight="700" letter-spacing="1.4" fill="#fbf6ef">SIDE '+side+' · CrO2</text>'
    +'<text id="'+lid+'" x="148" y="138" text-anchor="middle" transform="rotate(-90 148 138)" font-family="Segoe UI,Arial,sans-serif" font-size="9.5" font-weight="700" fill="#23201c">SIDE '+side+' · MIX</text>'
    +'<text x="128" y="138" text-anchor="middle" transform="rotate(-90 128 138)" font-family="Consolas,monospace" font-size="6.8" font-weight="700" letter-spacing="0.9" fill="#7c7364">TYPE II · 90 MIN</text>'
    +'<rect x="58" y="44" width="60" height="148" rx="6" fill="#1b1817" stroke="#b9b09f" stroke-width="1.4"/>'
    +'<g class="ex-cas-spool">'
    +'<circle cx="88" cy="76" r="'+(isB?'20':'24')+'" fill="#3a281d"/>'
    +'<circle cx="88" cy="76" r="14" fill="#ede7db" stroke="#7d7466" stroke-width="1"/>'
    +'<circle cx="88" cy="76" r="8.5" fill="#1b1817"/>'
    +'<g fill="#ede7db">'
    +'<rect x="86.5" y="62.5" width="3" height="4.5" rx="0.6"/>'
    +'<rect x="86.5" y="62.5" width="3" height="4.5" rx="0.6" transform="rotate(60 88 76)"/>'
    +'<rect x="86.5" y="62.5" width="3" height="4.5" rx="0.6" transform="rotate(120 88 76)"/>'
    +'<rect x="86.5" y="62.5" width="3" height="4.5" rx="0.6" transform="rotate(180 88 76)"/>'
    +'<rect x="86.5" y="62.5" width="3" height="4.5" rx="0.6" transform="rotate(240 88 76)"/>'
    +'<rect x="86.5" y="62.5" width="3" height="4.5" rx="0.6" transform="rotate(300 88 76)"/>'
    +'</g></g>'
    +'<g class="ex-cas-spool">'
    +'<circle cx="88" cy="160" r="'+(isB?'24':'20')+'" fill="#3a281d"/>'
    +'<circle cx="88" cy="160" r="14" fill="#ede7db" stroke="#7d7466" stroke-width="1"/>'
    +'<circle cx="88" cy="160" r="8.5" fill="#1b1817"/>'
    +'<g fill="#ede7db">'
    +'<rect x="86.5" y="146.5" width="3" height="4.5" rx="0.6"/>'
    +'<rect x="86.5" y="146.5" width="3" height="4.5" rx="0.6" transform="rotate(60 88 160)"/>'
    +'<rect x="86.5" y="146.5" width="3" height="4.5" rx="0.6" transform="rotate(120 88 160)"/>'
    +'<rect x="86.5" y="146.5" width="3" height="4.5" rx="0.6" transform="rotate(180 88 160)"/>'
    +'<rect x="86.5" y="146.5" width="3" height="4.5" rx="0.6" transform="rotate(240 88 160)"/>'
    +'<rect x="86.5" y="146.5" width="3" height="4.5" rx="0.6" transform="rotate(300 88 160)"/>'
    +'</g></g>'
    +'<rect x="58" y="44" width="60" height="148" rx="6" fill="none" stroke="#ffffff26" stroke-width="1"/>'
    +'</svg>';
}
if(tplFront){
  const fWrap=node('div',undefined,'ex610-stage-unit');
  // Subtle top-edge HOLD switch echoing the real WM-EX610 top edge photo
  const topEdge=node('div',undefined,'ex-top-edge');
  exHoldBtn=node('button',undefined,'ex-hold-btn');exHoldBtn.type='button';
  exHoldBtn.setAttribute('aria-pressed','false');
  exHoldBtn.title='Lock buttons (H) · mirrors the top-edge HOLD switch';
  exHoldBtn.innerHTML='<span class="ex-hold-pip"></span><span>HOLD</span>';
  exHoldBtn.onclick=()=>{
    exHeld=!exHeld;
    exHoldBtn.setAttribute('aria-pressed',String(exHeld));
    exSlot.classList.toggle('is-held',exHeld);
    playMechSound('tick');
  };
  const volHint=node('span','VOL · scroll');
  volHint.title='Scroll wheel over the Walkman adjusts volume';
  topEdge.append(exHoldBtn,volHint);

  exSlot=node('div',undefined,'ex610-back-slot tape-hidden');
  exVolToast=node('div','VOL 100%','ex-vol-toast');
  const bay=node('div',undefined,'ex-tape-bay');bay.innerHTML=buildTapeBaySvg();
  exCasEl=node('div',undefined,'ex-cassette');
  exCas3d=node('div',undefined,'ex-cas-3d');
  const faceA=node('div',undefined,'ex-cas-face side-a');faceA.innerHTML=buildCassetteFaceSvg('A');
  exCasArtA=node('img');exCasArtA.className='ex-cas-art';exCasArtA.alt='';
  faceA.append(exCasArtA);
  const faceB=node('div',undefined,'ex-cas-face side-b');faceB.innerHTML=buildCassetteFaceSvg('B');
  exCasArtB=node('img');exCasArtB.className='ex-cas-art';exCasArtB.alt='';
  faceB.append(exCasArtB);
  exCas3d.append(faceA,faceB);
  exCasEl.append(exCas3d);
  exCasLabelA=faceA.querySelector('#exCasLabelText_A');
  exCasLabelB=faceB.querySelector('#exCasLabelText_B');
  exCasEl.title='Click to insert cassette';
  exCasEl.onclick=()=>{if(exEjected)runCassetteLoad()};

  const door=node('div',undefined,'ex-back-door ex610-svg-box');
  door.append(cloneSvgUnique(tplFront,'exf_'));
  const battLed=node('span',undefined,'ex-batt-led');
  const repLed=node('span',undefined,'ex-rep-led');
  const hsPlay=node('button','','ex610-hotspot play');hsPlay.type='button';hsPlay.title='Play / Pause · double-click to Auto-Reverse (flip side)';hsPlay.setAttribute('aria-label','Play or Pause');
  const hsStop=node('button','','ex610-hotspot stop');hsStop.type='button';hsStop.title='Stop';hsStop.setAttribute('aria-label','Stop');
  const hsNext=node('button','','ex610-hotspot next');hsNext.type='button';hsNext.title='Tap: Next track (AMS) · Hold: FF / CUE';hsNext.setAttribute('aria-label','Fast forward or next track');
  const hsPrev=node('button','','ex610-hotspot prev');hsPrev.type='button';hsPrev.title='Tap: Previous track (AMS) · Hold: REW / REVIEW';hsPrev.setAttribute('aria-label','Rewind or previous track');
  const hsRep=node('button','','ex610-hotspot repeat');hsRep.type='button';hsRep.title='Toggle Repeat';hsRep.setAttribute('aria-label','Toggle repeat');

  hsPlay.onclick=()=>{
    if(exHeld)return;
    ensureWebAudio();playMechSound('play');
    if(exEjected){runCassetteLoad(false);setTimeout(()=>{if(!audio.src)step(0);else audio.play().catch(e=>{if(e.name!=='AbortError')notice(e.message)})},950);return}
    if(!audio.src)step(0);else if(audio.paused)audio.play().catch(e=>{if(e.name!=='AbortError')notice(e.message)});else audio.pause();
  };
  hsPlay.ondblclick=e=>{e.preventDefault();if(!exHeld)flipCassetteSide()};
  hsStop.onclick=()=>{if(exHeld)return;playMechSound('stop');audio.pause();audio.currentTime=0;syncAll()};
  hsRep.onclick=()=>{
    if(exHeld)return;
    repeat=!repeat;audio.loop=repeat;
    bRepeat.setAttribute('aria-pressed',String(repeat));
    exSlot.classList.toggle('is-repeat',repeat);
    playMechSound('tick');
  };
  function bindRocker(btn,dir){
    let holdTimer=0,cueIv=0,didHold=false;
    const stopCue=()=>{
      clearTimeout(holdTimer);clearInterval(cueIv);
      exSlot.classList.remove('is-cueing');
    };
    btn.addEventListener('pointerdown',()=>{
      if(exHeld)return;
      didHold=false;
      holdTimer=setTimeout(()=>{
        didHold=true;
        exSlot.classList.add('is-cueing');
        playMechSound('tick');
        cueIv=setInterval(()=>{
          if(Number.isFinite(audio.duration)&&audio.duration>0){
            audio.currentTime=Math.max(0,Math.min(audio.duration,audio.currentTime+(dir*6)));
          }
        },220);
      },380);
    });
    btn.addEventListener('pointerup',()=>{
      stopCue();
      if(exHeld)return;
      if(!didHold){playMechSound('tick');if(exEjected)runCassetteLoad(false);step(dir)}
    });
    btn.addEventListener('pointerleave',stopCue);
    btn.addEventListener('pointercancel',stopCue);
  }
  bindRocker(hsNext,1);
  bindRocker(hsPrev,-1);

  door.append(battLed,repLed,hsPlay,hsStop,hsNext,hsPrev,hsRep);
  exSlot.append(exVolToast,bay,exCasEl,door);
  // Mouse wheel acts like the physical top-edge VOL thumbwheel
  exSlot.addEventListener('wheel',e=>{
    e.preventDefault();
    const nextVol=Math.max(0,Math.min(1,Math.round((audio.volume+(e.deltaY<0?0.05:-0.05))*100)/100));
    audio.volume=nextVol;audio.muted=nextVol===0;
    localStorage.setItem('netmd-local-vol',String(nextVol));
    waVol.value=String(nextVol);
    if(fcVolSl)fcVolSl.value=String(nextVol);
    const smallVol=dock.querySelector('.rp-vol');if(smallVol)smallVol.value=String(nextVol);
    showExVolToast(nextVol);
  },{passive:false});

  const capRow=node('div',undefined,'ex610-cap-row');
  exEjectBtn=node('button','⏏ EJECT','ex610-eject-btn');exEjectBtn.type='button';
  exEjectBtn.onclick=()=>{if(exHeld)return;if(exEjected)runCassetteLoad();else ejectCassette()};
  exFlipBtn=node('button','↺ SIDE A','ex610-eject-btn');exFlipBtn.type='button';
  exFlipBtn.title='Flip cassette Side A ↔ B (R)';
  exFlipBtn.onclick=()=>flipCassetteSide();
  capRow.append(exEjectBtn,exFlipBtn);
  fWrap.append(topEdge,exSlot,capRow);
  exStage.append(fWrap);
}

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

mainWin.append(mainBar,exStage,displayRow,waScrub,btnRow);

// --- Authentic Silver Sony NetMD Walkman MZ-N920 Stage (MD-only controls) ---
const mdStage=node('div',undefined,'md-stage');mdStage.hidden=true;
let mdSlot=null,mdLcdTop=null,mdLcdMain=null,mdVolToast=null,mdVolToastTimer=0,mdEjected=false,mdTimers=[];
function clearMdTimers(){while(mdTimers.length)clearTimeout(mdTimers.pop())}
function showMdVolToast(vol){
  if(!mdVolToast)return;
  mdVolToast.textContent='VOL '+Math.round(vol*100)+'%';
  mdVolToast.classList.add('show');
  clearTimeout(mdVolToastTimer);
  mdVolToastTimer=setTimeout(()=>mdVolToast.classList.remove('show'),1050);
}
function syncMdLcd(){
  if(!mdLcdTop||!mdLcdMain)return;
  if(mdEjected){mdLcdTop.textContent='NET MD · LP2';mdLcdMain.textContent='NO DISC';return}
  const list=activeList(),cur=currentFile(),idx=list.findIndex(x=>x.file===cur);
  const st=!audio.src?'READY':(audio.paused?'PAUSE':'PLAY');
  mdLcdTop.textContent=(idx>=0?'T'+String(idx+1).padStart(2,'0')+' ':'')+st+' · '+fmt(audio.currentTime||0);
  const raw=(previewLabel.textContent||'NO DISC').replace(/\s*—\s*local source file$/i,'').trim().toUpperCase()||'NO DISC';
  mdLcdMain.textContent=raw.length>12?raw.slice(0,11)+'…':raw;
}
function runMdLoad(){
  if(!mdSlot)return;
  clearMdTimers();
  mdEjected=false;
  playMechSound('eject');
  if(mdEjectBtn)mdEjectBtn.textContent='⏏ EJECT MD';
  const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced){mdSlot.className='md-deck-slot';syncMdLcd();return}
  mdSlot.className='md-deck-slot md-out';
  void mdSlot.offsetWidth;
  mdTimers.push(setTimeout(()=>{mdSlot.classList.remove('md-out');mdSlot.classList.add('md-in');playMechSound('play')},260));
  mdTimers.push(setTimeout(()=>{mdSlot.classList.remove('md-in');syncMdLcd()},920));
}
function ejectMd(){
  if(!mdSlot)return;
  clearMdTimers();
  mdEjected=true;audio.pause();playMechSound('eject');
  if(mdEjectBtn)mdEjectBtn.textContent='▼ INSERT MD';
  mdSlot.className='md-deck-slot md-in';
  void mdSlot.offsetWidth;
  mdTimers.push(setTimeout(()=>{mdSlot.classList.remove('md-in');mdSlot.classList.add('md-out');syncMdLcd()},180));
}
let mdEjectBtn=null;
{
  const srcWm=document.querySelector('.wm-vec svg');
  const srcMd=document.querySelector('.md-vec svg');
  mdSlot=node('div',undefined,'md-deck-slot');
  mdVolToast=node('div','VOL 100%','md-vol-toast');
  const discSlide=node('div',undefined,'md-disc-slide');
  if(srcMd){
    const copy=srcMd.cloneNode(true);
    const ids=[];copy.querySelectorAll('[id]').forEach(el=>ids.push(el.id));
    let html=copy.innerHTML;
    ids.forEach(oldId=>{const nid='mdfsd_'+oldId;html=html.replaceAll('id="'+oldId+'"','id="'+nid+'"').replaceAll('url(#'+oldId+')','url(#'+nid+')').replaceAll('href="#'+oldId+'"','href="#'+nid+'"')});
    copy.innerHTML=html;discSlide.append(copy);
  }
  discSlide.title='Click to insert MiniDisc';
  discSlide.onclick=()=>{if(mdEjected)runMdLoad()};

  const bodyBox=node('div',undefined,'md-body-box');
  if(srcWm){
    const copy=srcWm.cloneNode(true);
    const ids=[];copy.querySelectorAll('[id]').forEach(el=>ids.push(el.id));
    let html=copy.innerHTML;
    ids.forEach(oldId=>{const nid='mdfs_'+oldId;html=html.replaceAll('id="'+oldId+'"','id="'+nid+'"').replaceAll('url(#'+oldId+')','url(#'+nid+')').replaceAll('href="#'+oldId+'"','href="#'+nid+'"')});
    copy.innerHTML=html;
    mdLcdTop=copy.querySelector('#mdfs_wmLcdTop');
    mdLcdMain=copy.querySelector('#mdfs_wmLcdMain');
    const lcdCopy=copy.querySelector('#mdfs_wmLcdMainCopy');if(lcdCopy)lcdCopy.setAttribute('hidden','');
    bodyBox.append(copy);
  }
  const adjustVol=delta=>{
    const nextVol=Math.max(0,Math.min(1,Math.round((audio.volume+delta)*100)/100));
    audio.volume=nextVol;audio.muted=nextVol===0;
    localStorage.setItem('netmd-local-vol',String(nextVol));
    waVol.value=String(nextVol);
    if(fcVolSl)fcVolSl.value=String(nextVol);
    const smallVol=dock.querySelector('.rp-vol');if(smallVol)smallVol.value=String(nextVol);
    showMdVolToast(nextVol);
  };
  const mkHs=(cls,label,fn)=>{const b=node('button','','md-hs '+cls);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;return b};
  bodyBox.append(
    mkHs('volup','Volume +',()=>{playMechSound('tick');adjustVol(0.08)}),
    mkHs('voldn','Volume −',()=>{playMechSound('tick');adjustVol(-0.08)}),
    mkHs('prev','Previous track',()=>{playMechSound('tick');if(mdEjected)runMdLoad();step(-1)}),
    mkHs('play','Play / Pause',()=>{ensureWebAudio();playMechSound('play');if(mdEjected){runMdLoad();setTimeout(()=>{if(!audio.src)step(0);else audio.play().catch(()=>{})},820);return}if(!audio.src)step(0);else if(audio.paused)audio.play().catch(()=>{});else audio.pause()}),
    mkHs('next','Next track',()=>{playMechSound('tick');if(mdEjected)runMdLoad();step(1)}),
    mkHs('pause','Pause',()=>{playMechSound('stop');audio.pause()}),
    mkHs('stop','Stop / Cancel',()=>{playMechSound('stop');audio.pause();audio.currentTime=0;syncAll()}),
    mkHs('group','Next group / jump 5 tracks',()=>{playMechSound('tick');step(5)})
  );
  bodyBox.addEventListener('wheel',e=>{e.preventDefault();adjustVol(e.deltaY<0?0.05:-0.05)},{passive:false});
  mdSlot.append(mdVolToast,discSlide,bodyBox);

  const controlsBar=node('div',undefined,'md-controls-bar');
  mdEjectBtn=node('button','⏏ EJECT MD','md-ctrl-btn');mdEjectBtn.type='button';
  mdEjectBtn.onclick=()=>{if(mdEjected)runMdLoad();else ejectMd()};
  controlsBar.append(mdEjectBtn);
  mdStage.append(mdSlot,controlsBar,node('div','Use the silver jog dial, II, ■, and GROUP buttons · scroll for volume','md-hint'));
  mainWin.insertBefore(mdStage,displayRow);
}

// --- Interactive Sound Burger AT-SB727 Turntable Stage ---
const sbStage=node('div',undefined,'sb-stage');sbStage.hidden=true;
let sbBox=null,sbVinyl=null,sbVinyl3d=null,sbVinylLabelA=null,sbVinylLabelB=null,sbArtA=null,sbArtB=null,sbFaceSvgA=null,sbFaceSvgB=null;
let sbRpm=33,sbEjected=false,sbSide='A',sbPressing='clear',sbEjectBtn=null,sbFlipBtn=null,sbRpm33=null,sbRpm45=null,sbVolToast=null,sbVolToastTimer=0,sbLastArt='',sbTimers=[];
const SB_PRESSINGS={
  clear:{name:'Crystal Clear Vinyl',swatch:'radial-gradient(circle at 35% 30%,#ffffff,#e6e3dc 60%,#c8c4ba)',c1:'#f2f0eb',c2:'#ffffff',c3:'#d7d3cb',groove:'#a6a198',swirl:'#ffffff',opacity:0.62},
  sunset:{name:'Sunset Marble',swatch:'linear-gradient(135deg,#f05a32,#ff9d6e,#b82e14)',c1:'#e85028',c2:'#ff9c6e',c3:'#8c1f0c',groove:'#591508',swirl:'#ffd0a6',opacity:0.95},
  cobalt:{name:'City Pop Cobalt',swatch:'linear-gradient(135deg,#1759a8,#45b5e8,#0d2e5c)',c1:'#1860b8',c2:'#52c4f0',c3:'#0b2954',groove:'#091c3a',swirl:'#b3ebff',opacity:0.92},
  mint:{name:'Mint Soda',swatch:'linear-gradient(135deg,#3ea88b,#96e6c8,#1f6653)',c1:'#40b090',c2:'#9ef0d0',c3:'#1d6350',groove:'#103a2f',swirl:'#dcfff0',opacity:0.9},
  amber:{name:'Amber Smoke',swatch:'linear-gradient(135deg,#c97a16,#f0be61,#5c3508)',c1:'#cc7c16',c2:'#f5c564',c3:'#522f06',groove:'#2e1902',swirl:'#ffe4a8',opacity:0.86},
  black:{name:'Classic 180g Black',swatch:'linear-gradient(135deg,#3a3d42,#16181c,#0c0d0f)',c1:'#23262b',c2:'#383c42',c3:'#0d0e11',groove:'#0a0b0d',swirl:'#525760',opacity:1}
};
function clearSbTimers(){while(sbTimers.length)clearTimeout(sbTimers.pop())}
function playNeedlePop(){
  if(!ensureWebAudio()||!audioCtx||audioCtx.state!=='running')return;
  try{
    const buf=audioCtx.createBuffer(1,Math.floor(audioCtx.sampleRate*0.045),audioCtx.sampleRate);
    const data=buf.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/600)*0.08;
    const src=audioCtx.createBufferSource();src.buffer=buf;
    src.connect(audioCtx.destination);src.start();
  }catch(_){}
}
function showSbVolToast(vol){
  if(!sbVolToast)return;
  sbVolToast.textContent='VOL '+Math.round(vol*100)+'%';
  sbVolToast.classList.add('show');
  clearTimeout(sbVolToastTimer);
  sbVolToastTimer=setTimeout(()=>sbVolToast.classList.remove('show'),1050);
}
function buildVinylFaceSvg(side,pressKey){
  const p=SB_PRESSINGS[pressKey]||SB_PRESSINGS.sunset;
  const isB=side==='B';
  const band=isB?'#2a5c6d':'#c84b31';
  const gid='sbDisc_'+side+'_'+pressKey;
  const lid='sbTracklist_'+side;
  const cid='sbLblClip_'+side;
  return '<svg viewBox="0 0 220 220" role="img" aria-label="Colored vinyl record Side '+side+'">'
    +'<defs>'
    +'<radialGradient id="'+gid+'" cx="38%" cy="32%" r="72%">'
    +'<stop offset="0%" stop-color="'+p.c2+'"/>'
    +'<stop offset="52%" stop-color="'+p.c1+'"/>'
    +'<stop offset="100%" stop-color="'+p.c3+'"/>'
    +'</radialGradient>'
    +'<clipPath id="'+cid+'"><circle cx="110" cy="110" r="37.5"/></clipPath>'
    +'</defs>'
    +'<g class="sb-vinyl-spin">'
    +'<circle cx="110" cy="110" r="108" fill="url(#'+gid+')" fill-opacity="'+(p.opacity??1)+'" stroke="'+p.groove+'" stroke-opacity="0.4" stroke-width="1"/>'
    // Special-edition marble swirl ribbons
    +'<path d="M24 88 Q72 26 154 34 Q188 74 176 138 Q132 76 62 108 Z" fill="'+p.swirl+'" opacity="0.22"/>'
    +'<path d="M196 132 Q144 198 62 184 Q34 142 46 82 Q96 146 164 118 Z" fill="'+p.c3+'" opacity="0.28"/>'
    // Dense concentric vinyl microgrooves
    +'<circle cx="110" cy="110" r="102" fill="none" stroke="'+p.groove+'" stroke-opacity="0.38" stroke-width="1.2"/>'
    +'<circle cx="110" cy="110" r="95" fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="0.9"/>'
    +'<circle cx="110" cy="110" r="88" fill="none" stroke="'+p.groove+'" stroke-opacity="0.35" stroke-width="1.1"/>'
    +'<circle cx="110" cy="110" r="81" fill="none" stroke="'+p.groove+'" stroke-opacity="0.3" stroke-width="1.2"/>'
    +'<circle cx="110" cy="110" r="74" fill="none" stroke="#ffffff" stroke-opacity="0.12" stroke-width="0.9"/>'
    +'<circle cx="110" cy="110" r="67" fill="none" stroke="'+p.groove+'" stroke-opacity="0.38" stroke-width="1.1"/>'
    +'<circle cx="110" cy="110" r="60" fill="none" stroke="'+p.groove+'" stroke-opacity="0.3" stroke-width="1.2"/>'
    +'<circle cx="110" cy="110" r="53" fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="0.9"/>'
    // Glossy specular butterfly reflection
    +'<path d="M32 68 A86 86 0 0 1 92 24 L100 58 A48 48 0 0 0 64 84 Z" fill="#ffffff" opacity="0.18"/>'
    +'<path d="M188 152 A86 86 0 0 1 128 196 L120 162 A48 48 0 0 0 156 136 Z" fill="#ffffff" opacity="0.15"/>'
    // Run-out groove + cream/colored center record label
    +'<circle cx="110" cy="110" r="46" fill="none" stroke="'+p.groove+'" stroke-opacity="0.5" stroke-width="1.6"/>'
    +'<circle cx="110" cy="110" r="40" fill="#f3ede0" stroke="'+band+'" stroke-width="2.6"/>'
    +'<path d="M71.5 110 A38.5 38.5 0 0 1 148.5 110 Z" fill="'+band+'"/>'
    +'<g clip-path="url(#'+cid+')">'
    +'<text x="110" y="91" text-anchor="middle" font-family="Consolas,monospace" font-size="6.4" font-weight="700" letter-spacing="0.8" fill="#fdf7ef">SIDE '+side+' · '+(sbRpm===45?'45':'33⅓')+'</text>'
    +'<g id="'+lid+'" font-family="Segoe UI,Arial,sans-serif" font-size="4.3" font-weight="700" fill="#23201c" text-anchor="middle"></g>'
    +'</g>'
    +'<circle cx="110" cy="110" r="6.5" fill="#18191b"/>'
    +'</g></svg>';
}
function renderSbPressing(key){
  sbPressing=SB_PRESSINGS[key]?key:'sunset';
  if(sbFaceSvgA)sbFaceSvgA.innerHTML=buildVinylFaceSvg('A',sbPressing);
  if(sbFaceSvgB)sbFaceSvgB.innerHTML=buildVinylFaceSvg('B',sbPressing);
  sbVinylLabelA=sbFaceSvgA?.querySelector('#sbTracklist_A')||null;
  sbVinylLabelB=sbFaceSvgB?.querySelector('#sbTracklist_B')||null;
  document.querySelectorAll('.sb-swatch').forEach(b=>b.setAttribute('aria-pressed',b.dataset.press===sbPressing?'true':'false'));
  syncVinylLabel();
}
function fillLabelTracklist(gEl,tracks,startNum){
  if(!gEl)return;
  gEl.replaceChildren();
  const rows=[
    {y:123.5,max:16},
    {y:129.0,max:15},
    {y:134.5,max:13},
    {y:140.0,max:10}
  ];
  const clean=s=>String(s||'').replace(/\s*—\s*local source file$/i,'').replace(/^\d+\s*[-–.]\s*/,'').trim();
  const ns='http://www.w3.org/2000/svg';
  const list=tracks&&tracks.length?tracks:[{title:'SIDE TRACK'}];
  const showMore=list.length>rows.length;
  rows.forEach((slot,i)=>{
    if(i>=list.length)return;
    const t=document.createElementNS(ns,'text');
    t.setAttribute('x','110');
    t.setAttribute('y',String(slot.y));
    if(showMore&&i===rows.length-1){
      t.setAttribute('opacity','0.7');
      t.textContent='+'+(list.length-i)+' more';
    }else{
      const num=String(startNum+i)+'. ';
      const name=clean(list[i].title)||'Track';
      const full=num+name;
      t.textContent=(full.length>slot.max?full.slice(0,slot.max-1)+'…':full).toUpperCase();
    }
    gEl.appendChild(t);
  });
}
function syncVinylLabel(){
  const {list,mid}=sideBounds();
  const cur=currentFile();
  const idx=list.findIndex(x=>x.file===cur);
  if(idx>=0&&list.length>1)sbSide=idx<mid?'A':'B';
  if(sbVinyl3d)sbVinyl3d.classList.toggle('is-side-b',sbSide==='B');
  if(sbFlipBtn)sbFlipBtn.textContent='↺ SIDE '+sbSide;
  const sideATracks=list.slice(0,mid);
  const sideBTracks=list.slice(mid);
  fillLabelTracklist(sbVinylLabelA,sideATracks,1);
  fillLabelTracklist(sbVinylLabelB,sideBTracks.length?sideBTracks:sideATracks,sideBTracks.length?mid+1:1);
  // Track tonearm strictly forward across valid AT-SB727 arc (outer groove -35deg -> inner groove -22deg)
  if(sbBox&&Number.isFinite(audio.duration)&&audio.duration>0){
    const pct=Math.max(0,Math.min(1,(audio.currentTime||0)/audio.duration));
    sbBox.style.setProperty('--sb-arm-deg',(-35+pct*13).toFixed(1)+'deg');
  }
  const artKey=cur||list[0]?.file||'';
  if(artKey!==sbLastArt){
    sbLastArt=artKey;
    const setArt=(img,f)=>{
      if(!img)return;
      if(!f){img.classList.remove('loaded');img.removeAttribute('src');return}
      img.classList.remove('loaded');
      img.onload=()=>img.classList.add('loaded');
      img.onerror=()=>img.classList.remove('loaded');
      img.src='/api/local-cover?token='+encodeURIComponent(token)+'&file='+encodeURIComponent(f);
    };
    setArt(sbArtA,list[0]?.file||artKey);
    setArt(sbArtB,list[mid]?.file||artKey);
  }
}
function buildSoundBurgerHorizSvg(){
  return '<svg viewBox="0 0 380 120" role="img" aria-label="Audio-Technica Sound Burger AT-SB727 horizontal">'
    +'<defs>'
    +'<linearGradient id="sbhY" x1="0" y1="0" x2="0" y2="1">'
    +'<stop offset="0%" stop-color="#ffd53d"/><stop offset="50%" stop-color="#ffb800"/><stop offset="100%" stop-color="#d88f00"/>'
    +'</linearGradient>'
    +'<linearGradient id="sbhB" x1="0" y1="0" x2="1" y2="1">'
    +'<stop offset="0%" stop-color="#2a2d32" stop-opacity="0.92"/><stop offset="55%" stop-color="#14161a" stop-opacity="0.88"/><stop offset="100%" stop-color="#0d0e11" stop-opacity="0.94"/>'
    +'</linearGradient>'
    +'<linearGradient id="sbhM" x1="0" y1="0" x2="0" y2="1">'
    +'<stop offset="0%" stop-color="#f7f6f3"/><stop offset="50%" stop-color="#cbc8c0"/><stop offset="100%" stop-color="#8c8982"/>'
    +'</linearGradient>'
    +'</defs>'
    // Iconic horizontal stadium chassis (curved clamp nose on LEFT, yellow ribbed hood on RIGHT)
    +'<path d="M62 8 L368 8 Q374 8 374 14 L374 106 Q374 112 368 112 L62 112 A52 52 0 0 1 62 8 Z" fill="url(#sbhY)" stroke="#b37800" stroke-width="1.2"/>'
    // Smoked glossy black upper window panel
    +'<path d="M64 16 L286 16 L286 104 L64 104 A44 44 0 0 1 64 16 Z" fill="url(#sbhB)" stroke="#090a0c" stroke-width="1"/>'
    // Diagonal window sheen
    +'<path d="M74 18 L244 18 L184 102 L48 102 Z" fill="#ffffff" opacity="0.09"/>'
    // Faint warm platter window peeking through on left side
    +'<circle cx="72" cy="60" r="38" fill="#1b1817" opacity="0.58" stroke="#53575d" stroke-width="0.9"/>'
    // Horizontal SOUND BURGER outline lettering along front edge
    +'<text x="172" y="84" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="14" font-weight="800" letter-spacing="1.1" fill="none" stroke="#c3cbd2" stroke-width="0.75">SOUND BURGER</text>'
    +'<text x="172" y="96" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="4.3" font-weight="600" letter-spacing="0.35" fill="#a5aeb6">WIRELESS STEREO DISC PLAYER · AT-SB727 · audio-technica</text>'
    // Yellow curved center clamp arm entering from top-left onto spindle
    +'<path d="M58 8 L86 8 L86 60 A14 14 0 0 1 58 60 Z" fill="#0d0e11"/>'
    +'<path d="M61 10 L83 10 L83 60 A11 11 0 0 1 61 60 Z" fill="url(#sbhY)" stroke="#c78800" stroke-width="0.9"/>'
    +'<circle cx="72" cy="60" r="14" fill="url(#sbhY)" stroke="#b87c00" stroke-width="1"/>'
    +'<circle cx="72" cy="60" r="11" fill="none" stroke="#fff4b0" stroke-width="0.7" opacity="0.55"/>'
    // Right ribbed yellow hood with vertical grip lines
    +'<g stroke="#c78700" stroke-width="0.8" opacity="0.72">'
    +'<line x1="296" y1="10" x2="296" y2="110"/><line x1="302" y1="10" x2="302" y2="110"/>'
    +'<line x1="308" y1="10" x2="308" y2="110"/><line x1="314" y1="10" x2="314" y2="110"/>'
    +'<line x1="320" y1="10" x2="320" y2="110"/><line x1="326" y1="10" x2="326" y2="110"/>'
    +'<line x1="332" y1="10" x2="332" y2="110"/><line x1="338" y1="10" x2="338" y2="110"/>'
    +'<line x1="344" y1="10" x2="344" y2="110"/><line x1="350" y1="10" x2="350" y2="110"/>'
    +'<line x1="356" y1="10" x2="356" y2="110"/><line x1="362" y1="10" x2="362" y2="110"/>'
    +'</g>'
    // Stainless screws on right yellow end
    +'<circle cx="358" cy="24" r="4" fill="url(#sbhM)" stroke="#6c6962" stroke-width="0.6"/>'
    +'<circle cx="358" cy="96" r="4" fill="url(#sbhM)" stroke="#6c6962" stroke-width="0.6"/>'
    // Control switch recess matching real AT-SB727 photo rotated horizontal (left side of ribbed hood, side-by-side SPEED + POWER with LED bars)
    +'<rect x="258" y="24" width="38" height="48" rx="3" fill="#17191c" stroke="#363a40" stroke-width="1"/>'
    +'<rect x="266" y="29" width="16" height="16" rx="1.6" fill="url(#sbhM)" stroke="#555" stroke-width="0.6"/>'
    +'<rect x="285" y="33.5" width="4" height="7" rx="0.8" fill="#2c3138" stroke="#68707a" stroke-width="0.5"/>'
    +'<rect x="266" y="51" width="16" height="16" rx="1.6" fill="url(#sbhM)" stroke="#555" stroke-width="0.6"/>'
    +'<circle cx="274" cy="59" r="1.4" fill="#777"/>'
    +'<rect x="285" y="55.5" width="4" height="7" rx="0.8" fill="#2c3138" stroke="#68707a" stroke-width="0.5"/>'
    +'<g fill="#aeb5bc" font-family="Segoe UI,Arial,sans-serif" font-size="4.4" font-weight="700" letter-spacing="0.2" text-anchor="end">'
    +'<text x="253" y="36">SPEED</text>'
    +'<text x="253" y="42">33 45</text>'
    +'<text x="253" y="60">POWER</text>'
    +'</g>'
    +'</svg>';
}
function buildTonearmSvg(){
  // Horizontal left-pointing arm: hinge on RIGHT (hidden under hood!), stylus headshell pointing LEFT
  return '<svg viewBox="0 0 144 34" aria-hidden="true">'
    +'<rect x="30" y="13" width="104" height="8" rx="3" fill="#e2e5e8" stroke="#4f5358" stroke-width="0.9"/>'
    +'<rect x="32" y="15" width="100" height="2.4" fill="#ffffff" opacity="0.72"/>'
    +'<circle cx="132" cy="17" r="6" fill="#4b4f54" stroke="#222528" stroke-width="0.8"/>'
    +'<path d="M32 9 L32 25 L6 27 L4 11 Z" fill="#202226" stroke="#0d0e10" stroke-width="0.9"/>'
    +'<rect x="6" y="12" width="6" height="10" rx="1" fill="#eceae3"/>'
    +'</svg>';
}
function setSbRpm(rpm){
  sbRpm=rpm===45?45:33;
  if(sbBox){
    sbBox.classList.toggle('rpm-45',sbRpm===45);
    sbBox.style.setProperty('--sb-rpm-dur',sbRpm===45?'1.33s':'1.8s');
  }
  if(sbRpm33)sbRpm33.setAttribute('aria-pressed',sbRpm===33?'true':'false');
  if(sbRpm45)sbRpm45.setAttribute('aria-pressed',sbRpm===45?'true':'false');
  renderSbPressing(sbPressing);
}
function toggleSbEject(forceOut){
  if(!sbBox||!sbVinyl)return;
  clearSbTimers();
  sbEjected=typeof forceOut==='boolean'?forceOut:!sbEjected;
  if(sbEjected)audio.pause();
  sbBox.classList.toggle('sb-ejected',sbEjected);
  sbVinyl.classList.toggle('is-out',sbEjected);
  if(sbEjected)sbBox.classList.remove('arm-on');
  if(sbEjectBtn)sbEjectBtn.textContent=sbEjected?'▼ LOAD LP':'⏏ EJECT';
  playMechSound('eject');
  syncAll();
}
function flipVinylSide(){
  if(!sbBox||!sbVinyl||!sbVinyl3d)return;
  clearSbTimers();
  const nextSide=sbSide==='A'?'B':'A';
  const {list,mid}=sideBounds();
  const wasPlaying=!audio.paused&&Boolean(audio.src);
  sbEjected=false;
  sbBox.classList.remove('arm-on');
  playMechSound('eject');
  sbTimers.push(setTimeout(()=>{
    sbBox.classList.add('sb-ejected');
    sbVinyl.classList.add('is-out');
  },220));
  sbTimers.push(setTimeout(()=>{
    sbSide=nextSide;
    sbVinyl3d.classList.toggle('is-side-b',sbSide==='B');
    if(sbFlipBtn)sbFlipBtn.textContent='↺ SIDE '+sbSide;
    playMechSound('tick');
  },620));
  sbTimers.push(setTimeout(()=>{
    sbVinyl.classList.remove('is-out');
    sbBox.classList.remove('sb-ejected');
    if(list.length>1){
      playItem(list[nextSide==='A'?0:mid]);
      if(!wasPlaying)audio.pause();
    }
    if(sbEjectBtn)sbEjectBtn.textContent='⏏ EJECT';
    playNeedlePop();
  },1460));
  sbTimers.push(setTimeout(()=>{
    if(!audio.paused&&!sbEjected)sbBox.classList.add('arm-on');
  },1900));
}
const tplSb=document.getElementById('tplSoundBurger');
if(tplSb){
  const space=node('div',undefined,'sb-turntable-space');
  sbVolToast=node('div','VOL 100%','sb-vol-toast');
  sbBox=node('div',undefined,'sb-deck-box');
  const platterShadow=node('div',undefined,'sb-platter-shadow');

  const anchor=node('div',undefined,'sb-vinyl-anchor');
  sbVinyl=node('div',undefined,'sb-vinyl');
  sbVinyl3d=node('div',undefined,'sb-vinyl-3d');
  const faceA=node('div',undefined,'sb-vinyl-face side-a');
  sbFaceSvgA=node('div');faceA.append(sbFaceSvgA);
  sbArtA=node('img');sbArtA.className='sb-label-art';sbArtA.alt='';faceA.append(sbArtA);
  const faceB=node('div',undefined,'sb-vinyl-face side-b');
  sbFaceSvgB=node('div');faceB.append(sbFaceSvgB);
  sbArtB=node('img');sbArtB.className='sb-label-art';sbArtB.alt='';faceB.append(sbArtB);
  sbVinyl3d.append(faceA,faceB);
  sbVinyl.append(sbVinyl3d);
  sbVinyl.title='Click exposed vinyl grooves to needle-drop seek · when ejected, click to load';
  // Needle-drop seek directly on the exposed vinyl grooves!
  sbVinyl.addEventListener('click',e=>{
    if(sbEjected){toggleSbEject(false);ensureWebAudio();if(!audio.src)step(0);else audio.play().catch(()=>{});return}
    if(!audio.src||!Number.isFinite(audio.duration)||audio.duration<=0)return;
    const rect=sbVinyl.getBoundingClientRect();
    const dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2);
    const rNorm=Math.hypot(dx,dy)/(rect.width/2);
    if(rNorm<0.36||rNorm>0.99)return;
    const pct=Math.max(0,Math.min(1,(0.96-rNorm)/(0.96-0.42)));
    audio.currentTime=pct*audio.duration;
    playNeedlePop();
    if(audio.paused){ensureWebAudio();audio.play().catch(()=>{})}
    syncVinylLabel();
  });
  anchor.append(sbVinyl);

  // Horizontal upper Sound Burger jaw clamping OVER the middle of the oversized vinyl
  const bodyHoriz=node('div',undefined,'sb-body-horiz');
  bodyHoriz.innerHTML=buildSoundBurgerHorizSvg();

  // Silver tonearm pivoting from lower-right over the exposed bottom vinyl grooves
  const armEl=node('div',undefined,'sb-arm-overlay');armEl.innerHTML=buildTonearmSvg();
  const hsPwr=node('button','','sb-hs power');hsPwr.type='button';hsPwr.title='Power · Play / Pause';hsPwr.setAttribute('aria-label','Power Play or Pause');
  const hsSpd=node('button','','sb-hs speed');hsSpd.type='button';hsSpd.title='Toggle speed 33 / 45 RPM';hsSpd.setAttribute('aria-label','Toggle 33 or 45 RPM');
  hsPwr.onclick=()=>{
    ensureWebAudio();
    if(sbEjected){toggleSbEject(false);setTimeout(()=>{playNeedlePop();if(!audio.src)step(0);else audio.play().catch(()=>{})},550);return}
    if(!audio.src){playNeedlePop();step(0)}
    else if(audio.paused){playNeedlePop();audio.play().catch(e=>{if(e.name!=='AbortError')notice(e.message)})}
    else{playMechSound('stop');audio.pause()}
  };
  hsSpd.onclick=()=>{playMechSound('tick');setSbRpm(sbRpm===33?45:33)};
  const ledPwr=node('span',undefined,'sb-led pwr');
  const ledBt=node('span',undefined,'sb-led bt');
  const ledSpd=node('span',undefined,'sb-led spd');
  sbBox.append(platterShadow,anchor,bodyHoriz,armEl,hsPwr,hsSpd,ledPwr,ledBt,ledSpd);
  sbBox.addEventListener('wheel',e=>{
    e.preventDefault();
    const nextVol=Math.max(0,Math.min(1,Math.round((audio.volume+(e.deltaY<0?0.05:-0.05))*100)/100));
    audio.volume=nextVol;audio.muted=nextVol===0;
    localStorage.setItem('netmd-local-vol',String(nextVol));
    waVol.value=String(nextVol);
    if(fcVolSl)fcVolSl.value=String(nextVol);
    const smallVol=dock.querySelector('.rp-vol');if(smallVol)smallVol.value=String(nextVol);
    showSbVolToast(nextVol);
  },{passive:false});
  space.append(sbVolToast,sbBox);

  const controlsBar=node('div',undefined,'sb-controls-bar');
  sbRpm33=node('button','33⅓','sb-ctrl-btn');sbRpm33.type='button';sbRpm33.setAttribute('aria-pressed','true');
  sbRpm45=node('button','45','sb-ctrl-btn');sbRpm45.type='button';sbRpm45.setAttribute('aria-pressed','false');
  sbRpm33.onclick=()=>setSbRpm(33);sbRpm45.onclick=()=>setSbRpm(45);
  sbFlipBtn=node('button','↺ SIDE A','sb-ctrl-btn');sbFlipBtn.type='button';sbFlipBtn.title='Flip record Side A ↔ B (R)';
  sbFlipBtn.onclick=flipVinylSide;
  sbEjectBtn=node('button','⏏ EJECT','sb-ctrl-btn');sbEjectBtn.type='button';
  sbEjectBtn.onclick=()=>toggleSbEject();
  const swatches=node('div',undefined,'sb-swatches');swatches.setAttribute('aria-label','Special vinyl pressing color');
  for(const [k,info] of Object.entries(SB_PRESSINGS)){
    const sw=node('button','','sb-swatch');sw.type='button';sw.dataset.press=k;
    sw.style.background=info.swatch;sw.title=info.name;sw.setAttribute('aria-label',info.name);
    sw.setAttribute('aria-pressed',k===sbPressing?'true':'false');
    sw.onclick=()=>{playMechSound('tick');renderSbPressing(k)};
    swatches.append(sw);
  }
  controlsBar.append(sbRpm33,sbRpm45,sbFlipBtn,sbEjectBtn,swatches);
  const hint=node('div','Click exposed grooves to needle-drop · scroll to adjust volume','sb-hint');
  sbStage.append(space,controlsBar,hint);
  mainWin.insertBefore(sbStage,displayRow);
  renderSbPressing('clear');
}

// --- Interactive Fosi Audio Top-Loading CD Player Stage (CD-only controls) ---
const fcStage=node('div',undefined,'fc-stage');fcStage.hidden=true;
let fcBox=null,fcCdSlot=null,fcCdSvgHost=null,fcCdArt=null,fcCdLabel=null,fcOled=null,fcVolSl=null,fcEjectBtn=null,fcEjected=false,fcDiscKey='album',fcLastArt='',fcTimers=[];
const CD_STYLES={
  album:{name:'Album Art CD',swatch:'linear-gradient(135deg,#c84b31,#f5d6b8,#2a5c6d)',base:['#e7ecf2','#cdd4dd','#9da6b2'],mirror:'#d7dde4',accent:'#242629',ink:'#1f2124',art:true},
  silver:{name:'Classic Rainbow Silver',swatch:'conic-gradient(from 30deg,#8b95a3,#f8fafc,#6de6ff,#ff82d1,#f3ff82,#707a88,#f6f9fc,#8b95a3)',base:['#a3adb9','#eef2f6','#737d8c'],mirror:'#c6cdd6',accent:'#242930',ink:'#1b2026',art:false},
  gold:{name:'Audiophile 24K Gold',swatch:'conic-gradient(from 40deg,#9c7018,#fff3bd,#e0ad3b,#8f6210,#ffe88a,#d69f2c,#9c7018)',base:['#a87a1c','#f8df86','#7d560e'],mirror:'#d9ad45',accent:'#4a2e04',ink:'#382202',art:false},
  cobalt:{name:'Y2K Translucent Blue',swatch:'conic-gradient(from 20deg,#0f356e,#9ee2ff,#2d7ad6,#092248,#74f2e8,#2d7ad6,#0f356e)',base:['#133f7d','#5da8f0','#0c2954'],mirror:'#4a90d6',accent:'#0a244a',ink:'#eaf6ff',art:false},
  black:{name:'Stealth Black CD-R',swatch:'conic-gradient(from 35deg,#12151c,#5a6273,#7b68ee,#0d1017,#4ecdc4,#5a6273,#12151c)',base:['#1a1e28','#485060','#0e1118'],mirror:'#363c4a',accent:'#dfe6f0',ink:'#e6edf5',art:false}
};
function clearFcTimers(){while(fcTimers.length)clearTimeout(fcTimers.pop())}
function syncCdInfo(){
  const {list}=sideBounds();
  const cur=currentFile();
  const idx=list.findIndex(x=>x.file===cur);
  if(fcCdLabel){
    const raw=(previewLabel.textContent||'COMPACT DISC').replace(/\s*—\s*local source file$/i,'').trim()||'COMPACT DISC';
    fcCdLabel.textContent=(raw.length>14?raw.slice(0,13)+'…':raw).toUpperCase();
  }
  if(fcOled){
    if(fcEjected)fcOled.textContent='OPEN';
    else if(!audio.src)fcOled.textContent='CD · 00:00';
    else{
      const trk=idx>=0?'T'+String(idx+1).padStart(2,'0'):'CD';
      fcOled.textContent=(audio.paused?'‖ ':trk+' ')+fmt(audio.currentTime||0);
    }
  }
  if(fcVolSl)fcVolSl.value=String(audio.volume);
  if(cur!==fcLastArt){
    fcLastArt=cur;
    if(fcCdArt){
      if(!cur){fcCdArt.classList.remove('loaded');fcCdArt.removeAttribute('src')}
      else{
        fcCdArt.classList.remove('loaded');
        fcCdArt.onload=()=>fcCdArt.classList.add('loaded');
        fcCdArt.onerror=()=>fcCdArt.classList.remove('loaded');
        fcCdArt.src='/api/local-cover?token='+encodeURIComponent(token)+'&file='+encodeURIComponent(cur);
      }
    }
  }
}
function buildCdSvg(styleKey){
  const st=CD_STYLES[styleKey]||CD_STYLES.silver;
  const isArt=st.art;
  const gid='cdBase_'+styleKey;
  const rdg='cdRad_'+styleKey;
  const mg='cdDataMask_'+styleKey;
  const arcTop='cdArcTop_'+styleKey;
  const arcBot='cdArcBot_'+styleKey;
  const isDark=styleKey==='black';
  const isCobalt=styleKey==='cobalt';
  const hubStroke=isDark?'#9aa4b5':(isCobalt?'#b5e0ff':'#5a626c');
  const bandFill=isArt?'#d6dce3':st.mirror;
  const textFill=isArt?'#242220':st.ink;
  // Fine laser-etched radial matrix barcode ticks inside the inner mirror ring (authentic CD hallmark!)
  let ticks='';
  for(let i=0;i<36;i++){
    const a=(i/36)*Math.PI*2;
    const x1=(90+Math.cos(a)*28.1).toFixed(2),y1=(90+Math.sin(a)*28.1).toFixed(2);
    const len=i%3===0?2.6:1.4;
    const x2=(90+Math.cos(a)*(28.1+len)).toFixed(2),y2=(90+Math.sin(a)*(28.1+len)).toFixed(2);
    ticks+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+st.accent+'" stroke-width="'+(i%5===0?'0.9':'0.45')+'" stroke-opacity="0.45"/>';
  }
  return '<svg viewBox="0 0 180 180" role="img" aria-label="Compact Disc '+st.name+'">'
    +'<defs>'
    +'<linearGradient id="'+gid+'" x1="0" y1="0" x2="1" y2="1">'
    +'<stop offset="0%" stop-color="'+st.base[0]+'"/>'
    +'<stop offset="28%" stop-color="'+st.base[1]+'"/>'
    +'<stop offset="56%" stop-color="'+st.base[2]+'"/>'
    +'<stop offset="82%" stop-color="'+st.base[1]+'"/>'
    +'<stop offset="100%" stop-color="'+st.base[0]+'"/>'
    +'</linearGradient>'
    +'<radialGradient id="'+rdg+'" cx="50%" cy="50%" r="50%">'
    +'<stop offset="0%" stop-color="#000" stop-opacity="0"/>'
    +'<stop offset="32%" stop-color="#000" stop-opacity="0.16"/>'
    +'<stop offset="38%" stop-color="#fff" stop-opacity="0.22"/>'
    +'<stop offset="68%" stop-color="#000" stop-opacity="0.06"/>'
    +'<stop offset="93%" stop-color="#000" stop-opacity="0.22"/>'
    +'<stop offset="98%" stop-color="#fff" stop-opacity="0.5"/>'
    +'<stop offset="100%" stop-color="#000" stop-opacity="0.35"/>'
    +'</radialGradient>'
    +'<mask id="'+mg+'">'
    +'<rect x="0" y="0" width="180" height="180" fill="#000"/>'
    +'<circle cx="90" cy="90" r="85.8" fill="#fff"/>'
    +'<circle cx="90" cy="90" r="27" fill="#000"/>'
    +'</mask>'
    +'<path id="'+arcTop+'" d="M 59.5,90 A 30.5,30.5 0 1,1 120.5,90"/>'
    +'<path id="'+arcBot+'" d="M 58.6,90 A 31.4,31.4 0 0,0 121.4,90"/>'
    +'</defs>'
    // Clear polycarbonate center clamping hub (reveals real Fosi spindle underneath)
    +'<path d="M 63,90 A 27,27 0 1,1 117,90 A 27,27 0 1,1 63,90 Z M 78.8,90 A 11.2,11.2 0 1,0 101.2,90 A 11.2,11.2 0 1,0 78.8,90 Z" fill="#e6ecf2" fill-opacity="'+(isDark?'0.18':'0.34')+'" fill-rule="evenodd"/>'
    // Raised molded stacking ring ridge + subtle grip shadow inside hub
    +'<circle cx="90" cy="90" r="23.2" fill="none" stroke="#181c22" stroke-width="1.2" stroke-opacity="0.45"/>'
    +'<circle cx="90" cy="90" r="21.8" fill="none" stroke="#ffffff" stroke-width="1.0" stroke-opacity="0.82"/>'
    +'<circle cx="90" cy="90" r="11.3" fill="none" stroke="#14161a" stroke-width="1.1" stroke-opacity="0.72"/>'
    +'<circle cx="90" cy="90" r="12.2" fill="none" stroke="#ffffff" stroke-width="0.75" stroke-opacity="0.78"/>'
    +'<circle cx="90" cy="90" r="26.8" fill="none" stroke="'+hubStroke+'" stroke-width="0.9" stroke-opacity="0.65"/>'
    +'<g class="fc-disc-spin">'
    // Opaque metallic optical data zone (non-album styles NEVER let cover bleed through!)
    +(isArt
      ? ''
      : '<circle cx="90" cy="90" r="85.8" fill="url(#'+gid+')" mask="url(#'+mg+')"/>'
        +'<circle cx="90" cy="90" r="85.8" fill="url(#'+rdg+')" mask="url(#'+mg+')"/>'
        // Subtle data lead-in / lead-out zone rings typical of real pressed & CD-R discs
        +'<circle cx="90" cy="90" r="35.6" fill="none" stroke="#000" stroke-width="0.6" stroke-opacity="0.18"/>'
        +'<circle cx="90" cy="90" r="82.2" fill="none" stroke="#fff" stroke-width="0.7" stroke-opacity="0.32"/>')
    // Exposed silver inner matrix / mirror ring (on BOTH label-side album CDs and data-side finishes!)
    +'<path d="M 55.2,90 A 34.8,34.8 0 1,1 124.8,90 A 34.8,34.8 0 1,1 55.2,90 Z M 63,90 A 27,27 0 1,0 117,90 A 27,27 0 1,0 63,90 Z" fill="'+bandFill+'" fill-opacity="'+(isArt?'0.92':'0.96')+'" fill-rule="evenodd"/>'
    +ticks
    +'<circle cx="90" cy="90" r="34.8" fill="none" stroke="#ffffff" stroke-width="0.8" stroke-opacity="0.72"/>'
    +'<circle cx="90" cy="90" r="34.1" fill="none" stroke="#181c22" stroke-width="0.6" stroke-opacity="0.36"/>'
    +'<circle cx="90" cy="90" r="27" fill="none" stroke="#14171c" stroke-width="0.8" stroke-opacity="0.52"/>'
    // Crisp legible curved matrix ring text
    +'<text font-family="Consolas,monospace" font-size="3.6" font-weight="800" letter-spacing="0.55" fill="'+st.accent+'" opacity="0.9">'
    +'<textPath href="#'+arcTop+'" startOffset="50%" text-anchor="middle">DIGITAL AUDIO</textPath>'
    +'</text>'
    +'<text font-family="Segoe UI,Arial,sans-serif" font-size="3.3" font-weight="700" letter-spacing="0.35" fill="'+textFill+'" opacity="0.88">'
    +'<textPath id="fcCdLabelText" href="#'+arcBot+'" startOffset="50%" text-anchor="middle">COMPACT DISC</textPath>'
    +'</text>'
    // Tiny registration notch on inner hub so disc rotation reads crisply
    +'<rect x="88.8" y="57.2" width="2.4" height="3.2" rx="0.6" fill="'+st.accent+'" opacity="0.55"/>'
    +'</g>'
    // Razor-sharp clear polycarbonate bevelled outer edge lip
    +'<circle cx="90" cy="90" r="85.8" fill="none" stroke="'+(isDark?'#7d8699':'#4d545e')+'" stroke-width="1.2" stroke-opacity="0.78"/>'
    +'<circle cx="90" cy="90" r="84.4" fill="none" stroke="#ffffff" stroke-width="1.0" stroke-opacity="0.82"/>'
    +(isArt?'<circle cx="90" cy="90" r="82.6" fill="none" stroke="#dfe4ea" stroke-width="2.2" stroke-opacity="0.72"/>':'')
    +'</svg>';
}
function renderCdStyle(key){
  fcDiscKey=CD_STYLES[key]?key:'album';
  if(fcCdSvgHost)fcCdSvgHost.innerHTML=buildCdSvg(fcDiscKey);
  if(fcCdSlot){
    fcCdSlot.classList.toggle('art-disc',Boolean(CD_STYLES[fcDiscKey].art));
    fcCdSlot.dataset.cd=fcDiscKey;
  }
  fcCdLabel=fcCdSvgHost?.querySelector('#fcCdLabelText')||null;
  document.querySelectorAll('.fc-swatch').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cd===fcDiscKey?'true':'false'));
  syncCdInfo();
}
function runCdLoad(){
  if(!fcBox||!fcCdSlot)return;
  clearFcTimers();
  fcEjected=false;
  playMechSound('eject');
  syncCdInfo();
  if(fcEjectBtn)fcEjectBtn.textContent='⏏ OPEN LID';
  const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced){fcBox.classList.remove('lid-open','cd-ejected');fcCdSlot.classList.remove('is-out');return}
  fcBox.classList.add('lid-open');
  fcBox.classList.remove('cd-ejected');
  fcCdSlot.classList.add('is-out');
  void fcBox.offsetWidth;
  fcTimers.push(setTimeout(()=>{fcCdSlot.classList.remove('is-out');playMechSound('play')},280));
  fcTimers.push(setTimeout(()=>fcBox.classList.remove('lid-open'),920));
}
function ejectCd(){
  if(!fcBox||!fcCdSlot)return;
  clearFcTimers();
  fcEjected=true;
  audio.pause();
  playMechSound('eject');
  syncCdInfo();
  if(fcEjectBtn)fcEjectBtn.textContent='▼ CLOSE LID';
  fcBox.classList.add('lid-open','cd-ejected');
  fcTimers.push(setTimeout(()=>fcCdSlot.classList.add('is-out'),220));
}
const tplFc=document.getElementById('tplFosiCd');
if(tplFc){
  const mainRow=node('div',undefined,'fc-main-row');
  const wrap=node('div',undefined,'fc-deck-wrap');
  fcBox=node('div',undefined,'fc-deck-box');
  fcBox.append(cloneSvgUnique(tplFc,'fc_'));
  fcCdSlot=node('div',undefined,'fc-cd-slot');
  fcCdArt=node('img');fcCdArt.className='fc-cd-art';fcCdArt.alt='';
  fcCdSvgHost=node('div');fcCdSvgHost.style.cssText='position:absolute;inset:0';
  fcCdSlot.append(fcCdArt,fcCdSvgHost);
  fcCdSlot.title='Click to load CD onto spindle';
  fcCdSlot.onclick=()=>{if(fcEjected)runCdLoad()};
  const lid=node('div',undefined,'fc-lid-ring');
  const laser=node('span',undefined,'fc-laser-led');
  fcOled=node('div','CD · 00:00','fc-oled-live');
  const hIn=node('button','','fc-hs in');hIn.type='button';hIn.title='Open / Load CD';hIn.setAttribute('aria-label','Open or load CD');
  const hOut=node('button','','fc-hs out');hOut.type='button';hOut.title='Eject / Load CD';hOut.setAttribute('aria-label','Eject or load CD');
  const hPlay=node('button','','fc-hs play');hPlay.type='button';hPlay.title='Play / Pause';hPlay.setAttribute('aria-label','Play or pause');
  const hPrev=node('button','','fc-hs prev');hPrev.type='button';hPrev.title='Previous track';hPrev.setAttribute('aria-label','Previous track');
  const hNext=node('button','','fc-hs next');hNext.type='button';hNext.title='Next track';hNext.setAttribute('aria-label','Next track');
  const hStop=node('button','','fc-hs stop');hStop.type='button';hStop.title='Stop';hStop.setAttribute('aria-label','Stop');
  hIn.onclick=()=>{if(fcEjected)runCdLoad();else ejectCd()};
  hOut.onclick=()=>{if(fcEjected)runCdLoad();else ejectCd()};
  hPlay.onclick=()=>{ensureWebAudio();if(fcEjected){runCdLoad();setTimeout(()=>{if(!audio.src)step(0);else audio.play().catch(()=>{})},950);return}if(!audio.src){playMechSound('play');step(0)}else if(audio.paused){playMechSound('play');audio.play().catch(e=>{if(e.name!=='AbortError')notice(e.message)})}else{playMechSound('stop');audio.pause()}};
  hPrev.onclick=()=>{playMechSound('tick');if(fcEjected)runCdLoad();step(-1)};
  hNext.onclick=()=>{playMechSound('tick');if(fcEjected)runCdLoad();step(1)};
  hStop.onclick=()=>{playMechSound('stop');audio.pause();audio.currentTime=0;syncAll()};
  fcBox.append(fcCdSlot,laser,lid,fcOled,hIn,hOut,hPlay,hPrev,hNext,hStop);
  // Scroll wheel over CD player adjusts volume (synced with orange slider)
  fcBox.addEventListener('wheel',e=>{
    e.preventDefault();
    const nextVol=Math.max(0,Math.min(1,Math.round((audio.volume+(e.deltaY<0?0.05:-0.05))*100)/100));
    audio.volume=nextVol;audio.muted=nextVol===0;
    localStorage.setItem('netmd-local-vol',String(nextVol));
    waVol.value=String(nextVol);
    if(fcVolSl)fcVolSl.value=String(nextVol);
    const smallVol=dock.querySelector('.rp-vol');if(smallVol)smallVol.value=String(nextVol);
  },{passive:false});
  wrap.append(fcBox);

  const volCol=node('div',undefined,'fc-vol-col');
  volCol.append(node('span','+'));
  fcVolSl=node('input');fcVolSl.type='range';fcVolSl.min=0;fcVolSl.max=1;fcVolSl.step=0.02;fcVolSl.value=String(audio.volume);fcVolSl.className='fc-vol-slider';fcVolSl.setAttribute('aria-label','Fosi Audio orange volume slider');
  fcVolSl.oninput=()=>{
    audio.volume=Number(fcVolSl.value);audio.muted=audio.volume===0;
    localStorage.setItem('netmd-local-vol',String(audio.volume));
    waVol.value=fcVolSl.value;
    const smallVol=dock.querySelector('.rp-vol');if(smallVol)smallVol.value=fcVolSl.value;
  };
  volCol.append(fcVolSl,node('span','VOL −'));
  mainRow.append(wrap,volCol);

  const controlsBar=node('div',undefined,'fc-controls-bar');
  fcEjectBtn=node('button','⏏ OPEN LID','fc-eject-btn');fcEjectBtn.type='button';
  fcEjectBtn.onclick=()=>{if(fcEjected)runCdLoad();else ejectCd()};
  const swatches=node('div',undefined,'fc-swatches');swatches.setAttribute('aria-label','CD disc finish');
  for(const [k,info] of Object.entries(CD_STYLES)){
    const sw=node('button','','fc-swatch');sw.type='button';sw.dataset.cd=k;
    sw.style.background=info.swatch;sw.title=info.name;sw.setAttribute('aria-label',info.name);
    sw.setAttribute('aria-pressed',k===fcDiscKey?'true':'false');
    sw.onclick=()=>{playMechSound('tick');renderCdStyle(k)};
    swatches.append(sw);
  }
  controlsBar.append(fcEjectBtn,swatches);
  const hint=node('div','Use front deck buttons · drag orange slider or scroll for volume','fc-hint');
  fcStage.append(mainRow,controlsBar,hint);
  mainWin.insertBefore(fcStage,displayRow);
  renderCdStyle('album');
}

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

// --- Classic 90s / 2000s Desktop PC Environment (icons + Start taskbar, visible in PC mode) ---
const pcIcons=node('div',undefined,'pc-icons');
function mkPcIcon(glyph,cls,label,fn){
  const b=node('button',undefined,'pc-icon');b.type='button';
  b.append(node('span',glyph,'pc-icon-glyph '+cls),node('span',label));
  b.onclick=fn;return b;
}
pcIcons.append(
  mkPcIcon('♪','','My Music',()=>{plWin.hidden=false;plToggle.setAttribute('aria-pressed','true');plWin.scrollIntoView({behavior:'smooth',block:'nearest'})}),
  mkPcIcon('MD','disc','NetMD\nMZ-N920',()=>setSkin('md')),
);
const pcTaskbar=node('div',undefined,'pc-taskbar');
const pcTbLeft=node('div',undefined,'pc-tb-left');
const pcStartBtn=node('button','⊞ Start','pc-start-btn');pcStartBtn.type='button';
const pcTaskPill=node('span','♪ NetMD Player.exe','pc-task-pill');
pcTbLeft.append(pcStartBtn,pcTaskPill);
const pcClock=node('span','12:00','pc-clock');
pcTaskbar.append(pcTbLeft,pcClock);
const pcStartMenu=node('div',undefined,'pc-start-menu');pcStartMenu.hidden=true;
for(const [lbl,fn] of [
  ['Sony NetMD MZ-N920',()=>setSkin('md')],
  ['Sony Walkman WM-EX610',()=>setSkin('ex610')],
  ['Sound Burger AT-SB727',()=>setSkin('sb')],
  ['Fosi Audio CD Player',()=>setSkin('cd')],
  ['Exit Player',()=>closeOverlay()]
]){
  const it=node('button',lbl,'pc-start-item');it.type='button';
  it.onclick=()=>{pcStartMenu.hidden=true;fn()};
  pcStartMenu.append(it);
}
pcStartBtn.onclick=e=>{e.stopPropagation();pcStartMenu.hidden=!pcStartMenu.hidden};
overlay.addEventListener('click',e=>{if(!pcStartMenu.hidden&&!pcStartMenu.contains(e.target)&&e.target!==pcStartBtn)pcStartMenu.hidden=true});
function updatePcClock(){
  const d=new Date();
  pcClock.textContent=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
}
updatePcClock();setInterval(updatePcClock,15000);
overlay.append(pcIcons,pcTaskbar,pcStartMenu);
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
  overlay.classList.toggle('is-playing',playing);
  syncCassetteLabel();
  syncVinylLabel();
  syncCdInfo();
  syncMdLcd();
  if(sbBox)sbBox.classList.toggle('arm-on',playing&&!sbEjected);
  renderPlaylist();
}

let activeSkin='pc',savedEqOpen=false,savedPlOpen=true;
const SKIN_TITLES={
  pc:'NETMD PLAYER.EXE',
  md:'SONY NET MD · MZ-N920',
  ex610:'SONY WALKMAN · WM-EX610',
  sb:'AUDIO-TECHNICA · SOUND BURGER AT-SB727',
  cd:'FOSI AUDIO · CD PLAYER'
};
function setSkin(mode){
  const prev=activeSkin;
  activeSkin=['pc','md','ex610','sb','cd'].includes(mode)?mode:'pc';
  const isPc=activeSkin==='pc';
  const isMd=activeSkin==='md';
  const isEx=activeSkin==='ex610';
  const isSb=activeSkin==='sb';
  const isCd=activeSkin==='cd';
  const pureHw=isMd||isEx||isSb||isCd;
  const prevPure=prev!=='pc';
  if(pureHw&&!prevPure){savedEqOpen=!eqWin.hidden;savedPlOpen=!plWin.hidden}
  overlay.classList.toggle('pc-desktop',isPc);
  pcIcons.hidden=!isPc;pcTaskbar.hidden=!isPc;pcStartMenu.hidden=true;
  rack.classList.toggle('md-only',isMd);
  rack.classList.toggle('ex-only',isEx);
  rack.classList.toggle('sb-only',isSb);
  rack.classList.toggle('cd-only',isCd);
  mainWin.classList.toggle('md-mode',isMd);
  mainWin.classList.toggle('ex610-mode',isEx);
  mainWin.classList.toggle('sb-mode',isSb);
  mainWin.classList.toggle('cd-mode',isCd);
  mdStage.hidden=!isMd;
  exStage.hidden=!isEx;
  sbStage.hidden=!isSb;
  fcStage.hidden=!isCd;
  // Hardware skins show only controls physically available on each player
  displayRow.hidden=pureHw;
  waScrub.hidden=pureHw;
  btnRow.hidden=pureHw;
  eqWin.hidden=pureHw?true:!savedEqOpen;
  plWin.hidden=pureHw?true:!savedPlOpen;
  titleText.textContent=SKIN_TITLES[activeSkin];
  Object.entries(skinPills).forEach(([k,btn])=>btn.setAttribute('aria-pressed',k===activeSkin?'true':'false'));
  blBtn.hidden=!isPc;
  if(!isMd)clearMdTimers();
  if(!isEx)clearExTimers();
  if(!isSb)clearSbTimers();
  if(!isCd)clearFcTimers();
  if(isMd&&prev!=='md'&&!overlay.hidden)requestAnimationFrame(runMdLoad);
  if(isEx&&prev!=='ex610'&&!overlay.hidden)requestAnimationFrame(runCassetteLoad);
  if(isCd&&prev!=='cd'&&!overlay.hidden)requestAnimationFrame(runCdLoad);
}
function setExMode(on){setSkin(on?'ex610':'pc')}
const openEx610Btn=document.getElementById('openEx610Btn');
if(openEx610Btn)openEx610Btn.onclick=()=>{setSkin('ex610');openOverlay();if(!audio.src)step(0)};
const openSbBtn=document.getElementById('openSbBtn');
if(openSbBtn)openSbBtn.onclick=()=>{setSkin('sb');openOverlay();if(!audio.src)step(0)};
const openCdBtn=document.getElementById('openCdBtn');
if(openCdBtn)openCdBtn.onclick=()=>{setSkin('cd');openOverlay();if(!audio.src)step(0)};
window.__netmdOpenEx610=()=>{setSkin('ex610');openOverlay()};
window.__netmdOpenSkin=m=>{setSkin(m);openOverlay()};

function openOverlay(){
  overlay.hidden=false;
  document.body.classList.add('wa-open');
  setSkin(activeSkin);
  ensureWebAudio();
  lastTitleKey='';
  syncAll();
  if(activeSkin==='md')requestAnimationFrame(runMdLoad);
  if(activeSkin==='ex610')requestAnimationFrame(runCassetteLoad);
  if(activeSkin==='cd')requestAnimationFrame(runCdLoad);
  if(!rafId)drawViz();
}
function closeOverlay(){
  clearMdTimers();
  clearExTimers();
  clearSbTimers();
  clearFcTimers();
  pcStartMenu.hidden=true;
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
  if(fcVolSl)fcVolSl.value=waVol.value;
};
waScrub.oninput=()=>{seeking=true;const dur=audio.duration||0;if(Number.isFinite(dur)&&dur>0)timeBox.textContent=fmt((Number(waScrub.value)/1000)*dur).padStart(5,'0')};
waScrub.onchange=()=>{const dur=audio.duration||0;if(Number.isFinite(dur)&&dur>0)audio.currentTime=(Number(waScrub.value)/1000)*dur;seeking=false};

audio.addEventListener('timeupdate',()=>{if(!overlay.hidden){const dur=audio.duration||0,ct=audio.currentTime||0;timeBox.textContent=fmt(ct).padStart(5,'0');waDur.textContent=fmt(ct)+' / '+(Number.isFinite(dur)&&dur>0?fmt(dur):'—');if(fcOled&&!fcEjected){const l=activeList(),ix=l.findIndex(x=>x.file===currentFile());fcOled.textContent=(audio.paused?'‖ ':(ix>=0?'T'+String(ix+1).padStart(2,'0')+' ':'CD '))+fmt(ct)}if(activeSkin==='md')syncMdLcd();if(sbBox&&Number.isFinite(dur)&&dur>0)sbBox.style.setProperty('--sb-arm-deg',(-35+(ct/dur)*13).toFixed(1)+'deg');if(!seeking)waScrub.value=String(Number.isFinite(dur)&&dur>0?Math.round((ct/dur)*1000):0)}});
audio.addEventListener('play',()=>{if(!overlay.hidden)syncAll()});
audio.addEventListener('pause',()=>{if(!overlay.hidden)syncAll()});
audio.addEventListener('loadstart',()=>{if(!overlay.hidden)syncAll()});

document.addEventListener('keydown',e=>{
  if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(e.key==='Escape'&&!overlay.hidden)closeOverlay();
  if((e.key==='f'||e.key==='F')&&audio.src&&overlay.hidden)openOverlay();
  if(!overlay.hidden&&activeSkin==='ex610'){
    const k=e.key.toLowerCase();
    if(k==='h'&&exHoldBtn){e.preventDefault();exHoldBtn.click()}
    else if(k==='r'){e.preventDefault();flipCassetteSide()}
    else if(k==='e'){e.preventDefault();if(!exHeld){if(exEjected)runCassetteLoad();else ejectCassette()}}
    else if(k==='s'){e.preventDefault();if(!exHeld){playMechSound('stop');audio.pause();audio.currentTime=0;syncAll()}}
    else if(e.code==='Space'){e.preventDefault();if(!exHeld){ensureWebAudio();playMechSound('play');if(exEjected){runCassetteLoad(false);setTimeout(()=>{if(!audio.src)step(0);else audio.play().catch(()=>{})},950)}else if(!audio.src)step(0);else if(audio.paused)audio.play().catch(()=>{});else audio.pause()}}
  }
  if(!overlay.hidden&&activeSkin==='cd'){
    const k=e.key.toLowerCase();
    if(k==='e'){e.preventDefault();if(fcEjected)runCdLoad();else ejectCd()}
    else if(k==='s'){e.preventDefault();playMechSound('stop');audio.pause();audio.currentTime=0;syncAll()}
    else if(e.code==='Space'){e.preventDefault();ensureWebAudio();if(fcEjected){runCdLoad();setTimeout(()=>{if(!audio.src)step(0);else audio.play().catch(()=>{})},950)}else if(!audio.src){playMechSound('play');step(0)}else if(audio.paused){playMechSound('play');audio.play().catch(()=>{})}else{playMechSound('stop');audio.pause()}}
  }
  if(!overlay.hidden&&activeSkin==='sb'){
    const k=e.key.toLowerCase();
    if(k==='r'){e.preventDefault();flipVinylSide()}
    else if(k==='e'){e.preventDefault();toggleSbEject()}
    else if(e.code==='Space'){e.preventDefault();ensureWebAudio();if(sbEjected){toggleSbEject(false);setTimeout(()=>{playNeedlePop();if(!audio.src)step(0);else audio.play().catch(()=>{})},550)}else if(!audio.src){playNeedlePop();step(0)}else if(audio.paused){playNeedlePop();audio.play().catch(()=>{})}else{playMechSound('stop');audio.pause()}}
  }
});
})();
