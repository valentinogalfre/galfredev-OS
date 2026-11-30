import{G as R}from"./GLTFLoader-9HWn46pz.js";import{InstancedBufferAttribute as k,InstancedMesh as M,DynamicDrawUsage as T,ShaderMaterial as b,AdditiveBlending as C,PlaneGeometry as U,NormalBlending as F,Color as W,Vector2 as G,CanvasTexture as x,SRGBColorSpace as S,LinearFilter as I,RepeatWrapping as _}from"./three-module-Dljb2UHm.js";const D=""+new URL("enjambre-CoicsXYQ.glb",import.meta.url).href,h={uTime:{value:0},uFocus:{value:new G},uReach:{value:26}},j=`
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
}`,A=`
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
  vec3 sky = mix(vec3(0.16, 0.17, 0.24), vec3(0.5, 0.56, 0.7), n.y * 0.5 + 0.5);
  vec3 lit = vColor * (sky + sun * vec3(1.15, 1.05, 0.9));
  float d = distance(vGround, uFocus);
  float near = 1.0 - smoothstep(uReach * 0.45, uReach, d);
  lit *= 0.16 + 0.84 * near;
  vec3 col = mix(lit, vColor * 1.7 * (0.5 + 0.5 * near), vGlow);
  col = mix(col, vec3(1.0), vFlash) * uDim;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;function z(t=0,e=16711935){return new b({vertexShader:j,fragmentShader:A,uniforms:{uTime:h.uTime,uFocus:h.uFocus,uReach:h.uReach,uWobble:{value:t},uTeam:{value:new W(e)},uDim:{value:1}}})}async function L(){const t=await new R().loadAsync(D),e={},s={};return t.scene.traverse(i=>{const o=i;if(!o.isMesh)return;const c=o.geometry,m=c.getAttribute("_col");m&&(c.setAttribute("aColor",m),c.deleteAttribute("_col")),e[o.name]=c,s[o.name]=o.position.clone()}),{geo:e,pivot:s}}function N(t,e,s){const i=t.clone();i.setAttribute("aInst",new k(new Float32Array(s*4),4));const o=new M(i,e,s);return o.count=0,o.frustumCulled=!1,o.instanceMatrix.setUsage(T),i.getAttribute("aInst").setUsage(T),o}function P(t=!0){return new b({vertexShader:`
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
      }`,uniforms:{uTime:h.uTime},transparent:t,blending:t?C:F,depthWrite:!t})}function $(t){const e=t==="bolt"?`
      // Cada arma tiene su dibujo: la parte entera de vW dice cuál y la fracción lleva una fase o un avance.
      float kd = floor(vW + 0.001);
      float ph = vW - kd;
      float ax = abs(vUv.x - 0.5) * 2.0;
      float y = vUv.y;
      vec2 c2 = (vUv - 0.5) * 2.0;
      float d = length(c2);
      vec3 col = vec3(0.0);
      if (kd < 0.5) {
        // Deploy: un dardo de energía, cabeza redonda al blanco y cola que late hacia atrás.
        float h = 0.2;
        float k = clamp((y - h) / (1.0 - h), 0.0, 1.0);
        float w = y < h ? 0.8 * sqrt(y / h) : 0.8 * pow(1.0 - k, 0.7);
        float fade = pow(1.0 - k, 1.6);
        float shape = smoothstep(w + 0.02, w * 0.55, ax);
        float core = smoothstep(w * 0.45 + 0.02, w * 0.15, ax);
        float beat = 0.75 + 0.25 * sin(y * 34.0 - uTime * 40.0);
        float side = smoothstep(0.08, 0.0, abs(ax - 0.9 * (1.0 - k * 0.5))) * step(h, y) * fade * 0.35;
        col = vColor * (shape * fade * (y < h ? 1.0 : 0.7 * beat) + side) + vec3(1.0) * core * fade * (y < h ? 0.4 : 0.06);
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
        col = vec3(0.6, 0.7, 1.0) * hull * (1.0 - band) * step(0.18, y) * 0.3 + vColor * (fins + band + step(y, 0.18) * hull) + vec3(1.0, 0.22, 0.02) * flame * 1.1 + vec3(1.0, 0.7, 0.25) * hot * 0.35;
      } else if (kd < 2.5) {
        // Dron: una aguja de láser a rayas, con una perla adelante.
        float k = 1.0 - y;
        float dash = 0.55 + 0.45 * step(0.5, fract(y * 5.0 - uTime * 9.0 + ph));
        float line = smoothstep(0.4, 0.0, ax) * pow(k, 0.8) * dash;
        float core = smoothstep(0.14, 0.0, ax) * k;
        float bead = smoothstep(0.16, 0.02, y) * smoothstep(1.0, 0.2, ax);
        col = vColor * (line * 1.0 + bead * 1.2) + vec3(1.0) * (core * 0.35 + bead * 0.4);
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
      } else if (kd < 4.5) {
        // Fragmento: una esquirla en rombo, de borde neto.
        float m = abs(c2.x) * 1.6 + abs(c2.y);
        col = vColor * (smoothstep(0.78, 0.66, m) * 0.8 + smoothstep(0.1, 0.0, abs(m - 0.7)) * 1.2) + vec3(1.0) * smoothstep(0.34, 0.1, m) * 0.35;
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
        float ang = atan(c2.y, c2.x);
        float ring = smoothstep(0.14, 0.0, abs(d - (0.25 + 0.65 * prog)));
        float rays = pow(abs(sin(ang * 4.0 + floor(vColor.r * 7.0 + vColor.b * 13.0))), 8.0) * smoothstep(0.3 + 0.65 * prog, 0.1, d);
        col = (vColor * (ring + rays * 0.9) + vec3(1.0) * smoothstep(0.4, 0.0, d) * (1.0 - prog) * 0.5) * (1.0 - prog);
      }`:t==="orb"?`
      float d = length(vUv - 0.5) * 2.0;
      float pulse = 0.85 + 0.15 * sin(uTime * 14.0 + vW);
      float halo = pow(1.0 - clamp(d, 0.0, 1.0), 2.0) * pulse;
      float core = smoothstep(0.45, 0.2, d);
      // El tiro enemigo tiene que leerse entre cien luces: aro neto, púas que giran y centro blanco.
      float ang = atan(vUv.y - 0.5, vUv.x - 0.5) + uTime * 5.0 + vW;
      float spikes = smoothstep(0.75 + 0.2 * abs(sin(ang * 2.0)), 0.3, d) * step(0.45, d) * 0.5;
      float rim = smoothstep(0.07, 0.0, abs(d - 0.55)) * 1.1;
      vec3 col = vColor * (halo * 1.3 + rim + spikes) + vec3(1.0) * core * 0.9;`:`
      float d = length(vUv - 0.5) * 2.0;
      float rim = smoothstep(0.06, 0.0, abs(d - 0.95));
      float fill = step(d, vW) * (0.22 + 0.1 * sin(uTime * 22.0));
      float edge = smoothstep(0.05, 0.0, abs(d - vW)) * 0.7;
      float stripes = step(0.5, fract((vUv.x + vUv.y) * 9.0 - uTime * 0.8)) * step(d, 0.95) * 0.07;
      vec3 col = vColor * (rim + fill + edge + stripes) * (0.6 + 0.4 * vW);`;return new b({vertexShader:`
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
      void main() {${e}
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,uniforms:{uTime:h.uTime},transparent:!0,blending:C,depthWrite:!1})}function B(){return new U(1,1).rotateX(-Math.PI/2).rotateY(Math.PI)}let y=null;function Q(){if(y)return y;const t=document.createElement("canvas");t.width=t.height=64;const e=t.getContext("2d"),s=e.createRadialGradient(32,32,0,32,32,32);return s.addColorStop(0,"rgba(255,255,255,1)"),s.addColorStop(.25,"rgba(255,255,255,.7)"),s.addColorStop(.6,"rgba(255,255,255,.16)"),s.addColorStop(1,"rgba(255,255,255,0)"),e.fillStyle=s,e.fillRect(0,0,64,64),y=new x(t),y}const V=t=>`#${t.toString(16).padStart(6,"0")}`;function X(){const t=document.createElement("canvas");t.width=t.height=512;const e=t.getContext("2d");e.fillStyle="#2b2c33",e.fillRect(0,0,512,512);let s=11;const i=()=>(s=s*16807%2147483647)/2147483647;for(let c=0;c<4;c++)for(let m=0;m<4;m++){const v=m*128,f=c*128,d=40+Math.floor(i()*12);e.fillStyle=`rgb(${d},${d+1},${d+8})`,e.fillRect(v+2,f+2,124,124),e.fillStyle="rgba(255,255,255,.05)",e.fillRect(v+2,f+2,124,2),e.fillRect(v+2,f+2,2,124),e.fillStyle="rgba(0,0,0,.35)",e.fillRect(v+2,f+124,124,2),e.fillRect(v+124,f+2,2,124),e.fillStyle="rgba(0,0,0,.5)";for(const[a,n]of[[12,12],[116,12],[12,116],[116,116]])e.beginPath(),e.arc(v+a,f+n,3,0,7),e.fill();const u=i();if(u<.22){e.fillStyle="rgba(0,0,0,.55)";for(let a=0;a<7;a++)e.fillRect(v+28,f+30+a*10,72,5)}else u<.34?(e.strokeStyle="rgba(228,163,43,.5)",e.lineWidth=6,e.setLineDash([12,10]),e.strokeRect(v+22,f+22,84,84),e.setLineDash([])):u<.5&&(e.strokeStyle="rgba(56,232,255,.22)",e.lineWidth=2,e.beginPath(),e.moveTo(v+2,f+64),e.lineTo(v+50,f+64),e.lineTo(v+78,f+36),e.lineTo(v+126,f+36),e.stroke());for(let a=0;a<26;a++)e.fillStyle=`rgba(0,0,0,${.04+i()*.08})`,e.fillRect(v+i()*120,f+i()*120,2+i()*10,1+i()*3)}const o=new x(t);return o.wrapS=o.wrapT=_,o.colorSpace=S,o.anisotropy=4,o}function Y(){const t=document.createElement("canvas");t.width=256,t.height=1024;const e=t.getContext("2d");let s=5;const i=()=>(s=s*16807%2147483647)/2147483647,o=[],c=(d,u,a,n,l)=>o.push([d,u,a,n,l]);for(let d=0;d<4;d++){const u=d*256;if(e.fillStyle=["#1c1d22","#1a2530","#221a2c","#2a1618"][d],e.fillRect(0,u,256,256),d===0)for(let a=0;a<2;a++){const n=a*128;e.fillStyle="#0f1013",e.fillRect(n+6,u+8,116,240);for(let l=0;l<9;l++){const r=u+14+l*26;e.fillStyle=l%3===2?"#2a2c34":"#22242b",e.fillRect(n+10,r,108,22),e.fillStyle="#0a0a0c";for(let p=0;p<6;p++)e.fillRect(n+40+p*12,r+5,8,12);c(n+15,r+5,5,4,i()<.2?"#e4a32b":"#3ecf8e"),c(n+24,r+5,5,4,i()<.12?"#ff4438":"#38e8ff"),i()<.5&&c(n+15,r+13,14,3,"#38e8ff")}}else if(d===1)for(let a=0;a<4;a++){const n=u+10+a*62,l=e.createLinearGradient(0,n,0,n+46);l.addColorStop(0,"#5d7d92"),l.addColorStop(.4,"#2f4758"),l.addColorStop(1,"#152330"),e.fillStyle=l,e.fillRect(0,n,256,46),e.fillStyle="#0d1820";for(const r of[40,168])e.fillRect(r,n-4,18,54);c(100,n+18,40,6,"#38e8ff")}else if(d===2)for(let a=0;a<4;a++)for(let n=0;n<4;n++){const l=n*64+6,r=u+a*64+6;e.fillStyle="#15101c",e.fillRect(l,r,52,52),e.strokeStyle="#3a2b4d",e.lineWidth=2,e.strokeRect(l+1,r+1,50,50);for(let p=0;p<4;p++)e.fillStyle="#07050a",e.fillRect(l+6+p*11,r+30,8,10),c(l+7+p*11,r+22,6,4,i()<.5?"#ff3df0":"#38e8ff");c(l+6,r+8,40,3,"#ff3df0")}else for(let a=0;a<2;a++)for(let n=0;n<2;n++){const l=n*128+6,r=u+a*128+6;e.fillStyle="#1b0e10",e.fillRect(l,r,116,116),e.strokeStyle="#4a2326",e.lineWidth=4,e.strokeRect(l+2,r+2,112,112),e.beginPath(),e.moveTo(l+8,r+8),e.lineTo(l+108,r+108),e.moveTo(l+108,r+8),e.lineTo(l+8,r+108),e.stroke(),c(l+46,r+52,24,12,"#ff4438")}e.fillStyle="rgba(0,0,0,.45)",e.fillRect(0,u+246,256,10)}const m=e.getImageData(0,0,256,1024),v=document.createElement("canvas").getContext("2d");for(const[d,u,a,n,l]of o){v.fillStyle=l,v.fillRect(0,0,1,1);const r=v.getImageData(0,0,1,1).data;for(let p=u;p<u+n;p++)for(let w=d;w<d+a;w++){const g=(p*256+w)*4;m.data[g]=r[0],m.data[g+1]=r[1],m.data[g+2]=r[2],m.data[g+3]=40}}e.putImageData(m,0,0);const f=new x(t);return f.colorSpace=S,f.premultiplyAlpha=!1,f.generateMipmaps=!1,f.minFilter=I,f}function O(t,e){return new b({vertexShader:`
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
      uniform float uTime;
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
        vec3 col = tex.rgb * vTint * light * (1.25 + 0.75 * vUp) + tex.rgb * vec3(0.5, 0.36, 0.16) * pool;
        ${e?`
        // La tapa de la pared: lisa, con un borde más claro.
        vec2 cell = abs(fract(vGround / 2.0) - 0.5);
        float rim = smoothstep(0.42, 0.5, max(cell.x, cell.y));
        col = mix(col, vTint * light * (vec3(0.03, 0.032, 0.04) + rim * 0.035), step(0.9, vUp));
        float isLed = (1.0 - step(0.5, tex.a)) * (1.0 - step(0.9, vUp));
        float blink = 0.55 + 0.45 * sin(uTime * 3.0 + floor(vGround.x * 1.7) * 2.3 + floor(vUv.y * 40.0) * 1.3);
        col = mix(col, tex.rgb * (1.2 + blink) * (0.35 + 0.65 * near), isLed);`:""}
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,uniforms:{uMap:{value:t},uFocus:h.uFocus,uReach:h.uReach,uTime:h.uTime}})}function H(t,e,s){const i=document.createElement("canvas");i.width=512,i.height=128;const o=i.getContext("2d");o.fillStyle="#111111",o.fillRect(0,0,512,128),o.strokeStyle="rgba(241,237,230,.3)",o.lineWidth=3,o.strokeRect(2,2,508,124),o.fillStyle=s,o.fillRect(0,0,14,128),o.fillStyle="#f1ede6",o.font="800 64px Archivo, sans-serif",o.textBaseline="middle",o.fillText(t,36,54),o.fillStyle=s,o.font='500 22px "Geist Mono", monospace',o.fillText(e,38,104);const c=new x(i);return c.colorSpace=S,c}export{h as UNIFORMS,H as boardTexture,$ as flatMaterial,B as flatQuad,X as floorTexture,P as glowMaterial,Q as glowTexture,V as hex,N as instanced,L as loadModels,z as modelMaterial,O as stageMaterial,Y as wallTexture};
