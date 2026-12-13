import type {Hit} from './score36'
export const shapes=[
 [0,2,4,5,4,2,1,0],[0,1,2,3,4,5,6,7],[7,5,4,2,4,2,1,0],
 [0,4,2,4,0,5,2,4],[0,0,3,2,0,4,3,2],[0,2,1,3,2,4,3,5]
]
export const titles=['Aventura','Ascenso','Descenso','Arpegio','Tensión','Espiral']
export function pattern37(notes:Hit[],offset:number,len:number,all:boolean,base:number,scale:number[],shape:number,v:number,d:number){
 const out=notes.filter(h=>all?h.at>=len:h.at<offset||h.at>=offset+16)
 for(let block=all?0:offset;block<(all?len:offset+16);block+=16){
  const rows=notes.filter(h=>h.at>=block&&h.at<block+16).sort((a,b)=>a.at-b.at||b.n-a.n)
  const times=rows.length?[...new Set(rows.map(h=>h.at))]:[0,2,4,6,8,10,12,14].map(i=>i+block)
  times.forEach((at,j)=>{
   const h=rows.find(x=>x.at===at)
   const k=shapes[shape][(j+(all?block/8:0))%8]
   out.push({at,n:base+scale[Math.round(k*(scale.length-1)/7)],v:h?.v??v,d:h?.d??d})
  })
 }
 return out
}

titles.push('Aurora','Cascada','Salto pixel','Laberinto','Marea','Faro','Órbita','Duelo','Bruma','Impulso','Cometa','Despedida')
shapes.push(
 [0,2,4,6,7,4,5,2],[7,6,4,5,3,2,1,0],[0,7,4,0,2,5,4,2],[0,1,4,3,6,4,1,2],
 [2,4,5,4,2,1,0,1],[4,4,6,7,4,2,1,0],[0,3,6,2,5,1,4,7],[0,0,4,3,1,1,5,4],
 [5,4,2,0,1,3,2,1],[0,2,0,4,3,5,4,6],[7,2,4,6,5,1,3,4],[4,5,4,2,3,1,2,0])
