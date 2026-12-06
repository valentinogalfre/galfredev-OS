const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./gfx-B3PkrgTw.js","./GLTFLoader-9HWn46pz.js","./three-module-Dljb2UHm.js"])))=>i.map(i=>d[i]);
import"./tarjeta-dqOH7a-h.js";import{c as $e,e as ge}from"./cabecera-CSGk2QTD.js";import{c as ye,b as fe,e as xe}from"./compartir-BRrRblac.js";import{h as je,g as ke}from"./touch-BGY8oz9L.js";import{H as G,G as Ee,R as K,S as q,I as me,F as Ie,B as O,a as Se,C as we,b as Ce,D as Me,c as Le,d as Ae}from"./protocol-1JzSJKnh.js";import{_ as ne}from"./preload-helper-BDBacUwf.js";const Te=[{name:"Bug",text:"El de siempre. Solo no hace nada; de a cincuenta te encierran."},{name:"Ácaro",text:"Chiquito y rápido. Poca vida: cualquier área lo limpia."},{name:"Glitch",text:"Flota y aguanta. Viene mezclado para tapar a los demás."},{name:"Gusano",text:"Lento, enorme y pega fuerte. No lo dejes llegar."},{name:"Troyano",text:"Corre hacia vos y explota. Matalo lejos o esquivá."},{name:"Overflow",text:"Se planta, marca una línea roja y embiste derecho. Salí de la línea."},{name:"Daemon",text:"Un nido quieto que escupe ácaros. Mientras viva, no paran de salir."},{name:"Dorado",text:"No ataca: escapa. Si lo atrapan suelta un cristal Giga."}],Be=[["Stack Overflow","Salta y aplasta: salí del círculo."],["Race Condition","Rápido, tira en abanico."],["Fork Bomb","Al morir se parte en varios."],["Zero Day","Anillos de tiros y zonas marcadas."],["Phishing","Aparece donde marca el piso, a tu espalda."],["Memory Hog","Te tironea hacia él y suelta un anillo."],["Spaghetti Code","Una fila de explosiones que avanza hacia vos."],["Cryptominer","Embiste y deja el piso minado."]],J=[{id:"jugar",name:"Jugar",html:()=>`
      <p>Vos solo te movés: <b>los ataques salen solos</b> hacia el bicho más cercano. Ganar es pararse bien, juntar experiencia y elegir buenas mejoras.</p>
      ${u("var(--hueso)","Trackpad","Arrastrá el dedo para moverte. El centro te sigue.")}
      ${u("var(--hueso)","Esquive","Un impulso corto sin recibir daño. Rompe paredes rajadas: atrás hay secretos.")}
      ${u("var(--cinta)","Definitiva","Se carga matando. Cada personaje tiene la suya.")}
      ${u("var(--peligro)","Piso rojo","Todo lo que va a doler se marca antes en el piso. Salí del dibujo.")}
      ${u("var(--ok)","Caídos","Parate al lado de un compañero caído para levantarlo; lo que avanzaste no se pierde si te corrés. Si nadie llega, se reinicia solo con poca vida (25 s en normal, 60 en difícil, 90 en pesadilla). Jugando solo tenés un respaldo por sector.")}
      <h3>Personajes</h3>
      ${G.map(e=>u("var(--cinta)",`${e.name} · ${e.role}`,`${e.passive}. Vida ${e.hp}.`)).join("")}`},{id:"xp",name:"Experiencia",html:()=>`
      <p>Los bichos sueltan cristales. La experiencia es <b>de todo el equipo</b>: al subir de nivel cada uno elige una mejora. El color dice cuánto vale.</p>
      ${Ee.map(e=>u(e.color,e.name,e.text,"gema")).join("")}
      ${u("#ff5068","Vida","El cristal rojo no da experiencia: cura al que lo junta.","gema")}
      <p>Si ves un violeta o un dorado tirado, vale la pena desviarse.</p>`},{id:"mejoras",name:"Mejoras",html:()=>`
      <p>Cada carta tiene una rareza. Cuanto más rara, más fuerte llega.</p>
      ${K.map(e=>u(e.color,e.name,e.power?`Habilidades: +${Math.round(e.power*100)}% de daño para siempre. Objetos: valen ${e.points} puntos.`:"La carta base.")).join("")}
      ${u("var(--hueso)","Evolución","La da el jefe de cada sector: transforma una habilidad que ya tenés.")}
      ${u("var(--cinta)","Contrato",`Tener la habilidad y el objeto del mismo sponsor: esa habilidad pega ${Math.round(we*100)}% más.`)}
      <h3>Habilidades</h3>
      ${q.map(e=>u(e.color,`${e.name} · ${e.sponsor}`,`${e.desc}. Evoluciona a <b>${e.evo}</b>: ${e.evoDesc.toLowerCase()}.`)).join("")}
      <h3>Objetos</h3>
      ${me.map(e=>u("var(--tenue)",`${e.name} · ${e.sponsor}`,`${e.text.replace("#",String(e.amount))} por punto. ${Ie[e.sponsor]||""}`)).join("")}`},{id:"bichos",name:"Bichos",html:()=>`
      ${Te.map(e=>u("var(--peligro)",e.name,e.text)).join("")}
      <h3>Minijefes</h3>
      <p>Cada tanto aparece uno al azar, con su maña. Sueltan un cristal Mega o Giga y vida.</p>
      ${Be.map(e=>u("var(--cinta)",e[0],e[1])).join("")}`},{id:"jefes",name:"Jefes",html:()=>`
      <p>Cada sector despierta a <b>uno de dos jefes, al azar</b>: no hay dos partidas iguales.</p>
      ${Object.keys(O).map(e=>u("var(--peligro)",`${O[e].name} · sector ${O[e].sector+1}`,O[e].hint)).join("")}
      <h3>Incidentes</h3>
      <p>Del sector 2 en adelante, cada sector llega con un incidente al azar.</p>
      ${Se.map(e=>u("var(--cinta)",e.name,`${e.desc}.`)).join("")}`}];function u(e,t,a,i=""){return`<div class="g-fila ${i}" style="--c:${e}"><i></i><div><b>${t}</b><span>${a}</span></div></div>`}let j=null,oe="jugar";function Q(){j||(j=document.createElement("div"),j.className="guia",document.body.appendChild(j));const e=()=>{const t=J.find(a=>a.id===oe)||J[0];j.innerHTML=`
      <div class="g-cab"><div><span class="tag">Data Center 2.0</span><div class="title">Guía</div></div><button class="btn" id="g-cerrar">Cerrar</button></div>
      <div class="g-tabs">${J.map(a=>`<button class="btn ${a.id===t.id?"on":""}" data-tab="${a.id}">${a.name}</button>`).join("")}</div>
      <div class="g-cuerpo">${t.html()}</div>`,j.querySelectorAll("[data-tab]").forEach(a=>{a.onclick=()=>{oe=a.dataset.tab,e()}}),j.querySelector("#g-cerrar").onclick=()=>{j.classList.remove("abierta")}};e(),j.classList.add("abierta")}function De(){const e=document.createElement("canvas");e.className="vitrina-lienzo";let t="dev",a=5017087,i=null;return Promise.all([ne(()=>import("./three-module-Dljb2UHm.js"),[],import.meta.url),ne(()=>import("./gfx-B3PkrgTw.js"),__vite__mapDeps([0,1,2]),import.meta.url)]).then(([n,l])=>{const r=new n.WebGLRenderer({canvas:e,antialias:!0,alpha:!0});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));const b=new n.Scene,v=new n.PerspectiveCamera(30,1,.1,50);v.position.set(0,1.9,6.2),v.lookAt(0,1,0),l.UNIFORMS.uReach.value=1e4;const o=new n.Group;b.add(o);const d=new n.Mesh(new n.RingGeometry(.95,1.08,40).rotateX(-Math.PI/2),new n.MeshBasicMaterial({color:a,transparent:!0,opacity:.9}));d.position.y=.02,b.add(d);let h=null,x=null,y=null,S=null,s=0;l.loadModels().then($=>{i=()=>{for(;o.children.length;)o.remove(o.children[0]);const T=l.modelMaterial(0,a),k=B=>{const D=`hero_${t}_${B}`,w=new n.Mesh($.geo[D],T);return w.position.copy($.pivot[D]),o.add(w),w};k("body"),y=k("armL"),S=k("armR"),h=k("legL"),x=k("legR"),d.material.color.setHex(a),s=1},i();let p=performance.now(),m=0;const I=T=>{if(requestAnimationFrame(I),!e.isConnected||!e.clientWidth){p=T;return}const k=Math.min(.05,(T-p)/1e3);p=T,m+=k;const B=e.clientWidth,D=e.clientHeight;e.width!==Math.round(B*r.getPixelRatio())&&(r.setSize(B,D,!1),v.aspect=B/D,v.updateProjectionMatrix()),s=Math.max(0,s-k*3),o.rotation.y=m*(Math.PI*2/5);const w=1.45*(1+s*s*.18);o.scale.set(w,1.45*(1-s*s*.1),w),o.position.y=Math.abs(Math.sin(m*6.5))*.07;const P=Math.sin(m*6.5)*.7;h&&x&&y&&S&&(h.rotation.x=P,x.rotation.x=-P,y.rotation.x=-P*.8,S.rotation.x=P*.8),l.UNIFORMS.uTime.value=m,r.render(b,v)};requestAnimationFrame(I)}).catch(()=>{})}).catch(()=>{}),{canvas:e,show(n,l){n===t&&l===a||(t=n,a=l,i&&i())}}}je();ke();const te=new URLSearchParams(location.hash.slice(1));var ce;const Y=(ce=te.get("r"))!=null?ce:"",Re=te.get("c")==="1",f=document.getElementById("app"),Z=e=>`#${e.toString(16).padStart(6,"0")}`,ee=e=>e.replace(/[&<>"']/g,t=>`&#${t.charCodeAt(0)};`),W=(e,t)=>{try{localStorage.setItem(e,t)}catch{}},U=e=>{navigator.vibrate&&navigator.vibrate(e)};let A=null,X=sessionStorage.getItem(`gd.enjambre.k.${Y}`)||"",V=te.get("n")||localStorage.getItem("gd.jname")||"",R=localStorage.getItem("gd.enjambre.lefty")==="1",c=null,H=!1,C=!1,E="",N="",z=0,F=0,ue=!1,ve=!1,ie=!1,_=null;const pe=ye(()=>({t:"join",room:Y,name:V||"Jugador",key:X}),e=>{if(e.t==="joined"){A=e.id,X=e.key,V||(V=e.name);try{sessionStorage.setItem(`gd.enjambre.k.${Y}`,X)}catch{}const t=localStorage.getItem("gd.enjambre.hero");t&&g({a:"hero",hero:t}),L()}else e.t==="all"&&(c=e.d,L())},e=>{H=e,L()});function g(e){pe.send({t:"cmd",d:e})}let se="",le=0;function ae(){if(!c||c.phase!=="play")return;const e=Math.round(z*100)/100,t=Math.round(F*100)/100,a=ue?1:0,i=ve?1:0,n=`${e},${t},${a},${i}`,l=Date.now();n===se&&l-le<240||(se=n,le=l,pe.send({t:"in",s:0,x:e,y:t,b:0,n:a,k:i}))}setInterval(ae,40);function Ne(){if(!(!c||A===null))return c.seats.find(e=>e.id===A)}function be(e){const t=e.settings||Ae,a=(i,n,l,r)=>`<button class="btn chico ${r?"on":""}" data-set="${i}" data-v="${n}">${l}</button>`;return`
    <div class="ajuste"><span>Volumen</span><div class="vol">
      <button class="btn chico" data-set="vol" data-v="${Math.max(0,t.vol-1)}">−</button>
      <div class="vol-bar">${[1,2,3,4,5,6,7,8,9,10].map(i=>`<i class="${i<=t.vol?"on":""}" data-set="vol" data-v="${i}"></i>`).join("")}</div>
      <button class="btn chico" data-set="vol" data-v="${Math.min(10,t.vol+1)}">+</button>
    </div></div>
    <div class="ajuste"><span>Temblor de cámara</span><div>${a("shake",0,"No",t.shake===0)}${a("shake",1,"Poco",t.shake===1)}${a("shake",2,"Normal",t.shake===2)}</div></div>
    <div class="ajuste"><span>Números de daño</span><div>${a("nums",1,"Sí",t.nums)}${a("nums",0,"No",!t.nums)}</div></div>
    <div class="ajuste"><span>Cuadros por segundo</span><div>${a("fps",1,"Ver",t.fps)}${a("fps",0,"Ocultar",!t.fps)}</div></div>`}function he(){f.querySelectorAll("[data-set]").forEach(e=>{e.onclick=()=>g({a:"set",k:e.dataset.set,v:Number(e.dataset.v)})})}function qe(e){const t=e.stats,a=(i,n)=>`<div><small>${i}</small><b>${n}</b></div>`;return`
    <div class="hoja">${t?a("Daño",`${t.dmg}%`)+a("Ritmo",`${t.rate}%`)+a("Área",`${t.area}%`)+a("Velocidad",`${t.speed}%`)+a("Crítico",`${t.crit}%`)+a("Armadura",`${t.armor}%`):""}</div>
    ${e.skills.map(i=>{const n=q.find(r=>r.id===i.id),l=Math.round((i.pow+(i.contract?.25:0))*100);return`<div class="linea" style="--c:${n.color}"><b>${i.evo?n.evo:n.name}</b><small>${n.sponsor} · nivel ${i.lv}${l?` · +${l}% daño`:""}${i.contract?" · contrato":""}</small></div>`}).join("")}
    ${e.items.map(i=>{const n=me.find(l=>l.id===i.id);return`<div class="linea obj"><b>${n.name}</b><small>${n.sponsor} · nivel ${i.lv}</small></div>`}).join("")}`}function M(e){return G.find(t=>t.id===e)||G[0]}function re(e){const t=M(e).start;return q.find(a=>a.id===t)||q[0]}function Pe(e,t){const a=Le(e);if(!a)return"";const i=K[e.rarity]||K[0],n=e.kind==="evo"?"Evolución":i.name;return`<button class="cardx r${e.rarity}${e.kind==="evo"?" evo":""}" data-card="${t}" style="--c:${a.color};--r:${i.color}">
    <small><span>${a.from}</span><i>${n}</i></small><b>${a.title}</b>${a.desc}
    ${a.bonus?`<em>${a.bonus}</em>`:""}<u>${a.why}</u></button>`}function L(){if(!c){E="wait",f.innerHTML=`<div class="screen"><div class="box"><span class="tag">Data Center 2.0</span><div class="title">Enjambre</div><div style="margin-top:8px;opacity:.75">${H?"Entrando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}document.body.classList.toggle("playing",c.phase==="play");const e=Ne(),t=A!==null&&c.lead===A;if(c.phase==="play"&&e){const a=C?`play|${JSON.stringify(c.settings)}|${e.skills.length}|${e.items.length}`:"play";E!==a&&(E=a,_e(e,t)),Ve(e);return}if(c.phase==="pick"&&e){E="pick";const a=c.pickWhy==="cofre"?"Cofre escondido · épicas o mejores":c.pickWhy==="token"?"Cayó el jefe":`Nivel ${c.level}`,i=`pick|${e.picked}|${JSON.stringify(e.cards)}|${e.rerolls}`;if(i!==N){N=i,U(30),f.innerHTML=`
        <div class="screen">
          <div class="head" style="display:flex;justify-content:space-between;align-items:center">
            <div><span class="tag">${a}</span><div class="title">Elegí tu mejora</div></div>
            <div class="badge" id="pick-time">${c.pickTime} s</div>
          </div>
          ${e.picked?'<div class="box" style="text-align:center;font-size:var(--f4)">Listo. Esperando al resto…</div>':`<div class="cards">${e.cards.map(Pe).join("")}</div>
               <button class="btn" id="reroll" ${e.rerolls>0?"":'disabled style="opacity:.4"'}>Cambiar cartas (${e.rerolls})</button>`}
        </div>`,f.querySelectorAll("[data-card]").forEach(l=>{l.onclick=()=>{U(15),f.querySelectorAll("[data-card]").forEach(r=>r.classList.add(r===l?"elegida":"fuera")),g({a:"pick",i:Number(l.dataset.card)})}});const n=document.getElementById("reroll");n&&(n.onclick=()=>g({a:"reroll"}))}else{const n=document.getElementById("pick-time");n&&(n.textContent=`${c.pickTime} s`)}return}N="",Oe(e,t)}function Oe(e,t){const a=c,i=`${a.phase}|${t}|${H}|${a.difficulty}|${e?`${e.hero}${e.name}${e.color}`:"x"}|${a.seats.length}|${R}|${JSON.stringify(a.settings)}`;if(E==="lobby"&&i===N||E==="lobby"&&document.activeElement&&document.activeElement.id==="name-in")return;E="lobby",N=i;const n=a.phase==="over"||a.phase==="won",l=!e&&A!==null;f.innerHTML=`
    <div class="screen">
      ${$e({juego:"Data Center 2.0",estado:ge(H,t),color:e?Z(e.color):void 0,volver:Re})}
      <div class="title-row"><div><span class="tag">Cooperativo · hasta 4</span><div class="title">Enjambre</div></div><button class="btn guide-btn" id="guia">Guía</button></div>
      ${l?'<div class="box">La sala ya tiene cuatro jugadores. Mirá la partida desde el sillón.</div>':""}
      ${n?`
        <div class="box">
          <div class="label">${a.phase==="won"?"Datacenter recuperado":`Cayeron en ${Ce[a.sector].name}`}</div>
          <div style="font-size:var(--f5);margin-bottom:8px">Nivel ${a.level} · ${e?e.kills:0} bajas · ${a.secrets} secretos</div>
          ${t?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:.75">Esperando al líder…</div>'}
          ${fe(a.card)}
        </div>`:""}
      ${e?`
      <div class="box">
        <div class="label">Tu nombre</div>
        <div class="row">
          <input type="text" id="name-in" maxlength="14" value="${ee(e.name)}" placeholder="Tu nombre">
          <button class="btn" id="save-name">Guardar</button>
        </div>
      </div>`:""}
      ${e&&a.phase==="lobby"?`
      <div class="box vitrina" style="--c:${Z(e.color)}">
        <div class="vitrina-arriba">
          <div class="vitrina-marco" id="vitrina"></div>
          <div class="vitrina-ficha">
            <div class="label">Tu personaje</div>
            <b>${M(e.hero).name}</b>
            <small>${M(e.hero).role}</small>
            <p>${M(e.hero).passive}</p>
            <div class="vitrina-datos"><span>Vida <b>${M(e.hero).hp}</b></span><span>Paso <b>${M(e.hero).speed}</b></span></div>
            <div class="vitrina-arma" style="--c:${re(e.hero).color}">Arranca con <b>${re(e.hero).name}</b></div>
          </div>
        </div>
        <div class="heroes">${G.map(o=>`<button class="hero ${e.hero===o.id?"on":""}" data-hero="${o.id}"><b>${o.name}</b><small>${o.role}</small></button>`).join("")}</div>
      </div>`:""}
      <div class="box">
        <div class="label">Cómo se juega</div>
        <div class="legend" style="margin-bottom:12px">
          <div><b>TRACKPAD</b> Arrastrá para moverte</div>
          <div><b>ATAQUES</b> Salen solos</div>
          <div><b>ESQUIVE</b> Impulso sin daño; rompe paredes rajadas</div>
          <div><b>DEFINITIVA</b> Se carga matando bichos</div>
        </div>
        <button class="btn" id="guia2" style="width:100%;margin-bottom:8px">Ver la guía completa</button>
        <div class="row">
          <button class="btn ${R?"":"on"}" id="hand-r">Diestro</button>
          <button class="btn ${R?"on":""}" id="hand-l">Zurdo</button>
        </div>
      </div>
      ${t&&a.phase==="lobby"?`
        <div class="box">
          <div class="label">Dificultad</div>
          <div class="row">${Me.map(o=>`<button class="btn ${a.difficulty===o.id?"on":""}" data-diff="${o.id}">${o.name}</button>`).join("")}</div>
          <button class="btn primary" id="start">Entrar al datacenter</button>
        </div>
        <div class="box">
          <div class="label">Ajustes del proyector</div>
          ${be(a)}
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:a.phase==="lobby"?'<div class="box" style="text-align:center;opacity:.8">Esperando a que el líder arranque…</div>':""}
    </div>`;const r=(o,d)=>{const h=document.getElementById(o);h&&(h.onclick=d)};r("guia",Q),r("guia2",Q);const b=document.getElementById("vitrina");b&&e&&(_||(_=De()),_.show(e.hero,e.color),b.appendChild(_.canvas)),r("save-name",()=>{var d;const o=document.getElementById("name-in").value.trim().slice(0,14);o&&(V=o,W("gd.jname",o),(d=document.activeElement)==null||d.blur(),g({a:"name",name:o}))}),f.querySelectorAll("[data-hero]").forEach(o=>{o.onclick=()=>{W("gd.enjambre.hero",o.dataset.hero),g({a:"hero",hero:o.dataset.hero})}}),f.querySelectorAll("[data-diff]").forEach(o=>{o.onclick=()=>g({a:"difficulty",difficulty:o.dataset.diff})});const v=o=>()=>{R=o,W("gd.enjambre.lefty",o?"1":"0"),L()};r("hand-r",v(!1)),r("hand-l",v(!0)),he(),r("start",()=>g({a:"start"})),r("again",()=>g({a:"again"})),xe(f,n?a.card:null),r("to-lobby",()=>g({a:"lobby"})),r("exit-game",()=>g({a:"exit"}))}function _e(e,t){z=F=0,f.innerHTML=`
    <div class="pad" id="pad">
      <div class="hud-bar">
        <div class="hp-wrap">
          <span id="my-name" style="font-size:var(--f3);color:${Z(e.color)}">${ee(e.name)}</span>
          <div class="hp-bar"><div class="hp-ghost" id="hp-ghost"></div><div class="hp-fill" id="hp-fill"></div><b id="hp-num"></b></div>
        </div>
        <div class="mis" id="mis"></div>
        <button class="wep-btn" id="open-menu">Menú</button>
      </div>
      <div class="controls ${R?"lefty":""}">
        <div class="track" id="track">
          <div class="track-hint">Arrastrá para moverte</div>
          <div class="stick-base" id="stick-base"><div class="stick-knob" id="stick-knob"></div></div>
          <div class="caido"><div>Caíste<small id="caido-txt">Esperá a un compañero</small></div></div>
        </div>
        <div class="botones">
          <button class="act-btn" id="btn-ult">DEFINITIVA<small id="ult-txt">Cargando</small><i id="ult-fill"></i></button>
          <button class="act-btn ready" id="btn-dash">ESQUIVE<small>Rompe paredes rajadas</small></button>
        </div>
      </div>
    </div>
    ${C?`
    <div class="modal"><div class="modal-card">
      <div class="title" style="margin-bottom:16px">${ee(e.name)}</div>
      ${qe(e)}
      ${t&&c?`<div class="label" style="margin-top:8px">Ajustes del proyector</div>${be(c)}`:""}
      <button class="btn on" id="m-resume">Seguir</button>
      <button class="btn" id="m-guia">Guía</button>
      ${t?'<button class="btn" id="m-again">Reiniciar partida</button><button class="btn" id="m-lobby">Volver a la sala</button><button class="btn danger" id="m-exit">Cerrar en el proyector</button>':""}
    </div></div>`:""}`;const a=document.getElementById("track"),i=document.getElementById("stick-base"),n=document.getElementById("stick-knob"),l=56;let r=null,b=0,v=0;const o=s=>{let $=s.clientX-b,p=s.clientY-v;const m=Math.hypot($,p);m>l&&(b+=$/m*(m-l),v+=p/m*(m-l),$=$/m*l,p=p/m*l,d());const I=m<6;z=I?0:$/l,F=I?0:p/l,n.style.transform=`translate(${$}px,${p}px)`},d=()=>{const s=a.getBoundingClientRect();i.style.transform=`translate(${b-s.left}px,${v-s.top}px)`};a.addEventListener("pointerdown",s=>{s.preventDefault(),r===null&&(r=s.pointerId,a.setPointerCapture(s.pointerId),b=s.clientX,v=s.clientY,d(),a.classList.add("on"),o(s))}),a.addEventListener("pointermove",s=>{s.pointerId===r&&(s.preventDefault(),o(s))});const h=s=>{s.pointerId===r&&(r=null,z=F=0,a.classList.remove("on"),ae())};a.addEventListener("pointerup",h),a.addEventListener("pointercancel",h);const x=(s,$,p)=>{const m=document.getElementById(s);m.addEventListener("pointerdown",I=>{I.preventDefault(),$(!0),m.classList.add("on"),U(p),ae(),setTimeout(()=>{$(!1),m.classList.remove("on")},120)})};x("btn-dash",s=>{ue=s},20),x("btn-ult",s=>{ve=s},40);const y=(s,$)=>{const p=document.getElementById(s);p&&(p.onclick=$)},S=s=>()=>{C=s,E="",L()};y("open-menu",S(!0)),he(),y("m-resume",S(!1)),y("m-again",()=>{C=!1,g({a:"again"})}),y("m-lobby",()=>{C=!1,g({a:"lobby"})}),y("m-guia",Q),y("m-exit",()=>{C=!1,g({a:"exit"})})}let de="";function Ve(e){const t=document.getElementById("hp-fill");if(t){const d=e.hp/e.maxHp;t.style.width=`${Math.max(0,Math.min(100,d*100))}%`,t.style.background=e.downed?"var(--caido)":d>.4?"var(--ok)":"var(--peligro)";const h=document.getElementById("hp-ghost");h&&(h.style.width=t.style.width);const x=document.getElementById("hp-num");x&&(x.textContent=`${Math.max(0,e.hp)} / ${e.maxHp}`)}const a=document.getElementById("pad");a&&a.classList.toggle("down",e.downed),e.downed&&!ie&&U(200),ie=e.downed;const i=document.getElementById("caido-txt");i&&e.downed&&(i.textContent=e.back?`Un compañero te levanta, o volvés solo en ${e.back} s`:"Esperá a un compañero");const n=document.getElementById("btn-dash");if(n){n.classList.toggle("ready",e.dashReady);const d=n.querySelector("small");d&&(d.textContent=e.dashReady?"Rompe paredes rajadas":"Recargando")}const l=document.getElementById("btn-ult");l&&l.classList.toggle("ready",e.ult>=1);const r=document.getElementById("ult-fill");r&&(r.style.height=`${Math.round(e.ult*100)}%`);const b=document.getElementById("ult-txt");b&&(b.textContent=e.ult>=1?"¡Lista!":`${Math.round(e.ult*100)}%`);const v=e.skills.map(d=>`${d.id}${d.lv}${d.evo}`).join(),o=document.getElementById("mis");o&&(v!==de||!o.firstChild)&&(de=v,o.innerHTML=e.skills.map(d=>`<span class="${d.evo?"evo":""}" style="background:${q.find(h=>h.id===d.id).color}">${d.lv}</span>`).join(""))}L();
