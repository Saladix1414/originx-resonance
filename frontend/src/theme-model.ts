import {categories,items,signatureThemes} from './model.ts';
import {cleanEquipment,type Equipment} from './lounge-model.ts';
export type CosmeticTheme='original'|'green-phosphor'|typeof signatureThemes[number]['theme'];
export const THEME_ITEM_ID=items[1].id;
export const THEME_CATEGORY=categories[1];
export const EQUIPMENT_KEY='ox-lounge-equipment';
export function equippedTheme(gear:unknown,owned:string[]):CosmeticTheme {
 const id=cleanEquipment(gear,owned)[THEME_CATEGORY];
 return id===THEME_ITEM_ID?'green-phosphor':signatureThemes.find(t=>t.id===id)?.theme??'original';
}
export function loadEquipment(storage:Pick<Storage,'getItem'>,owned:string[]):Equipment {
 try{return cleanEquipment(JSON.parse(storage.getItem(EQUIPMENT_KEY)||'null'),owned)}catch{return {}}
}
export function saveEquipment(storage:Pick<Storage,'setItem'>,gear:Equipment,owned:string[]):void {
 try{storage.setItem(EQUIPMENT_KEY,JSON.stringify(cleanEquipment(gear,owned)))}catch{}
}
