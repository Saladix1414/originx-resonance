import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';
import {frequencies} from '../src/model.ts';

// Exercise the real component's render and navigation callbacks, with a
// lightweight hook/JSX harness. Browser dialog/focus behavior is tested manually.
const source=readFileSync(new URL('../src/neon-home.tsx',import.meta.url),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
const catalog=()=>null;
const element=(type,props)=>({type,props:props||{}});
const exports={};
const stubs={
  react:{useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect:()=>{},useRef:v=>({current:v}),useId:()=>':test:'},
  'react/jsx-runtime':{jsx:element,jsxs:element,Fragment:Symbol('fragment')},
  './model':{frequencies}, './audio':{readToneWave:()=>{}},
  './neon.css':{}, './neon-library':{NeonLibrary:catalog},
  './signature-visualizer':{SignatureVisualizer:()=>null}, './personalization-model':{visualizerFor:()=>null},
};
runInNewContext(compiled,{exports,require:id=>{if(!(id in stubs))throw Error(`Unexpected import ${id}`);return stubs[id]},localStorage:{getItem:()=>null,setItem:()=>{}},window:{}});
function nodes(node){if(Array.isArray(node))return node.flatMap(nodes);if(!node||typeof node!=='object'||!node.props)return [];return [node,...nodes(node.props.children)];}
function render(page,go=()=>{},playing=true){return nodes(exports.NeonHome({page,locale:'es-419',theme:'dark',setLocale:()=>{},setTheme:()=>{},selected:frequencies[10],playing,volume:.32,setVolume:()=>{},select:()=>{},toggle:()=>{},go,credits:0,xp:0}));}
const findCatalog=tree=>tree.find(n=>n.type===catalog);
const clickNav=(tree,cls,label)=>{const nav=tree.find(n=>typeof n.props.className==='string'&&n.props.className.split(' ').includes(cls));assert.ok(nav);const button=nodes(nav).find(n=>n.type==='button'&&nodes(n).some(x=>x.type==='b'&&x.props.children===label));assert.ok(button);button.props.onClick();};
test('first Library click from both navigation menus opens the catalog',()=>{for(const cls of ['neon-dock','neon-nav']){let page='Home';const go=p=>{page=p};const home=render(page,go);assert.equal(findCatalog(home),undefined);clickNav(home,cls,'Biblioteca');assert.equal(page,'Library');assert.ok(findCatalog(render(page,go)));}});
test('Library route opens directly without a second click and keeps player props',()=>{const p=findCatalog(render('Library'));assert.ok(p);assert.equal(p.props.selected.hz,963);assert.equal(p.props.playing,true);});
test('explore and all frequencies use the same Library route',()=>{let page='Home';const go=p=>{page=p};const links=render(page,go).filter(n=>n.type==='button'&&n.props['aria-haspopup']==='dialog');assert.equal(links.length,2);for(const link of links){page='Home';link.props.onClick();assert.equal(page,'Library');assert.ok(findCatalog(render(page,go)));}});
test('dismissing the catalog returns to Home and clears active Library route',()=>{let page='Library';const go=p=>{page=p};findCatalog(render(page,go)).props.onDismiss();assert.equal(page,'Home');assert.equal(findCatalog(render(page,go)),undefined);});
