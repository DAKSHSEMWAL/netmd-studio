const assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),vm=require('vm');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'netmd-catalog-'));
try{
  for(const name of ['volume-catalog.js','volume-catalog.json'])fs.copyFileSync(path.join(__dirname,name),path.join(temp,name));
  const catalog=require(path.join(temp,'volume-catalog.js')),original=catalog.load();
  assert.deepEqual(original.map(v=>v.tracks.length),[32,29,36,28,30,30]);
  assert(original.slice(0,4).every(v=>v.kind==='disc'&&v.tracks.every(t=>Number.isFinite(t.duration))));
  const updated=catalog.saveSnapshot({title:'Neon Jazz Express',tracks:[{title:'<script>literal title</script>',duration:123}]});
  assert.equal(updated.length,6);assert.deepEqual(updated[4],original[4]);assert.deepEqual(updated[5],original[5]);assert.equal(updated[3].id,'04');assert.equal(catalog.load()[3].tracks[0].duration,123);
  const before=fs.readFileSync(catalog.FILE,'utf8');
  assert.equal(original[4].kind,'playlist');
  assert.equal(original[5].kind,'playlist');
  assert.throws(()=>catalog.saveSnapshot({title:original[4].title,tracks:[]}),/playlist/);
  assert.throws(()=>catalog.saveSnapshot({title:'',tracks:[]}),/title/);
  assert.throws(()=>catalog.saveSnapshot({title:'Test',tracks:[{title:'Broken',duration:-1}]}),/metadata/);
  assert.equal(fs.readFileSync(catalog.FILE,'utf8'),before);
  const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').replace('__QUEUE_SYNC__',fs.readFileSync(path.join(__dirname,'queue-sync.js'),'utf8')).replace('__VOLUME_CATALOG__',fs.readFileSync(path.join(__dirname,'catalog-ui.js'),'utf8'));
  new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
  console.log('PASS: four captured volumes and one playlist, title alias updates, durable snapshot save, invalid metadata rejection, complete UI script parses. No USB commands sent.');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
