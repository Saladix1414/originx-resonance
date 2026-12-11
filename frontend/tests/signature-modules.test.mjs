import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const src=(name)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
const css=src('signature-modules.css');
const skins=['celestial-pearl','analog-pixel','astral-noir'];
for(const skin of skins){test(`${skin}: seven local module artworks`,()=>{
 for(const module of ['library','studio','lounge','shop','market','finance','stake']){
  const path=`/signature/${skin}/${module}.webp`;
  assert.ok(css.includes(path));assert.ok(existsSync(new URL('../public'+path,import.meta.url)));
 }
});}
test('module styles opt in only to signature skins; preview wrapper is separate',()=>{
 let rules=css.replace(/\/\*[\s\S]*?\*\//g,'');
 for(const m of rules.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
  const selector=m[1].trim();if(selector.startsWith('@media'))continue;
  assert.match(selector,/^(html(?::is\(|\[data-ox-cosmetic=)|\.ox-module-preview)/);
 }
 assert.ok(src('main.tsx').includes("import './signature-modules.css'"));
});
test('module class selectors correspond to existing rendered modules',()=>{
 for(const [file,classes] of Object.entries({'neon-library.tsx':['ox-lib-header','ox-lib-grid','ox-lib-card'],'neon-studio.tsx':['oxs-hero','oxs-workspace','oxs-bank-grid','oxs-mixer'],'neon-market.tsx':['oxm-card','oxm-cover','oxm-grid'],'neon-finance.tsx':['oxf-hero','oxf-tabs','oxf-stats'],'neon-lounge.tsx':['oxl-intro','oxl-room-art','oxl-screen'],'lounge-shop.tsx':['oxs-hero','oxs-art']})) for(const c of classes){assert.ok(src(file).includes(c),c);assert.ok(css.includes('.'+c),c);}
});
test('preview is rendered once for inner modules, using existing local-only permission',()=>{
 const main=src('main.tsx');assert.ok(main.includes('themePreviewAllowed(import.meta.env.DEV,window.location.href)'));assert.ok(main.includes('modulePreview&&previewControl&&'));assert.ok(main.includes('!modulePreview&&!signatureDashboard&&previewControl'));assert.ok(css.includes('.ox-module-preview .ox-preview-bar{position:static'));
});
