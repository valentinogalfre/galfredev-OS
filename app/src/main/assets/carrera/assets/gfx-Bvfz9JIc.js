import{G as C}from"./GLTFLoader-9HWn46pz.js";import{InstancedBufferAttribute as R,InstancedMesh as k,DynamicDrawUsage as T,ShaderMaterial as b,OneMinusSrcAlphaFactor as M,OneFactor as U,CustomBlending as F,PlaneGeometry as W,AdditiveBlending as I,NormalBlending as G,Color as q,Vector2 as A,CanvasTexture as x,SRGBColorSpace as S,LinearFilter as D,RepeatWrapping as E}from"./three-module-Dljb2UHm.js";const _=""+new URL("enjambre-CoicsXYQ.glb",import.meta.url).href,h={uTime:{value:0},uFocus:{value:new A},uReach:{value:26}},j=`
attribute vec4 aColor;
#ifdef USE_INSTANCING
attribute vec4 aInst;
#endif
uniform float uTime;
uniform float uWobble;
uniform vec3 uTeam;
varying vec3 vColor;
varying float vGlow;
varying float vFlash;
varying vec3 vNormal;
varying vec2 vGround;
void main() {
  vec3 p = position;
  float flash = 0.0;
  mat4 world = modelMatrix;
  #ifdef USE_INSTANCING
  world = modelMatrix * instanceMatrix;
  flash = aInst.x;
  // El bicho camina: se hamaca y sube y baja, cada uno a su tiempo.
  float t = uTime * uWobble + aInst.y * 6.283;
  p.y += abs(sin(t)) * 0.07 * uWobble * step(0.01, p.y) / 10.0;
  p.x += sin(t + p.z * 4.0) * 0.012 * uWobble;
  #endif
  vec4 wp = world * vec4(p, 1.0);
  vNormal = normalize(mat3(world) * normal);
  vec3 c = aColor.rgb;
  if (c.r > 0.9 && c.g < 0.05 && c.b > 0.9) c = uTeam;
  vColor = c;
  vGlow = 1.0 - aColor.a;
  vFlash = flash;
  vGround = wp.xz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,P=`
