// Clean, minimal yt-dlp importer view inside NetMD Studio.
(()=>{
const root=window.__netmdViews?.Fetch;
if(!root)return;

const head=node('div',undefined,'view-head');
const titleWrap=node('div');
titleWrap.append(node('h2','Fetch'),node('p','One track at a time with cooldowns to avoid YouTube blocks.','view-sub'));
const envText=node('span','Checking yt-dlp…','pill');
head.append(titleWrap,envText);
root.append(head);

const feedback=node('div',undefined,'dl-notice');feedback.hidden=true;
root.append(feedback);

const grid=node('div',undefined,'fetch-grid');
const left=node('div',undefined,'fetch-col');
const right=node('div',undefined,'fetch-col');
grid.append(left,right);
root.append(grid);

// --- Left: folder, urls.txt, pacing + cookies, primary action ---
const folderField=node('div',undefined,'field');
const folderLabel=node('label','Folder');folderLabel.htmlFor='dlFolderInput';
const folderMeta=node('small','','muted');
folderLabel.append(folderMeta);
const folderRow=node('div',undefined,'row');folderRow.style.flexWrap='nowrap';folderRow.style.gap='8px';
const folderSelect=node('select');folderSelect.setAttribute('aria-label','Choose folder');folderSelect.style.flex='1';
const folderInput=node('input');folderInput.id='dlFolderInput';folderInput.placeholder='05 - Yokohama Nights';folderInput.style.flex='1.15';
const loadFolderBtn=node('button','Load','ghost');loadFolderBtn.type='button';
folderRow.append(folderSelect,folderInput,loadFolderBtn);
folderField.append(folderLabel,folderRow);
left.append(folderField);

const urlsField=node('div',undefined,'field');
const urlsLabel=node('label','urls.txt');urlsLabel.htmlFor='dlUrls';
const urlsCount=node('small','0 URLs','muted');urlsLabel.append(urlsCount);
const urlsArea=node('textarea');urlsArea.id='dlUrls';urlsArea.rows=8;
urlsArea.placeholder='https://www.youtube.com/watch?v=...\nhttps://youtu.be/...\n# one link per line';
const urlsActions=node('div',undefined,'row');urlsActions.style.justifyContent='space-between';urlsActions.style.flexWrap='wrap';
const urlsHint=node('small','Paste links, drop a .txt file, or choose one below.','muted');
const urlsBtnGroup=node('div',undefined,'row');urlsBtnGroup.style.gap='8px';
const fileInput=node('input');fileInput.type='file';fileInput.accept='.txt,text/plain';fileInput.hidden=true;fileInput.setAttribute('aria-label','Choose existing urls.txt file');
const pickFileBtn=node('button','Choose file','ghost');pickFileBtn.type='button';
const saveUrlsBtn=node('button','Save urls.txt','ghost');saveUrlsBtn.type='button';
urlsBtnGroup.append(fileInput,pickFileBtn,saveUrlsBtn);
urlsActions.append(urlsHint,urlsBtnGroup);
urlsField.append(urlsLabel,urlsArea,urlsActions);
left.append(urlsField);

const how=node('p','Each line is downloaded in order as 01 - Title.flac. Finished links are recorded in downloaded.txt so re-running skips them automatically.','how-line');
left.append(how);

const quickRow=node('div',undefined,'field-row-3');
const presetField=node('div',undefined,'field');
presetField.append(node('span','Pacing','field-label'));
const presetGroup=node('div',undefined,'segmented');
const presetButtons={};
let presets=[];
let selectedPreset='gentle';
presetField.append(presetGroup);

const parallelField=node('div',undefined,'field');
parallelField.append(node('span','Parallel','field-label'));
const parallelGroup=node('div',undefined,'segmented');
const parallelButtons={};
let selectedConcurrency=1;
for(const n of [1,2,3]){
  const b=node('button',String(n));b.type='button';
  b.title=n===1?'1 track at a time (safest against blocks)':n+' tracks in parallel (faster, higher 429 risk)';
  b.setAttribute('aria-pressed',String(n===selectedConcurrency));
  b.onclick=()=>{selectedConcurrency=n;for(const [k,el] of Object.entries(parallelButtons))el.setAttribute('aria-pressed',String(Number(k)===n));schedulePreview()};
  parallelButtons[n]=b;
  parallelGroup.append(b);
}
parallelField.append(parallelGroup);

const cookieField=node('div',undefined,'field');
const cookieLabel=node('label','Cookies');cookieLabel.htmlFor='dlCookieSrc';
const cookieSelect=node('select');cookieSelect.id='dlCookieSrc';
for(const [val,text] of [
  ['firefox','Firefox'],
  ['chrome','Chrome'],
  ['edge','Edge'],
  ['brave','Brave'],
  ['file','cookies.txt file'],
  ['none','None']
]){const o=node('option',text);o.value=val;cookieSelect.append(o)}
cookieField.append(cookieLabel,cookieSelect);
quickRow.append(presetField,parallelField,cookieField);
left.append(quickRow);

const controls=node('div',undefined,'row');
const startBtn=node('button','Start import','accent');startBtn.type='button';
const pauseBtn=node('button','Pause after track','warn');pauseBtn.type='button';pauseBtn.disabled=true;
const stopBtn=node('button','Stop','danger');stopBtn.type='button';stopBtn.disabled=true;
const retryBtn=node('button','Retry issues','ghost');retryBtn.type='button';retryBtn.disabled=true;
controls.append(startBtn,pauseBtn,stopBtn,retryBtn);
left.append(controls);

// Collapsed advanced settings + command preview
const adv=node('details');
adv.append(node('summary','Advanced options & command preview'));
const advBody=node('div',undefined,'fetch-col');advBody.style.marginTop='14px';advBody.style.gap='14px';

function makeSelectField(labelText,id,options){
  const f=node('div',undefined,'field'),l=node('label',labelText);l.htmlFor=id;
  const s=node('select');s.id=id;
  for(const [val,text] of options){const o=node('option',text);o.value=val;s.append(o)}
  f.append(l,s);return {f,s};
}
function makeNumField(labelText,id,min,max,step,val){
  const f=node('div',undefined,'field'),l=node('label',labelText);l.htmlFor=id;
  const inp=node('input');inp.id=id;inp.type='number';inp.min=min;inp.max=max;inp.step=step;inp.value=val;
  f.append(l,inp);return {f,inp};
}
const optRow1=node('div',undefined,'field-row-3');
const formatCtrl=makeSelectField('Format','dlFormat',[['flac','FLAC'],['m4a','M4A'],['mp3','MP3'],['opus','OPUS']]);
const rateCtrl=makeSelectField('Rate limit','dlLimitRate',[['1M','1 MB/s'],['2M','2 MB/s'],['4M','4 MB/s'],['8M','8 MB/s'],['','Unlimited']]);
const sleepCtrl=makeNumField('Request gap (s)','dlSleepReq',0,15,0.25,3);
optRow1.append(formatCtrl.f,rateCtrl.f,sleepCtrl.f);
advBody.append(optRow1);

const optRow2=node('div',undefined,'field-row-3');
const minCoolCtrl=makeNumField('Min cooldown (s)','dlMinCool',0,180,1,18);
const maxCoolCtrl=makeNumField('Max cooldown (s)','dlMaxCool',0,240,1,32);
const cookieExtraField=node('div',undefined,'field');
const cookieExtraLabel=node('label','Browser profile');cookieExtraLabel.htmlFor='dlCookieExtra';
const cookieExtra=node('input');cookieExtra.id='dlCookieExtra';cookieExtra.placeholder='Default';
cookieExtraField.append(cookieExtraLabel,cookieExtra);
optRow2.append(minCoolCtrl.f,maxCoolCtrl.f,cookieExtraField);
advBody.append(optRow2);

const cookieHint=node('small','Close Firefox if yt-dlp says its cookie database is locked, or use a cookies.txt file inside Music.','muted');
advBody.append(cookieHint);

const checks=node('div',undefined,'check-grid');
function makeCheck(labelText,checked){
  const l=node('label',undefined,'check-item'),c=node('input');c.type='checkbox';c.checked=checked;
  l.append(c,document.createTextNode(labelText));return {l,c};
}
const chkMeta=makeCheck('Embed metadata',true);
const chkThumb=makeCheck('Embed thumbnail (JPG)',true);
const chkArchive=makeCheck('Skip downloaded.txt entries',true);
const chkNumber=makeCheck('Keep 01 - numbering',true);
const chkAutoPause=makeCheck('Auto-pause on 429 / bot check',true);
checks.append(chkMeta.l,chkThumb.l,chkArchive.l,chkNumber.l,chkAutoPause.l);
advBody.append(checks);

const cmdHead=node('div',undefined,'row');cmdHead.style.justifyContent='space-between';
const copyCmdBtn=node('button','Copy command','link');copyCmdBtn.type='button';
cmdHead.append(node('small','Equivalent PowerShell command','muted'),copyCmdBtn);
const cmdPre=node('pre','Enter a folder name to preview the command.','cmd-preview');
const cmdWrap=node('div');cmdWrap.append(cmdHead,cmdPre);
advBody.append(cmdWrap);
adv.append(advBody);
left.append(adv);

// --- Right: calm status, hairline queue, log ---
const statusBar=node('div',undefined,'dl-status-bar');
const statusTop=node('div',undefined,'dl-status-top');
const bannerMsg=node('strong','Ready.');
const bannerMeta=node('small','','muted');bannerMeta.style.fontVariantNumeric='tabular-nums';
statusTop.append(bannerMsg,bannerMeta);
const dlCounts=node('div','No tracks queued yet.','dl-counts');
const dlProgress=node('progress');dlProgress.value=0;dlProgress.max=100;dlProgress.hidden=true;
statusBar.append(statusTop,dlCounts,dlProgress);
right.append(statusBar);

const queueList=node('div',undefined,'dl-queue');
queueList.append(node('div','Pick a folder like “05 - Yokohama Nights”, paste links into urls.txt, and click Start import.','empty'));
right.append(queueList);

const logDetails=node('details');
logDetails.append(node('summary','Activity log'));
const dlLog=node('pre','No activity yet.','log');
logDetails.append(dlLog);
right.append(logDetails);

// --- Logic ---
let envLoaded=false,lastBusy=false,lastDoneCount=0,pollTimer=null,previewTimer=null;

function showErr(msg){
  feedback.textContent=msg||'';
  feedback.hidden=!msg;
}

function getOptions(){
  return {
    preset:selectedPreset,
    concurrency:selectedConcurrency,
    format:formatCtrl.s.value,
    limitRate:rateCtrl.s.value,
    sleepRequests:Number(sleepCtrl.inp.value),
    minCooldown:Number(minCoolCtrl.inp.value),
    maxCooldown:Number(maxCoolCtrl.inp.value),
    cookieSource:cookieSelect.value,
    cookieProfile:cookieSelect.value==='file'?'':cookieExtra.value.trim(),
    cookiesFile:cookieSelect.value==='file'?cookieExtra.value.trim():'',
    embedMetadata:chkMeta.c.checked,
    embedThumbnail:chkThumb.c.checked,
    useArchive:chkArchive.c.checked,
    keepNumbering:chkNumber.c.checked,
    pauseOnBotCheck:chkAutoPause.c.checked
  };
}

function applyPreset(id,updateFields=true){
  selectedPreset=id;
  for(const [k,b] of Object.entries(presetButtons)){
    b.setAttribute('aria-pressed',String(k===id));
  }
  const p=presets.find(x=>x.id===id);
  if(p&&updateFields){
    sleepCtrl.inp.value=p.sleepRequests;
    minCoolCtrl.inp.value=p.minCooldown;
    maxCoolCtrl.inp.value=p.maxCooldown;
    rateCtrl.s.value=p.limitRate;
  }
  schedulePreview();
}

function updateCookieUI(){
  const src=cookieSelect.value;
  if(src==='file'){
    cookieExtraLabel.textContent='cookies.txt (in Music)';
    cookieExtra.placeholder='cookies.txt';
    cookieExtra.disabled=false;
    cookieHint.textContent='Place your exported Netscape-format cookies.txt inside Music (relative path, e.g. cookies.txt).';
  } else if(src==='none'){
    cookieExtraLabel.textContent='Browser profile';
    cookieExtra.placeholder='Not used';
    cookieExtra.disabled=true;
    cookieHint.textContent='No cookies sent. Public videos work without locking any browser profile.';
  } else {
    cookieExtraLabel.textContent='Browser profile';
    cookieExtra.placeholder='Default';
    cookieExtra.disabled=false;
    cookieHint.textContent='Close '+src.charAt(0).toUpperCase()+src.slice(1)+' if yt-dlp says its cookie database is locked, or switch to a cookies.txt file.';
  }
  schedulePreview();
}

function countLocalUrls(){
  const lines=urlsArea.value.split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'));
  const valid=lines.filter(l=>/^https?:\/\//i.test(l)).length;
  const bad=lines.length-valid;
  urlsCount.textContent=valid+' URL'+(valid===1?'':'s')+(bad?' · '+bad+' invalid':'');
}

function schedulePreview(){
  clearTimeout(previewTimer);
  previewTimer=setTimeout(updatePreview,220);
}

async function updatePreview(){
  const folder=folderInput.value.trim();
  if(!folder){cmdPre.textContent='Enter a folder name to preview the command.';return}
  try{
    const res=await api('download/preview',{folder,options:getOptions(),rawUrls:urlsArea.value});
    cmdPre.textContent=res.command;
  }catch(e){
    cmdPre.textContent='Preview unavailable: '+e.message;
  }
}

async function loadFolderInfo(name){
  const target=(name!==undefined?name:folderInput.value).trim();
  if(!target)return;
  showErr('');
  folderInput.value=target;
  try{
    const info=await api('download/folder',{folder:target});
    folderMeta.textContent=info.exists
      ?info.audioCount+' audio · '+info.archiveCount+' archived'
      :'New folder';
    if(info.rawUrls!==undefined)urlsArea.value=info.rawUrls;
    countLocalUrls();
    if(info.savedOptions){
      applyPreset(info.savedOptions.preset||'gentle',false);
      selectedConcurrency=Math.min(3,Math.max(1,Number(info.savedOptions.concurrency)||1));
      for(const [k,el] of Object.entries(parallelButtons))el.setAttribute('aria-pressed',String(Number(k)===selectedConcurrency));
      formatCtrl.s.value=info.savedOptions.format||'flac';
      rateCtrl.s.value=info.savedOptions.limitRate!==undefined?info.savedOptions.limitRate:'2M';
      sleepCtrl.inp.value=info.savedOptions.sleepRequests??3;
      minCoolCtrl.inp.value=info.savedOptions.minCooldown??18;
      maxCoolCtrl.inp.value=info.savedOptions.maxCooldown??32;
      cookieSelect.value=info.savedOptions.cookieSource||'firefox';
      cookieExtra.value=cookieSelect.value==='file'?(info.savedOptions.cookiesFile||''):(info.savedOptions.cookieProfile||'');
      chkMeta.c.checked=info.savedOptions.embedMetadata!==false;
      chkThumb.c.checked=info.savedOptions.embedThumbnail!==false;
      chkArchive.c.checked=info.savedOptions.useArchive!==false;
      chkNumber.c.checked=info.savedOptions.keepNumbering!==false;
      chkAutoPause.c.checked=info.savedOptions.pauseOnBotCheck!==false;
      updateCookieUI();
    }
    updatePreview();
  }catch(e){showErr(e.message)}
}

function renderEnv(env){
  const parts=[];
  parts.push(env.ytDlp.available?'yt-dlp '+(env.ytDlp.version||'ready'):'yt-dlp missing');
  parts.push(env.ffmpeg.available?'FFmpeg ready':'FFmpeg missing');
  envText.textContent=parts.join(' · ');
  envText.className='pill '+(env.ytDlp.available&&env.ffmpeg.available?'ok':'warn');

  presets=env.presets||[];
  presetGroup.replaceChildren();
  const shortLabels={gentle:'Gentle',balanced:'Balanced',steady:'Faster'};
  for(const p of presets){
    const b=node('button',shortLabels[p.id]||p.label);b.type='button';
    b.title=p.description;
    b.setAttribute('aria-pressed',String(p.id===selectedPreset));
    b.onclick=()=>applyPreset(p.id,true);
    presetButtons[p.id]=b;
    presetGroup.append(b);
  }

  const prev=folderSelect.value;
  folderSelect.replaceChildren();
  const placeholder=node('option','Choose folder…');placeholder.value='';folderSelect.append(placeholder);
  for(const f of env.folders||[]){
    const o=node('option',f.folder+(f.exists?' ('+f.audioCount+')':''));
    o.value=f.folder;folderSelect.append(o);
  }
  if(prev&&[...folderSelect.options].some(o=>o.value===prev))folderSelect.value=prev;
  if(!folderInput.value&&env.folders?.length){
    const preferred=env.folders.find(f=>!f.exists&&f.source==='playlist')||env.folders[0];
    if(preferred){folderSelect.value=preferred.folder;loadFolderInfo(preferred.folder)}
  }
  if(env.state)renderState(env.state);
}

function renderState(s){
  statusBar.className='dl-status-bar '+s.status;
  bannerMsg.textContent=s.message||'Ready.';

  const metaParts=[];
  if(s.status==='running'&&s.speed)metaParts.push(s.speed);
  if(s.status==='running'&&s.eta)metaParts.push('ETA '+s.eta);
  if(s.status==='cooldown'&&s.cooldownRemaining>0)metaParts.push(s.cooldownRemaining+'s left');
  bannerMeta.textContent=metaParts.join(' · ');

  const total=s.summary?.total??0;
  const done=s.summary?.done??0;
  const queued=s.summary?.queued??0;
  const failed=s.summary?.failed??0;
  dlCounts.textContent=total
    ?done+' of '+total+' done · '+queued+' queued'+(failed?' · '+failed+' issue'+(failed===1?'':'s'):'')
    :'No tracks queued yet.';

  dlProgress.hidden=!(s.status==='running'||s.status==='cooldown');
  if(s.status==='cooldown'){
    dlProgress.removeAttribute('value');
  } else if(s.status==='running'){
    if(s.percent>0&&s.percent<99)dlProgress.value=s.percent;
    else dlProgress.removeAttribute('value');
  }

  const isBusy=!!s.busy;
  startBtn.disabled=isBusy;
  startBtn.textContent=(s.status==='paused'&&queued>0)?'Resume import':'Start import';
  pauseBtn.disabled=!isBusy||!!s.pauseRequested;
  stopBtn.disabled=!isBusy;
  retryBtn.disabled=isBusy||!(failed>0);

  if(typeof window.__netmdUpdateDownloadBadge==='function')window.__netmdUpdateDownloadBadge(isBusy);

  queueList.replaceChildren();
  if(!s.items||!s.items.length){
    queueList.append(node('div','Pick a folder like “05 - Yokohama Nights”, paste links into urls.txt, and click Start import.','empty'));
  } else {
    const stateText={queued:'Queued',downloading:'Downloading',done:'Saved',archived:'Archived',unavailable:'Unavailable',failed:'Issue'};
    for(const it of s.items){
      const row=node('div',undefined,'dl-item'+(it.status==='downloading'?' downloading':''));
      const num=node('span',String(it.index).padStart(2,'0'),'number');
      const mid=node('div');
      mid.append(node('div',it.title||it.url,'dl-item-title'));
      const subText=it.error||(it.status==='downloading'?it.stage:'');
      if(subText)mid.append(node('div',subText,'dl-item-sub'+(it.error?' err':'')));
      row.append(num,mid,node('span',stateText[it.status]||it.status,'dl-state-text '+it.status));
      queueList.append(row);
    }
  }

  if(s.events?.length){
    dlLog.textContent=s.events.map(e=>e.time.slice(11,19)+'  '+e.message).join('\n');
  }

  if(done>lastDoneCount){
    lastDoneCount=done;
    if(typeof refreshLibrary==='function')refreshLibrary().catch(()=>{});
  } else if(done<lastDoneCount){
    lastDoneCount=done;
  }
  lastBusy=isBusy;
}

async function pollState(){
  clearTimeout(pollTimer);
  const onFetch=document.body.dataset.view==='Fetch';
  if(envLoaded&&(onFetch||lastBusy)){
    try{const s=await api('download/state');renderState(s)}catch(_){}
  }
  pollTimer=setTimeout(pollState,lastBusy?1000:3500);
}

async function initEnv(){
  try{
    const env=await api('download/env');
    envLoaded=true;
    renderEnv(env);
    updateCookieUI();
  }catch(e){showErr(e.message)}
  pollState();
}

folderSelect.onchange=()=>{if(folderSelect.value)loadFolderInfo(folderSelect.value)};
folderInput.oninput=schedulePreview;
loadFolderBtn.onclick=()=>loadFolderInfo();
urlsArea.oninput=()=>{countLocalUrls();schedulePreview()};
async function importTextFile(file){
  if(!file)return;
  showErr('');
  if(!/\.txt$/i.test(file.name)&&file.type&&!file.type.startsWith('text/')){
    showErr('Choose a plain-text (.txt) file containing one URL per line.');
    return;
  }
  try{
    const text=await file.text();
    urlsArea.value=text;
    countLocalUrls();
    schedulePreview();
    const valid=text.split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&!l.startsWith('#')&&/^https?:\/\//i.test(l)).length;
    urlsHint.textContent='Loaded '+file.name+' ('+valid+' URL'+(valid===1?'':'s')+'). Click Save urls.txt or Start import.';
  }catch(e){showErr('Could not read '+file.name+': '+e.message)}
}
pickFileBtn.onclick=()=>{fileInput.value='';fileInput.click()};
fileInput.onchange=()=>{if(fileInput.files?.[0])importTextFile(fileInput.files[0])};
urlsArea.ondragover=e=>{e.preventDefault();urlsArea.style.borderColor='var(--accent)'};
urlsArea.ondragleave=()=>{urlsArea.style.borderColor=''};
urlsArea.ondrop=e=>{
  e.preventDefault();urlsArea.style.borderColor='';
  const f=e.dataTransfer?.files?.[0];
  if(f)importTextFile(f);
};
saveUrlsBtn.onclick=async()=>{
  showErr('');
  try{
    const res=await api('download/save-urls',{folder:folderInput.value,rawUrls:urlsArea.value});
    folderMeta.textContent=res.audioCount+' audio · '+res.archiveCount+' archived';
    if(res.invalid?.length)showErr('Saved urls.txt, skipped '+res.invalid.length+' invalid line(s).');
    urlsHint.textContent='Saved '+res.urlsCount+' URLs to '+res.folder+'\\urls.txt';
    updatePreview();
  }catch(e){showErr(e.message)}
};
for(const el of [formatCtrl.s,rateCtrl.s,sleepCtrl.inp,minCoolCtrl.inp,maxCoolCtrl.inp,cookieExtra,chkMeta.c,chkThumb.c,chkArchive.c,chkNumber.c,chkAutoPause.c]){
  el.addEventListener('change',schedulePreview);
}
cookieSelect.onchange=updateCookieUI;

copyCmdBtn.onclick=async()=>{
  try{await navigator.clipboard.writeText(cmdPre.textContent);copyCmdBtn.textContent='Copied';setTimeout(()=>copyCmdBtn.textContent='Copy command',1400)}
  catch(_){showErr('Select and copy the command manually.')}
};

startBtn.onclick=async()=>{
  showErr('');
  try{
    const s=await api('download/start',{folder:folderInput.value,options:getOptions(),rawUrls:urlsArea.value});
    renderState(s);
    clearTimeout(pollTimer);pollTimer=setTimeout(pollState,800);
  }catch(e){showErr(e.message)}
};
pauseBtn.onclick=async()=>{showErr('');try{renderState(await api('download/pause',{}))}catch(e){showErr(e.message)}};
stopBtn.onclick=async()=>{showErr('');try{renderState(await api('download/stop',{}))}catch(e){showErr(e.message)}};
retryBtn.onclick=async()=>{showErr('');try{renderState(await api('download/retry-failed',{}));clearTimeout(pollTimer);pollTimer=setTimeout(pollState,800)}catch(e){showErr(e.message)}};

window.__netmdOpenFetchFolder=folder=>{
  if(window.__netmdOpenView)window.__netmdOpenView('Fetch');
  if(!lastBusy&&folder){
    folderInput.value=folder;
    if([...folderSelect.options].some(o=>o.value===folder))folderSelect.value=folder;
    loadFolderInfo(folder);
  }
};

initEnv();
})();
