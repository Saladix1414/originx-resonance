// Analyze the actual Rollup graph, not only chunk names or total output size.
import {gzipSync} from 'node:zlib';
export function inspectBundle(bundle){
 const chunks=Object.values(bundle).filter(c=>c.type==='chunk');
 const byName=new Map(chunks.map(c=>[c.fileName,c]));
 const entries=chunks.filter(c=>c.isEntry);
 if(!entries.length)throw Error('No entry chunks found');
 const initial=new Set();
 function visit(name){if(initial.has(name))return;const c=byName.get(name);if(!c)return;initial.add(name);for(const dep of c.imports)visit(dep);}
 entries.forEach(c=>visit(c.fileName));
 const rows=chunks.map(c=>{
  const ids=Object.keys(c.modules).map(s=>s.replaceAll('\\','/'));
  const blockchain=ids.some(id=>/\/node_modules\/(?:@meshsdk\/|scalus(?:\/|$)|@scalus\/)/i.test(id)||/\/src\/cardano-anchor-mesh\.ts(?:\?|$)/.test(id));
  const vm=ids.some(id=>/\/node_modules\/vm-browserify\//.test(id));
  return {file:c.fileName,initial:initial.has(c.fileName),blockchain,vm,bytes:Buffer.byteLength(c.code),gzipBytes:gzipSync(c.code).length};
 });
 const totals=rows=>({bytes:rows.reduce((n,r)=>n+r.bytes,0),gzipBytes:rows.reduce((n,r)=>n+r.gzipBytes,0)});
 return {schema:'originx.bundle-audit.v1',initial:totals(rows.filter(r=>r.initial)),deferred:totals(rows.filter(r=>!r.initial)),chunks:rows,violations:rows.filter(r=>r.initial&&r.blockchain).map(r=>r.file)};
}
export function bundleAudit(){return {name:'originx-bundle-audit',apply:'build',enforce:'post',generateBundle(_options,bundle){const report=inspectBundle(bundle);if(report.violations.length)this.error('Blockchain SDK in startup graph: '+report.violations.join(', '));this.emitFile({type:'asset',fileName:'bundle-audit.json',source:JSON.stringify(report,null,2)+'\n'});}};}
