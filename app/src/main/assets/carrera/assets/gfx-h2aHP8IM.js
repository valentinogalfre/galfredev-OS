import{G as C}from"./GLTFLoader-9HWn46pz.js";import{InstancedBufferAttribute as M,InstancedMesh as U,DynamicDrawUsage as T,ShaderMaterial as x,AdditiveBlending as R,PlaneGeometry as W,NormalBlending as G,Color as k,Vector2 as F,CanvasTexture as b,SRGBColorSpace as w,LinearFilter as I,RepeatWrapping as _}from"./three-module-Dljb2UHm.js";const A=""+new URL("enjambre-CoicsXYQ.glb",import.meta.url).href,g={uTime:{value:0},uFocus:{value:new F},uReach:{value:26}},E=`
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
}`,D=`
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
}`;function P(o=0,e=16711935){return new x({vertexShader:E,fragmentShader:D,uniforms:{uTime:g.uTime,uFocus:g.uFocus,uReach:g.uReach,uWobble:{value:o},uTeam:{value:new k(e)},uDim:{value:1}}})}async function j(){const o=await new C().loadAsync(A),e={},c={};return o.scene.traverse(r=>{const t=r;if(!t.isMesh)return;const s=t.geometry,m=s.getAttribute("_col");m&&(s.setAttribute("aColor",m),s.deleteAttribute("_col")),e[t.name]=s,c[t.name]=t.position.clone()}),{geo:e,pivot:c}}function z(o,e,c){const r=o.clone();r.setAttribute("aInst",new M(new Float32Array(c*4),4));const t=new U(r,e,c);return t.count=0,t.frustumCulled=!1,t.instanceMatrix.setUsage(T),r.getAttribute("aInst").setUsage(T),t}function $(o=!0){return new x({vertexShader:`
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
      }`,uniforms:{uTime:g.uTime},transparent:o,blending:o?R:G,depthWrite:!o})}function B(o){const e=o==="bolt"?`
      // Una punta de flecha de bordes netos, con el centro al blanco, y una estela de tres hilos que se apaga.
      float x = abs(vUv.x - 0.5) * 2.0;
      float y = vUv.y;
      float head = 0.3;
      float tipW = y / head * 0.92;
      float notch = (y - head * 0.72) / (head * 0.28) * 0.5;
      float inHead = step(y, head) * smoothstep(tipW, tipW - 0.12, x) * smoothstep(notch - 0.1, notch + 0.02, x + step(y, head * 0.72));
      float coreHead = step(y, head) * smoothstep(tipW * 0.5, tipW * 0.5 - 0.1, x);
      float k = clamp((y - head * 0.7) / (1.0 - head * 0.7), 0.0, 1.0);
      float fade = pow(1.0 - k, 1.8);
      float mid = smoothstep(0.2 * (1.0 - k) + 0.03, 0.0, x);
      float side = smoothstep(0.07, 0.0, abs(x - 0.5 * (1.0 - k * 0.6))) * 0.45;
      float tail = step(head * 0.7, y) * (mid + side) * fade;
      float halo = pow(1.0 - clamp(x, 0.0, 1.0), 3.0) * (1.0 - k) * 0.5;
      vec3 col = vColor * (inHead * 1.5 + tail * 1.2 + halo) + vec3(1.0) * (coreHead * 0.85 + mid * fade * step(head * 0.7, y) * 0.5);`:o==="orb"?`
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
      vec3 col = vColor * (rim + fill + edge + stripes) * (0.6 + 0.4 * vW);`;return new x({vertexShader:`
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
      }`,uniforms:{uTime:g.uTime},transparent:!0,blending:R,depthWrite:!1})}function H(){return new W(1,1).rotateX(-Math.PI/2).rotateY(Math.PI)}let y=null;function q(){if(y)return y;const o=document.createElement("canvas");o.width=o.height=64;const e=o.getContext("2d"),c=e.createRadialGradient(32,32,0,32,32,32);return c.addColorStop(0,"rgba(255,255,255,1)"),c.addColorStop(.25,"rgba(255,255,255,.7)"),c.addColorStop(.6,"rgba(255,255,255,.16)"),c.addColorStop(1,"rgba(255,255,255,0)"),e.fillStyle=c,e.fillRect(0,0,64,64),y=new b(o),y}const Q=o=>`#${o.toString(16).padStart(6,"0")}`;function V(){const o=document.createElement("canvas");o.width=o.height=512;const e=o.getContext("2d");e.fillStyle="#2b2c33",e.fillRect(0,0,512,512);let c=11;const r=()=>(c=c*16807%2147483647)/2147483647;for(let s=0;s<4;s++)for(let m=0;m<4;m++){const v=m*128,f=s*128,d=40+Math.floor(r()*12);e.fillStyle=`rgb(${d},${d+1},${d+8})`,e.fillRect(v+2,f+2,124,124),e.fillStyle="rgba(255,255,255,.05)",e.fillRect(v+2,f+2,124,2),e.fillRect(v+2,f+2,2,124),e.fillStyle="rgba(0,0,0,.35)",e.fillRect(v+2,f+124,124,2),e.fillRect(v+124,f+2,2,124),e.fillStyle="rgba(0,0,0,.5)";for(const[a,i]of[[12,12],[116,12],[12,116],[116,116]])e.beginPath(),e.arc(v+a,f+i,3,0,7),e.fill();const u=r();if(u<.22){e.fillStyle="rgba(0,0,0,.55)";for(let a=0;a<7;a++)e.fillRect(v+28,f+30+a*10,72,5)}else u<.34?(e.strokeStyle="rgba(228,163,43,.5)",e.lineWidth=6,e.setLineDash([12,10]),e.strokeRect(v+22,f+22,84,84),e.setLineDash([])):u<.5&&(e.strokeStyle="rgba(56,232,255,.22)",e.lineWidth=2,e.beginPath(),e.moveTo(v+2,f+64),e.lineTo(v+50,f+64),e.lineTo(v+78,f+36),e.lineTo(v+126,f+36),e.stroke());for(let a=0;a<26;a++)e.fillStyle=`rgba(0,0,0,${.04+r()*.08})`,e.fillRect(v+r()*120,f+r()*120,2+r()*10,1+r()*3)}const t=new b(o);return t.wrapS=t.wrapT=_,t.colorSpace=w,t.anisotropy=4,t}function X(){const o=document.createElement("canvas");o.width=256,o.height=1024;const e=o.getContext("2d");let c=5;const r=()=>(c=c*16807%2147483647)/2147483647,t=[],s=(d,u,a,i,l)=>t.push([d,u,a,i,l]);for(let d=0;d<4;d++){const u=d*256;if(e.fillStyle=["#1c1d22","#1a2530","#221a2c","#2a1618"][d],e.fillRect(0,u,256,256),d===0)for(let a=0;a<2;a++){const i=a*128;e.fillStyle="#0f1013",e.fillRect(i+6,u+8,116,240);for(let l=0;l<9;l++){const n=u+14+l*26;e.fillStyle=l%3===2?"#2a2c34":"#22242b",e.fillRect(i+10,n,108,22),e.fillStyle="#0a0a0c";for(let p=0;p<6;p++)e.fillRect(i+40+p*12,n+5,8,12);s(i+15,n+5,5,4,r()<.2?"#e4a32b":"#3ecf8e"),s(i+24,n+5,5,4,r()<.12?"#ff4438":"#38e8ff"),r()<.5&&s(i+15,n+13,14,3,"#38e8ff")}}else if(d===1)for(let a=0;a<4;a++){const i=u+10+a*62,l=e.createLinearGradient(0,i,0,i+46);l.addColorStop(0,"#5d7d92"),l.addColorStop(.4,"#2f4758"),l.addColorStop(1,"#152330"),e.fillStyle=l,e.fillRect(0,i,256,46),e.fillStyle="#0d1820";for(const n of[40,168])e.fillRect(n,i-4,18,54);s(100,i+18,40,6,"#38e8ff")}else if(d===2)for(let a=0;a<4;a++)for(let i=0;i<4;i++){const l=i*64+6,n=u+a*64+6;e.fillStyle="#15101c",e.fillRect(l,n,52,52),e.strokeStyle="#3a2b4d",e.lineWidth=2,e.strokeRect(l+1,n+1,50,50);for(let p=0;p<4;p++)e.fillStyle="#07050a",e.fillRect(l+6+p*11,n+30,8,10),s(l+7+p*11,n+22,6,4,r()<.5?"#ff3df0":"#38e8ff");s(l+6,n+8,40,3,"#ff3df0")}else for(let a=0;a<2;a++)for(let i=0;i<2;i++){const l=i*128+6,n=u+a*128+6;e.fillStyle="#1b0e10",e.fillRect(l,n,116,116),e.strokeStyle="#4a2326",e.lineWidth=4,e.strokeRect(l+2,n+2,112,112),e.beginPath(),e.moveTo(l+8,n+8),e.lineTo(l+108,n+108),e.moveTo(l+108,n+8),e.lineTo(l+8,n+108),e.stroke(),s(l+46,n+52,24,12,"#ff4438")}e.fillStyle="rgba(0,0,0,.45)",e.fillRect(0,u+246,256,10)}const m=e.getImageData(0,0,256,1024),v=document.createElement("canvas").getContext("2d");for(const[d,u,a,i,l]of t){v.fillStyle=l,v.fillRect(0,0,1,1);const n=v.getImageData(0,0,1,1).data;for(let p=u;p<u+i;p++)for(let S=d;S<d+a;S++){const h=(p*256+S)*4;m.data[h]=n[0],m.data[h+1]=n[1],m.data[h+2]=n[2],m.data[h+3]=40}}e.putImageData(m,0,0);const f=new b(o);return f.colorSpace=w,f.premultiplyAlpha=!1,f.generateMipmaps=!1,f.minFilter=I,f}function Y(o,e){return new x({vertexShader:`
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
      }`,uniforms:{uMap:{value:o},uFocus:g.uFocus,uReach:g.uReach,uTime:g.uTime}})}function O(o,e,c){const r=document.createElement("canvas");r.width=512,r.height=128;const t=r.getContext("2d");t.fillStyle="#111111",t.fillRect(0,0,512,128),t.strokeStyle="rgba(241,237,230,.3)",t.lineWidth=3,t.strokeRect(2,2,508,124),t.fillStyle=c,t.fillRect(0,0,14,128),t.fillStyle="#f1ede6",t.font="800 64px Archivo, sans-serif",t.textBaseline="middle",t.fillText(o,36,54),t.fillStyle=c,t.font='500 22px "Geist Mono", monospace',t.fillText(e,38,104);const s=new b(r);return s.colorSpace=w,s}export{g as UNIFORMS,O as boardTexture,B as flatMaterial,H as flatQuad,V as floorTexture,$ as glowMaterial,q as glowTexture,Q as hex,z as instanced,j as loadModels,P as modelMaterial,Y as stageMaterial,X as wallTexture};
