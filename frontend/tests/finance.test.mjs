import test from 'node:test';
import assert from 'node:assert/strict';
import {LOVELACE,vesting,royalty,formatAda,poolProfiles} from '../src/finance-model.ts';
import {listings,quote} from '../src/market-model.ts';
const base={principal:600*LOVELACE,duration:60,elapsed:15,claimed:0};
test('linear schedule releases 150 ADA on day 15',()=>{const v=vesting(base);assert.equal(v.vested,150*LOVELACE);assert.equal(v.claimable,v.vested);assert.equal(v.unvested,450*LOVELACE);assert.equal(v.progress,.25)});
test('initial and final boundaries',()=>{assert.equal(vesting({...base,elapsed:0}).vested,0);assert.equal(vesting({...base,elapsed:60}).vested,base.principal)});
test('partial claims preserve principal conservation',()=>{const v=vesting({...base,claimed:75*LOVELACE});assert.equal(v.claimable,75*LOVELACE);assert.equal(v.locked,v.claimable+v.unvested);assert.equal(v.locked+v.claimed,v.principal)});
test('reject overclaim and invalid values',()=>{for(const x of [{claimed:151*LOVELACE},{elapsed:-1},{elapsed:61},{duration:0},{duration:366},{principal:0},{principal:1.5},{claimed:NaN}])assert.throws(()=>vesting({...base,...x}),RangeError)});
test('floor rounding uses integer lovelace including maximum safe amount',()=>{const v=vesting({principal:Number.MAX_SAFE_INTEGER,duration:3,elapsed:2,claimed:0});assert.equal(v.vested,Number(BigInt(Number.MAX_SAFE_INTEGER)*2n/3n));assert.equal(v.vested+v.unvested,v.principal)});
test('royalties match existing marketplace quotes per sale',()=>{for(const l of listings){const q=quote(l),r=royalty(q.total,5);assert.deepEqual(r,{gross:q.total*5,fee:q.fee*5,creator:q.creator*5})}});
test('royalty rounding and zero sales',()=>{assert.deepEqual(royalty(19,3),{gross:57,fee:0,creator:57});assert.deepEqual(royalty(100*LOVELACE,0),{gross:0,fee:0,creator:0})});
test('royalties reject overflow and fractional inputs',()=>{assert.throws(()=>royalty(Number.MAX_SAFE_INTEGER,2),RangeError);assert.throws(()=>royalty(100,1.5),RangeError);assert.throws(()=>royalty(100,-1),RangeError)});
test('ADA localization',()=>{assert.equal(formatAda(1500000,false),'1.50 ADA');assert.equal(formatAda(1500000,true),'1,50 ADA')});
test('pool previews are unique profiles without addresses or returns',()=>{assert.equal(new Set(poolProfiles.map(p=>p.id)).size,3);assert.ok(poolProfiles.every(p=>!('address' in p)&&!('apy' in p)&&p.es&&p.en))});

test('default 12 demo sales use shared 18 ADA catalog price and exact 95/5 split',()=>{const q=quote(listings.find(l=>l.id==='divine'));assert.deepEqual(royalty(q.total,12),{gross:216_000_000,creator:205_200_000,fee:10_800_000})});
