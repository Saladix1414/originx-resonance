import test from 'node:test';
import assert from 'node:assert/strict';
import {generateSession,initialProject,normalizeProject,audible,stepSeconds,stepEvents,wavBytes,sounds} from '../src/studio-model.ts';
test('default project has four independent 16-step tracks',()=>{const p=initialProject();assert.equal(p.tracks.length,4);assert.ok(p.tracks.every(t=>t.steps.length===16));p.tracks[0].steps[0]=false;assert.equal(p.tracks[3].steps[0],true);assert.equal(sounds.length,342)});
test('project validation recovers malformed saved data',()=>{const p=normalizeProject({bpm:999,master:-1,tracks:[{sound:'invalid',hz:0,steps:[true],level:4,pan:-9}]});assert.equal(p.bpm,180);assert.equal(p.master,0);assert.equal(p.tracks[0].sound,'tone');assert.equal(p.tracks[0].hz,432);assert.equal(p.tracks[0].steps.length,16);assert.equal(p.tracks[0].level,1);assert.equal(p.tracks[0].pan,-1)});
test('saved project survives JSON round trip',()=>{const p=initialProject();p.name='Aurora';p.tracks[1].solo=true;assert.deepEqual(normalizeProject(JSON.parse(JSON.stringify(p))),p)});
test('mute excludes a track from scheduled events',()=>{const p=initialProject();p.tracks[0].mute=true;assert.equal(audible(p,0),false);assert.ok(!stepEvents(p,0).includes(p.tracks[0]))});
test('solo isolates a track; mute takes priority',()=>{const p=initialProject();p.tracks[1].solo=true;assert.deepEqual(stepEvents(p,0),[p.tracks[1]]);p.tracks[1].mute=true;assert.deepEqual(stepEvents(p,0),[])});
test('tempo maps to sixteenth notes',()=>{assert.equal(stepSeconds(120),.125);assert.equal(stepSeconds(60),.25)});
test('zero-level tracks do not schedule events',()=>{const p=initialProject();p.tracks[0].level=0;assert.ok(!stepEvents(p,0).includes(p.tracks[0]))});
test('WAV is valid interleaved stereo PCM16 with clipping',()=>{const b=wavBytes([Float32Array.of(-2,.5),Float32Array.of(2,0)],44100),v=new DataView(b);assert.equal(Buffer.from(b).subarray(0,4).toString(),'RIFF');assert.equal(v.getUint16(22,true),2);assert.equal(v.getUint32(24,true),44100);assert.equal(v.getUint32(40,true),8);assert.equal(v.getInt16(44,true),-32768);assert.equal(v.getInt16(46,true),32767);assert.equal(v.getInt16(48,true),16383)});

test('generated sessions survive persistence and use the chosen bank',()=>{
 for(const hz of [432,528]){
  const p=generateSession(initialProject(),hz,()=>.6);
  assert.deepEqual(normalizeProject(JSON.parse(JSON.stringify(p))),p);
  assert.ok(p.tracks.every(t=>t.hz===hz && t.steps.some(Boolean) && t.sound.startsWith('ox-')));
 }
});

test('game library IDs map to their licensed audio and survive saving',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createHash}=await import('node:crypto');
 const root=new URL('../public/studio-game-bank/',import.meta.url);
 const catalog=JSON.parse(await readFile(new URL('catalogo.json',root),'utf8'));
 const ids=new Set(sounds.map(s=>s.id));
 assert.equal(ids.size,sounds.length);
 for(const entry of catalog){
  const id='ox-bank/'+entry.path;
  assert.ok(ids.has(id));
  const data=await readFile(new URL(entry.path,root));
  assert.equal(createHash('sha256').update(data).digest('hex'),entry.sha256);
  const project=initialProject();project.tracks[0].sound=id;
  assert.equal(normalizeProject(project).tracks[0].sound,id);
 }
});
