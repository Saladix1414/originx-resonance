import {createHash,randomUUID} from 'node:crypto';
import {mkdir,open,readFile,lstat,link,unlink} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';
const HEX=/^[a-f0-9]{64}$/;
const names={wav:'audio.wav',cert:'certificate.json',signed:'signed.json'};
const limits={wav:100*1024*1024,cert:512*1024,signed:576*1024};
export function localEvidence({root=join(homedir(),'.originx-evidence')}={}){
 return {name:'originx-local-evidence',apply:'serve',configureServer(server){
  if(process.env.ORIGINX_LOCAL_EVIDENCE!=='1')return;
  server.middlewares.use('/__originx_evidence',async(req,res)=>{
   const reply=(status,value)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(value));};
   try{
    const host=req.headers.host??'';
    if(!/^127\.0\.0\.1(?::\d+)?$/.test(host)||req.headers.origin!==`http://${host}`||!['127.0.0.1','::ffff:127.0.0.1','::1'].includes(req.socket.remoteAddress)||req.headers['x-originx-local-evidence']!=='1')return reply(403,{error:'Loopback same-origin only'});
    const m=/^\/([a-f0-9]{64})\/(wav|cert|signed)$/.exec(req.url??'');
    if(req.method!=='POST'||!m)return reply(404,{error:'Unsupported request'});
    const [,id,kind]=m,limit=limits[kind],expected=req.headers['x-content-sha256'];
    if(typeof expected!=='string'||!HEX.test(expected))return reply(400,{error:'Missing content digest'});
    if(req.headers['content-type']!=='application/octet-stream')return reply(415,{error:'Expected binary body'});
    const len=Number(req.headers['content-length']);
    if(Number.isFinite(len)&&(len<1||len>limit))return reply(413,{error:'Invalid size'});
    let total=0;const chunks=[];
    for await(const c of req){total+=c.length;if(total>limit){reply(413,{error:'File too large'});return;}chunks.push(c);}
    const bytes=Buffer.concat(chunks);if(!bytes.length||createHash('sha256').update(bytes).digest('hex')!==expected)return reply(400,{error:'Content digest mismatch'});
    if(kind==='wav'){if(bytes.length<44||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WAVE')return reply(400,{error:'Expected WAV'});}
    else {let obj;try{obj=JSON.parse(bytes.toString('utf8'));}catch{return reply(400,{error:'Invalid JSON'});}const cert=kind==='signed'?obj?.certificate:obj;if(cert?.certificateSha256!==id)return reply(400,{error:'Certificate ID mismatch'});if(kind==='signed'&&obj?.schema!=='originx.resonance.identity.v1'||kind==='cert'&&cert?.schema!=='originx.resonance.certificate.v1')return reply(400,{error:'Unexpected schema'});}
    await mkdir(root,{recursive:true,mode:0o700});const rootInfo=await lstat(root);if(!rootInfo.isDirectory()||rootInfo.isSymbolicLink()||(rootInfo.mode&0o077))throw Error('Private evidence directory required');
    const dir=join(root,id);await mkdir(dir,{recursive:true,mode:0o700});const info=await lstat(dir);if(!info.isDirectory()||info.isSymbolicLink()||(info.mode&0o077))throw Error('Private certificate directory required');
    const path=join(dir,names[kind]);
    const tmp=join(dir,'.'+randomUUID()+'.tmp');
    try{
     const file=await open(tmp,'wx',0o600);try{await file.writeFile(bytes);await file.sync();}finally{await file.close();}
     try{await link(tmp,path);}catch(e){if(e.code!=='EEXIST')throw e;const existing=await lstat(path);if(!existing.isFile()||existing.isSymbolicLink()||existing.size!==bytes.length||!bytes.equals(await readFile(path)))return reply(409,{error:'Different file already saved; refusing overwrite'});return reply(200,{sha256:expected,bytes:bytes.length,file:names[kind],id});}
     return reply(201,{sha256:expected,bytes:bytes.length,file:names[kind],id});
    }finally{await unlink(tmp).catch(()=>{});}

   }catch(e){return reply(500,{error:'Local save failed; check Ubuntu permissions and disk space'});}
  });
 }};
}
