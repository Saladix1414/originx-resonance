import {useId} from 'react';
import type {SignatureSkin} from './signature-home-model';
import type {Equipment} from './lounge-model';
import {worlds,worldGear} from './signature-world-model';
import './signature-world.css';
type Props={skin:SignatureSkin;power:boolean;lamp:boolean;rain:boolean;gear:Equipment;es:boolean;togglePower:()=>void;toggleLamp:()=>void;toggleWeather:()=>void};
const stars=Array.from({length:48},(_,i)=>({x:30+(i*73)%580,y:20+(i*31)%176,r:i%7===0?2.1:.8}));
export function SignatureWorld({skin,power,lamp,rain,gear,es,togglePower,toggleLamp,toggleWeather}:Props){
 const w=worlds[skin],g=worldGear(gear),id=useId().replace(/[^a-zA-Z0-9_-]/g,''),url=(n:string)=>`url(#${id}-${n})`,pixel=skin==='analog-pixel',pearl=skin==='celestial-pearl',screen=g.spectrum?'#f8a6fd':w.screen;
 const tr=(a:string,b:string)=>es?b:a;
 return <div className="oxw-scene" data-world={skin}>
 <svg className="oxl-room-art oxw-art" viewBox="0 0 640 360" role="img" aria-label={w[es?'es':'en']} shapeRendering={pixel?'crispEdges':'geometricPrecision'}>
 <defs>
 <linearGradient id={`${id}-wall`} x2="0" y2="1"><stop stopColor={w.wall}/><stop offset="1" stopColor={w.floor}/></linearGradient>
 <linearGradient id={`${id}-sky`} x2="0" y2="1"><stop stopColor={w.sky}/><stop offset="1" stopColor={pearl?'#e2b7e6':pixel?'#572269':'#65344e'}/></linearGradient>
 <radialGradient id={`${id}-moon`} cx=".35" cy=".3"><stop stopColor="#fff7e2"/><stop offset=".45" stopColor={w.gold}/><stop offset="1" stopColor={w.accent}/></radialGradient>
 <radialGradient id={`${id}-light`}><stop stopColor={w.gold} stopOpacity=".64"/><stop offset="1" stopColor={w.gold} stopOpacity="0"/></radialGradient>
 <linearGradient id={`${id}-desk`} x2="0" y2="1"><stop stopColor={w.wall}/><stop offset="1" stopColor={w.floor}/></linearGradient>
 <pattern id={`${id}-scan`} width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 3h4" stroke="#090a1c" opacity=".25"/></pattern>
 <clipPath id={`${id}-window`}><rect x="35" y="24" width="570" height="184" rx={pixel?0:pearl?64:88}/></clipPath>
 </defs>
 <rect width="640" height="360" fill={url('wall')}/><rect y="232" width="640" height="128" fill={w.floor}/>
 <g opacity=".28" stroke={w.accent} fill="none">{Array.from({length:10},(_,i)=><path key={i} d={`M${i*74-12} 232L${(i-4)*105+320} 360M0 ${235+i*i*1.55}H640`}/>)}</g>
 <rect x="29" y="18" width="582" height="196" rx={pixel?2:pearl?70:96} fill={w.floor} stroke={w.gold} strokeWidth="3"/>
 <g clipPath={url('window')}>
 <rect x="35" y="24" width="570" height="184" fill={url('sky')}/>
 {stars.map((s,i)=><circle key={i} cx={s.x} cy={s.y} r={s.r} fill={w.gold} opacity={.25+(i%5)*.14}/>)}
 {pearl?<g><circle cx="465" cy="76" r="46" fill={url('moon')} opacity=".86"/><ellipse cx="465" cy="76" rx="73" ry="15" transform="rotate(-22 465 76)" fill="none" stroke={w.gold} strokeWidth="2"/>{[0,1,2].map(i=><g key={i} transform={`translate(${85+i*177} ${94+(i%2)*30})`}><path d="M-45 8Q0-12 45 8L15 46L-12 53Z" fill="#9382c5" stroke={w.gold}/><path d="M-33 7H33L20-5H-20Z" fill="#e9e1f7"/><path d="M-20-5v-22h8v22M-4-5v-39h8v39M12-5v-29h8v29" stroke={w.gold} strokeWidth="4"/><path d="M0 19V69M7 17V57" stroke="#bffaff" strokeWidth="3" opacity=".65"/></g>)}</g>:pixel?<g><path d="M473 42h24v6h12v6h6v12h6v24h-6v12h-6v6h-12v6h-24v-6h-12v-6h-6V90h-6V66h6V54h6v-6h12Z" fill={w.gold}/><path d="M461 59h48M449 77h72M455 95h60M473 109h24" stroke="#9e4a9b" strokeWidth="4"/>{Array.from({length:21},(_,i)=>{const h=26+(i*37)%97,x=35+i*28;return <g key={i}><rect x={x} y={208-h} width="24" height={h} fill={i%2?'#292452':'#1b203e'}/>{Array.from({length:Math.floor(h/13)},(_,j)=><path key={j} d={`M${x+4} ${214-h+j*13}h5m5 0h5`} stroke={(i+j)%3===0?w.gold:w.accent} strokeWidth="3" opacity=".68"/>)}</g>})}</g>:<g><circle cx="465" cy="87" r="51" fill={url('moon')} opacity=".8"/><circle cx="487" cy="69" r="51" fill="#291932"/><ellipse cx="465" cy="87" rx="88" ry="21" transform="rotate(-20 465 87)" fill="none" stroke={w.gold} opacity=".65"/><path d="M35 208Q160 119 310 194T605 177V208Z" fill="#472b59"/><path d="M35 208Q180 155 340 203T605 189" fill="none" stroke={w.accent} opacity=".55"/></g>}
 {g.environment&&<path d="M35 183Q155 164 274 190T605 180V208H35Z" fill={w.accent} opacity=".22"/>}
 {rain&&<g className={pixel?'oxw-weather oxw-rain':'oxw-weather'}>{stars.slice(0,32).map((s,i)=>pixel?<path key={i} d={`M${s.x} ${s.y}l-7 18`} stroke={w.accent} opacity=".45"/>:<path key={i} d={`M${s.x-3} ${s.y+6}h6m-3-3v6`} stroke={w.gold} opacity=".72"/>)}</g>}
 </g>
 <path d="M320 24V208M35 156H605" stroke={w.gold} strokeWidth={pixel?4:1.5} opacity=".55"/>
 {pearl?<g fill={w.wall} stroke={w.gold}><path d="M20 30h18v210H20ZM602 30h18v210h-18Z"/><path d="M11 26h36v11H11ZM593 26h36v11h-36Z"/></g>:!pixel?<g fill={w.floor} stroke={w.gold}><path d="M12 25Q90 87 43 214L12 239Z"/><path d="M628 25Q550 87 597 214L628 239Z"/></g>:<g><path d="M15 12H625V18H15Z" fill={w.accent}/><path d="M16 221H624" stroke={w.gold} strokeWidth="3" strokeDasharray="16 8"/></g>}
 {pearl?<g stroke={w.gold} strokeWidth="1.2" fill="none"><ellipse cx="548" cy="224" rx="29" ry="8"/><path d="M548 225Q515 208 521 188Q542 192 548 211Q554 192 575 188Q581 208 548 225Z" fill="#d7b7f0"/><path d="M548 225Q532 200 548 177Q564 200 548 225Z" fill="#fff0dc"/></g>:pixel?<g><rect x="455" y="189" width="107" height="28" fill={w.floor} stroke={w.accent}/>{Array.from({length:8},(_,i)=><rect key={i} x={462+i*12} y={211-(i*9%18)} width="7" height={4+i*9%18} fill={i%2?w.gold:w.accent}/>)}<path d="M465 223h88" stroke={w.gold} strokeDasharray="8 5"/></g>:<g stroke={w.gold} fill="none"><ellipse cx="548" cy="211" rx="38" ry="9" transform="rotate(-20 548 211)"/><circle cx="548" cy="211" r="23"/><path d="M548 188v46M525 211h46M548 234v12m-19 0h38"/><circle cx="548" cy="211" r="5" fill={w.gold}/></g>}
 {/* Furniture is separately rendered; no screenshot or static UI baked into the scene. */}
 <g stroke={w.gold} strokeWidth="1.5"><path d="M74 254h492l-20 22H94Z" fill={url('desk')}/><path d="M100 276h18v67h-18ZM522 276h18v67h-18Z" fill={w.wall}/><path d="M74 254h492" strokeWidth="4"/></g>
 {lamp&&<ellipse className="oxw-lamp-glow" cx="132" cy="211" rx="104" ry="95" fill={url('light')}/>}
 <g stroke={w.gold} strokeWidth="2"><path d="M108 249h47M132 249v-65" fill="none"/><path d={pearl?'M96 184Q132 125 168 184Q132 206 96 184Z':pixel?'M103 158h58v26h-58Z':'M97 184L110 155H154L167 184Z'} fill={lamp?w.gold:w.wall}/></g>
 <g><rect x="222" y="151" width="196" height="97" rx={pixel||g.crt?3:15} fill={g.crt?'#a8a1ae':w.wall} stroke={w.gold} strokeWidth="2"/><rect x="232" y="160" width="176" height="76" rx={pixel?0:8} fill={power?'#101c30':'#11101c'}/>{power&&<g fill={screen}><text x="244" y="174" fontSize="9" fontFamily="monospace">RESONANCE OS_</text><path className="oxw-wave" d="M245 200h14l8-14 12 26 11-17h13l8-14 10 24 12-12h12l8 7h38" stroke={screen} strokeWidth="2.5" fill="none"/><text x="244" y="224" fontSize="9" fontFamily="monospace">SIGNAL READY</text></g>}<rect x="232" y="160" width="176" height="76" rx="3" fill={url('scan')}/><circle cx="403" cy="242" r="2.5" fill={power?screen:'#a85365'}/><path d="M305 248h30v6h-30Z" fill={w.gold}/><rect x="230" y="258" width="180" height="8" rx={pixel?0:3} fill={w.wall} stroke={w.gold}/><path d="M239 262h162" stroke={w.gold} strokeDasharray="5 4"/></g>
 {g.coffee&&<g stroke={w.gold} fill={w.wall}><path d="M453 230h23v24h-23Z M476 235q15 0 9 10h-9"/><path className="oxw-wave" d="M460 225q-7-6 0-12m9 12q-7-6 0-12" fill="none"/></g>}
 {g.bot&&<g className="oxw-bot" stroke={w.gold}><rect x="499" y="225" width="32" height="26" rx={pixel?0:7} fill={w.wall}/><path d="M515 225v-7m-10 33v4m20-4v4"/><path d="M507 235h5m6 0h5" stroke={w.accent} strokeWidth="4"/></g>}
 {g.badge&&<g><circle cx="568" cy="235" r="15" fill={w.wall} stroke={w.gold}/><path d="M568 224l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill={w.gold}/></g>}
 {pearl?<g fill={w.wall} stroke={w.gold}><path d="M38 316Q54 282 94 304V336H38Z"/><path d="M550 306Q584 276 615 313V336H550Z"/><path d="M69 305Q48 284 68 275Q88 284 69 305Z" fill={w.accent}/></g>:pixel?<g><path d="M26 282h42v62H26zM572 281h42v63h-42z" fill={w.wall} stroke={w.accent} strokeWidth="2"/><path d="M34 289h26v22H34zM580 289h26v22h-26z" fill="#100f26"/><path d="M39 300h16M585 300h16" stroke={w.gold} strokeWidth="3"/></g>:<g fill={w.wall} stroke={w.gold}><path d="M30 305Q34 283 84 286L94 327H30Z"/><path d="M554 288Q605 283 609 305V327H546Z"/><path d="M548 314h64"/></g>}
 </svg>
 <button className="oxw-hotspot oxw-window" type="button" aria-label={tr('Toggle sky effect','Alternar efecto del cielo')} aria-pressed={rain} onClick={toggleWeather}><span>✦</span></button>
 <button className="oxw-hotspot oxw-lamp" type="button" aria-label={tr('Toggle lamp','Alternar lámpara')} aria-pressed={lamp} onClick={toggleLamp}><span>☼</span></button>
 <button className="oxw-hotspot oxw-monitor" type="button" aria-label={tr('Toggle terminal power','Alternar encendido del terminal')} aria-pressed={power} onClick={togglePower}><span>⏻</span></button>
 </div>
}
