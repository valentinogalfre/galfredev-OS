import{G as C}from"./GLTFLoader-9HWn46pz.js";import{InstancedBufferAttribute as R,InstancedMesh as k,DynamicDrawUsage as T,ShaderMaterial as b,OneMinusSrcAlphaFactor as U,OneFactor as M,CustomBlending as F,PlaneGeometry as W,AdditiveBlending as I,NormalBlending as G,Color as q,Vector2 as D,CanvasTexture as x,SRGBColorSpace as S,LinearFilter as A,RepeatWrapping as E}from"./three-module-Dljb2UHm.js";const _=""+new URL("enjambre-CoicsXYQ.glb",import.meta.url).href,h={uTime:{value:0},uFocus:{value:new D},uReach:{value:26}},j=`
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
}`,z=`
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
}`;function N(l=0,o=16711935){return new b({vertexShader:j,fragmentShader:z,uniforms:{uTime:h.uTime,uFocus:h.uFocus,uReach:h.uReach,uWobble:{value:l},uTeam:{value:new q(o)},uDim:{value:1}}})}async function $(){const l=await new C().loadAsync(_),o={},e={};return l.scene.traverse(u=>{const t=u;if(!t.isMesh)return;const f=t.geometry,d=f.getAttribute("_col");d&&(f.setAttribute("aColor",d),f.deleteAttribute("_col")),o[t.name]=f,e[t.name]=t.position.clone()}),{geo:o,pivot:e}}function B(l,o,e){const u=l.clone();u.setAttribute("aInst",new R(new Float32Array(e*4),4));const t=new k(u,o,e);return t.count=0,t.frustumCulled=!1,t.instanceMatrix.setUsage(T),u.getAttribute("aInst").setUsage(T),t}function O(l=!0){return new b({vertexShader:`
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
      }`,uniforms:{uTime:h.uTime},transparent:l,blending:l?I:G,depthWrite:!l})}function V(l){const o=l==="bolt"?`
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
        // Deploy: un dardo de energía, cabeza redonda al blanco y cola que late hacia atrás.
        float h = 0.2;
        float k = clamp((y - h) / (1.0 - h), 0.0, 1.0);
        float w = y < h ? 0.8 * sqrt(y / h) : 0.8 * pow(1.0 - k, 0.7);
        float fade = pow(1.0 - k, 1.6);
        float shape = smoothstep(w + 0.02, w * 0.55, ax);
        float core = smoothstep(w * 0.45 + 0.02, w * 0.15, ax);
        float beat = 0.75 + 0.25 * sin(y * 34.0 - uTime * 40.0);
        float side = smoothstep(0.08, 0.0, abs(ax - 0.9 * (1.0 - k * 0.5))) * step(h, y) * fade * 0.35;
        col = vColor * (shape * fade * (y < h ? 1.0 : 0.7 * beat) + side) + vec3(1.0, 0.8, 0.5) * core * fade * (y < h ? 0.3 : 0.04);
        // Un filo oscuro alrededor: recorta el dardo contra el piso.
        al = smoothstep(w + 0.16, w + 0.02, ax) * pow(fade, 0.7) * (y < h ? 0.95 : 0.72);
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
        float ang = atan(c2.y, c2.x);
        float ring = smoothstep(0.14, 0.0, abs(d - (0.25 + 0.65 * prog)));
        float rays = pow(abs(sin(ang * 4.0 + floor(vColor.r * 7.0 + vColor.b * 13.0))), 8.0) * smoothstep(0.3 + 0.65 * prog, 0.1, d);
        col = (vColor * (ring + rays * 0.9) + vec3(1.0) * smoothstep(0.4, 0.0, d) * (1.0 - prog) * 0.5) * (1.0 - prog);
      }`:l==="orb"?`
      // El tiro enemigo tiene que leerse entre cien luces y sobre piso claro: un disco oscuro detrás, aro neto,
      // cuatro púas que giran, centro rosado (nunca blanco) y una cola corta que dice para dónde va.
      vec2 q = vec2((vUv.x - 0.5) * 2.0, (vUv.y - 0.27) / 0.27);
      float d = length(q);
      float pulse = 0.8 + 0.2 * sin(uTime * 16.0 + vW);
      float ang = atan(q.y, q.x) + uTime * 6.0 + vW;
      float star = 0.74 + 0.24 * pow(abs(cos(ang * 2.0)), 6.0);
      float body = smoothstep(star + 0.04, star - 0.04, d);
      float rim = smoothstep(0.1, 0.0, abs(d - 0.6));
      float core = smoothstep(0.42, 0.22, d) * pulse;
      float ty = clamp((vUv.y - 0.27) / 0.73, 0.0, 1.0);
      float tw = 0.62 * (1.0 - ty);
      float tail = step(0.27, vUv.y) * smoothstep(tw + 0.05, tw * 0.4, abs(q.x)) * pow(1.0 - ty, 1.5) * (1.0 - body);
      float al = body * 0.97 + tail * 0.12;
      vec3 col = vColor * (body * 0.30 + rim * 1.18 + tail * 0.64) + vec3(1.0, 0.5, 0.58) * core * 0.9;`:`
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
      void main() {${o}
        gl_FragColor = vec4(col, ${l==="zone"?"0.0":"al"});
        #include <colorspace_fragment>
      }`,uniforms:{uTime:h.uTime},transparent:!0,blending:F,blendSrc:M,blendDst:U,premultipliedAlpha:!0,depthWrite:!1})}function Q(){return new W(1,1).rotateX(-Math.PI/2).rotateY(Math.PI)}let g=null;function X(){if(g)return g;const l=document.createElement("canvas");l.width=l.height=64;const o=l.getContext("2d"),e=o.createRadialGradient(32,32,0,32,32,32);return e.addColorStop(0,"rgba(255,255,255,1)"),e.addColorStop(.25,"rgba(255,255,255,.7)"),e.addColorStop(.6,"rgba(255,255,255,.16)"),e.addColorStop(1,"rgba(255,255,255,0)"),o.fillStyle=e,o.fillRect(0,0,64,64),g=new x(l),g}const Y=l=>`#${l.toString(16).padStart(6,"0")}`;function H(l=!1){const o=document.createElement("canvas");o.width=o.height=512;const e=o.getContext("2d");e.fillStyle="#2b2c33",e.fillRect(0,0,512,512);let u=11;const t=()=>(u=u*16807%2147483647)/2147483647;for(let d=0;d<4;d++)for(let v=0;v<4;v++){const i=v*128,r=d*128,m=36+Math.floor(t()*7);e.fillStyle=`rgb(${m},${m+1},${m+8})`,e.fillRect(i+2,r+2,124,124),e.fillStyle="rgba(255,255,255,.05)",e.fillRect(i+2,r+2,124,2),e.fillRect(i+2,r+2,2,124),e.fillStyle="rgba(0,0,0,.35)",e.fillRect(i+2,r+124,124,2),e.fillRect(i+124,r+2,2,124),e.fillStyle="rgba(0,0,0,.5)";for(const[a,n]of[[12,12],[116,12],[12,116],[116,116]])e.beginPath(),e.arc(i+a,r+n,3,0,7),e.fill();const c=t();if(c<.22){e.fillStyle="rgba(0,0,0,.55)";for(let a=0;a<7;a++)e.fillRect(i+28,r+30+a*10,72,5)}else c<.34?(e.strokeStyle="rgba(228,163,43,.27)",e.lineWidth=6,e.setLineDash([12,10]),e.strokeRect(i+22,r+22,84,84),e.setLineDash([])):c<.5&&(e.strokeStyle="rgba(56,232,255,.13)",e.lineWidth=2,e.beginPath(),e.moveTo(i+2,r+64),e.lineTo(i+50,r+64),e.lineTo(i+78,r+36),e.lineTo(i+126,r+36),e.stroke());for(let a=0;a<26;a++)e.fillStyle=`rgba(0,0,0,${.04+t()*.08})`,e.fillRect(i+t()*120,r+t()*120,2+t()*10,1+t()*3)}if(l){e.fillStyle="#05131f",e.fillRect(0,0,512,512);for(let d=0;d<512;d+=256)for(let v=0;v<512;v+=256){e.save(),e.translate(v,d);const i=e.createLinearGradient(0,0,180,256);i.addColorStop(0,"#153441"),i.addColorStop(1,"#0b2130"),e.fillStyle=i,e.strokeStyle="#204553",e.lineWidth=3,e.beginPath(),e.moveTo(4,4),e.lineTo(220,4),e.lineTo(252,36),e.lineTo(252,252),e.lineTo(36,252),e.lineTo(4,220),e.closePath(),e.fill(),e.stroke(),e.fillStyle="#295463",e.fillRect(117,126,22,4),e.fillRect(126,117,4,22);for(let r=0;r<5;r++)e.fillStyle=r===0?"#98504b":"#071a27",e.fillRect(180+r*13,218,8,20);e.restore()}for(let d=0;d<4;d++){e.save(),e.translate(256,256),e.rotate(d*Math.PI/2);for(const v of[-16,0,16])e.save(),e.translate(v,0),e.strokeStyle=v?"#1a495a":"#207484",e.lineWidth=v?4:6,e.shadowColor="#00b9c9",e.shadowBlur=v?0:16,e.beginPath(),e.moveTo(0,-256),e.lineTo(0,-184+v*.5),e.lineTo(56,-128+v*.5),e.lineTo(56,-80+v*.5),e.stroke(),e.fillStyle=v?"#245766":"#39a2a9",e.fillRect(50,-86+v*.5,12,12),e.restore();e.restore()}e.fillStyle="#25505d",e.font="bold 54px monospace",e.save(),e.scale(1,-1),e.fillText("DC",223,-237),e.restore()}const f=new x(o);return f.wrapS=f.wrapT=E,f.colorSpace=S,f.anisotropy=4,f}function J(){const l=document.createElement("canvas");l.width=256,l.height=1024;const o=l.getContext("2d");let e=5;const u=()=>(e=e*16807%2147483647)/2147483647,t=[],f=(r,m,c,a,n)=>t.push([r,m,c,a,n]);for(let r=0;r<4;r++){const m=r*256;if(o.fillStyle=["#1c1d22","#1a2530","#221a2c","#2a1618"][r],o.fillRect(0,m,256,256),r===0)for(let c=0;c<2;c++){const a=c*128;o.fillStyle="#0f1013",o.fillRect(a+6,m+8,116,240);for(let n=0;n<9;n++){const s=m+14+n*26;o.fillStyle=n%3===2?"#2a2c34":"#22242b",o.fillRect(a+10,s,108,22),o.fillStyle="#0a0a0c";for(let p=0;p<6;p++)o.fillRect(a+40+p*12,s+5,8,12);f(a+15,s+5,5,4,u()<.2?"#e4a32b":"#3ecf8e"),f(a+24,s+5,5,4,u()<.12?"#ff4438":"#38e8ff"),u()<.5&&f(a+15,s+13,14,3,"#38e8ff")}}else if(r===1)for(let c=0;c<4;c++){const a=m+10+c*62,n=o.createLinearGradient(0,a,0,a+46);n.addColorStop(0,"#5d7d92"),n.addColorStop(.4,"#2f4758"),n.addColorStop(1,"#152330"),o.fillStyle=n,o.fillRect(0,a,256,46),o.fillStyle="#0d1820";for(const s of[40,168])o.fillRect(s,a-4,18,54);f(100,a+18,40,6,"#38e8ff")}else if(r===2)for(let c=0;c<4;c++)for(let a=0;a<4;a++){const n=a*64+6,s=m+c*64+6;o.fillStyle="#15101c",o.fillRect(n,s,52,52),o.strokeStyle="#3a2b4d",o.lineWidth=2,o.strokeRect(n+1,s+1,50,50);for(let p=0;p<4;p++)o.fillStyle="#07050a",o.fillRect(n+6+p*11,s+30,8,10),f(n+7+p*11,s+22,6,4,u()<.5?"#ff3df0":"#38e8ff");f(n+6,s+8,40,3,"#ff3df0")}else for(let c=0;c<2;c++)for(let a=0;a<2;a++){const n=a*128+6,s=m+c*128+6;o.fillStyle="#1b0e10",o.fillRect(n,s,116,116),o.strokeStyle="#4a2326",o.lineWidth=4,o.strokeRect(n+2,s+2,112,112),o.beginPath(),o.moveTo(n+8,s+8),o.lineTo(n+108,s+108),o.moveTo(n+108,s+8),o.lineTo(n+8,s+108),o.stroke(),f(n+46,s+52,24,12,"#ff4438")}o.fillStyle="rgba(0,0,0,.45)",o.fillRect(0,m+246,256,10)}const d=o.getImageData(0,0,256,1024),v=document.createElement("canvas").getContext("2d");for(const[r,m,c,a,n]of t){v.fillStyle=n,v.fillRect(0,0,1,1);const s=v.getImageData(0,0,1,1).data;for(let p=m;p<m+a;p++)for(let w=r;w<r+c;w++){const y=(p*256+w)*4;d.data[y]=s[0],d.data[y+1]=s[1],d.data[y+2]=s[2],d.data[y+3]=40}}o.putImageData(d,0,0);const i=new x(l);return i.colorSpace=S,i.premultiplyAlpha=!1,i.generateMipmaps=!1,i.minFilter=A,i}function K(l,o,e=!1){return new b({vertexShader:`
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
        ${o?`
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
      }`,uniforms:{uMap:{value:l},uFocus:h.uFocus,uReach:h.uReach}})}function Z(l,o,e){const u=document.createElement("canvas");u.width=512,u.height=128;const t=u.getContext("2d");t.fillStyle="#111111",t.fillRect(0,0,512,128),t.strokeStyle="rgba(241,237,230,.3)",t.lineWidth=3,t.strokeRect(2,2,508,124),t.fillStyle=e,t.fillRect(0,0,14,128),t.fillStyle="#f1ede6",t.font="800 64px Archivo, sans-serif",t.textBaseline="middle",t.fillText(l,36,54),t.fillStyle=e,t.font='500 22px "Geist Mono", monospace',t.fillText(o,38,104);const f=new x(u);return f.colorSpace=S,f}export{h as UNIFORMS,Z as boardTexture,V as flatMaterial,Q as flatQuad,H as floorTexture,O as glowMaterial,X as glowTexture,Y as hex,B as instanced,$ as loadModels,N as modelMaterial,K as stageMaterial,J as wallTexture};
