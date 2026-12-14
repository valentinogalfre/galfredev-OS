const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./gfx-9XdkTZw_.js","./GLTFLoader-9HWn46pz.js","./three-module-Dljb2UHm.js"])))=>i.map(i=>d[i]);
import"./tarjeta-dqOH7a-h.js";import{h as Ce,g as Le,c as Me,e as Te}from"./touch-BhpeFEoA.js";import{c as Ae,b as Be,e as Pe}from"./compartir-BRrRblac.js";import{H as ee,G as qe,R as le,S as W,I as Ee,F as De,B as Q,a as Re,C as Ne,b as Oe,D as _e,c as ze,d as Ve}from"./protocol-CdGjlV-R.js";import{_ as he}from"./preload-helper-BDBacUwf.js";const Fe={null:"A media vida deja una cadena de explosiones. Salí de costado.",loop:"Cada ocho segundos invierte el giro. Pasá por una de las dos aberturas.",leak:"Tras la primera marca explota otra hacia el jefe. Esquivá hacia afuera.",gc:"La succión termina antes del golpe. Seguí corriendo hasta salir del círculo.",nodo:"Los barridos alternan filas y columnas. Cruzá por donde ya explotó.",ransom:"Al aterrizar dispara un anillo con dos salidas. Sin escudo se queda quieto.",kernel:"En la segunda fase, cruzá el barrido y salí de la embestida. Al final alterná de lado."},Ge=[{name:"Bug",text:"El de siempre. Solo no hace nada; de a cincuenta te encierran."},{name:"Ácaro",text:"Chiquito y rápido. Poca vida: cualquier área lo limpia."},{name:"Glitch",text:"Flota y aguanta. Viene mezclado para tapar a los demás."},{name:"Gusano",text:"Lento, enorme y pega fuerte. No lo dejes llegar."},{name:"Troyano",text:"Corre hacia vos y explota. Matalo lejos o esquivá."},{name:"Overflow",text:"Se planta, marca una línea roja y embiste derecho. Salí de la línea."},{name:"Daemon",text:"Un nido quieto que escupe ácaros. Mientras viva, no paran de salir."},{name:"Dorado",text:"No ataca: escapa. Si lo atrapan suelta un cristal Giga."}],Ue=[["Stack Overflow","Salta y aplasta: salí del círculo."],["Race Condition","Rápido, tira en abanico."],["Fork Bomb","Al morir se parte en varios."],["Zero Day","Anillos de tiros y zonas marcadas."],["Phishing","Aparece donde marca el piso, a tu espalda."],["Memory Hog","Te tironea hacia él y suelta un anillo."],["Spaghetti Code","Una fila de explosiones que avanza hacia vos."],["Cryptominer","Embiste y deja el piso minado."]],oe=[{id:"jugar",name:"Jugar",html:()=>`
      <p>Vos solo te movés: <b>los ataques salen solos</b> hacia el bicho más cercano. Ganar es pararse bien, juntar experiencia y elegir buenas mejoras.</p>
      ${v("var(--hueso)","Trackpad","Arrastrá el dedo para moverte. El centro te sigue.")}
      ${v("var(--hueso)","Esquive","Un impulso corto sin recibir daño. Rompe paredes rajadas: atrás hay secretos.")}
      ${v("var(--cinta)","Definitiva","Se carga matando. Cada personaje tiene la suya.")}
      ${v("var(--peligro)","Piso rojo","Todo lo que va a doler se marca antes en el piso. Salí del dibujo.")}
      ${v("var(--ok)","Caídos","Parate al lado de un compañero caído para levantarlo; lo que avanzaste no se pierde si te corrés. Si nadie llega, se reinicia solo con poca vida (25 s en normal, 60 en difícil, 90 en pesadilla). Jugando solo tenés un respaldo por sector.")}
      <h3>Personajes</h3>
      ${ee.map(e=>v("var(--cinta)",`${e.name} · ${e.role}`,`${e.passive}. Vida ${e.hp}.`)).join("")}`},{id:"xp",name:"Experiencia",html:()=>`
      <p>Los bichos sueltan cristales. La experiencia es <b>de todo el equipo</b>: al subir de nivel cada uno elige una mejora. El color dice cuánto vale.</p>
      ${qe.map(e=>v(e.color,e.name,e.text,"gema")).join("")}
      ${v("#ff5068","Vida","El cristal rojo no da experiencia: cura al que lo junta.","gema")}
      <p>Si ves un violeta o un dorado tirado, vale la pena desviarse.</p>`},{id:"mejoras",name:"Mejoras",html:()=>`
      <p>Cada carta tiene una rareza. Cuanto más rara, más fuerte llega.</p>
      ${le.map(e=>v(e.color,e.name,e.power?`Habilidades: +${Math.round(e.power*100)}% de daño para siempre. Objetos: valen ${e.points} puntos.`:"La carta base.")).join("")}
      ${v("var(--hueso)","Evolución","La da el jefe de cada sector: transforma una habilidad que ya tenés.")}
      ${v("var(--cinta)","Contrato",`Tener la habilidad y el objeto del mismo sponsor: esa habilidad pega ${Math.round(Ne*100)}% más.`)}
      <h3>Habilidades</h3>
      ${W.map(e=>v(e.color,`${e.name} · ${e.sponsor}`,`${e.desc}. Evoluciona a <b>${e.evo}</b>: ${e.evoDesc.toLowerCase()}.`)).join("")}
      <h3>Objetos</h3>
      ${Ee.map(e=>v("var(--tenue)",`${e.name} · ${e.sponsor}`,`${e.text.replace("#",String(e.amount))} por punto. ${De[e.sponsor]||""}`)).join("")}`},{id:"bichos",name:"Bichos",html:()=>`
      ${Ge.map(e=>v("var(--peligro)",e.name,e.text)).join("")}
      <h3>Minijefes</h3>
      <p>Cada tanto aparece uno al azar, con su maña. Sueltan un cristal Mega o Giga y vida.</p>
      ${Ue.map(e=>v("var(--cinta)",e[0],e[1])).join("")}`},{id:"jefes",name:"Jefes",html:()=>`
      <p>Los tres primeros sectores sortean <b>uno de dos jefes</b>. En el último te espera Kernel Panic.</p>
      ${Object.keys(Q).map(e=>v("var(--peligro)",`${Q[e].name} · sector ${Q[e].sector+1}`,Q[e].hint+" "+(Fe[e]||""))).join("")}
      <h3>Incidentes</h3>
      <p>Del sector 2 en adelante, cada sector llega con un incidente al azar.</p>
      ${Re.map(e=>v("var(--cinta)",e.name,`${e.desc}.`)).join("")}`}];function v(e,t,a,n=""){return`<div class="g-fila ${n}" style="--c:${e}"><i></i><div><b>${t}</b><span>${a}</span></div></div>`}let L=null,$e="jugar";function re(){L||(L=document.createElement("div"),L.className="guia",document.body.appendChild(L));const e=()=>{const t=oe.find(a=>a.id===$e)||oe[0];L.innerHTML=`
      <div class="g-cab"><div><span class="tag">Data Center 2.0</span><div class="title">Guía</div></div><button class="btn" id="g-cerrar">Cerrar</button></div>
      <div class="g-tabs">${oe.map(a=>`<button class="btn ${a.id===t.id?"on":""}" data-tab="${a.id}">${a.name}</button>`).join("")}</div>
      <div class="g-cuerpo">${t.html()}</div>`,L.querySelectorAll("[data-tab]").forEach(a=>{a.onclick=()=>{$e=a.dataset.tab,e()}}),L.querySelector("#g-cerrar").onclick=()=>{L.classList.remove("abierta")}};e(),L.classList.add("abierta")}function He(){const e=document.createElement("canvas");e.className="vitrina-lienzo";let t="dev",a=5017087,n=null;return Promise.all([he(()=>import("./three-module-Dljb2UHm.js"),[],import.meta.url),he(()=>import("./gfx-9XdkTZw_.js"),__vite__mapDeps([0,1,2]),import.meta.url)]).then(([i,l])=>{const r=new i.WebGLRenderer({canvas:e,antialias:!0,alpha:!0});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));const c=new i.Scene,$=new i.PerspectiveCamera(30,1,.1,50);$.position.set(0,1.9,6.2),$.lookAt(0,1,0),l.UNIFORMS.uReach.value=1e4;const o=new i.Group;c.add(o);const d=new i.Mesh(new i.RingGeometry(.95,1.08,40).rotateX(-Math.PI/2),new i.MeshBasicMaterial({color:a,transparent:!0,opacity:.9}));d.position.y=.02,c.add(d);let m=null,x=null,M=null,O=null,w=0;l.loadModels().then(H=>{n=()=>{for(;o.children.length;)o.remove(o.children[0]);const q=l.modelMaterial(0,a),E=g=>{const A=`hero_${t}_${g}`,C=new i.Mesh(H.geo[A],q);return C.position.copy(H.pivot[A]),o.add(C),C};E("body"),M=E("armL"),O=E("armR"),m=E("legL"),x=E("legR"),d.material.color.setHex(a),w=1},n();let P=performance.now(),T=0;const X=q=>{if(requestAnimationFrame(X),!e.isConnected||!e.clientWidth){P=q;return}const E=Math.min(.05,(q-P)/1e3);P=q,T+=E;const g=e.clientWidth,A=e.clientHeight;e.width!==Math.round(g*r.getPixelRatio())&&(r.setSize(g,A,!1),$.aspect=g/A,$.updateProjectionMatrix()),w=Math.max(0,w-E*3),o.rotation.y=T*(Math.PI*2/5);const C=1.45*(1+w*w*.18);o.scale.set(C,1.45*(1-w*w*.1),C),o.position.y=Math.abs(Math.sin(T*6.5))*.07;const s=Math.sin(T*6.5)*.7;m&&x&&M&&O&&(m.rotation.x=s,x.rotation.x=-s,M.rotation.x=-s*.8,O.rotation.x=s*.8),l.UNIFORMS.uTime.value=T,r.render(c,$)};requestAnimationFrame(X)}).catch(()=>{})}).catch(()=>{}),{canvas:e,show(i,l){i===t&&l===a||(t=i,a=l,n&&n())}}}Ce();Le();const pe=new URLSearchParams(location.hash.slice(1));var xe;const de=(xe=pe.get("r"))!=null?xe:"",Je=pe.get("c")==="1",y=document.getElementById("app"),ce=e=>`#${e.toString(16).padStart(6,"0")}`,ue=e=>e.replace(/[&<>"']/g,t=>`&#${t.charCodeAt(0)};`),ie=(e,t)=>{try{localStorage.setItem(e,t)}catch{}},ae=e=>{navigator.vibrate&&navigator.vibrate(e)};let G=null,se=sessionStorage.getItem(`gd.enjambre.k.${de}`)||"",Z=pe.get("n")||localStorage.getItem("gd.jname")||"",K=localStorage.getItem("gd.enjambre.lefty")==="1",p=null,U=!1,S=!1,B="",V="",D=0,R=0,je=!1,ke=!1,te=!1,Y=null,I=()=>{};window.addEventListener("blur",()=>I());window.addEventListener("pagehide",()=>I());window.addEventListener("orientationchange",()=>I());document.addEventListener("visibilitychange",()=>{document.hidden&&I()});const we=Ae(()=>({t:"join",room:de,name:Z||"Jugador",key:se}),e=>{if(e.t==="joined"){G=e.id,se=e.key,Z||(Z=e.name);try{sessionStorage.setItem(`gd.enjambre.k.${de}`,se)}catch{}const t=localStorage.getItem("gd.enjambre.hero");t&&f({a:"hero",hero:t}),F()}else e.t==="all"&&(p=e.d,F())},e=>{e||I(),U=e,me="",F()});function f(e){we.send({t:"cmd",d:e})}let me="",fe=0;function N(){if(!U||!p||p.phase!=="play")return;const e=Math.round(D*100)/100,t=Math.round(R*100)/100,a=je?1:0,n=ke?1:0,i=`${e},${t},${a},${n}`,l=Date.now();i===me&&l-fe<240||(me=i,fe=l,we.send({t:"in",s:0,x:e,y:t,b:0,n:a,k:n}))}setInterval(N,40);function Ke(){if(!(!p||G===null))return p.seats.find(e=>e.id===G)}function Se(e){const t=e.settings||Ve,a=(n,i,l,r)=>`<button class="btn chico ${r?"on":""}" data-set="${n}" data-v="${i}">${l}</button>`;return`
    <div class="ajuste"><span>Volumen</span><div class="vol">
      <button class="btn chico" data-set="vol" data-v="${Math.max(0,t.vol-1)}">−</button>
      <div class="vol-bar">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<i class="${n<=t.vol?"on":""}" data-set="vol" data-v="${n}"></i>`).join("")}</div>
      <button class="btn chico" data-set="vol" data-v="${Math.min(10,t.vol+1)}">+</button>
    </div></div>
    <div class="ajuste"><span>Temblor de cámara</span><div>${a("shake",0,"No",t.shake===0)}${a("shake",1,"Poco",t.shake===1)}${a("shake",2,"Normal",t.shake===2)}</div></div>
    <div class="ajuste"><span>Números de daño</span><div>${a("nums",1,"Sí",t.nums)}${a("nums",0,"No",!t.nums)}</div></div>
    <div class="ajuste"><span>Cuadros por segundo</span><div>${a("fps",1,"Ver",t.fps)}${a("fps",0,"Ocultar",!t.fps)}</div></div>`}function Ie(){y.querySelectorAll("[data-set]").forEach(e=>{e.onclick=()=>f({a:"set",k:e.dataset.set,v:Number(e.dataset.v)})})}function We(e){const t=e.stats,a=(n,i)=>`<div><small>${n}</small><b>${i}</b></div>`;return`
    <div class="hoja">${t?a("Daño",`${t.dmg}%`)+a("Ritmo",`${t.rate}%`)+a("Área",`${t.area}%`)+a("Velocidad",`${t.speed}%`)+a("Crítico",`${t.crit}%`)+a("Armadura",`${t.armor}%`):""}</div>
    ${e.skills.map(n=>{const i=W.find(r=>r.id===n.id),l=Math.round((n.pow+(n.contract?.25:0))*100);return`<div class="linea" style="--c:${i.color}"><b>${n.evo?i.evo:i.name}</b><small>${i.sponsor} · nivel ${n.lv}${l?` · +${l}% daño`:""}${n.contract?" · contrato":""}</small></div>`}).join("")}
    ${e.items.map(n=>{const i=Ee.find(l=>l.id===n.id);return`<div class="linea obj"><b>${i.name}</b><small>${i.sponsor} · nivel ${n.lv}</small></div>`}).join("")}`}function z(e){return ee.find(t=>t.id===e)||ee[0]}function ge(e){const t=z(e).start;return W.find(a=>a.id===t)||W[0]}function Xe(e,t){const a=ze(e);if(!a)return"";const n=le[e.rarity]||le[0],i=e.kind==="evo"?"Evolución":n.name;return`<button class="cardx r${e.rarity}${e.kind==="evo"?" evo":""}" data-card="${t}" style="--c:${a.color};--r:${n.color}">
    <small><span>${a.from}</span><i>${i}</i></small><b>${a.title}</b>${a.desc}
    ${a.bonus?`<em>${a.bonus}</em>`:""}<u>${a.why}</u></button>`}function F(){if(!p){B="wait",y.innerHTML=`<div class="screen"><div class="box"><span class="tag">Data Center 2.0</span><div class="title">Enjambre</div><div style="margin-top:8px;opacity:.75">${U?"Entrando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}const e=Ke(),t=p.phase==="play"&&!!e;document.body.classList.toggle("playing",t&&!S),t||(I(),I=()=>{},S=!1,te=!1);const a=G!==null&&p.lead===G;if(t&&e){V="";const n=S?`play|${JSON.stringify(p.settings)}|${e.skills.length}|${e.items.length}`:"play";B!==n&&(B=n,Ye(e,a)),Ze(e);return}if(p.phase==="pick"&&e){B="pick";const n=p.pickWhy==="cofre"?"Cofre escondido · épicas o mejores":p.pickWhy==="token"?"Cayó el jefe":`Nivel ${p.level}`,i=`pick|${e.picked}|${JSON.stringify(e.cards)}|${e.rerolls}`;if(i!==V){V=i,ae(30),y.innerHTML=`
        <div class="screen">
          <div class="head" style="display:flex;justify-content:space-between;align-items:center">
            <div><span class="tag">${n}</span><div class="title">Elegí tu mejora</div></div>
            <div class="badge" id="pick-time">${p.pickTime} s</div>
          </div>
          ${e.picked?'<div class="box" style="text-align:center;font-size:var(--f4)">Listo. Esperando al resto…</div>':`<div class="cards">${e.cards.map(Xe).join("")}</div>
               <button class="btn" id="reroll" ${e.rerolls>0?"":'disabled style="opacity:.4"'}>Cambiar cartas (${e.rerolls})</button>`}
        </div>`,y.querySelectorAll("[data-card]").forEach(r=>{r.onclick=()=>{ae(15),y.querySelectorAll("[data-card]").forEach(c=>c.classList.add(c===r?"elegida":"fuera")),f({a:"pick",i:Number(r.dataset.card)})}});const l=document.getElementById("reroll");l&&(l.onclick=()=>f({a:"reroll"}))}else{const l=document.getElementById("pick-time");l&&(l.textContent=`${p.pickTime} s`)}return}V="",Qe(e,a)}function Qe(e,t){const a=p,n=`${a.phase}|${t}|${U}|${a.difficulty}|${e?`${e.hero}${e.name}${e.color}`:"x"}|${a.seats.length}|${K}|${JSON.stringify(a.settings)}`;if(B==="lobby"&&n===V||B==="lobby"&&document.activeElement&&document.activeElement.id==="name-in")return;B="lobby",V=n;const i=a.phase==="over"||a.phase==="won",l=!e&&G!==null;y.innerHTML=`
    <div class="screen">
      ${Me({juego:"Data Center 2.0",estado:Te(U,t),color:e?ce(e.color):void 0,volver:Je})}
      <div class="title-row"><div><span class="tag">Cooperativo · hasta 4</span><div class="title">Enjambre</div></div><button class="btn guide-btn" id="guia">Guía</button></div>
      ${l?'<div class="box">La sala ya tiene cuatro jugadores. Mirá la partida desde el sillón.</div>':""}
      ${i?`
        <div class="box">
          <div class="label">${a.phase==="won"?"Datacenter recuperado":`Cayeron en ${Oe[a.sector].name}`}</div>
          <div style="font-size:var(--f5);margin-bottom:8px">Nivel ${a.level} · ${e?e.kills:0} bajas · ${a.secrets} secretos</div>
          ${t?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:.75">Esperando al líder…</div>'}
          ${Be(a.card)}
        </div>`:""}
      ${e?`
      <div class="box">
        <div class="label">Tu nombre</div>
        <div class="row">
          <input type="text" id="name-in" maxlength="14" value="${ue(e.name)}" placeholder="Tu nombre">
          <button class="btn" id="save-name">Guardar</button>
        </div>
      </div>`:""}
      ${e&&a.phase==="lobby"?`
      <div class="box vitrina" style="--c:${ce(e.color)}">
        <div class="vitrina-arriba">
          <div class="vitrina-marco" id="vitrina"></div>
          <div class="vitrina-ficha">
            <div class="label">Tu personaje</div>
            <b>${z(e.hero).name}</b>
            <small>${z(e.hero).role}</small>
            <p>${z(e.hero).passive}</p>
            <div class="vitrina-datos"><span>Vida <b>${z(e.hero).hp}</b></span><span>Paso <b>${z(e.hero).speed}</b></span></div>
            <div class="vitrina-arma" style="--c:${ge(e.hero).color}">Arranca con <b>${ge(e.hero).name}</b></div>
          </div>
        </div>
        <div class="heroes">${ee.map(o=>`<button class="hero ${e.hero===o.id?"on":""}" data-hero="${o.id}"><b>${o.name}</b><small>${o.role}</small></button>`).join("")}</div>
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
          <button class="btn ${K?"":"on"}" id="hand-r">Diestro</button>
          <button class="btn ${K?"on":""}" id="hand-l">Zurdo</button>
        </div>
      </div>
      ${t&&a.phase==="lobby"?`
        <div class="box">
          <div class="label">Dificultad</div>
          <div class="row">${_e.map(o=>`<button class="btn ${a.difficulty===o.id?"on":""}" data-diff="${o.id}">${o.name}</button>`).join("")}</div>
          <button class="btn primary" id="start">Entrar al datacenter</button>
        </div>
        <div class="box">
          <div class="label">Ajustes del proyector</div>
          ${Se(a)}
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:a.phase==="lobby"?'<div class="box" style="text-align:center;opacity:.8">Esperando a que el líder arranque…</div>':""}
    </div>`;const r=(o,d)=>{const m=document.getElementById(o);m&&(m.onclick=d)};r("guia",re),r("guia2",re);const c=document.getElementById("vitrina");c&&e&&(Y||(Y=He()),Y.show(e.hero,e.color),c.appendChild(Y.canvas)),r("save-name",()=>{var d;const o=document.getElementById("name-in").value.trim().slice(0,14);o&&(Z=o,ie("gd.jname",o),(d=document.activeElement)==null||d.blur(),f({a:"name",name:o}))}),y.querySelectorAll("[data-hero]").forEach(o=>{o.onclick=()=>{ie("gd.enjambre.hero",o.dataset.hero),f({a:"hero",hero:o.dataset.hero})}}),y.querySelectorAll("[data-diff]").forEach(o=>{o.onclick=()=>f({a:"difficulty",difficulty:o.dataset.diff})});const $=o=>()=>{K=o,ie("gd.enjambre.lefty",o?"1":"0"),F()};r("hand-r",$(!1)),r("hand-l",$(!0)),Ie(),r("start",()=>f({a:"start"})),r("again",()=>f({a:"again"})),Pe(y,i?a.card:null),r("to-lobby",()=>f({a:"lobby"})),r("exit-game",()=>f({a:"exit"}))}function Ye(e,t){var C;I();const a=(C=y.querySelector(".modal-card"))==null?void 0:C.scrollTop;y.innerHTML=`
    <div class="pad" id="pad">
      <div class="hud-bar">
        <div class="hp-wrap">
          <span id="my-name" style="font-size:var(--f3);color:${ce(e.color)}">${ue(e.name)}</span>
          <div class="hp-bar"><div class="hp-ghost" id="hp-ghost"></div><div class="hp-fill" id="hp-fill"></div><b id="hp-num"></b></div>
        </div>
        <div class="mis" id="mis"></div>
        <button class="wep-btn" id="open-menu">Menú</button>
      </div>
      <div class="controls ${K?"lefty":""}">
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
    ${S?`
    <div class="modal"><div class="modal-card">
      <div class="title" style="margin-bottom:16px">${ue(e.name)}</div>
      ${We(e)}
      ${t&&p?`<div class="label" style="margin-top:8px">Ajustes del proyector</div>${Se(p)}`:""}
      <button class="btn on" id="m-resume">Seguir</button>
      <button class="btn" id="m-guia">Guía</button>
      ${t?'<button class="btn" id="m-again">Reiniciar partida</button><button class="btn" id="m-lobby">Volver a la sala</button><button class="btn danger" id="m-exit">Cerrar en el proyector</button>':""}
    </div></div>`:""}`;const n=document.getElementById("track"),i=document.getElementById("stick-base"),l=document.getElementById("stick-knob"),r=document.getElementById("pad");S&&(r.inert=!0);let c=56,$=0,o=0;const d=()=>U&&!S&&!te&&!document.hidden;let m=null,x=0,M=0;const O=s=>{let b=s.clientX-x,j=s.clientY-M;const u=Math.hypot(b,j);u>c&&(x+=b/u*(u-c),M+=j/u*(u-c),b=b/u*c,j=j/u*c,w());const k=6,_=u>k?(Math.min(u,c)-k)/((c-k)*Math.min(u,c)):0,J=D*D+R*R<=.12**2;D=b*_,R=j*_,J&&D*D+R*R>.12**2&&N(),l.style.transform=`translate(${b}px,${j}px)`},w=()=>{i.style.transform=`translate(${x-$}px,${M-o}px)`};n.addEventListener("pointerdown",s=>{if(s.preventDefault(),m!==null||s.button!==0||!d())return;const b=n.getBoundingClientRect();$=b.left,o=b.top,c=Math.max(28,Math.min(56,Math.min(b.width,b.height)*.3)),m=s.pointerId,n.setPointerCapture(s.pointerId),x=s.clientX,M=s.clientY,w(),n.classList.add("on"),O(s)}),n.addEventListener("pointermove",s=>{s.pointerId===m&&(s.preventDefault(),O(s))});const H=()=>{const s=m;m=null,s!==null&&n.hasPointerCapture(s)&&n.releasePointerCapture(s),D=R=0,n.classList.remove("on")},P=s=>{s.pointerId===m&&(H(),N())};n.addEventListener("pointerup",P),n.addEventListener("pointercancel",P),n.addEventListener("lostpointercapture",P);const T=(s,b,j)=>{const u=document.getElementById(s);let k=null,_;const J=()=>{window.clearTimeout(_),b(!1),u.classList.remove("on")},ne=()=>{const h=k;k=null,h!==null&&u.hasPointerCapture(h)&&u.releasePointerCapture(h)},ve=()=>{window.clearTimeout(_),b(!0),u.classList.add("on"),ae(j),N(),_=window.setTimeout(()=>{J(),N()},120)};u.addEventListener("pointerdown",h=>{h.button!==0||k!==null||!d()||(h.preventDefault(),k=h.pointerId,u.setPointerCapture(k),ve())}),u.addEventListener("pointerup",h=>{h.pointerId===k&&ne()});const be=h=>{h.pointerId===k&&(ne(),J(),N())};return u.addEventListener("pointercancel",be),u.addEventListener("lostpointercapture",be),u.addEventListener("keydown",h=>{h.key!=="Enter"&&h.key!==" "||!d()||(h.preventDefault(),h.repeat||ve())}),()=>{ne(),J()}},X=T("btn-dash",s=>{je=s},20),q=T("btn-ult",s=>{ke=s},40);I=()=>{H(),X(),q(),N()};const E=y.querySelector(".modal-card");E&&a!==void 0&&(E.scrollTop=a);const g=(s,b)=>{const j=document.getElementById(s);j&&(j.onclick=b)},A=s=>()=>{S=s,B="",F()};g("open-menu",A(!0)),Ie(),g("m-resume",A(!1)),g("m-again",()=>{S=!1,f({a:"again"})}),g("m-lobby",()=>{S=!1,f({a:"lobby"})}),g("m-guia",re),g("m-exit",()=>{S=!1,f({a:"exit"})})}let ye="";function Ze(e){const t=document.getElementById("hp-fill");if(t){const d=e.hp/e.maxHp;t.style.width=`${Math.max(0,Math.min(100,d*100))}%`,t.style.background=e.downed?"var(--caido)":d>.4?"var(--ok)":"var(--peligro)";const m=document.getElementById("hp-ghost");m&&(m.style.width=t.style.width);const x=document.getElementById("hp-num");x&&(x.textContent=`${Math.max(0,e.hp)} / ${e.maxHp}`)}const a=document.getElementById("pad");a&&a.classList.toggle("down",e.downed),e.downed&&!te&&(I(),ae(200)),te=e.downed;const n=document.getElementById("caido-txt");n&&e.downed&&(n.textContent=e.back?`Un compañero te levanta, o volvés solo en ${e.back} s`:"Esperá a un compañero");const i=document.getElementById("btn-dash");if(i){i.classList.toggle("ready",e.dashReady);const d=i.querySelector("small");d&&(d.textContent=e.dashReady?"Rompe paredes rajadas":"Recargando")}const l=document.getElementById("btn-ult");l&&l.classList.toggle("ready",e.ult>=1);const r=document.getElementById("ult-fill");r&&(r.style.height=`${Math.round(e.ult*100)}%`);const c=document.getElementById("ult-txt");c&&(c.textContent=e.ult>=1?"¡Lista!":`${Math.round(e.ult*100)}%`);const $=e.skills.map(d=>`${d.id}${d.lv}${d.evo}`).join(),o=document.getElementById("mis");o&&($!==ye||!o.firstChild)&&(ye=$,o.innerHTML=e.skills.map(d=>`<span class="${d.evo?"evo":""}" style="background:${W.find(m=>m.id===d.id).color}">${d.lv}</span>`).join(""))}F();
