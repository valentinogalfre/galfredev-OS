"""python3 tools/sonido/horda.py CARPETA_FUENTES (ver CREDITS.md). Requiere ffmpeg y numpy."""
import io
from pathlib import Path
import subprocess
import sys
import wave
import zipfile

import numpy as np

HZ = 24000
src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2] / 'src/assets'


def decode(data):
    args = ['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-ac', '1', '-ar', str(HZ),
            '-f', 'f32le', '-c:a', 'pcm_f32le', 'pipe:1']
    return np.frombuffer(subprocess.run(args, input=data, capture_output=True, check=True).stdout, '<f4')


def cut(a, start, dur):
    return a[round(start*HZ):round((start+dur)*HZ)].copy()


def taper(a, tail):
    a = a.copy()
    n = min(len(a), round(tail*HZ))
    a[-n:] *= np.linspace(1, 0, n)
    return a


def normalize(a):
    return a / max(.001, np.max(np.abs(a)))


def layer(*parts):
    end = max(round(start*HZ)+len(a) for start, a, gain in parts)
    result = np.zeros(end)
    for start, a, gain in parts:
        i = round(start*HZ)
        result[i:i+len(a)] += gain*normalize(a)
    return result


with zipfile.ZipFile(src/'sounds.zip') as z:
    pistol, uzi, shotgun, rail = [decode(z.read('sounds/'+name+'.wav')) for name in ['cz','sks','shotty','mosin']]
with zipfile.ZipFile(src/'zombies.zip') as z:
    groans = [decode(z.read(f'zombies/zombie-{i}.wav')) for i in (3,10,17)]
blast = decode((src/'synthetic_explosion_1.flac').read_bytes())
dull = decode((src/'explosion_dull.flac').read_bytes())
race = decode((out/'sonido.wav').read_bytes())
metal, gravel, air = cut(race,10.23,.23), cut(race,8.31,.54), cut(race,13.75,.54)
# Arrimar la primera cresta y descartar el silencio del efecto, no el ataque.
def onset(a):
    return a[max(0,np.argmax(np.abs(a)>.07*np.max(np.abs(a)))-120):]


blast, dull = onset(blast), onset(dull)
clips = {
    'pistol': taper(cut(pistol,.225,.27),.12),
    'uzi': taper(cut(uzi,.34,.135),.07),
    'shotgun': layer((0,taper(cut(shotgun,.125,.46),.18),1),(.27,cut(metal,0,.12),.18)),
    'railgun': layer((0,taper(cut(rail,.43,.35),.18),1),(.025,air,.35)),
    'rocket': layer((0,cut(dull,0,.16),.8),(.04,air,1)),
    'grenade': layer((0,cut(metal,.04,.09),.65),(.06,cut(air,.1,.13),.4)),
    'mine': layer((0,cut(metal,.06,.12),1),(.09,cut(metal,.04,.045),.55)),
    'wall': layer((0,cut(dull,0,.22),1),(.08,gravel,.25)),
    'barrel': layer((0,metal,1),(.035,dull[:4800],.5)),
    'boom': layer((0,cut(dull,0,.4),.84),(.018,cut(blast,0,1.3),1),(.14,gravel,.18)),
    'land': layer((0,dull[:6000],.95),(.04,metal,.68),(.11,gravel,.32)),
    'chute': air, 'dash': cut(air,.16,.18), 'latch': cut(metal,.03,.14),
    **{f'groan{i}': onset(a) for i,a in enumerate(groans)},
}
bank = io.BytesIO()
table = []
for key, clip in clips.items():
    clip = normalize(taper(clip,.028))*.88
    clip[:24] *= np.linspace(0,1,24)
    start = bank.tell()//2
    bank.write((clip*32767).astype('<i2').tobytes())
    table.append(f'  {key}: [{start}, {len(clip)}],')
    bank.write(b'\0\0'*240)
with wave.open(str(out/'horda.wav'),'wb') as wav:
    wav.setparams((1,2,HZ,0,'NONE','')); wav.writeframes(bank.getvalue())
(out/'horda-clips.ts').write_text('// Generado por tools/sonido/horda.py; posiciones y largos en muestras.\n'
    + f'export const HZ = {HZ};\nexport const CLIPS = {{\n'+'\n'.join(table)+'\n} as const;\n')
