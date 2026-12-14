const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./gfx-9XdkTZw_.js","./GLTFLoader-9HWn46pz.js","./three-module-Dljb2UHm.js"])))=>i.map(i=>d[i]);
import"./tarjeta-dqOH7a-h.js";import{h as Ce,g as Le,c as Me,e as Te}from"./touch-BhpeFEoA.js";import{c as Ae,b as Be,e as De}from"./compartir-BRrRblac.js";import{H as ee,G as Pe,R as re,S as X,I as Ee,F as qe,B as Q,a as Re,C as Ne,b as Oe,D as ze,c as _e,d as Ve}from"./protocol-CdGjlV-R.js";import{_ as he}from"./preload-helper-BDBacUwf.js";const Fe={null:"A media vida deja una cadena de explosiones. Salí de costado.",loop:"Cada ocho segundos invierte el giro. Pasá por una de las dos aberturas.",leak:"Tras la primera marca explota otra hacia el jefe. Esquivá hacia afuera.",gc:"La succión termina antes del golpe. Seguí corriendo hasta salir del círculo.",nodo:"Los barridos alternan filas y columnas. Cruzá por donde ya explotó.",ransom:"Al aterrizar dispara un anillo con dos salidas. Sin escudo se queda quieto.",kernel:"En la segunda fase, cruzá el barrido y salí de la embestida. Al final alterná de lado."},Ge=[{name:"Bug",text:"El de siempre. Solo no hace nada; de a cincuenta te encierran."},{name:"Ácaro",text:"Chiquito y rápido. Poca vida: cualquier área lo limpia."},{name:"Glitch",text:"Flota y aguanta. Viene mezclado para tapar a los demás."},{name:"Gusano",text:"Lento, enorme y pega fuerte. No lo dejes llegar."},{name:"Troyano",text:"Corre hacia vos y explota. Matalo lejos o esquivá."},{name:"Overflow",text:"Se planta, marca una línea roja y embiste derecho. Salí de la línea."},{name:"Daemon",text:"Un nido quieto que escupe ácaros. Mientras viva, no paran de salir."},{name:"Dorado",text:"No ataca: escapa. Si lo atrapan suelta un cristal Giga."}],He=[["Stack Overflow","Salta y aplasta: salí del círculo."],["Race Condition","Rápido, tira en abanico."],["Fork Bomb","Al morir se parte en varios."],["Zero Day","Anillos de tiros y zonas marcadas."],["Phishing","Aparece donde marca el piso, a tu espalda."],["Memory Hog","Te tironea hacia él y suelta un anillo."],["Spaghetti Code","Una fila de explosiones que avanza hacia vos."],["Cryptominer","Embiste y deja el piso minado."]],ie=[{id:"jugar",name:"Jugar",html:()=>`
      <p>Vos solo te movés: <b>los ataques salen solos</b> hacia el bicho más cercano. Ganar es pararse bien, juntar experiencia y elegir buenas mejoras.</p>
      ${v("var(--hueso)","Trackpad","Arrastrá el dedo para moverte. El centro te sigue.")}
      ${v("var(--hueso)","Esquive","Un impulso corto sin recibir daño. Rompe paredes rajadas: atrás hay secretos.")}
      ${v("var(--cinta)","Definitiva","Se carga matando. Cada personaje tiene la suya.")}
      ${v("var(--peligro)","Piso rojo","Todo lo que va a doler se marca antes en el piso. Salí del dibujo.")}
      ${v("var(--ok)","Caídos","Entrá al círculo de tu compañero para levantarlo. Cuando se pone celeste, el rescate avanza. Si salís, se guarda el progreso. Si nadie llega, se reinicia solo con poca vida (25 s en normal, 60 en difícil, 90 en pesadilla). Jugando solo tenés un respaldo por sector.")}
      <h3>Personajes</h3>
      ${ee.map(e=>v("var(--cinta)",`${e.name} · ${e.role}`,`${e.passive}. Vida ${e.hp}.`)).join("")}`},{id:"xp",name:"Experiencia",html:()=>`
      <p>Los bichos sueltan cristales. La experiencia es <b>de todo el equipo</b>: al subir de nivel cada uno elige una mejora. El color dice cuánto vale.</p>
      ${Pe.map(e=>v(e.color,e.name,e.text,"gema")).join("")}
      ${v("#ff5068","Vida","El cristal rojo no da experiencia: cura al que lo junta.","gema")}
      <p>Si ves un violeta o un dorado tirado, vale la pena desviarse.</p>`},{id:"mejoras",name:"Mejoras",html:()=>`
      <p>Cada carta tiene una rareza. Cuanto más rara, más fuerte llega.</p>
      ${re.map(e=>v(e.color,e.name,e.power?`Habilidades: +${Math.round(e.power*100)}% de daño para siempre. Objetos: valen ${e.points} puntos.`:"La carta base.")).join("")}
      ${v("var(--hueso)","Evolución","La da el jefe de cada sector: transforma una habilidad que ya tenés.")}
      ${v("var(--cinta)","Contrato",`Tener la habilidad y el objeto del mismo sponsor: esa habilidad pega ${Math.round(Ne*100)}% más.`)}
      <h3>Habilidades</h3>
      ${X.map(e=>v(e.color,`${e.name} · ${e.sponsor}`,`${e.desc}. Evoluciona a <b>${e.evo}</b>: ${e.evoDesc.toLowerCase()}.`)).join("")}
      <h3>Objetos</h3>
      ${Ee.map(e=>v("var(--tenue)",`${e.name} · ${e.sponsor}`,`${e.text.replace("#",String(e.amount))} por punto. ${qe[e.sponsor]||""}`)).join("")}`},{id:"bichos",name:"Bichos",html:()=>`
      ${Ge.map(e=>v("var(--peligro)",e.name,e.text)).join("")}
      <h3>Minijefes</h3>
      <p>Cada tanto aparece uno al azar, con su maña. Sueltan un cristal Mega o Giga y vida.</p>
      ${He.map(e=>v("var(--cinta)",e[0],e[1])).join("")}`},{id:"jefes",name:"Jefes",html:()=>`
      <p>Los tres primeros sectores sortean <b>uno de dos jefes</b>. En el último te espera Kernel Panic.</p>
      ${Object.keys(Q).map(e=>v("var(--peligro)",`${Q[e].name} · sector ${Q[e].sector+1}`,Q[e].hint+" "+(Fe[e]||""))).join("")}
      <h3>Incidentes</h3>
      <p>Del sector 2 en adelante, cada sector llega con un incidente al azar.</p>
      ${Re.map(e=>v("var(--cinta)",e.name,`${e.desc}.`)).join("")}`}];function v(e,t,a,n=""){return`<div class="g-fila ${n}" style="--c:${e}"><i></i><div><b>${t}</b><span>${a}</span></div></div>`}let T=null,ge="jugar";function de(){T||(T=document.createElement("div"),T.className="guia",document.body.appendChild(T));const e=()=>{const t=ie.find(a=>a.id===ge)||ie[0];T.innerHTML=`
      <div class="g-cab"><div><span class="tag">Data Center 2.0</span><div class="title">Guía</div></div><button class="btn" id="g-cerrar">Cerrar</button></div>
      <div class="g-tabs">${ie.map(a=>`<button class="btn ${a.id===t.id?"on":""}" data-tab="${a.id}">${a.name}</button>`).join("")}</div>
      <div class="g-cuerpo">${t.html()}</div>`,T.querySelectorAll("[data-tab]").forEach(a=>{a.onclick=()=>{ge=a.dataset.tab,e()}}),T.querySelector("#g-cerrar").onclick=()=>{T.classList.remove("abierta")}};e(),T.classList.add("abierta")}function Ue(){const e=document.createElement("canvas");e.className="vitrina-lienzo";let t="dev",a=5017087,n=null;return Promise.all([he(()=>import("./three-module-Dljb2UHm.js"),[],import.meta.url),he(()=>import("./gfx-9XdkTZw_.js"),__vite__mapDeps([0,1,2]),import.meta.url)]).then(([i,l])=>{const r=new i.WebGLRenderer({canvas:e,antialias:!0,alpha:!0});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));const c=new i.Scene,$=new i.PerspectiveCamera(30,1,.1,50);$.position.set(0,1.9,6.2),$.lookAt(0,1,0),l.UNIFORMS.uReach.value=1e4;const o=new i.Group;c.add(o);const f=new i.Mesh(new i.RingGeometry(.95,1.08,40).rotateX(-Math.PI/2),new i.MeshBasicMaterial({color:a,transparent:!0,opacity:.9}));f.position.y=.02,c.add(f);let b=null,w=null,d=null,y=null,m=0;l.loadModels().then(A=>{n=()=>{for(;o.children.length;)o.remove(o.children[0]);const R=l.modelMaterial(0,a),I=E=>{const D=`hero_${t}_${E}`,M=new i.Mesh(A.geo[D],R);return M.position.copy(A.pivot[D]),o.add(M),M};I("body"),d=I("armL"),y=I("armR"),b=I("legL"),w=I("legR"),f.material.color.setHex(a),m=1},n();let q=performance.now(),B=0;const K=R=>{if(requestAnimationFrame(K),!e.isConnected||!e.clientWidth){q=R;return}const I=Math.min(.05,(R-q)/1e3);q=R,B+=I;const E=e.clientWidth,D=e.clientHeight;e.width!==Math.round(E*r.getPixelRatio())&&(r.setSize(E,D,!1),$.aspect=E/D,$.updateProjectionMatrix()),m=Math.max(0,m-I*3),o.rotation.y=B*(Math.PI*2/5);const M=1.45*(1+m*m*.18);o.scale.set(M,1.45*(1-m*m*.1),M),o.position.y=Math.abs(Math.sin(B*6.5))*.07;const s=Math.sin(B*6.5)*.7;b&&w&&d&&y&&(b.rotation.x=s,w.rotation.x=-s,d.rotation.x=-s*.8,y.rotation.x=s*.8),l.UNIFORMS.uTime.value=B,r.render(c,$)};requestAnimationFrame(K)}).catch(()=>{})}).catch(()=>{}),{canvas:e,show(i,l){i===t&&l===a||(t=i,a=l,n&&n())}}}Ce();Le();const pe=new URLSearchParams(location.hash.slice(1));var xe;const ce=(xe=pe.get("r"))!=null?xe:"",Je=pe.get("c")==="1",j=document.getElementById("app"),ue=e=>`#${e.toString(16).padStart(6,"0")}`,ae=e=>e.replace(/[&<>"']/g,t=>`&#${t.charCodeAt(0)};`),se=(e,t)=>{try{localStorage.setItem(e,t)}catch{}},te=e=>{navigator.vibrate&&navigator.vibrate(e)};let H=null,le=sessionStorage.getItem(`gd.enjambre.k.${ce}`)||"",Z=pe.get("n")||localStorage.getItem("gd.jname")||"",W=localStorage.getItem("gd.enjambre.lefty")==="1",p=null,U=!1,C=!1,P="",F="",N=0,O=0,je=!1,we=!1,ne=!1,Y=null,L=()=>{};window.addEventListener("blur",()=>L());window.addEventListener("pagehide",()=>L());window.addEventListener("orientationchange",()=>L());document.addEventListener("visibilitychange",()=>{document.hidden&&L()});const Ie=Ae(()=>({t:"join",room:ce,name:Z||"Jugador",key:le}),e=>{if(e.t==="joined"){H=e.id,le=e.key,Z||(Z=e.name);try{sessionStorage.setItem(`gd.enjambre.k.${ce}`,le)}catch{}const t=localStorage.getItem("gd.enjambre.hero");t&&x({a:"hero",hero:t}),G()}else e.t==="all"&&(p=e.d,G())},e=>{e||L(),U=e,me="",G()});function x(e){Ie.send({t:"cmd",d:e})}let me="",$e=0;function z(){if(!U||!p||p.phase!=="play")return;const e=Math.round(N*100)/100,t=Math.round(O*100)/100,a=je?1:0,n=we?1:0,i=`${e},${t},${a},${n}`,l=Date.now();i===me&&l-$e<240||(me=i,$e=l,Ie.send({t:"in",s:0,x:e,y:t,b:0,n:a,k:n}))}setInterval(z,40);function We(){if(!(!p||H===null))return p.seats.find(e=>e.id===H)}function ke(e){const t=e.settings||Ve,a=(n,i,l,r)=>`<button class="btn chico ${r?"on":""}" data-set="${n}" data-v="${i}">${l}</button>`;return`
    <div class="ajuste"><span>Volumen</span><div class="vol">
      <button class="btn chico" data-set="vol" data-v="${Math.max(0,t.vol-1)}">−</button>
      <div class="vol-bar">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<i class="${n<=t.vol?"on":""}" data-set="vol" data-v="${n}"></i>`).join("")}</div>
      <button class="btn chico" data-set="vol" data-v="${Math.min(10,t.vol+1)}">+</button>
    </div></div>
    <div class="ajuste"><span>Temblor de cámara</span><div>${a("shake",0,"No",t.shake===0)}${a("shake",1,"Poco",t.shake===1)}${a("shake",2,"Normal",t.shake===2)}</div></div>
    <div class="ajuste"><span>Números de daño</span><div>${a("nums",1,"Sí",t.nums)}${a("nums",0,"No",!t.nums)}</div></div>
    <div class="ajuste"><span>Cuadros por segundo</span><div>${a("fps",1,"Ver",t.fps)}${a("fps",0,"Ocultar",!t.fps)}</div></div>`}function Se(){j.querySelectorAll("[data-set]").forEach(e=>{e.onclick=()=>x({a:"set",k:e.dataset.set,v:Number(e.dataset.v)})})}function Xe(e){const t=e.stats,a=(n,i)=>`<div><small>${n}</small><b>${i}</b></div>`;return`
    <div class="hoja">${t?a("Daño",`${t.dmg}%`)+a("Ritmo",`${t.rate}%`)+a("Área",`${t.area}%`)+a("Velocidad",`${t.speed}%`)+a("Crítico",`${t.crit}%`)+a("Armadura",`${t.armor}%`):""}</div>
    ${e.skills.map(n=>{const i=X.find(r=>r.id===n.id),l=Math.round((n.pow+(n.contract?.25:0))*100);return`<div class="linea" style="--c:${i.color}"><b>${n.evo?i.evo:i.name}</b><small>${i.sponsor} · nivel ${n.lv}${l?` · +${l}% daño`:""}${n.contract?" · contrato":""}</small></div>`}).join("")}
    ${e.items.map(n=>{const i=Ee.find(l=>l.id===n.id);return`<div class="linea obj"><b>${i.name}</b><small>${i.sponsor} · nivel ${n.lv}</small></div>`}).join("")}`}function V(e){return ee.find(t=>t.id===e)||ee[0]}function fe(e){const t=V(e).start;return X.find(a=>a.id===t)||X[0]}function Ke(e,t){const a=_e(e);if(!a)return"";const n=re[e.rarity]||re[0],i=e.kind==="evo"?"Evolución":n.name;return`<button class="cardx r${e.rarity}${e.kind==="evo"?" evo":""}" data-card="${t}" style="--c:${a.color};--r:${n.color}">
    <small><span>${a.from}</span><i>${i}</i></small><b>${a.title}</b>${a.desc}
    ${a.bonus?`<em>${a.bonus}</em>`:""}<u>${a.why}</u></button>`}function G(){if(!p){P="wait",j.innerHTML=`<div class="screen"><div class="box"><span class="tag">Data Center 2.0</span><div class="title">Enjambre</div><div style="margin-top:8px;opacity:.75">${U?"Entrando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}const e=We(),t=p.phase==="play"&&!!e;document.body.classList.toggle("playing",t&&!C),t||(L(),L=()=>{},C=!1,ne=!1);const a=H!==null&&p.lead===H;if(t&&e){F="";const n=C?`play|${JSON.stringify(p.settings)}|${e.skills.length}|${e.items.length}`:"play";P!==n&&(P=n,Ye(e,a)),Ze(e);return}if(p.phase==="pick"&&e){P="pick";const n=p.pickWhy==="cofre"?"Cofre escondido · épicas o mejores":p.pickWhy==="token"?"Cayó el jefe":`Nivel ${p.level}`,i=`pick|${e.picked}|${JSON.stringify(e.cards)}|${e.rerolls}`;if(i!==F){F=i,te(30),j.innerHTML=`
        <div class="screen">
          <div class="head" style="display:flex;justify-content:space-between;align-items:center">
            <div><span class="tag">${n}</span><div class="title">Elegí tu mejora</div></div>
            <div class="badge" id="pick-time">${p.pickTime} s</div>
          </div>
          ${e.picked?'<div class="box" style="text-align:center;font-size:var(--f4)">Listo. Esperando al resto…</div>':`<div class="cards">${e.cards.map(Ke).join("")}</div>
               <button class="btn" id="reroll" ${e.rerolls>0?"":'disabled style="opacity:.4"'}>Cambiar cartas (${e.rerolls})</button>`}
        </div>`,j.querySelectorAll("[data-card]").forEach(r=>{r.onclick=()=>{te(15),j.querySelectorAll("[data-card]").forEach(c=>c.classList.add(c===r?"elegida":"fuera")),x({a:"pick",i:Number(r.dataset.card)})}});const l=document.getElementById("reroll");l&&(l.onclick=()=>x({a:"reroll"}))}else{const l=document.getElementById("pick-time");l&&(l.textContent=`${p.pickTime} s`)}return}F="",Qe(e,a)}function Qe(e,t){const a=p,n=`${a.phase}|${t}|${U}|${a.difficulty}|${e?`${e.hero}${e.name}${e.color}`:"x"}|${a.seats.length}|${W}|${JSON.stringify(a.settings)}`;if(P==="lobby"&&n===F||P==="lobby"&&document.activeElement&&document.activeElement.id==="name-in")return;P="lobby",F=n;const i=a.phase==="over"||a.phase==="won",l=!e&&H!==null;j.innerHTML=`
    <div class="screen">
      ${Me({juego:"Data Center 2.0",estado:Te(U,t),color:e?ue(e.color):void 0,volver:Je})}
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
          <input type="text" id="name-in" maxlength="14" value="${ae(e.name)}" placeholder="Tu nombre">
          <button class="btn" id="save-name">Guardar</button>
        </div>
      </div>`:""}
      ${e&&a.phase==="lobby"?`
      <div class="box vitrina" style="--c:${ue(e.color)}">
        <div class="vitrina-arriba">
          <div class="vitrina-marco" id="vitrina"></div>
          <div class="vitrina-ficha">
            <div class="label">Tu personaje</div>
            <b>${V(e.hero).name}</b>
            <small>${V(e.hero).role}</small>
            <p>${V(e.hero).passive}</p>
            <div class="vitrina-datos"><span>Vida <b>${V(e.hero).hp}</b></span><span>Paso <b>${V(e.hero).speed}</b></span></div>
            <div class="vitrina-arma" style="--c:${fe(e.hero).color}">Arranca con <b>${fe(e.hero).name}</b></div>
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
          <button class="btn ${W?"":"on"}" id="hand-r">Diestro</button>
          <button class="btn ${W?"on":""}" id="hand-l">Zurdo</button>
        </div>
      </div>
      ${t&&a.phase==="lobby"?`
        <div class="box">
          <div class="label">Dificultad</div>
          <div class="row">${ze.map(o=>`<button class="btn ${a.difficulty===o.id?"on":""}" data-diff="${o.id}">${o.name}</button>`).join("")}</div>
          <button class="btn primary" id="start">Entrar al datacenter</button>
        </div>
        <div class="box">
          <div class="label">Ajustes del proyector</div>
          ${ke(a)}
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:a.phase==="lobby"?'<div class="box" style="text-align:center;opacity:.8">Esperando a que el líder arranque…</div>':""}
    </div>`;const r=(o,f)=>{const b=document.getElementById(o);b&&(b.onclick=f)};r("guia",de),r("guia2",de);const c=document.getElementById("vitrina");c&&e&&(Y||(Y=Ue()),Y.show(e.hero,e.color),c.appendChild(Y.canvas)),r("save-name",()=>{var f;const o=document.getElementById("name-in").value.trim().slice(0,14);o&&(Z=o,se("gd.jname",o),(f=document.activeElement)==null||f.blur(),x({a:"name",name:o}))}),j.querySelectorAll("[data-hero]").forEach(o=>{o.onclick=()=>{se("gd.enjambre.hero",o.dataset.hero),x({a:"hero",hero:o.dataset.hero})}}),j.querySelectorAll("[data-diff]").forEach(o=>{o.onclick=()=>x({a:"difficulty",difficulty:o.dataset.diff})});const $=o=>()=>{W=o,se("gd.enjambre.lefty",o?"1":"0"),G()};r("hand-r",$(!1)),r("hand-l",$(!0)),Se(),r("start",()=>x({a:"start"})),r("again",()=>x({a:"again"})),De(j,i?a.card:null),r("to-lobby",()=>x({a:"lobby"})),r("exit-game",()=>x({a:"exit"}))}function Ye(e,t){var M;L();const a=(M=j.querySelector(".modal-card"))==null?void 0:M.scrollTop;j.innerHTML=`
    <div class="pad" id="pad">
      <div class="hud-bar">
        <div class="hp-wrap">
          <span id="my-name" style="font-size:var(--f3);color:${ue(e.color)}">${ae(e.name)}</span>
          <div class="hp-bar"><div class="hp-ghost" id="hp-ghost"></div><div class="hp-fill" id="hp-fill"></div><b id="hp-num"></b></div>
        </div>
        <div class="mis" id="mis"></div>
        <button class="wep-btn" id="open-menu">Menú</button>
      </div>
      <div class="controls ${W?"lefty":""}">
        <div class="track" id="track">
          <div class="track-hint">Arrastrá para moverte</div>
          <div class="stick-base" id="stick-base"><div class="stick-knob" id="stick-knob"></div></div>
          <div class="caido">
            <div class="rescue-panel">
              <span id="rescue-title" role="status"></span>
              <b id="rescue-percent"></b>
              <div class="rescue-meter"><i id="rescue-fill"></i></div>
              <small id="caido-txt"></small>
            </div>
          </div>
        </div>
        <div class="botones">
          <button class="act-btn" id="btn-ult">
            <svg class="action-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M19 2 5 18h10l-2 12 14-17H17z"/></svg>
            DEFINITIVA<small id="ult-txt">Cargando</small><i id="ult-fill"></i>
          </button>
          <button class="act-btn ready" id="btn-dash">
            <svg class="action-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 5h7l9 11-9 11H3l9-11zM15 5h7l9 11-9 11h-7l9-11z"/></svg>
            ESQUIVE<small>Listo</small>
          </button>
        </div>
      </div>
    </div>
    ${C?`
    <div class="modal"><div class="modal-card">
      <div class="title" style="margin-bottom:16px">${ae(e.name)}</div>
      ${Xe(e)}
      ${t&&p?`<div class="label" style="margin-top:8px">Ajustes del proyector</div>${ke(p)}`:""}
      <button class="btn on" id="m-resume">Seguir</button>
      <button class="btn" id="m-guia">Guía</button>
      ${t?'<button class="btn" id="m-again">Reiniciar partida</button><button class="btn" id="m-lobby">Volver a la sala</button><button class="btn danger" id="m-exit">Cerrar en el proyector</button>':""}
    </div></div>`:""}`;const n=document.getElementById("track"),i=document.getElementById("stick-base"),l=document.getElementById("stick-knob"),r=document.getElementById("pad");C&&(r.inert=!0);let c=56,$=0,o=0;const f=()=>U&&!C&&!ne&&!document.hidden;let b=null,w=0,d=0;const y=s=>{let h=s.clientX-w,k=s.clientY-d;const u=Math.hypot(h,k);u>c&&(w+=h/u*(u-c),d+=k/u*(u-c),h=h/u*c,k=k/u*c,m());const S=6,_=u>S?(Math.min(u,c)-S)/((c-S)*Math.min(u,c)):0,J=N*N+O*O<=.12**2;N=h*_,O=k*_,J&&N*N+O*O>.12**2&&z(),l.style.transform=`translate(${h}px,${k}px)`},m=()=>{i.style.transform=`translate(${w-$}px,${d-o}px)`};n.addEventListener("pointerdown",s=>{if(s.preventDefault(),b!==null||s.button!==0||!f())return;const h=n.getBoundingClientRect();$=h.left,o=h.top,c=Math.max(28,Math.min(56,Math.min(h.width,h.height)*.3)),b=s.pointerId,n.setPointerCapture(s.pointerId),w=s.clientX,d=s.clientY,m(),n.classList.add("on"),y(s)}),n.addEventListener("pointermove",s=>{s.pointerId===b&&(s.preventDefault(),y(s))});const A=()=>{const s=b;b=null,s!==null&&n.hasPointerCapture(s)&&n.releasePointerCapture(s),N=O=0,n.classList.remove("on")},q=s=>{s.pointerId===b&&(A(),z())};n.addEventListener("pointerup",q),n.addEventListener("pointercancel",q),n.addEventListener("lostpointercapture",q);const B=(s,h,k)=>{const u=document.getElementById(s);let S=null,_;const J=()=>{window.clearTimeout(_),h(!1),u.classList.remove("on")},oe=()=>{const g=S;S=null,g!==null&&u.hasPointerCapture(g)&&u.releasePointerCapture(g)},ve=()=>{window.clearTimeout(_),h(!0),u.classList.add("on"),te(k),z(),_=window.setTimeout(()=>{J(),z()},120)};u.addEventListener("pointerdown",g=>{g.button!==0||S!==null||!f()||(g.preventDefault(),S=g.pointerId,u.setPointerCapture(S),ve())}),u.addEventListener("pointerup",g=>{g.pointerId===S&&oe()});const be=g=>{g.pointerId===S&&(oe(),J(),z())};return u.addEventListener("pointercancel",be),u.addEventListener("lostpointercapture",be),u.addEventListener("keydown",g=>{g.key!=="Enter"&&g.key!==" "||!f()||(g.preventDefault(),g.repeat||ve())}),()=>{oe(),J()}},K=B("btn-dash",s=>{je=s},20),R=B("btn-ult",s=>{we=s},40);L=()=>{A(),K(),R(),z()};const I=j.querySelector(".modal-card");I&&a!==void 0&&(I.scrollTop=a);const E=(s,h)=>{const k=document.getElementById(s);k&&(k.onclick=h)},D=s=>()=>{C=s,P="",G()};E("open-menu",D(!0)),Se(),E("m-resume",D(!1)),E("m-again",()=>{C=!1,x({a:"again"})}),E("m-lobby",()=>{C=!1,x({a:"lobby"})}),E("m-guia",de),E("m-exit",()=>{C=!1,x({a:"exit"})})}let ye="";function Ze(e){var o,f,b,w;const t=document.getElementById("hp-fill");if(t){const d=e.hp/e.maxHp;t.style.width=`${Math.max(0,Math.min(100,d*100))}%`,t.style.background=e.downed?"var(--caido)":d>.4?"var(--ok)":"var(--peligro)";const y=document.getElementById("hp-ghost");y&&(y.style.width=t.style.width);const m=document.getElementById("hp-num");m&&(m.textContent=e.downed?"CAÍDO":`${Math.max(0,e.hp)} / ${e.maxHp}`)}const a=document.getElementById("pad");if(a==null||a.classList.toggle("down",e.downed),a==null||a.classList.toggle("receiving",e.downed&&!!((o=e.rescue)!=null&&o.active)),e.downed&&!ne&&(L(),te(200)),ne=e.downed,e.downed&&a){const d=(b=(f=e.rescue)==null?void 0:f.percent)!=null?b:0,y=!!((w=e.rescue)!=null&&w.active),m=document.getElementById("rescue-title"),A=y?"Rescate en curso":d?"Progreso guardado":"Esperando ayuda";m.textContent!==A&&(m.textContent=A),document.getElementById("rescue-percent").textContent=`${d}%`,document.getElementById("rescue-fill").style.transform=`scaleX(${d/100})`,document.getElementById("caido-txt").textContent=e.back?`Volvés automáticamente en ${e.back} s`:"Esperá a un compañero"}const n=document.getElementById("btn-dash");if(n){n.classList.toggle("ready",e.dashReady);const d=n.querySelector("small");d&&(d.textContent=e.dashReady?"Listo":e.dashWait?`${(e.dashWait/10).toFixed(1).replace(".",",")} s`:"Recargando")}const i=document.getElementById("btn-ult");i&&i.classList.toggle("ready",e.ult>=1);const l=document.getElementById("ult-fill");l&&(l.style.height=`${Math.round(e.ult*100)}%`);const r=document.getElementById("ult-txt");r&&(r.textContent=e.ult>=1?"¡Lista!":`${Math.round(e.ult*100)}%`);const c=e.skills.map(d=>`${d.id}${d.lv}${d.evo}`).join(),$=document.getElementById("mis");$&&(c!==ye||!$.firstChild)&&(ye=c,$.innerHTML=e.skills.map(d=>{const y=X.find(m=>m.id===d.id);return`<span class="${d.evo?"evo":""}" style="--c:${y.color}"><em>${ae(y.name)}</em>${d.lv}</span>`}).join(""))}G();
