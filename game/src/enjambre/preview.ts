/** El personaje elegido, en 3D y girando, para la sala del celular. Three.js se carga aparte: la sala aparece antes. */
import type { HeroId } from './protocol';

export interface Preview {
  /** El lienzo: la sala lo vuelve a colgar cada vez que se redibuja. */
  canvas: HTMLCanvasElement;
  show(hero: HeroId, color: number): void;
}

export function makePreview(): Preview {
  const canvas = document.createElement('canvas');
  canvas.className = 'vitrina-lienzo';
  let hero: HeroId = 'dev';
  let color = 0x4c8dff;
  let apply: (() => void) | null = null;

  Promise.all([import('three'), import('./gfx')]).then(([THREE, gfx]) => {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 1.9, 6.2);
    camera.lookAt(0, 1.0, 0);
    gfx.UNIFORMS.uReach.value = 1e4;
    const turn = new THREE.Group();
    scene.add(turn);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.08, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }),
    );
    ring.position.y = 0.02;
    scene.add(ring);
    let legL: import('three').Object3D | null = null;
    let legR: import('three').Object3D | null = null;
    let armL: import('three').Object3D | null = null;
    let armR: import('three').Object3D | null = null;
    let pop = 0;

    gfx.loadModels().then((kit) => {
      apply = () => {
        while (turn.children.length) turn.remove(turn.children[0]);
        const mat = gfx.modelMaterial(0, color);
        const part = (name: string) => {
          const key = `hero_${hero}_${name}`;
          const m = new THREE.Mesh(kit.geo[key], mat);
          m.position.copy(kit.pivot[key]);
          turn.add(m);
          return m;
        };
        part('body');
        armL = part('armL'); armR = part('armR'); legL = part('legL'); legR = part('legR');
        (ring.material as import('three').MeshBasicMaterial).color.setHex(color);
        pop = 1;
      };
      apply();
      let last = performance.now();
      let t = 0;
      const frame = (now: number) => {
        requestAnimationFrame(frame);
        // Sin lienzo a la vista (en plena partida) no se dibuja nada.
        if (!canvas.isConnected || !canvas.clientWidth) { last = now; return; }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        t += dt;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (canvas.width !== Math.round(w * renderer.getPixelRatio())) {
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        }
        pop = Math.max(0, pop - dt * 3);
        // Una vuelta entera cada cinco segundos, siempre.
        turn.rotation.y = t * ((Math.PI * 2) / 5);
        const k = 1.45 * (1 + pop * pop * 0.18);
        turn.scale.set(k, 1.45 * (1 - pop * pop * 0.1), k);
        turn.position.y = Math.abs(Math.sin(t * 6.5)) * 0.07;
        const swing = Math.sin(t * 6.5) * 0.7;
        if (legL && legR && armL && armR) {
          legL.rotation.x = swing; legR.rotation.x = -swing;
          armL.rotation.x = -swing * 0.8; armR.rotation.x = swing * 0.8;
        }
        gfx.UNIFORMS.uTime.value = t;
        renderer.render(scene, camera);
      };
      requestAnimationFrame(frame);
    }).catch(() => undefined);
  }).catch(() => undefined);

  return {
    canvas,
    show(h, c) {
      if (h === hero && c === color) return;
      hero = h; color = c;
      if (apply) apply();
    },
  };
}
