import {signatureThemes} from './model.ts';
import type {CosmeticTheme} from './theme-model.ts';
export type PreviewTheme=typeof signatureThemes[number]['theme'];
export function themePreviewAllowed(dev:boolean,href:string):boolean {
 if(!dev)return false;
 try{const url=new URL(href);return ['127.0.0.1','localhost','[::1]'].includes(url.hostname)&&url.searchParams.get('theme-preview')==='1'}catch{return false}
}
export function resolveThemePreview(value:unknown):PreviewTheme|null {
 return signatureThemes.find(t=>t.theme===value)?.theme??null;
}
export function displayedCosmetic(equipped:CosmeticTheme,preview:unknown,allowed:boolean):CosmeticTheme {
 return (allowed?resolveThemePreview(preview):null)??equipped;
}
