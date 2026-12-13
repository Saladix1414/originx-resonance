import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {localFinance} from '../scripts/local-finance.mjs';
const host='127.0.0.1:3011';
const headers={host,origin:`http://${host}`,'x-originx-local-finance':'1','content-type':'application/json'};
function mount(handler,enabled=true){let route;const old=process.env.ORIGINX_LOCAL_FINANCE;try{process.env.ORIGINX_LOCAL_FINANCE=enabled?'1':'0';localFinance({handler}).configureServer({config:{root:process.cwd()},middlewares:{use(path,fn){assert.equal(path,'/__originx_finance');route=fn}}});return route;}finally{if(old===undefined)delete process.env.ORIGINX_LOCAL_FINANCE;else process.env.ORIGINX_LOCAL_FINANCE=old;}}
async function call(route,body,extra={}){const req=Readable.from([Buffer.from(typeof body==='string'?body:JSON.stringify(body))]);Object.assign(req,{headers,method:'POST',url:'/',socket:{remoteAddress:'127.0.0.1'}},extra);let payload;const res={statusCode:0,setHeader(){},end(x){payload=JSON.parse(x)}};await route(req,res);return {status:res.statusCode,payload};}
test('finance route is opt-in only',()=>assert.equal(mount(async()=>{},false),undefined));
test('passes same-origin read-only actions to the isolated service',async()=>{let seen;const route=mount(async b=>{seen=b;return {status:'unsigned-draft'}});const body={action:'prepare',snapshot:{}};assert.deepEqual(await call(route,body),{status:200,payload:{result:{status:'unsigned-draft'}}});assert.deepEqual(seen,body)});
test('rejects non-loopback, cross-origin and missing custom header',async()=>{const route=mount(async()=>assert.fail('handler invoked'));for(const extra of [{socket:{remoteAddress:'192.168.1.2'}},{headers:{...headers,origin:'https://evil.example'}},{headers:{...headers,'x-originx-local-finance':undefined}},{headers:{...headers,host:'evil.example'}}])assert.equal((await call(route,{action:'inspect'},extra)).status,403)});
test('rejects unsupported HTTP requests and any submit action',async()=>{const route=mount(async()=>assert.fail('handler invoked'));assert.equal((await call(route,{action:'submit'})).status,400);assert.equal((await call(route,{action:'inspect'},{method:'GET'})).status,405);assert.equal((await call(route,{action:'inspect'},{url:'/other'})).status,405)});
test('rejects invalid JSON and large bodies without invoking service',async()=>{const route=mount(async()=>assert.fail('handler invoked'));assert.equal((await call(route,'{')).status,400);assert.equal((await call(route,'x'.repeat(65537))).status,413)});
test('service errors never return a successful draft',async()=>{const route=mount(async()=>{throw Error('Preprod unavailable')});assert.deepEqual(await call(route,{action:'inspect'}),{status:422,payload:{error:'Preprod unavailable'}})});

test('funding review, witness assembly and observation use same loopback boundary',async()=>{const route=mount(async b=>({action:b.action}));for(const action of ['review','assemble','observe'])assert.deepEqual(await call(route,{action}),{status:200,payload:{result:{action}}});for(const action of ['sign','send','broadcast','submit'])assert.equal((await call(route,{action})).status,400);});

test('claim review and witness assembly share the loopback boundary; submission stays disabled',async()=>{const route=mount(async b=>({action:b.action}));for(const action of ['claim-prepare','claim-review','claim-assemble','claim-observe'])assert.equal((await call(route,{action})).status,200);for(const action of ['claim-sign','claim-submit','claim-broadcast'])assert.equal((await call(route,{action})).status,400);});
