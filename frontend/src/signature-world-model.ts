import {isSignatureSkin,type SignatureSkin} from './signature-home-model.ts';
import {categories,items} from './model.ts';
import type {Equipment} from './lounge-model.ts';
export const worlds={
 'celestial-pearl':{district:'CELESTIAL GARDEN / 002',en:'Pearl Sanctuary',es:'Santuario perlado',weatherEn:'Stardust',weatherEs:'Polvo estelar',sky:'#9b91d6',floor:'#373052',accent:'#b4f4ff',gold:'#ffe5b2',wall:'#7467aa',screen:'#bffbfa'},
 'analog-pixel':{district:'NEON DISTRICT / 003',en:'Arcade Hideout',es:'Refugio arcade',weatherEn:'Rain',weatherEs:'Lluvia',sky:'#161a46',floor:'#14172d',accent:'#5effe1',gold:'#f9b3fc',wall:'#29234b',screen:'#6affc9'},
 'astral-noir':{district:'MIDNIGHT ORBIT / 004',en:'Astral Observatory',es:'Observatorio astral',weatherEn:'Stars',weatherEs:'Estrellas',sky:'#20122e',floor:'#1a1225',accent:'#f3a8f1',gold:'#ffd896',wall:'#372037',screen:'#ffd99a'},
} as const;
export function worldFor(skin:unknown){return isSignatureSkin(skin)?worlds[skin]:null}
export function worldGear(gear:Equipment){const has=(i:number)=>gear[categories[i]]===items[i].id;return {environment:has(0),crt:has(2),bot:has(3),badge:has(4),spectrum:has(5),coffee:has(6)}}
export function worldWeather(skin:SignatureSkin,es:boolean){return worlds[skin][es?'weatherEs':'weatherEn']}
