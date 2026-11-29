const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./gfx-h2aHP8IM.js","./GLTFLoader-9HWn46pz.js","./three-module-Dljb2UHm.js"])))=>i.map(i=>d[i]);
import{c as ba}from"./link-BlOJfVdo.js";import{l as ha}from"./logo-BtF50ysd.js";import{h as $a,g as ga}from"./touch-BGY8oz9L.js";import{H as G,G as ya,R as K,S as P,I as da,F as fa,B as O,a as ja,C as xa,b as ka,D as Ea,c as Ia,d as Sa}from"./protocol-1JzSJKnh.js";import{_ as na}from"./preload-helper-BDBacUwf.js";const wa=[{name:"Bug",text:"El de siempre. Solo no hace nada; de a cincuenta te encierran."},{name:"Ácaro",text:"Chiquito y rápido. Poca vida: cualquier área lo limpia."},{name:"Glitch",text:"Flota y aguanta. Viene mezclado para tapar a los demás."},{name:"Gusano",text:"Lento, enorme y pega fuerte. No lo dejes llegar."},{name:"Troyano",text:"Corre hacia vos y explota. Matalo lejos o esquivá."},{name:"Overflow",text:"Se planta, marca una línea roja y embiste derecho. Salí de la línea."},{name:"Daemon",text:"Un nido quieto que escupe ácaros. Mientras viva, no paran de salir."},{name:"Dorado",text:"No ataca: escapa. Si lo atrapan suelta un cristal Giga."}],Ma=[["Stack Overflow","Salta y aplasta: salí del círculo."],["Race Condition","Rápido, tira en abanico."],["Fork Bomb","Al morir se parte en varios."],["Zero Day","Anillos de tiros y zonas marcadas."],["Phishing","Aparece donde marca el piso, a tu espalda."],["Memory Hog","Te tironea hacia él y suelta un anillo."],["Spaghetti Code","Una fila de explosiones que avanza hacia vos."],["Cryptominer","Embiste y deja el piso minado."]],J=[{id:"jugar",name:"Jugar",html:()=>`
      <p>Vos solo te movés: <b>los ataques salen solos</b> hacia el bicho más cercano. Ganar es pararse bien, juntar experiencia y elegir buenas mejoras.</p>
      ${u("var(--hueso)","Trackpad","Arrastrá el dedo para moverte. El centro te sigue.")}
      ${u("var(--hueso)","Esquive","Un impulso corto sin recibir daño. Rompe paredes rajadas: atrás hay secretos.")}
      ${u("var(--cinta)","Definitiva","Se carga matando. Cada personaje tiene la suya.")}
      ${u("var(--peligro)","Piso rojo","Todo lo que va a doler se marca antes en el piso. Salí del dibujo.")}
      ${u("var(--ok)","Caídos","Parate al lado de un compañero caído para levantarlo. Jugando solo tenés un respaldo por sector.")}
      <h3>Personajes</h3>
      ${G.map(a=>u("var(--cinta)",`${a.name} · ${a.role}`,`${a.passive}. Vida ${a.hp}.`)).join("")}`},{id:"xp",name:"Experiencia",html:()=>`
      <p>Los bichos sueltan cristales. La experiencia es <b>de todo el equipo</b>: al subir de nivel cada uno elige una mejora. El color dice cuánto vale.</p>
      ${ya.map(a=>u(a.color,a.name,a.text,"gema")).join("")}
      ${u("#ff5068","Vida","El cristal rojo no da experiencia: cura al que lo junta.","gema")}
      <p>Si ves un violeta o un dorado tirado, vale la pena desviarse.</p>`},{id:"mejoras",name:"Mejoras",html:()=>`
      <p>Cada carta tiene una rareza. Cuanto más rara, más fuerte llega.</p>
      ${K.map(a=>u(a.color,a.name,a.power?`Habilidades: +${Math.round(a.power*100)}% de daño para siempre. Objetos: valen ${a.points} puntos.`:"La carta base.")).join("")}
      ${u("var(--hueso)","Evolución","La da el jefe de cada sector: transforma una habilidad que ya tenés.")}
      ${u("var(--cinta)","Contrato",`Tener la habilidad y el objeto del mismo sponsor: esa habilidad pega ${Math.round(xa*100)}% más.`)}
      <h3>Habilidades</h3>
      ${P.map(a=>u(a.color,`${a.name} · ${a.sponsor}`,`${a.desc}. Evoluciona a <b>${a.evo}</b>: ${a.evoDesc.toLowerCase()}.`)).join("")}
      <h3>Objetos</h3>
      ${da.map(a=>u("var(--tenue)",`${a.name} · ${a.sponsor}`,`${a.text.replace("#",String(a.amount))} por punto. ${fa[a.sponsor]||""}`)).join("")}`},{id:"bichos",name:"Bichos",html:()=>`
      ${wa.map(a=>u("var(--peligro)",a.name,a.text)).join("")}
      <h3>Minijefes</h3>
      <p>Cada tanto aparece uno al azar, con su maña. Sueltan un cristal Mega o Giga y vida.</p>
      ${Ma.map(a=>u("var(--cinta)",a[0],a[1])).join("")}`},{id:"jefes",name:"Jefes",html:()=>`
      <p>Cada sector despierta a <b>uno de dos jefes, al azar</b>: no hay dos partidas iguales.</p>
      ${Object.keys(O).map(a=>u("var(--peligro)",`${O[a].name} · sector ${O[a].sector+1}`,O[a].hint)).join("")}
      <h3>Incidentes</h3>
      <p>Del sector 2 en adelante, cada sector llega con un incidente al azar.</p>
      ${ja.map(a=>u("var(--cinta)",a.name,`${a.desc}.`)).join("")}`}];function u(a,t,e,i=""){return`<div class="g-fila ${i}" style="--c:${a}"><i></i><div><b>${t}</b><span>${e}</span></div></div>`}let f=null,oa="jugar";function Q(){f||(f=document.createElement("div"),f.className="guia",document.body.appendChild(f));const a=()=>{const t=J.find(e=>e.id===oa)||J[0];f.innerHTML=`
      <div class="g-cab"><div><span class="tag">Data Center 2.0</span><div class="title">Guía</div></div><button class="btn" id="g-cerrar">Cerrar</button></div>
      <div class="g-tabs">${J.map(e=>`<button class="btn ${e.id===t.id?"on":""}" data-tab="${e.id}">${e.name}</button>`).join("")}</div>
      <div class="g-cuerpo">${t.html()}</div>`,f.querySelectorAll("[data-tab]").forEach(e=>{e.onclick=()=>{oa=e.dataset.tab,a()}}),f.querySelector("#g-cerrar").onclick=()=>{f.classList.remove("abierta")}};a(),f.classList.add("abierta")}function Ca(){const a=document.createElement("canvas");a.className="vitrina-lienzo";let t="dev",e=5017087,i=null;return Promise.all([na(()=>import("./three-module-Dljb2UHm.js"),[],import.meta.url),na(()=>import("./gfx-h2aHP8IM.js"),__vite__mapDeps([0,1,2]),import.meta.url)]).then(([o,l])=>{const r=new o.WebGLRenderer({canvas:a,antialias:!0,alpha:!0});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));const b=new o.Scene,m=new o.PerspectiveCamera(30,1,.1,50);m.position.set(0,1.9,6.2),m.lookAt(0,1,0),l.UNIFORMS.uReach.value=1e4;const n=new o.Group;b.add(n);const v=new o.Mesh(new o.RingGeometry(.95,1.08,40).rotateX(-Math.PI/2),new o.MeshBasicMaterial({color:e,transparent:!0,opacity:.9}));v.position.y=.02,b.add(v);let g=null,I=null,y=null,S=null,s=0;l.loadModels().then(h=>{i=()=>{for(;n.children.length;)n.remove(n.children[0]);const A=l.modelMaterial(0,e),x=B=>{const D=`hero_${t}_${B}`,w=new o.Mesh(h.geo[D],A);return w.position.copy(h.pivot[D]),n.add(w),w};x("body"),y=x("armL"),S=x("armR"),g=x("legL"),I=x("legR"),v.material.color.setHex(e),s=1},i();let p=performance.now(),c=0;const E=A=>{if(requestAnimationFrame(E),!a.isConnected||!a.clientWidth){p=A;return}const x=Math.min(.05,(A-p)/1e3);p=A,c+=x;const B=a.clientWidth,D=a.clientHeight;a.width!==Math.round(B*r.getPixelRatio())&&(r.setSize(B,D,!1),m.aspect=B/D,m.updateProjectionMatrix()),s=Math.max(0,s-x*3),n.rotation.y=c*(Math.PI*2/5);const w=1.45*(1+s*s*.18);n.scale.set(w,1.45*(1-s*s*.1),w),n.position.y=Math.abs(Math.sin(c*6.5))*.07;const q=Math.sin(c*6.5)*.7;g&&I&&y&&S&&(g.rotation.x=q,I.rotation.x=-q,y.rotation.x=-q*.8,S.rotation.x=q*.8),l.UNIFORMS.uTime.value=c,r.render(b,m)};requestAnimationFrame(E)}).catch(()=>{})}).catch(()=>{}),{canvas:a,show(o,l){o===t&&l===e||(t=o,e=l,i&&i())}}}$a();ga();const ta=new URLSearchParams(location.hash.slice(1));var ra;const Y=(ra=ta.get("r"))!=null?ra:"",La=ta.get("c")==="1",j=document.getElementById("app"),Z=a=>`#${a.toString(16).padStart(6,"0")}`,aa=a=>a.replace(/[&<>"']/g,t=>`&#${t.charCodeAt(0)};`),W=(a,t)=>{try{localStorage.setItem(a,t)}catch{}},U=a=>{navigator.vibrate&&navigator.vibrate(a)};let T=null,X=sessionStorage.getItem(`gd.enjambre.k.${Y}`)||"",V=ta.get("n")||localStorage.getItem("gd.jname")||"",N=localStorage.getItem("gd.enjambre.lefty")==="1",d=null,H=!1,M=!1,k="",R="",z=0,F=0,ca=!1,ma=!1,ia=!1,_=null;const ua=ba(()=>({t:"join",room:Y,name:V||"Jugador",key:X}),a=>{if(a.t==="joined"){T=a.id,X=a.key,V||(V=a.name);try{sessionStorage.setItem(`gd.enjambre.k.${Y}`,X)}catch{}const t=localStorage.getItem("gd.enjambre.hero");t&&$({a:"hero",hero:t}),L()}else a.t==="all"&&(d=a.d,L())},a=>{H=a,L()});function $(a){ua.send({t:"cmd",d:a})}function ea(){!d||d.phase!=="play"||ua.send({t:"in",s:0,x:Math.round(z*100)/100,y:Math.round(F*100)/100,b:0,n:ca?1:0,k:ma?1:0})}setInterval(ea,40);function Ta(){if(!(!d||T===null))return d.seats.find(a=>a.id===T)}function va(a){const t=a.settings||Sa,e=(i,o,l,r)=>`<button class="btn chico ${r?"on":""}" data-set="${i}" data-v="${o}">${l}</button>`;return`
    <div class="ajuste"><span>Volumen</span><div class="vol">
      <button class="btn chico" data-set="vol" data-v="${Math.max(0,t.vol-1)}">−</button>
      <div class="vol-bar">${[1,2,3,4,5,6,7,8,9,10].map(i=>`<i class="${i<=t.vol?"on":""}" data-set="vol" data-v="${i}"></i>`).join("")}</div>
      <button class="btn chico" data-set="vol" data-v="${Math.min(10,t.vol+1)}">+</button>
    </div></div>
    <div class="ajuste"><span>Temblor de cámara</span><div>${e("shake",0,"No",t.shake===0)}${e("shake",1,"Poco",t.shake===1)}${e("shake",2,"Normal",t.shake===2)}</div></div>
    <div class="ajuste"><span>Números de daño</span><div>${e("nums",1,"Sí",t.nums)}${e("nums",0,"No",!t.nums)}</div></div>
    <div class="ajuste"><span>Cuadros por segundo</span><div>${e("fps",1,"Ver",t.fps)}${e("fps",0,"Ocultar",!t.fps)}</div></div>`}function pa(){j.querySelectorAll("[data-set]").forEach(a=>{a.onclick=()=>$({a:"set",k:a.dataset.set,v:Number(a.dataset.v)})})}function Aa(a){const t=a.stats,e=(i,o)=>`<div><small>${i}</small><b>${o}</b></div>`;return`
    <div class="hoja">${t?e("Daño",`${t.dmg}%`)+e("Ritmo",`${t.rate}%`)+e("Área",`${t.area}%`)+e("Velocidad",`${t.speed}%`)+e("Crítico",`${t.crit}%`)+e("Armadura",`${t.armor}%`):""}</div>
    ${a.skills.map(i=>{const o=P.find(r=>r.id===i.id),l=Math.round((i.pow+(i.contract?.25:0))*100);return`<div class="linea" style="--c:${o.color}"><b>${i.evo?o.evo:o.name}</b><small>${o.sponsor} · nivel ${i.lv}${l?` · +${l}% daño`:""}${i.contract?" · contrato":""}</small></div>`}).join("")}
    ${a.items.map(i=>{const o=da.find(l=>l.id===i.id);return`<div class="linea obj"><b>${o.name}</b><small>${o.sponsor} · nivel ${i.lv}</small></div>`}).join("")}`}function C(a){return G.find(t=>t.id===a)||G[0]}function sa(a){const t=C(a).start;return P.find(e=>e.id===t)||P[0]}function Ba(a,t){const e=Ia(a);if(!e)return"";const i=K[a.rarity]||K[0],o=a.kind==="evo"?"Evolución":i.name;return`<button class="cardx r${a.rarity}${a.kind==="evo"?" evo":""}" data-card="${t}" style="--c:${e.color};--r:${i.color}">
    <small><span>${e.from}</span><i>${o}</i></small><b>${e.title}</b>${e.desc}
    ${e.bonus?`<em>${e.bonus}</em>`:""}<u>${e.why}</u></button>`}function L(){if(!d){k="wait",j.innerHTML=`<div class="screen"><div class="box"><span class="tag">Data Center 2.0</span><div class="title">Enjambre</div><div style="margin-top:8px;opacity:.75">${H?"Entrando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}document.body.classList.toggle("playing",d.phase==="play");const a=Ta(),t=T!==null&&d.lead===T;if(d.phase==="play"&&a){const e=M?`play|${JSON.stringify(d.settings)}|${a.skills.length}|${a.items.length}`:"play";k!==e&&(k=e,Na(a,t)),Ra(a);return}if(d.phase==="pick"&&a){k="pick";const e=d.pickWhy==="cofre"?"Cofre escondido · épicas o mejores":d.pickWhy==="token"?"Cayó el jefe":`Nivel ${d.level}`,i=`pick|${a.picked}|${JSON.stringify(a.cards)}|${a.rerolls}`;if(i!==R){R=i,U(30),j.innerHTML=`
        <div class="screen">
          <div class="head" style="display:flex;justify-content:space-between;align-items:center">
            <div><span class="tag">${e}</span><div class="title">Elegí tu mejora</div></div>
            <div class="badge" id="pick-time">${d.pickTime} s</div>
          </div>
          ${a.picked?'<div class="box" style="text-align:center;font-size:var(--f4)">Listo. Esperando al resto…</div>':`<div class="cards">${a.cards.map(Ba).join("")}</div>
               <button class="btn" id="reroll" ${a.rerolls>0?"":'disabled style="opacity:.4"'}>Cambiar cartas (${a.rerolls})</button>`}
        </div>`,j.querySelectorAll("[data-card]").forEach(l=>{l.onclick=()=>{U(15),j.querySelectorAll("[data-card]").forEach(r=>r.classList.add(r===l?"elegida":"fuera")),$({a:"pick",i:Number(l.dataset.card)})}});const o=document.getElementById("reroll");o&&(o.onclick=()=>$({a:"reroll"}))}else{const o=document.getElementById("pick-time");o&&(o.textContent=`${d.pickTime} s`)}return}R="",Da(a,t)}function Da(a,t){const e=d,i=`${e.phase}|${t}|${H}|${e.difficulty}|${a?`${a.hero}${a.name}${a.color}`:"x"}|${e.seats.length}|${N}|${JSON.stringify(e.settings)}`;if(k==="lobby"&&i===R||k==="lobby"&&document.activeElement&&document.activeElement.id==="name-in")return;k="lobby",R=i;const o=e.phase==="over"||e.phase==="won",l=!a&&T!==null;j.innerHTML=`
    <div class="screen">
      <header>
        <img src="${ha}" alt="galfredev">
        <div class="head-right">
          ${La?'<a class="back-remote" href="/">← Control</a>':""}
          <span class="badge" style="color:${a?Z(a.color):"var(--hueso)"}">${t?"Líder":H?"Conectado":"Sin conexión"}</span>
        </div>
      </header>
      <div class="cabeza"><div><span class="tag">Data Center 2.0 · cooperativo hasta 4</span><div class="title">Enjambre</div></div><button class="btn" id="guia">Guía</button></div>
      ${l?'<div class="box">La sala ya tiene cuatro jugadores. Mirá la partida desde el sillón.</div>':""}
      ${o?`
        <div class="box">
          <div class="label">${e.phase==="won"?"Datacenter recuperado":`Cayeron en ${ka[e.sector].name}`}</div>
          <div style="font-size:var(--f5);margin-bottom:8px">Nivel ${e.level} · ${a?a.kills:0} bajas · ${e.secrets} secretos</div>
          ${t?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:.75">Esperando al líder…</div>'}
        </div>`:""}
      ${a?`
      <div class="box">
        <div class="label">Tu nombre</div>
        <div class="row">
          <input type="text" id="name-in" maxlength="14" value="${aa(a.name)}" placeholder="Tu nombre">
          <button class="btn" id="save-name">Guardar</button>
        </div>
      </div>`:""}
      ${a&&e.phase==="lobby"?`
      <div class="box vitrina" style="--c:${Z(a.color)}">
        <div class="vitrina-arriba">
          <div class="vitrina-marco" id="vitrina"></div>
          <div class="vitrina-ficha">
            <div class="label">Tu personaje</div>
            <b>${C(a.hero).name}</b>
            <small>${C(a.hero).role}</small>
            <p>${C(a.hero).passive}</p>
            <div class="vitrina-datos"><span>Vida <b>${C(a.hero).hp}</b></span><span>Paso <b>${C(a.hero).speed}</b></span></div>
            <div class="vitrina-arma" style="--c:${sa(a.hero).color}">Arranca con <b>${sa(a.hero).name}</b></div>
          </div>
        </div>
        <div class="heroes">${G.map(n=>`<button class="hero ${a.hero===n.id?"on":""}" data-hero="${n.id}"><b>${n.name}</b><small>${n.role}</small></button>`).join("")}</div>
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
          <button class="btn ${N?"":"on"}" id="hand-r">Diestro</button>
          <button class="btn ${N?"on":""}" id="hand-l">Zurdo</button>
        </div>
      </div>
      ${t&&e.phase==="lobby"?`
        <div class="box">
          <div class="label">Dificultad</div>
          <div class="row">${Ea.map(n=>`<button class="btn ${e.difficulty===n.id?"on":""}" data-diff="${n.id}">${n.name}</button>`).join("")}</div>
          <button class="btn primary" id="start">Entrar al datacenter</button>
        </div>
        <div class="box">
          <div class="label">Ajustes del proyector</div>
          ${va(e)}
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:e.phase==="lobby"?'<div class="box" style="text-align:center;opacity:.8">Esperando a que el líder arranque…</div>':""}
    </div>`;const r=(n,v)=>{const g=document.getElementById(n);g&&(g.onclick=v)};r("guia",Q),r("guia2",Q);const b=document.getElementById("vitrina");b&&a&&(_||(_=Ca()),_.show(a.hero,a.color),b.appendChild(_.canvas)),r("save-name",()=>{var v;const n=document.getElementById("name-in").value.trim().slice(0,14);n&&(V=n,W("gd.jname",n),(v=document.activeElement)==null||v.blur(),$({a:"name",name:n}))}),j.querySelectorAll("[data-hero]").forEach(n=>{n.onclick=()=>{W("gd.enjambre.hero",n.dataset.hero),$({a:"hero",hero:n.dataset.hero})}}),j.querySelectorAll("[data-diff]").forEach(n=>{n.onclick=()=>$({a:"difficulty",difficulty:n.dataset.diff})});const m=n=>()=>{N=n,W("gd.enjambre.lefty",n?"1":"0"),L()};r("hand-r",m(!1)),r("hand-l",m(!0)),pa(),r("start",()=>$({a:"start"})),r("again",()=>$({a:"again"})),r("to-lobby",()=>$({a:"lobby"})),r("exit-game",()=>$({a:"exit"}))}function Na(a,t){z=F=0,j.innerHTML=`
    <div class="pad" id="pad">
      <div class="hud-bar">
        <div class="hp-wrap">
          <span id="my-name" style="font-size:var(--f3);color:${Z(a.color)}">${aa(a.name)}</span>
          <div class="hp-bar"><div class="hp-ghost" id="hp-ghost"></div><div class="hp-fill" id="hp-fill"></div><b id="hp-num"></b></div>
        </div>
        <div class="mis" id="mis"></div>
        <button class="wep-btn" id="open-menu">Menú</button>
      </div>
      <div class="controls ${N?"lefty":""}">
        <div class="track" id="track">
          <div class="track-hint">Arrastrá para moverte</div>
          <div class="stick-base" id="stick-base"><div class="stick-knob" id="stick-knob"></div></div>
          <div class="caido">Caíste<br>Esperá a un compañero</div>
        </div>
        <div class="botones">
          <button class="act-btn" id="btn-ult">DEFINITIVA<small id="ult-txt">Cargando</small><i id="ult-fill"></i></button>
          <button class="act-btn ready" id="btn-dash">ESQUIVE<small>Rompe paredes rajadas</small></button>
        </div>
      </div>
    </div>
    ${M?`
    <div class="modal"><div class="modal-card">
      <div class="title" style="margin-bottom:16px">${aa(a.name)}</div>
      ${Aa(a)}
      ${t&&d?`<div class="label" style="margin-top:8px">Ajustes del proyector</div>${va(d)}`:""}
      <button class="btn on" id="m-resume">Seguir</button>
      <button class="btn" id="m-guia">Guía</button>
      ${t?'<button class="btn" id="m-again">Reiniciar partida</button><button class="btn" id="m-lobby">Volver a la sala</button><button class="btn danger" id="m-exit">Cerrar en el proyector</button>':""}
    </div></div>`:""}`;const e=document.getElementById("track"),i=document.getElementById("stick-base"),o=document.getElementById("stick-knob"),l=56;let r=null,b=0,m=0;const n=s=>{let h=s.clientX-b,p=s.clientY-m;const c=Math.hypot(h,p);c>l&&(b+=h/c*(c-l),m+=p/c*(c-l),h=h/c*l,p=p/c*l,v());const E=c<6;z=E?0:h/l,F=E?0:p/l,o.style.transform=`translate(${h}px,${p}px)`},v=()=>{const s=e.getBoundingClientRect();i.style.transform=`translate(${b-s.left}px,${m-s.top}px)`};e.addEventListener("pointerdown",s=>{s.preventDefault(),r===null&&(r=s.pointerId,e.setPointerCapture(s.pointerId),b=s.clientX,m=s.clientY,v(),e.classList.add("on"),n(s))}),e.addEventListener("pointermove",s=>{s.pointerId===r&&(s.preventDefault(),n(s))});const g=s=>{s.pointerId===r&&(r=null,z=F=0,e.classList.remove("on"),ea())};e.addEventListener("pointerup",g),e.addEventListener("pointercancel",g);const I=(s,h,p)=>{const c=document.getElementById(s);c.addEventListener("pointerdown",E=>{E.preventDefault(),h(!0),c.classList.add("on"),U(p),ea(),setTimeout(()=>{h(!1),c.classList.remove("on")},120)})};I("btn-dash",s=>{ca=s},20),I("btn-ult",s=>{ma=s},40);const y=(s,h)=>{const p=document.getElementById(s);p&&(p.onclick=h)},S=s=>()=>{M=s,k="",L()};y("open-menu",S(!0)),pa(),y("m-resume",S(!1)),y("m-again",()=>{M=!1,$({a:"again"})}),y("m-lobby",()=>{M=!1,$({a:"lobby"})}),y("m-guia",Q),y("m-exit",()=>{M=!1,$({a:"exit"})})}let la="";function Ra(a){const t=document.getElementById("hp-fill");if(t){const n=a.hp/a.maxHp;t.style.width=`${Math.max(0,Math.min(100,n*100))}%`,t.style.background=a.downed?"var(--caido)":n>.4?"var(--ok)":"var(--peligro)";const v=document.getElementById("hp-ghost");v&&(v.style.width=t.style.width);const g=document.getElementById("hp-num");g&&(g.textContent=`${Math.max(0,a.hp)} / ${a.maxHp}`)}const e=document.getElementById("pad");e&&e.classList.toggle("down",a.downed),a.downed&&!ia&&U(200),ia=a.downed;const i=document.getElementById("btn-dash");i&&i.classList.toggle("ready",a.dashReady);const o=document.getElementById("btn-ult");o&&o.classList.toggle("ready",a.ult>=1);const l=document.getElementById("ult-fill");l&&(l.style.width=a.ult>=1?"0":`${Math.round(a.ult*100)}%`);const r=document.getElementById("ult-txt");r&&(r.textContent=a.ult>=1?"¡Lista!":`${Math.round(a.ult*100)}%`);const b=a.skills.map(n=>`${n.id}${n.lv}${n.evo}`).join(),m=document.getElementById("mis");m&&(b!==la||!m.firstChild)&&(la=b,m.innerHTML=a.skills.map(n=>`<span class="${n.evo?"evo":""}" style="background:${P.find(v=>v.id===n.id).color}">${n.lv}</span>`).join(""))}L();
