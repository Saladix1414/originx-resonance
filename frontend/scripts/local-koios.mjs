const base='https://preprod.koios.rest/api/v1';
const hash=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const addr=v=>typeof v==='string'&&/^addr_test1[02-9ac-hj-np-z]{20,180}$/.test(v);
const index=v=>Number.isSafeInteger(v)&&v>=0&&v<=2147483647;
const optional=(a,n,check)=>a.length===n||(a.length===n+1&&(a[n]===null||check(a[n])));
const asset=v=>v==='lovelace'||typeof v==='string'&&/^[0-9a-f]{56,120}$/.test(v);
const allowed={genesis:a=>a.length===0,tx_metadata:a=>a.length===1&&hash(a[0]),tx_status:a=>a.length===1&&hash(a[0]),fetchProtocolParameters:a=>optional(a,0,index),fetchAddressUTxOs:a=>addr(a[0])&&optional(a,1,asset),fetchUTxOs:a=>hash(a[0])&&optional(a,1,index),fetchTxInfo:a=>a.length===1&&hash(a[0]),fetchCostModels:a=>optional(a,0,index)};
export async function queryPreprod(method,args,{fetcher=fetch,provider}={}){
 if(!Object.hasOwn(allowed,method)||!Array.isArray(args)||!allowed[method](args))throw Object.assign(Error('Unsupported read-only Preprod request'),{status:400});
 if(['genesis','tx_metadata','tx_status'].includes(method)){
  const r=await fetcher(base+'/'+method,{method:method==='genesis'?'GET':'POST',headers:{accept:'application/json',...(method==='genesis'?{}:{'content-type':'application/json'})},...(method==='genesis'?{}:{body:JSON.stringify({_tx_hashes:[args[0]]})}),redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error('Koios HTTP '+r.status);return r.json();
 }
 const p=await provider();if(typeof p[method]!=='function')throw Error('Mesh provider method unavailable: '+method);
 return p[method](...args.map(v=>v===null?undefined:v));
}
export function localKoios({query}={}){
 let providerPromise;const provider=()=>providerPromise??=import('@meshsdk/core').then(m=>new m.KoiosProvider('preprod')).catch(e=>{providerPromise=undefined;throw e});
 const read=query??((method,args)=>queryPreprod(method,args,{provider}));let active=0;
 return {name:'originx-local-koios',apply:'serve',configureServer(server){
  if(process.env.ORIGINX_LOCAL_KOIOS!=='1')return;
  server.middlewares.use('/__originx_koios',async(req,res)=>{
   const reply=(status,body)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(body);};
   const error=(status,message)=>reply(status,JSON.stringify({error:message}));
   const host=req.headers.host??'';
   if(!/^127\.0\.0\.1(?::\d+)?$/.test(host)||req.headers.origin!==`http://${host}`||!['127.0.0.1','::ffff:127.0.0.1','::1'].includes(req.socket.remoteAddress)||req.headers['x-originx-local-koios']!=='1')return error(403,'Loopback same-origin only');
   if(req.method!=='POST'||req.url!=='/'&&req.url!==''||!/^application\/json(?:;.*)?$/.test(req.headers['content-type']??''))return error(405,'POST JSON only');
   if(active>=4)return error(429,'Local gateway busy');active++;
   try{
    const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>8192){error(413,'Request too large');return;}chunks.push(c);}
    let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return error(400,'Invalid JSON');}
    if(!body||typeof body.method!=='string'||!Object.hasOwn(allowed,body.method)||!Array.isArray(body.args)||!allowed[body.method](body.args))return error(400,'Unsupported read-only Preprod request');
    const result=await read(body.method,body.args);const serialized=JSON.stringify({result});if(Buffer.byteLength(serialized)>8*1024*1024)throw Error('Response too large');reply(200,serialized);
   }catch(e){console.warn('[originx-local-koios]',e instanceof Error?e.message:String(e));error(e?.status===400?400:502,'Preprod query failed; inspect Ubuntu server log');}finally{active--;}
  });
 }};
}
