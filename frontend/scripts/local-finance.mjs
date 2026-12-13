import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export function localFinance({handler}={}) {
  let active=0;
  return {name:'originx-local-finance-preview',apply:'serve',configureServer(server){
    if(process.env.ORIGINX_LOCAL_FINANCE!=='1')return;
    const serviceUrl=pathToFileURL(resolve(server.config.root,'../off-chain/scripts/finance-draft.mjs')).href;
    let service;
    const run=handler??(async body=>{service??=import(/* @vite-ignore */ serviceUrl).catch(e=>{service=undefined;throw e;});return (await service).financeDraft(body);});
    server.middlewares.use('/__originx_finance',async(req,res)=>{
      const reply=(code,body)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(body));};
      const host=req.headers.host??'';
      if(!/^127\.0\.0\.1(?::\d+)?$/.test(host)||req.headers.origin!==`http://${host}`||!['127.0.0.1','::ffff:127.0.0.1','::1'].includes(req.socket.remoteAddress)||req.headers['x-originx-local-finance']!=='1')return reply(403,{error:'Loopback same-origin only'});
      if(req.method!=='POST'||!['','/'].includes(req.url??'')||!/^application\/json(?:;.*)?$/.test(req.headers['content-type']??''))return reply(405,{error:'POST JSON only'});
      if(active>=2)return reply(429,{error:'Finance gateway busy'});
      active++;
      try{
        const chunks=[];let size=0;
        for await(const c of req){size+=c.length;if(size>65536)return reply(413,{error:'Wallet snapshot too large'});chunks.push(c);}
        let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return reply(400,{error:'Invalid JSON'});}
        if(!body||!['inspect','prepare','review','assemble','observe','claim-prepare','claim-review','claim-assemble','claim-observe'].includes(body.action))return reply(400,{error:'Unsupported finance action; server submission is disabled'});
        return reply(200,{result:await run(body)});
      }catch(e){return reply(422,{error:(e instanceof Error?e.message:'Finance preview failed').slice(0,400)});}finally{active--;}
    });
  }};
}
