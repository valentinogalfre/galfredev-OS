import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIPS, HZ } from '../assets/horda-clips.ts';
import { WEAPONS } from './protocol.ts';

it('el banco local contiene audio PCM distinto y no saturado para cada arma', () => {
  const pcm=readFileSync(new URL('../assets/horda.wav',import.meta.url));
  assert.equal(pcm.toString('ascii',0,4),'RIFF');
  assert.equal(pcm.readUInt32LE(24),HZ); assert.equal(pcm.readUInt16LE(22),1);
  assert.equal(pcm.readUInt16LE(34),16); assert.equal(pcm.toString('ascii',36,40),'data');
  let end=0;
  for (const [start,length] of Object.values(CLIPS)) {
    assert.ok(start>=end && 44+2*(start+length)<=pcm.length);
    let peak=0;
    for(let j=start;j<start+length;j++) peak=Math.max(peak,Math.abs(pcm.readInt16LE(44+2*j)));
    assert.ok(peak>8000 && peak<32000);
    end=start+length;
  }
  assert.equal(new Set(WEAPONS.map(w=>CLIPS[w.id][0])).size,WEAPONS.length);
});
