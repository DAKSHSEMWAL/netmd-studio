const fs=require('fs'),path=require('path');
const FILE=path.join(__dirname,'volume-catalog.json');
const key=s=>s.replace(/^\d+\s*[-–—]\s*/,'').trim().toLowerCase();
function load(){if(!fs.existsSync(FILE))return [];const rows=JSON.parse(fs.readFileSync(FILE,'utf8'));if(!Array.isArray(rows))throw Error('Invalid volume catalog');return rows;}
function saveSnapshot(data){
  const title=typeof data.title==='string'?data.title.trim():'';
  if(!title||title.length>120)throw Error('Enter a disc title of 1–120 characters.');
  if(!Array.isArray(data.tracks)||data.tracks.length>255)throw Error('Invalid disc track list.');
  const tracks=data.tracks.map(t=>{if(typeof t.title!=='string'||t.title.length>500||!Number.isFinite(t.duration)||t.duration<0)throw Error('Invalid track metadata.');return {title:t.title,duration:t.duration};});
  const rows=load(),index=rows.findIndex(v=>key(v.title)===key(title));
  if(index>=0&&rows[index].kind==='playlist')throw Error('A playlist already has this name. Save the disc with a different catalog title.');
  const row={id:index>=0?rows[index].id:require('crypto').randomUUID(),title,tracks,kind:'disc',capturedAt:new Date().toISOString(),source:'Connected MiniDisc'};
  if(index>=0)rows[index]=row;else rows.push(row);
  const temp=FILE+'.tmp';fs.writeFileSync(temp,JSON.stringify(rows,null,2)+'\n');fs.renameSync(temp,FILE);return rows;
}
module.exports={FILE,load,saveSnapshot};
