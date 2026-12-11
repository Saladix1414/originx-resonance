import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {worlds,worldFor,worldGear,worldWeather} from '../src/signature-world-model.ts';
import {signatureSkins} from '../src/signature-home-model.ts';
import {categories,items,initial} from '../src/model.ts';
import {equippedTheme} from '../src/theme-model.ts';
import {displayedCosmetic} from '../src/theme-preview-model.ts';
const read=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
test('three unique rooms, districts and palettes; original and legacy remain unchanged',()=>{
 assert.deepEqual(Object.keys(worlds),[...signatureSkins]);
 for(const key of ['district','en','es','sky','wall','screen'])assert.equal(new Set(Object.values(worlds).map(w=>w[key])).size,3);
 for(const x of ['original','green-phosphor','invalid',null,undefined])assert.equal(worldFor(x),null);
});
test('weather labels localized by room',()=>{
 assert.equal(worldWeather('celestial-pearl',true),'Polvo estelar');assert.equal(worldWeather('analog-pixel',false),'Rain');assert.equal(worldWeather('astral-noir',true),'Estrellas');
});
test('legacy equipment slots retained without new ownership or currency mutation',()=>{
 const gear=Object.fromEntries(categories.map((c,i)=>[c,items[i].id]));const before=JSON.stringify(gear);
 assert.deepEqual(worldGear(gear),{environment:true,crt:true,bot:true,badge:true,spectrum:true,coffee:true});
 assert.deepEqual(worldGear({}),{environment:false,crt:false,bot:false,badge:false,spectrum:false,coffee:false});assert.equal(JSON.stringify(gear),before);
});
test('only authorized preview or an owned equipped theme resolves a signature world',()=>{
 const item=items.find(i=>i.id==='s01-astral-noir'),gear={[item.category]:item.id};const p=initial(0);
 assert.equal(worldFor(displayedCosmetic(equippedTheme(gear,p.owned),'analog-pixel',false)),null);
 assert.equal(worldFor(displayedCosmetic(equippedTheme(gear,[item.id]),null,false)),worlds['astral-noir']);
 assert.equal(worldFor(displayedCosmetic('original','analog-pixel',true)),worlds['analog-pixel']);assert.equal(p.credits,0);
});
test('room and existing controls use the same state callbacks; original room preserved',()=>{
 const app=read('main.tsx'),lounge=read('neon-lounge.tsx'),room=read('signature-world.tsx');
 assert.ok(app.includes('<NeonLounge cosmetic={cosmetic}'));assert.ok(lounge.includes('isSignatureSkin(cosmetic)?<SignatureWorld'));
 assert.ok(lounge.includes(':<PixelRoom power={power} lamp={lamp} rain={rain} gear={gear}/>'));
 for(const fn of ['togglePower','toggleLamp','toggleWeather']){assert.ok(lounge.includes(`${fn}={${fn}}`));assert.ok(lounge.includes(`onClick={${fn}}`));assert.ok(room.includes(`onClick={${fn}}`));}
 assert.ok(lounge.includes('if(busy.current||!power||!signalStatus'));assert.ok(lounge.includes('if(sfx)void hit'));
 assert.ok(room.includes('power&&'));assert.ok(room.includes('lamp&&'));assert.ok(room.includes('rain&&'));
});
test('world scene is responsive, keyboard-focusable and supports reduced motion',()=>{
 const room=read('signature-world.tsx'),css=read('signature-world.css');
 assert.ok(room.includes('viewBox="0 0 640 360"'));assert.equal((room.match(/aria-pressed=/g)||[]).length,3);
 assert.ok(css.includes('prefers-reduced-motion:reduce'));assert.ok(css.includes(':focus-visible'));assert.ok(css.includes('width:100%'));
});
