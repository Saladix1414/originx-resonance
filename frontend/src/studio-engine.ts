import {prepareSample,playSample} from './studio-samples';
import {type Project,type Track,stepSeconds,stepEvents,wavBytes} from './studio-model';
// A shared synthesis path for live playback and offline export.
export function voice(ctx:BaseAudioContext,dest:AudioNode,t:Track,at:number,step:number){
 if(t.sound.startsWith('ox-')) return playSample(ctx,dest,t,at,step);
 const amp=ctx.createGain(),pan=ctx.createStereoPanner();pan.pan.value=t.pan;amp.connect(pan).connect(dest);
 const long=t.sound==='pad'||t.sound==='rain';const dur=long?Math.min(1.4,step*8):t.sound==='tone'?Math.min(.6,step*3):Math.min(.32,step*1.8);
 const peak=Math.max(.0001,t.level*(t.sound==='kick'?.17:.10));amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(peak,at+Math.min(.025,dur/4));amp.gain.exponentialRampToValueAtTime(.0001,at+dur);
 const nodes:AudioNode[]=[];let active=0;const end=()=>{if(--active===0){for(const n of nodes)n.disconnect();amp.disconnect();pan.disconnect()}};
 const oscillator=(kind:OscillatorType,f:number,to?:number)=>{const o=ctx.createOscillator();nodes.push(o);o.type=kind;o.frequency.setValueAtTime(f,at);if(to)o.frequency.exponentialRampToValueAtTime(to,at+dur*.85);o.connect(amp);active++;o.onended=end;o.start(at);o.stop(at+dur+.005)};
 if(t.sound==='rain'||t.sound==='hat'){const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*dur),ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();src.buffer=b;filter.type=t.sound==='hat'?'highpass':'lowpass';filter.frequency.value=t.sound==='hat'?6500:900;nodes.push(src,filter);src.connect(filter).connect(amp);active++;src.onended=end;src.start(at)}
 else if(t.sound==='proc-portal'){oscillator('sine',t.hz*.35,t.hz*1.25);oscillator('triangle',t.hz*.5,t.hz*.75)}
 else if(t.sound==='proc-sonar'){oscillator('sine',t.hz*1.5,t.hz*1.46);oscillator('sine',t.hz*3,t.hz*2.92)}
 else if(t.sound==='proc-energia'){oscillator('triangle',t.hz/4,t.hz);oscillator('sine',t.hz/2,t.hz*2)}
 else if(t.sound==='kick')oscillator('sine',130,42);
 else if(t.sound==='pad'){oscillator('sine',t.hz/2);oscillator('triangle',t.hz*.75);oscillator('sine',t.hz)}
 else if(t.sound==='arcade')oscillator('square',t.hz/2);
 else if(t.sound==='coin')oscillator('square',660,1320);
 else if(t.sound==='sweep')oscillator('sine',1000,100);
 else if(t.sound==='bass')oscillator('triangle',t.hz/4);
 else if(t.sound==='pluck')oscillator('triangle',t.hz);
 else oscillator('sine',t.hz);
}
export async function renderWav(p:Project,bars=4){const rate=44100,step=stepSeconds(p.bpm),total=16*bars;const ctx=new OfflineAudioContext(2,Math.ceil((total*step+(p.tracks.some(t=>t.sound.startsWith('ox-'))?4:1.5))*rate),rate),master=ctx.createGain();master.gain.value=p.master;master.connect(ctx.destination);await Promise.all(p.tracks.map(t=>prepareSample(ctx,t.sound)));for(let i=0;i<total;i++)for(const t of stepEvents(p,i%16))voice(ctx,master,t,i*step,step);const b=await ctx.startRendering();return new Blob([wavBytes([b.getChannelData(0),b.getChannelData(1)],rate)],{type:'audio/wav'})}
