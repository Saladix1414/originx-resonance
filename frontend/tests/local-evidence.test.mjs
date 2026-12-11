import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {localEvidence} from '../scripts/local-evidence.mjs';
test('local evidence: exact bytes, restricted origin, digest and no overwrite',async()=>{
 const root=await mkdtemp(join(tmpdir(),'ox-export-'));let handler;const old=process.env.ORIGINX_LOCAL_EVIDENCE;process.env.ORIGINX_LOCAL_EVIDENCE='1';
 localEvidence({root}).configureServer({middlewares:{use(prefix,fn){handler=fn;}}});
 const server=createServer((req,res)=>handler(req,res));await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
 const id='a'.repeat(64),wav=Buffer.alloc(44);wav.write('RIFF');wav.write('WAVE',8);
 const post=(kind,data,extra={},path=id+'/'+kind)=>fetch(origin+'/'+path,{method:'POST',headers:{Origin:origin,'X-OriginX-Local-Evidence':'1','Content-Type':'application/octet-stream','X-Content-SHA256':createHash('sha256').update(data).digest('hex'),...extra},body:data});
 try{
  assert.equal((await post('wav',wav,{Origin:'https://other.example'})).status,403);
  assert.equal((await post('wav',wav,{'X-Content-SHA256':'b'.repeat(64)})).status,400);
  assert.equal((await post('wav',wav,{},id+'/other')).status,404);
  assert.equal((await post('wav',wav)).status,201);
  assert.deepEqual(await readFile(join(root,id,'audio.wav')),wav);
  assert.equal((await post('wav',wav)).status,200);
  const changed=Buffer.from(wav);changed[43]=1;assert.equal((await post('wav',changed)).status,409);
  const cert=Buffer.from(JSON.stringify({schema:'originx.resonance.certificate.v1',certificateSha256:id}));assert.equal((await post('cert',cert)).status,201);
  const signed=Buffer.from(JSON.stringify({schema:'originx.resonance.identity.v1',certificate:JSON.parse(cert)}));assert.equal((await post('signed',signed)).status,201);
  assert.deepEqual(await readFile(join(root,id,'signed.json')),signed);
 }finally{await new Promise(r=>server.close(r));await rm(root,{recursive:true,force:true});if(old===undefined)delete process.env.ORIGINX_LOCAL_EVIDENCE;else process.env.ORIGINX_LOCAL_EVIDENCE=old;}
});
