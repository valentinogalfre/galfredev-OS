import { CLIPS, HZ } from '../assets/horda-clips';
import bankUrl from '../assets/horda.wav?url';
import type { WeaponId } from './protocol';
import type { Enemy } from './sim';

type Clip = keyof typeof CLIPS;
type Group = 'shots' | 'death' | 'boom' | 'foley';

export class Sound {
  private ctx?: AudioContext;
  private bus?: DynamicsCompressorNode;
  private bank?: AudioBuffer;
  private active = { shots: 0, death: 0, boom: 0, foley: 0 };
  private last: Partial<Record<Clip, number>> = {};
  private deathAt = -1;
  private voice = 0;

  prepare(): void {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AC) return;
      try {
        const ctx = new AC();
        this.ctx = ctx;
        this.bus = ctx.createDynamicsCompressor();
        this.bus.threshold.value = -16; this.bus.ratio.value = 8;
        this.bus.connect(ctx.destination);
        void fetch(bankUrl).then(r => {
          if (!r.ok) throw Error('audio');
          return r.arrayBuffer();
        }).then(bytes => ctx.decodeAudioData(bytes, buffer => { this.bank=buffer; }, () => {})).catch(() => {});
      } catch { return; }
    }
    if (this.ctx.state==='suspended') void this.ctx.resume().catch(() => {});
  }

  private play(key: Clip, group: Group, volume: number, pitch=1): void {
    const ctx=this.ctx;
    if (!ctx || ctx.state!=='running' || !this.bank || !this.bus) return;
    const now=ctx.currentTime, prev=this.last[key], cap=group==='shots' ? 5 : 2;
    if (this.active[group]>=cap || (prev!==undefined && now-prev<(group==='boom' ? .085 : .027))) return;
    this.last[key]=now;
    const source=ctx.createBufferSource(), gain=ctx.createGain();
    const [start,length]=CLIPS[key];
    source.buffer=this.bank; source.playbackRate.value=pitch*(.97+Math.random()*.06);
    gain.gain.value=volume; source.connect(gain); gain.connect(this.bus);
    this.active[group]++;
    source.onended=()=>{ this.active[group]--; source.disconnect(); gain.disconnect(); };
    source.start(now,start/HZ,length/HZ);
  }

  shot(w: WeaponId): void { this.play(w,'shots',w==='uzi' ? .28 : .46); }
  boom(radius: number): void { this.play('boom','boom',.68,radius>120 ? .87 : 1.07); }
  death(kind: Enemy['kind']): void {
    const now=this.ctx?.currentTime ?? 0;
    if(now-this.deathAt<.11) return;
    this.deathAt=now;
    const big=kind==='boss' || kind==='bloater';
    this.play(big ? 'groan2' : this.voice++%2 ? 'groan0' : 'groan1','death',.50,
      big ? .84 : kind==='runner' ? 1.15 : 1);
  }
  dash(): void { this.play('dash','foley',.23); }
  pickup(): void { this.play('latch','foley',.35); }
  inbound(): void { this.play('chute','foley',.33,.76); }
  land(): void { this.play('land','foley',.56,.91); }
  wave(): void { this.play('latch','foley',.42,.78); }
}
