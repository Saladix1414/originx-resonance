/// <reference types="vite/client" />
import type {Track} from './studio-model';

const decoded = new Map<string, AudioBuffer>();
const loading = new Map<string, Promise<void>>();

export function prepareSample(ctx: BaseAudioContext, id: string): Promise<void> {
  if (!id.startsWith('ox-') || decoded.has(id)) return Promise.resolve();
  const pending = loading.get(id);
  if (pending) return pending;
  const request = (async () => {
    const response = await fetch(import.meta.env.BASE_URL + (id.startsWith('ox-bank/') ? 'studio-game-bank/' + id.slice(8) : 'studio-bank/sounds/' + id.slice(3) + '.wav'));
    if (!response.ok) throw Error('Sample unavailable: ' + id);
    decoded.set(id, await ctx.decodeAudioData(await response.arrayBuffer()));
  })().finally(() => loading.delete(id));
  loading.set(id, request);
  return request;
}

export function playSample(ctx: BaseAudioContext, dest: AudioNode, track: Track, at: number, step: number) {
  const buffer = decoded.get(track.sound);
  if (!buffer) return;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const id = track.sound.slice(3);
  const root = id.startsWith('kalimba-a4') ? 440 : id.startsWith('kalimba-b3') ? 246.94 :
    id.startsWith('metal-c5') ? 523.25 : id.startsWith('metal-g5') ? 783.99 : Number(id.split('-').pop());
  const rate = Number.isFinite(root) ? track.hz / root : 1;
  source.playbackRate.value = rate;
  source.loop = track.sound.startsWith('ox-bank/ambientes/') || /^(manto|bajo|bruma|pulso)-/.test(id);
  const duration = source.loop ? 16 * step : Math.min(4,buffer.duration / rate);
  const gain = ctx.createGain();
  const pan = ctx.createStereoPanner();
  pan.pan.value = track.pan;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(track.level * .65, at + .004);
  gain.gain.setValueAtTime(track.level * .65, at + Math.max(.004,duration-.04));
  gain.gain.linearRampToValueAtTime(0, at + duration);
  source.connect(gain).connect(pan).connect(dest);
  source.onended = () => { source.disconnect(); gain.disconnect(); pan.disconnect(); };
  source.start(at);
  source.stop(at + duration);
}
