import{G as T}from"./GLTFLoader-9HWn46pz.js";import{InstancedBufferAttribute as R,InstancedMesh as k,DynamicDrawUsage as C,ShaderMaterial as x,OneMinusSrcAlphaFactor as M,OneFactor as U,CustomBlending as F,PlaneGeometry as I,AdditiveBlending as W,NormalBlending as G,CanvasTexture as y,RingGeometry as q,Color as A,Vector2 as E,SRGBColorSpace as S,LinearMipmapNearestFilter as P,RepeatWrapping as D}from"./three-module-Dljb2UHm.js";const _=""+new URL("enjambre-CoicsXYQ.glb",import.meta.url).href,h={uTime:{value:0},uFocus:{value:new E},uReach:{value:26}},j=`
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
}`,L=`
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
}`;function $(a=0,t=16711935){return new x({vertexShader:j,fragmentShader:L,uniforms:{uTime:h.uTime,uFocus:h.uFocus,uReach:h.uReach,uWobble:{value:a},uTeam:{value:new A(t)},uDim:{value:1}}})}async function B(){const a=await new T().loadAsync(_),t={},e={};return a.scene.traverse(s=>{const o=s;if(!o.isMesh)return;const v=o.geometry,m=v.getAttribute("_col");m&&(v.setAttribute("aColor",m),v.deleteAttribute("_col")),t[o.name]=v,e[o.name]=o.position.clone()}),{geo:t,pivot:e}}function O(a,t,e){const s=a.clone();s.setAttribute("aInst",new R(new Float32Array(e*4),4));const o=new k(s,t,e);return o.count=0,o.frustumCulled=!1,o.instanceMatrix.setUsage(C),s.getAttribute("aInst").setUsage(C),o}function V(a=!0){return new x({vertexShader:`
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
      }`,uniforms:{uTime:h.uTime},transparent:a,blending:a?W:G,depthWrite:!a})}function X(a){const t=a==="bolt"?`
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
      }`:a==="orb"?`
      // Rombo hostil con centro claro, contorno oscuro y dos lóbulos hacia atrás.
      vec2 q = vec2(abs(vUv.x - 0.5) * 2.0, (vUv.y - 0.27) / 0.27);
      float d = max(q.x, abs(q.y)) * 0.42 + (q.x + abs(q.y)) * 0.58;
      float aa = clamp(fwidth(d) * 0.6, 0.05, 0.18);
      float shell = 1.0 - smoothstep(0.94 - aa, 0.94 + aa, d);
      float rim = 1.0 - smoothstep(0.15 - aa, 0.15 + aa, abs(d - 0.62));
      float eye = 1.0 - smoothstep(0.12, 0.32, d);
      float life = 1.0 - vUv.y;
      float tail = (1.0 - smoothstep(0.03, 0.22, abs(q.x - life))) * life * step(0.28, vUv.y) * (1.0 - shell);
      float al = shell + tail * 0.55;
      vec3 col = vec3(0.026, 0.001, 0.009) * shell + vColor * (rim + tail) + vec3(1.0, 0.67, 0.32) * eye;`:`
      // Anillo fijo para el radio de daño, cuenta regresiva hacia el centro.
      vec2 q = abs(vUv - 0.5) * 2.0;
      float d = length(q);
      float aa = clamp(fwidth(d) * 0.6, 0.016, 0.042);
      float rim = 1.0 - smoothstep(0.029 - aa, 0.029 + aa, abs(d - 0.95));
      float countdown = 1.0 - smoothstep(0.008, 0.04, abs(d - (1.0 - vW) * 0.89));
      float ticks = step(0.72, d) * (1.0 - smoothstep(0.02, 0.05, min(q.x, q.y)));
      float stripe = (vUv.x + vUv.y) * 10.0;
      float fade = min(0.25, fwidth(stripe) * 0.5);
      float hatch = 1.0 - smoothstep(0.12 - fade, 0.12 + fade, abs(fract(stripe) - 0.5));
      float inside = 1.0 - smoothstep(0.98, 1.0, d);
      float al = inside * min(1.0, 0.32 + 0.26 * vW + rim + ticks);
      vec3 col = inside * (vColor * (rim + countdown * 0.54 + 0.04 + hatch * 0.09 + vW * vW * 0.2)
        + vec3(1.0, 0.65, 0.24) * ticks);`;return new x({vertexShader:`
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
      }`,uniforms:{uTime:h.uTime},transparent:!0,blending:F,blendSrc:U,blendDst:M,premultipliedAlpha:!0,depthWrite:!1})}function Q(a,t){const e=t*1.08,s=document.createElement("canvas");s.width=s.height=128;const o=s.getContext("2d");return o.fillStyle="black",o.fillRect(0,0,128,128),o.beginPath(),o.arc(64,64,32*(a+t)/e,0,Math.PI*2),o.strokeStyle="white",o.lineWidth=64*(t-a)/e,o.stroke(),{geometry:new q(Math.max(0,a-t*.08),e,40).rotateX(-Math.PI/2),alphaMap:new y(s)}}function Y(){return new I(1,1).rotateX(-Math.PI/2).rotateY(Math.PI)}let b=null;function H(){if(b)return b;const a=document.createElement("canvas");a.width=a.height=64;const t=a.getContext("2d"),e=t.createRadialGradient(32,32,0,32,32,32);return e.addColorStop(0,"rgba(255,255,255,1)"),e.addColorStop(.25,"rgba(255,255,255,.7)"),e.addColorStop(.6,"rgba(255,255,255,.16)"),e.addColorStop(1,"rgba(255,255,255,0)"),t.fillStyle=e,t.fillRect(0,0,64,64),b=new y(a),b}const J=a=>`#${a.toString(16).padStart(6,"0")}`;function K(a=!1){const t=document.createElement("canvas");t.width=t.height=512;const e=t.getContext("2d");e.fillStyle="#2b2c33",e.fillRect(0,0,512,512);let s=11;const o=()=>(s=s*16807%2147483647)/2147483647;for(let m=0;m<4;m++)for(let d=0;d<4;d++){const f=d*128,i=m*128,u=36+Math.floor(o()*7);e.fillStyle=`rgb(${u},${u+1},${u+8})`,e.fillRect(f+2,i+2,124,124),e.fillStyle="rgba(255,255,255,.05)",e.fillRect(f+2,i+2,124,2),e.fillRect(f+2,i+2,2,124),e.fillStyle="rgba(0,0,0,.35)",e.fillRect(f+2,i+124,124,2),e.fillRect(f+124,i+2,2,124),e.fillStyle="rgba(0,0,0,.5)";for(const[l,n]of[[12,12],[116,12],[12,116],[116,116]])e.beginPath(),e.arc(f+l,i+n,3,0,7),e.fill();const c=o();if(c<.22){e.fillStyle="rgba(0,0,0,.55)";for(let l=0;l<7;l++)e.fillRect(f+28,i+30+l*10,72,5)}else c<.34?(e.strokeStyle="rgba(228,163,43,.27)",e.lineWidth=6,e.setLineDash([12,10]),e.strokeRect(f+22,i+22,84,84),e.setLineDash([])):c<.5&&(e.strokeStyle="rgba(56,232,255,.13)",e.lineWidth=2,e.beginPath(),e.moveTo(f+2,i+64),e.lineTo(f+50,i+64),e.lineTo(f+78,i+36),e.lineTo(f+126,i+36),e.stroke());for(let l=0;l<26;l++)e.fillStyle=`rgba(0,0,0,${.04+o()*.08})`,e.fillRect(f+o()*120,i+o()*120,2+o()*10,1+o()*3)}if(a){e.fillStyle="#05131f",e.fillRect(0,0,512,512);for(let m=0;m<512;m+=256)for(let d=0;d<512;d+=256){e.save(),e.translate(d,m);const f=e.createLinearGradient(0,0,180,256);f.addColorStop(0,"#153441"),f.addColorStop(1,"#0b2130"),e.fillStyle=f,e.strokeStyle="#204553",e.lineWidth=3,e.beginPath(),e.moveTo(4,4),e.lineTo(220,4),e.lineTo(252,36),e.lineTo(252,252),e.lineTo(36,252),e.lineTo(4,220),e.closePath(),e.fill(),e.stroke(),e.fillStyle="#295463",e.fillRect(117,126,22,4),e.fillRect(126,117,4,22);for(let i=0;i<5;i++)e.fillStyle=i===0?"#98504b":"#071a27",e.fillRect(180+i*13,218,8,20);e.restore()}for(let m=0;m<4;m++){e.save(),e.translate(256,256),e.rotate(m*Math.PI/2);for(const d of[-16,0,16])e.save(),e.translate(d,0),e.strokeStyle=d?"#1a495a":"#207484",e.lineWidth=d?4:6,e.shadowColor="#00b9c9",e.shadowBlur=d?0:16,e.beginPath(),e.moveTo(0,-256),e.lineTo(0,-184+d*.5),e.lineTo(56,-128+d*.5),e.lineTo(56,-80+d*.5),e.stroke(),e.fillStyle=d?"#245766":"#39a2a9",e.fillRect(50,-86+d*.5,12,12),e.restore();e.restore()}e.fillStyle="#25505d",e.font="bold 54px monospace",e.save(),e.scale(1,-1),e.fillText("DC",223,-237),e.restore()}const v=new y(t);return v.wrapS=v.wrapT=D,v.colorSpace=S,v.anisotropy=4,v}function Z(){const a=document.createElement("canvas");a.width=256,a.height=1024;const t=a.getContext("2d");let e=5;const s=()=>(e=e*16807%2147483647)/2147483647,o=[],v=(i,u,c,l,n)=>o.push([i,u,c,l,n]);for(let i=0;i<4;i++){const u=i*256;if(t.fillStyle=["#1c1d22","#1a2530","#221a2c","#2a1618"][i],t.fillRect(0,u,256,256),i===0)for(let c=0;c<2;c++){const l=c*128;t.fillStyle="#0f1013",t.fillRect(l+6,u+8,116,240);for(let n=0;n<9;n++){const r=u+14+n*26;t.fillStyle=n%3===2?"#2a2c34":"#22242b",t.fillRect(l+10,r,108,22),t.fillStyle="#0a0a0c";for(let p=0;p<6;p++)t.fillRect(l+40+p*12,r+5,8,12);v(l+15,r+5,5,4,s()<.2?"#e4a32b":"#3ecf8e"),v(l+24,r+5,5,4,s()<.12?"#ff4438":"#38e8ff"),s()<.5&&v(l+15,r+13,14,3,"#38e8ff")}}else if(i===1)for(let c=0;c<4;c++){const l=u+10+c*62,n=t.createLinearGradient(0,l,0,l+46);n.addColorStop(0,"#5d7d92"),n.addColorStop(.4,"#2f4758"),n.addColorStop(1,"#152330"),t.fillStyle=n,t.fillRect(0,l,256,46),t.fillStyle="#0d1820";for(const r of[40,168])t.fillRect(r,l-4,18,54);v(100,l+18,40,6,"#38e8ff")}else if(i===2)for(let c=0;c<4;c++)for(let l=0;l<4;l++){const n=l*64+6,r=u+c*64+6;t.fillStyle="#15101c",t.fillRect(n,r,52,52),t.strokeStyle="#3a2b4d",t.lineWidth=2,t.strokeRect(n+1,r+1,50,50);for(let p=0;p<4;p++)t.fillStyle="#07050a",t.fillRect(n+6+p*11,r+30,8,10),v(n+7+p*11,r+22,6,4,s()<.5?"#ff3df0":"#38e8ff");v(n+6,r+8,40,3,"#ff3df0")}else for(let c=0;c<2;c++)for(let l=0;l<2;l++){const n=l*128+6,r=u+c*128+6;t.fillStyle="#1b0e10",t.fillRect(n,r,116,116),t.strokeStyle="#4a2326",t.lineWidth=4,t.strokeRect(n+2,r+2,112,112),t.beginPath(),t.moveTo(n+8,r+8),t.lineTo(n+108,r+108),t.moveTo(n+108,r+8),t.lineTo(n+8,r+108),t.stroke(),v(n+46,r+52,24,12,"#ff4438")}t.fillStyle="rgba(0,0,0,.45)",t.fillRect(0,u+246,256,10)}const m=t.getImageData(0,0,256,1024),d=document.createElement("canvas").getContext("2d");for(const[i,u,c,l,n]of o){d.fillStyle=n,d.fillRect(0,0,1,1);const r=d.getImageData(0,0,1,1).data;for(let p=u;p<u+l;p++)for(let w=i;w<i+c;w++){const g=(p*256+w)*4;m.data[g]=r[0],m.data[g+1]=r[1],m.data[g+2]=r[2],m.data[g+3]=40}}t.putImageData(m,0,0);const f=new y(a);return f.colorSpace=S,f.premultiplyAlpha=!1,f.minFilter=P,f}function ee(a,t,e=!1){return new x({vertexShader:`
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
        float isLed = (1.0 - smoothstep(0.25, 0.95, tex.a)) * (1.0 - step(0.9, vUp));
        col = mix(col, tex.rgb * (0.55 + 0.48 * near), isLed);`:""}
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,uniforms:{uMap:{value:a},uFocus:h.uFocus,uReach:h.uReach}})}function te(a,t,e){const s=document.createElement("canvas");s.width=512,s.height=128;const o=s.getContext("2d");o.fillStyle="#111111",o.fillRect(0,0,512,128),o.strokeStyle="rgba(241,237,230,.3)",o.lineWidth=3,o.strokeRect(2,2,508,124),o.fillStyle=e,o.fillRect(0,0,14,128),o.fillStyle="#f1ede6",o.font="800 64px Archivo, sans-serif",o.textBaseline="middle",o.fillText(a,36,54),o.fillStyle=e,o.font='500 22px "Geist Mono", monospace',o.fillText(t,38,104);const v=new y(s);return v.colorSpace=S,v}export{h as UNIFORMS,te as boardTexture,X as flatMaterial,Y as flatQuad,K as floorTexture,V as glowMaterial,H as glowTexture,J as hex,O as instanced,B as loadModels,$ as modelMaterial,Q as softRing,ee as stageMaterial,Z as wallTexture};
