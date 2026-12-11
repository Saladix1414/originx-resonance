export function useLocalKoios(){return typeof window!=='undefined'&&import.meta.env?.DEV===true&&location.protocol==='http:'&&location.hostname==='127.0.0.1';}
export async function localKoiosRead(method:string,args:unknown[]=[]):Promise<unknown>{
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),30000);
 try{
 const res=await fetch('/__originx_koios',{method:'POST',headers:{'Content-Type':'application/json','X-OriginX-Local-Koios':'1'},body:JSON.stringify({method,args}),signal:controller.signal,credentials:'same-origin',cache:'no-store',redirect:'error'});
 if(!res.ok)throw Error('Local Preprod gateway HTTP '+res.status+'; check ORIGINX_LOCAL_KOIOS=1 and Ubuntu log');
 const body=await res.json();if(!body||!Object.prototype.hasOwnProperty.call(body,'result'))throw Error('Invalid local Preprod response');return body.result;
 }finally{clearTimeout(timeout);}
}
