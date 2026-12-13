import test from 'node:test';
import assert from 'node:assert/strict';
import {listings,filterListings,normalizeSaved,toggleSaved,quote,previewProject} from '../src/market-model.ts';
import {stepEvents,sounds} from '../src/studio-model.ts';
test('six unique positive ADA demo listings',()=>{assert.equal(listings.length,6);assert.equal(new Set(listings.map(x=>x.id)).size,6);assert.ok(listings.every(x=>Number.isInteger(x.price)&&x.price>0))});
test('bilingual accent-insensitive search',()=>{assert.deepEqual(filterListings('atmosfera','all','featured',[]).map(x=>x.id),['midnight']);assert.equal(filterListings('Neon Transmission','all','featured',[])[0].id,'neon')});
test('genre filtering',()=>{assert.equal(filterListings('','arcade','featured',[]).length,2);assert.equal(filterListings('','ambient','featured',[]).length,2)});
test('favorites normalize and toggle',()=>{assert.deepEqual(normalizeSaved(['divine','divine','bad',1]),['divine']);assert.deepEqual(toggleSaved(['divine'],'divine'),[]);assert.deepEqual(toggleSaved([],'neon'),['neon']);assert.deepEqual(toggleSaved([],'bad'),[]);assert.equal(filterListings('','saved','featured',['neon']).length,1)});
test('price sort does not mutate catalog',()=>{const ids=listings.map(x=>x.id);assert.equal(filterListings('','all','low',[])[0].price,8);assert.equal(filterListings('','all','high',[])[0].price,18);assert.deepEqual(listings.map(x=>x.id),ids)});
test('illustrative split conserves exact integer lovelace',()=>{for(const l of listings){const q=quote(l);assert.equal(q.creator+q.fee,q.total);assert.equal(q.fee,q.total*.05);assert.ok(Number.isSafeInteger(q.total))}});
test('each preview has audible events and supported synths',()=>{for(const l of listings){const p=previewProject(l);assert.ok(p.tracks.every(t=>t.steps.length===16&&sounds.some(s=>s.id===t.sound)));assert.ok(Array.from({length:16},(_,i)=>stepEvents(p,i)).flat().length>0);assert.ok(p.master<=.55)}});
test('compositions have independent patterns and no project mutation',()=>{const a=previewProject(listings[0]),b=previewProject(listings[0]);a.tracks[0].steps[0]=false;assert.equal(b.tracks[0].steps[0],true);assert.notDeepEqual(previewProject(listings[1]),b)});

test('demo catalog uses the approved accessible price tier',()=>{assert.deepEqual(listings.map(l=>[l.id,l.price]),[['divine',18],['neon',15],['midnight',8],['aurora',12],['dream',10],['pixel',16]])});