uniform vec2 uFocus;
uniform float uReach;
uniform float uDim;
varying vec3 vColor;
varying float vGlow;
varying float vFlash;
varying vec3 vNormal;
varying vec2 vGround;
void main() {
  vec3 n = normalize(vNormal);
  float sun = max(dot(n, normalize(vec3(-0.35, 0.8, 0.5))), 0.0);
  vec3 sky = mix(vec3(0.24, 0.24, 0.32), vec3(0.57, 0.62, 0.78), n.y * 0.5 + 0.5);
  vec3 lit = vColor * (sky + sun * vec3(1.15, 1.05, 0.9));
  float d = distance(vGround, uFocus);
  float near = 1.0 - smoothstep(uReach * 0.45, uReach, d);
  lit *= 0.25 + 0.75 * near;
  vec3 col = mix(lit, vColor * 1.7 * (0.5 + 0.5 * near), vGlow);
  col = mix(col, vec3(1.0), vFlash) * uDim;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;function N(i=0,t=16711935){return new b({vertexShader:j,fragmentShader:P,uniforms:{uTime:h.uTime,uFocus:h.uFocus,uReach:h.uReach,uWobble:{value:i},uTeam:{value:new q(t)},uDim:{value:1}}})}async function $(){const i=await new C().loadAsync(_),t={},e={};return i.scene.traverse(m=>{const o=m;if(!o.isMesh)return;const f=o.geometry,d=f.getAttribute("_col");d&&(f.setAttribute("aColor",d),f.deleteAttribute("_col")),t[o.name]=f,e[o.name]=o.position.clone()}),{geo:t,pivot:e}}function B(i,t,e){const m=i.clone();m.setAttribute("aInst",new R(new Float32Array(e*4),4));const o=new k(m,t,e);return o.count=0,o.frustumCulled=!1,o.instanceMatrix.setUsage(T),m.getAttribute("aInst").setUsage(T),o}function O(i=!0){return new b({vertexShader:`
      attribute vec4 aInst;
      uniform float uTime;
      varying vec3 vColor;
      varying float vEdge;
      void main() {
        vColor = aInst.rgb;
        vec3 p = position;
        float a = uTime * aInst.w;
        p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
        vEdge = normal.y * 0.5 + 0.5;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0);
      }`,fragmentShader:`
      varying vec3 vColor;
      varying float vEdge;
      void main() {
        gl_FragColor = vec4(vColor * (0.7 + 0.6 * vEdge), 1.0);
        #include <colorspace_fragment>
      }`,uniforms:{uTime:h.uTime},transparent:i,blending:i?I:G,depthWrite:!i})}function V(i){const t=i==="bolt"?`
      // Cada arma tiene su dibujo: la parte entera de vW dice cuál y la fracción lleva una fase o un avance.
      float kd = floor(vW + 0.001);
      float ph = vW - kd;
      float ax = abs(vUv.x - 0.5) * 2.0;
      float y = vUv.y;
      vec2 c2 = (vUv - 0.5) * 2.0;
      float d = length(c2);
      vec3 col = vec3(0.0);
      // El alfa es lo que el tiro tapa del piso: con cuerpo opaco el color no se lava sobre baldosas claras.
      float al = 0.0;
      if (kd < 0.5) {
        // Flecha de plasma bifurcada. El centro de la punta coincide con el impacto.
        float head = max(ax * 1.12, abs(y - 0.14 - ax * 0.12) * 7.0);
        float ridge = 1.0 - smoothstep(0.65, 1.0, head);
        float wake = clamp((1.0 - y) * 1.18, 0.0, 1.0);
        float rails = 1.0 - smoothstep(0.035, 0.16, abs(ax - 0.52 * wake));
        float spine = 1.0 - smoothstep(0.03, 0.32, ax);
        float trail = step(0.14, y) * wake * (rails * wake + spine);
        col = vColor * (ridge + trail) + vec3(0.94, 1.0, 0.84) * (ridge * ridge + spine * wake * 0.45);
        al = max(1.0 - smoothstep(0.94, 1.25, head), min(0.86, trail));
      } else if (kd < 1.5) {
        // Misil: ojiva, cuerpo claro con una franja, aletas y una llama que tiembla.
        float wb = min(0.42, 0.42 * y / 0.18);
        float hull = step(y, 0.5) * smoothstep(wb + 0.05, wb - 0.05, ax);
        float wf = 0.42 + (y - 0.38) / 0.16 * 0.5;
        float fins = step(0.38, y) * step(y, 0.54) * smoothstep(wf + 0.05, wf - 0.05, ax);
        float band = hull * step(0.25, y) * step(y, 0.33);
        float fy = clamp((y - 0.5) / 0.5, 0.0, 1.0);
        float fw = 0.42 * (1.0 - fy) * (0.75 + 0.25 * sin(uTime * 60.0 + y * 30.0 + ph * 50.0));
        float flame = step(0.5, y) * smoothstep(fw + 0.06, fw * 0.3, ax) * (1.0 - fy);
        float hot = step(0.5, y) * smoothstep(fw * 0.45 + 0.02, 0.0, ax) * (1.0 - fy);
        al = max(hull, fins) * 0.92;
        col = vec3(0.7, 0.76, 0.9) * hull * (1.0 - band) * step(0.18, y) * (0.75 - 0.45 * ax) + vColor * (fins + band + step(y, 0.18) * hull) + vec3(1.0, 0.22, 0.02) * flame * 1.1 + vec3(1.0, 0.7, 0.25) * hot * 0.35;
      } else if (kd < 2.5) {
        // Dron: una aguja de láser a rayas, con una perla adelante.
        float k = 1.0 - y;
        float dash = 0.55 + 0.45 * step(0.5, fract(y * 5.0 - uTime * 9.0 + ph));
        float line = smoothstep(0.4, 0.0, ax) * pow(k, 0.8) * dash;
        float core = smoothstep(0.14, 0.0, ax) * k;
        float bead = smoothstep(0.16, 0.02, y) * smoothstep(1.0, 0.2, ax);
        col = vColor * (line * 1.0 + bead * 1.2) + vec3(1.0) * (core * 0.35 + bead * 0.4);
        al = min(1.0, line * 0.55 + bead * 0.8);
      } else if (kd < 3.5) {
        // Fork: el símbolo de la bifurcación, tres nodos unidos al centro, que gira en el aire.
        float lines = 0.0;
        float nodes = 0.0;
        float hearts = 0.0;
        for (int i = 0; i < 3; i++) {
          float a = float(i) * 2.0944;
          vec2 dir = vec2(sin(a), cos(a)) * 0.62;
          float t = clamp(dot(c2, dir) / 0.3844, 0.0, 1.0);
          lines += smoothstep(0.13, 0.02, length(c2 - dir * t));
          float nd = length(c2 - dir);
          nodes += smoothstep(0.27, 0.17, nd);
          hearts += smoothstep(0.14, 0.05, nd);
        }
        col = vColor * (min(lines, 1.0) * 0.8 + nodes * 1.0 + pow(max(0.0, 1.0 - d), 2.0) * 0.2) + vec3(1.0) * (hearts + smoothstep(0.2, 0.08, d)) * 0.3;
        al = min(1.0, lines + nodes) * 0.8;
      } else if (kd < 4.5) {
        // Fragmento: una esquirla en rombo, de borde neto.
        float m = abs(c2.x) * 1.6 + abs(c2.y);
        col = vColor * (smoothstep(0.78, 0.66, m) * 0.8 + smoothstep(0.1, 0.0, abs(m - 0.7)) * 1.2) + vec3(1.0) * smoothstep(0.34, 0.1, m) * 0.35;
        al = smoothstep(0.78, 0.66, m) * 0.8;
      } else if (kd < 5.5) {
        // Definitiva: un cometa con aro, cola ancha que ondea y dos hilos a los costados.
        float e = length(vec2(ax / 0.85, (y - 0.15) / 0.15));
        float k = clamp((y - 0.15) / 0.85, 0.0, 1.0);
        float w = 0.8 * (1.0 - k);
        float wav = sin(y * 26.0 - uTime * 30.0) * 0.14 * k;
        float px = abs((vUv.x - 0.5) * 2.0 + wav);
        float tail = step(0.15, y) * smoothstep(w + 0.03, w * 0.4, px) * pow(1.0 - k, 1.3);
        float hilos = step(0.15, y) * smoothstep(0.08, 0.0, abs(ax - 0.6 * (1.0 - k))) * (1.0 - k);
        col = vColor * (smoothstep(1.0, 0.7, e) + smoothstep(0.14, 0.0, abs(e - 0.86)) * 0.7 + tail * 0.8 + hilos * 0.5) + vec3(1.0) * (smoothstep(0.6, 0.2, e) * 0.5 + tail * smoothstep(w * 0.4 + 0.02, 0.0, px) * 0.15);
        al = min(1.0, smoothstep(1.0, 0.7, e) * 0.85 + tail * 0.45);
      } else if (kd < 6.5) {
        // La luz que cada tiro deja en el piso.
        col = vColor * pow(max(0.0, 1.0 - d), 2.2);
      } else if (kd < 7.5) {
        // Fogonazo: una estrella de cuatro puntas y un cono que se abre hacia adelante.
        float star = 0.12 / (abs(c2.x * c2.y) * 10.0 + 0.12) * pow(max(0.0, 1.0 - d), 1.5);
        float f = max(0.0, -c2.y);
        float cw = 0.1 + 0.45 * f;
        float cone = step(c2.y, 0.0) * smoothstep(cw, cw * 0.3, abs(c2.x)) * (1.0 - f);
        col = vColor * (star + cone * 0.9 + pow(max(0.0, 1.0 - d), 3.0) * 0.6) + vec3(1.0) * (smoothstep(0.3, 0.05, d) * 0.5 + cone * smoothstep(0.14, 0.0, abs(c2.x)) * 0.3);
      } else {
        // Impacto: un aro que se abre con rayos, y un destello que se apaga. La fracción de vW es el avance.
        float prog = ph / 0.9;
        float ring = 1.0 - smoothstep(0.03, 0.15, abs(d - (0.19 + 0.68 * prog)));
        vec2 ray = abs(c2);
        float crossRay = min(ray.x, ray.y);
        float diagonal = abs(ray.x - ray.y);
        float rays = (1.0 - smoothstep(0.01, 0.10, min(crossRay, diagonal))) * (1.0 - d);
        col = (vColor * (ring + max(0.0, rays)) + vec3(1.0) * max(0.0, 1.0 - d * 2.2)) * (1.0 - prog);
      }`:i==="orb"?`
      // Rombo hostil con centro claro, contorno oscuro y dos lóbulos hacia atrás.
      vec2 q = vec2(abs(vUv.x - 0.5) * 2.0, (vUv.y - 0.27) / 0.27);
      float d = max(q.x, abs(q.y)) * 0.42 + (q.x + abs(q.y)) * 0.58;
      float shell = 1.0 - smoothstep(0.89, 0.99, d);
      float rim = 1.0 - smoothstep(0.10, 0.19, abs(d - 0.62));
      float eye = 1.0 - smoothstep(0.12, 0.32, d);
      float life = 1.0 - vUv.y;
      float tail = (1.0 - smoothstep(0.03, 0.22, abs(q.x - life))) * life * step(0.28, vUv.y) * (1.0 - shell);
      float al = shell + tail * 0.55;
      vec3 col = vec3(0.026, 0.001, 0.009) * shell + vColor * (rim + tail) + vec3(1.0, 0.67, 0.32) * eye;`:`
      // Anillo fijo para el radio de daño, cuenta regresiva hacia el centro.
      vec2 q = abs(vUv - 0.5) * 2.0;
      float d = length(q);
      float rim = 1.0 - smoothstep(0.012, 0.045, abs(d - 0.95));
      float countdown = 1.0 - smoothstep(0.008, 0.04, abs(d - (1.0 - vW) * 0.89));
      float ticks = step(0.72, d) * (1.0 - smoothstep(0.02, 0.05, min(q.x, q.y)));
      float hatch = step(0.76, fract((vUv.x + vUv.y) * 10.0));
      float inside = 1.0 - smoothstep(0.98, 1.0, d);
      float al = inside * min(1.0, 0.32 + 0.26 * vW + rim + ticks);
      vec3 col = inside * (vColor * (rim + countdown * 0.54 + 0.04 + hatch * 0.09 + vW * vW * 0.2)
        + vec3(1.0, 0.65, 0.24) * ticks);`;return new b({vertexShader:`
      attribute vec4 aInst;
      varying vec3 vColor;
      varying float vW;
      varying vec2 vUv;
      void main() {
        vColor = aInst.rgb;
        vW = aInst.w;
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
      }`,fragmentShader:`
      uniform float uTime;
      varying vec3 vColor;
      varying float vW;
      varying vec2 vUv;
      void main() {${t}
        gl_FragColor = vec4(col, al);
        #include <colorspace_fragment>
      }`,uniforms:{uTime:h.uTime},transparent:!0,blending:F,blendSrc:U,blendDst:M,premultipliedAlpha:!0,depthWrite:!1})}function Q(){return new W(1,1).rotateX(-Math.PI/2).rotateY(Math.PI)}let g=null;function X(){if(g)return g;const i=document.createElement("canvas");i.width=i.height=64;const t=i.getContext("2d"),e=t.createRadialGradient(32,32,0,32,32,32);return e.addColorStop(0,"rgba(255,255,255,1)"),e.addColorStop(.25,"rgba(255,255,255,.7)"),e.addColorStop(.6,"rgba(255,255,255,.16)"),e.addColorStop(1,"rgba(255,255,255,0)"),t.fillStyle=e,t.fillRect(0,0,64,64),g=new x(i),g}const Y=i=>`#${i.toString(16).padStart(6,"0")}`;function H(i=!1){const t=document.createElement("canvas");t.width=t.height=512;const e=t.getContext("2d");e.fillStyle="#2b2c33",e.fillRect(0,0,512,512);let m=11;const o=()=>(m=m*16807%2147483647)/2147483647;for(let d=0;d<4;d++)for(let v=0;v<4;v++){const s=v*128,l=d*128,u=36+Math.floor(o()*7);e.fillStyle=`rgb(${u},${u+1},${u+8})`,e.fillRect(s+2,l+2,124,124),e.fillStyle="rgba(255,255,255,.05)",e.fillRect(s+2,l+2,124,2),e.fillRect(s+2,l+2,2,124),e.fillStyle="rgba(0,0,0,.35)",e.fillRect(s+2,l+124,124,2),e.fillRect(s+124,l+2,2,124),e.fillStyle="rgba(0,0,0,.5)";for(const[a,r]of[[12,12],[116,12],[12,116],[116,116]])e.beginPath(),e.arc(s+a,l+r,3,0,7),e.fill();const c=o();if(c<.22){e.fillStyle="rgba(0,0,0,.55)";for(let a=0;a<7;a++)e.fillRect(s+28,l+30+a*10,72,5)}else c<.34?(e.strokeStyle="rgba(228,163,43,.27)",e.lineWidth=6,e.setLineDash([12,10]),e.strokeRect(s+22,l+22,84,84),e.setLineDash([])):c<.5&&(e.strokeStyle="rgba(56,232,255,.13)",e.lineWidth=2,e.beginPath(),e.moveTo(s+2,l+64),e.lineTo(s+50,l+64),e.lineTo(s+78,l+36),e.lineTo(s+126,l+36),e.stroke());for(let a=0;a<26;a++)e.fillStyle=`rgba(0,0,0,${.04+o()*.08})`,e.fillRect(s+o()*120,l+o()*120,2+o()*10,1+o()*3)}if(i){e.fillStyle="#05131f",e.fillRect(0,0,512,512);for(let d=0;d<512;d+=256)for(let v=0;v<512;v+=256){e.save(),e.translate(v,d);const s=e.createLinearGradient(0,0,180,256);s.addColorStop(0,"#153441"),s.addColorStop(1,"#0b2130"),e.fillStyle=s,e.strokeStyle="#204553",e.lineWidth=3,e.beginPath(),e.moveTo(4,4),e.lineTo(220,4),e.lineTo(252,36),e.lineTo(252,252),e.lineTo(36,252),e.lineTo(4,220),e.closePath(),e.fill(),e.stroke(),e.fillStyle="#295463",e.fillRect(117,126,22,4),e.fillRect(126,117,4,22);for(let l=0;l<5;l++)e.fillStyle=l===0?"#98504b":"#071a27",e.fillRect(180+l*13,218,8,20);e.restore()}for(let d=0;d<4;d++){e.save(),e.translate(256,256),e.rotate(d*Math.PI/2);for(const v of[-16,0,16])e.save(),e.translate(v,0),e.strokeStyle=v?"#1a495a":"#207484",e.lineWidth=v?4:6,e.shadowColor="#00b9c9",e.shadowBlur=v?0:16,e.beginPath(),e.moveTo(0,-256),e.lineTo(0,-184+v*.5),e.lineTo(56,-128+v*.5),e.lineTo(56,-80+v*.5),e.stroke(),e.fillStyle=v?"#245766":"#39a2a9",e.fillRect(50,-86+v*.5,12,12),e.restore();e.restore()}e.fillStyle="#25505d",e.font="bold 54px monospace",e.save(),e.scale(1,-1),e.fillText("DC",223,-237),e.restore()}const f=new x(t);return f.wrapS=f.wrapT=E,f.colorSpace=S,f.anisotropy=4,f}function J(){const i=document.createElement("canvas");i.width=256,i.height=1024;const t=i.getContext("2d");let e=5;const m=()=>(e=e*16807%2147483647)/2147483647,o=[],f=(l,u,c,a,r)=>o.push([l,u,c,a,r]);for(let l=0;l<4;l++){const u=l*256;if(t.fillStyle=["#1c1d22","#1a2530","#221a2c","#2a1618"][l],t.fillRect(0,u,256,256),l===0)for(let c=0;c<2;c++){const a=c*128;t.fillStyle="#0f1013",t.fillRect(a+6,u+8,116,240);for(let r=0;r<9;r++){const n=u+14+r*26;t.fillStyle=r%3===2?"#2a2c34":"#22242b",t.fillRect(a+10,n,108,22),t.fillStyle="#0a0a0c";for(let p=0;p<6;p++)t.fillRect(a+40+p*12,n+5,8,12);f(a+15,n+5,5,4,m()<.2?"#e4a32b":"#3ecf8e"),f(a+24,n+5,5,4,m()<.12?"#ff4438":"#38e8ff"),m()<.5&&f(a+15,n+13,14,3,"#38e8ff")}}else if(l===1)for(let c=0;c<4;c++){const a=u+10+c*62,r=t.createLinearGradient(0,a,0,a+46);r.addColorStop(0,"#5d7d92"),r.addColorStop(.4,"#2f4758"),r.addColorStop(1,"#152330"),t.fillStyle=r,t.fillRect(0,a,256,46),t.fillStyle="#0d1820";for(const n of[40,168])t.fillRect(n,a-4,18,54);f(100,a+18,40,6,"#38e8ff")}else if(l===2)for(let c=0;c<4;c++)for(let a=0;a<4;a++){const r=a*64+6,n=u+c*64+6;t.fillStyle="#15101c",t.fillRect(r,n,52,52),t.strokeStyle="#3a2b4d",t.lineWidth=2,t.strokeRect(r+1,n+1,50,50);for(let p=0;p<4;p++)t.fillStyle="#07050a",t.fillRect(r+6+p*11,n+30,8,10),f(r+7+p*11,n+22,6,4,m()<.5?"#ff3df0":"#38e8ff");f(r+6,n+8,40,3,"#ff3df0")}else for(let c=0;c<2;c++)for(let a=0;a<2;a++){const r=a*128+6,n=u+c*128+6;t.fillStyle="#1b0e10",t.fillRect(r,n,116,116),t.strokeStyle="#4a2326",t.lineWidth=4,t.strokeRect(r+2,n+2,112,112),t.beginPath(),t.moveTo(r+8,n+8),t.lineTo(r+108,n+108),t.moveTo(r+108,n+8),t.lineTo(r+8,n+108),t.stroke(),f(r+46,n+52,24,12,"#ff4438")}t.fillStyle="rgba(0,0,0,.45)",t.fillRect(0,u+246,256,10)}const d=t.getImageData(0,0,256,1024),v=document.createElement("canvas").getContext("2d");for(const[l,u,c,a,r]of o){v.fillStyle=r,v.fillRect(0,0,1,1);const n=v.getImageData(0,0,1,1).data;for(let p=u;p<u+a;p++)for(let w=l;w<l+c;w++){const y=(p*256+w)*4;d.data[y]=n[0],d.data[y+1]=n[1],d.data[y+2]=n[2],d.data[y+3]=40}}t.putImageData(d,0,0);const s=new x(i);return s.colorSpace=S,s.premultiplyAlpha=!1,s.generateMipmaps=!1,s.minFilter=D,s}function K(i,t,e=!1){return new b({vertexShader:`
      attribute vec3 aTint;
      varying vec2 vUv;
      varying vec3 vTint;
      varying vec2 vGround;
      varying float vUp;
      void main() {
        vUv = uv;
        vTint = aTint;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vGround = wp.xz;
        vUp = normal.y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,fragmentShader:`
      uniform sampler2D uMap;
      uniform vec2 uFocus;
      uniform float uReach;
      varying vec2 vUv;
      varying vec3 vTint;
      varying vec2 vGround;
      varying float vUp;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float d = distance(vGround, uFocus);
        float near = 1.0 - smoothstep(uReach * 0.45, uReach, d);
        float light = 0.16 + 0.84 * near;
        // Un charco de luz más cálida justo debajo del grupo.
        float pool = 1.0 - smoothstep(0.0, uReach * 0.5, d);
        vec3 col = tex.rgb * vTint * light * (1.18 + 0.53 * vUp) + tex.rgb * vec3(0.5, 0.36, 0.16) * pool;
        ${t?`
        // La tapa de la pared: lisa, con un borde más claro.
        vec2 cell = abs(fract(vGround / 2.0) - 0.5);
        float rim = smoothstep(0.42, 0.5, max(cell.x, cell.y));
        col = mix(col, vTint * light * (vec3(0.03, 0.032, 0.04) + rim * 0.035), step(0.9, vUp));
        ${e?`
        // En las tapas, la UV solo alcanza +/-1 sobre los bordes que dan al pasillo.
        float edge = max(abs(vUv.x), abs(vUv.y));
        float rail = smoothstep(0.82, 0.91, edge);
        vec3 cap = vec3(0.008,0.019,0.038) * (0.5 + light) + rim * vec3(0.008,0.025,0.036);
        cap += (smoothstep(0.53,1.0,edge) * vec3(0.0,0.18,0.25) + rail * vec3(0.075,0.59,0.69)) * (0.23 + 0.77 * near);
        col = mix(col, cap, step(0.9, vUp));`:""}
        float isLed = (1.0 - step(0.5, tex.a)) * (1.0 - step(0.9, vUp));
        col = mix(col, tex.rgb * (0.55 + 0.48 * near), isLed);`:""}
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,uniforms:{uMap:{value:i},uFocus:h.uFocus,uReach:h.uReach}})}function Z(i,t,e){const m=document.createElement("canvas");m.width=512,m.height=128;const o=m.getContext("2d");o.fillStyle="#111111",o.fillRect(0,0,512,128),o.strokeStyle="rgba(241,237,230,.3)",o.lineWidth=3,o.strokeRect(2,2,508,124),o.fillStyle=e,o.fillRect(0,0,14,128),o.fillStyle="#f1ede6",o.font="800 64px Archivo, sans-serif",o.textBaseline="middle",o.fillText(i,36,54),o.fillStyle=e,o.font='500 22px "Geist Mono", monospace',o.fillText(t,38,104);const f=new x(m);return f.colorSpace=S,f}export{h as UNIFORMS,Z as boardTexture,V as flatMaterial,Q as flatQuad,H as floorTexture,O as glowMaterial,X as glowTexture,Y as hex,B as instanced,$ as loadModels,N as modelMaterial,K as stageMaterial,J as wallTexture};
