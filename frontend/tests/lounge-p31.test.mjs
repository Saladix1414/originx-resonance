import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,claimLoungeGift,toggleLoungeStar,items,rarity,DAY,COOLDOWN,activate,buy} from '../src/model.ts';
const t=Date.UTC(2026,11,12,10);
test('P31 welcome gift preserves a legacy profile, even after removing the star and reloading',()=>{
 const old={...initial(t),owned:['s01-3'],credits:500,xp:200,count:4};
 const gifted=claimLoungeGift(old);
 assert.deepEqual(gifted,{...old,credits:550,welcomeStar:true});
 const stored=JSON.parse(JSON.stringify(toggleLoungeStar(gifted)));
 assert.equal(stored.welcomeStar,false);
 assert.equal(claimLoungeGift(stored),stored);
 assert.equal(toggleLoungeStar(stored).welcomeStar,true);
 assert.equal(toggleLoungeStar(old),old);
});
for(const [i,d] of [2,7,30,40,50].entries()){
 test('P31 '+rarity[i].name+' on day '+d+' with and without the gift',()=>{
  const item=items.find(x=>x.rarity===rarity[i].name);
  assert.equal(item.day,d);assert.equal(item.cost,250*d);
  for(const gift of [false,true]){
   let p=gift?claimLoungeGift(initial(t)):initial(t);
   for(let n=0;n<d;n++){
    for(let j=0;j<25;j++)p=activate(p,t+n*DAY+Math.floor(j/5)*COOLDOWN);
    if(n<d-1)assert.equal(buy(p,item.id,t+n*DAY+4*COOLDOWN),p);
   }
   const now=t+(d-1)*DAY+4*COOLDOWN;
   const rich={...p,credits:50000};
   assert.equal(buy(rich,item.id,t+(d-1)*DAY-1),rich);
   const q=buy(p,item.id,now);
   assert.equal(q.credits,gift?50:0);assert.equal(q.xp,d*250);
   assert.equal(buy(q,item.id,now),q);
  }
 });
}
