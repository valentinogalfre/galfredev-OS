const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./gfx-9XdkTZw_.js","./GLTFLoader-9HWn46pz.js","./three-module-Dljb2UHm.js"])))=>i.map(i=>d[i]);
import"./modulepreload-polyfill-B5Qt9EMX.js";import{h as Me,g as Te,c as Ae,e as Be}from"./touch-DtzCwhWH.js";import{c as Pe,b as qe,e as De}from"./compartir-DtP03YIb.js";import{p as Re,e as Ne}from"./afuera-Db6AD_EI.js";import{H as te,G as Oe,R as de,S as X,I as je,F as ze,B as Q,a as Ve,C as _e,b as Fe,D as Ge,c as Ue,d as He}from"./protocol-CdGjlV-R.js";import"./tarjeta-BavaIPO0.js";const Je={null:"A media vida deja una cadena de explosiones. Salí de costado.",loop:"Cada ocho segundos invierte el giro. Pasá por una de las dos aberturas.",leak:"Tras la primera marca explota otra hacia el jefe. Esquivá hacia afuera.",gc:"La succión termina antes del golpe. Seguí corriendo hasta salir del círculo.",nodo:"Los barridos alternan filas y columnas. Cruzá por donde ya explotó.",ransom:"Al aterrizar dispara un anillo con dos salidas. Sin escudo se queda quieto.",kernel:"En la segunda fase, cruzá el barrido y salí de la embestida. Al final alterná de lado."},We=[{name:"Bug",text:"El de siempre. Solo no hace nada; de a cincuenta te encierran."},{name:"Ácaro",text:"Chiquito y rápido. Poca vida: cualquier área lo limpia."},{name:"Glitch",text:"Flota y aguanta. Viene mezclado para tapar a los demás."},{name:"Gusano",text:"Lento, enorme y pega fuerte. No lo dejes llegar."},{name:"Troyano",text:"Corre hacia vos y explota. Matalo lejos o esquivá."},{name:"Overflow",text:"Se planta, marca una línea roja y embiste derecho. Salí de la línea."},{name:"Daemon",text:"Un nido quieto que escupe ácaros. Mientras viva, no paran de salir."},{name:"Dorado",text:"No ataca: escapa. Si lo atrapan suelta un cristal Giga."}],Xe=[["Stack Overflow","Salta y aplasta: salí del círculo."],["Race Condition","Rápido, tira en abanico."],["Fork Bomb","Al morir se parte en varios."],["Zero Day","Anillos de tiros y zonas marcadas."],["Phishing","Aparece donde marca el piso, a tu espalda."],["Memory Hog","Te tironea hacia él y suelta un anillo."],["Spaghetti Code","Una fila de explosiones que avanza hacia vos."],["Cryptominer","Embiste y deja el piso minado."]],se=[{id:"jugar",name:"Jugar",html:()=>`
      <p>Vos solo te movés: <b>los ataques salen solos</b> hacia el bicho más cercano. Ganar es pararse bien, juntar experiencia y elegir buenas mejoras.</p>
      ${$("var(--hueso)","Trackpad","Arrastrá el dedo para moverte. El centro te sigue.")}
      ${$("var(--hueso)","Esquive","Un impulso corto sin recibir daño. Rompe paredes rajadas: atrás hay secretos.")}
      ${$("var(--cinta)","Definitiva","Se carga matando. Cada personaje tiene la suya.")}
      ${$("var(--peligro)","Piso rojo","Todo lo que va a doler se marca antes en el piso. Salí del dibujo.")}
      ${$("var(--ok)","Caídos","Entrá al círculo de tu compañero para levantarlo. Cuando se pone celeste, el rescate avanza. Si salís, se guarda el progreso. Si nadie llega, se reinicia solo con poca vida (25 s en normal, 60 en difícil, 90 en pesadilla). Jugando solo tenés un respaldo por sector.")}
      <h3>Personajes</h3>
      ${te.map(e=>$("var(--cinta)",`${e.name} · ${e.role}`,`${e.passive}. Vida ${e.hp}.`)).join("")}`},{id:"xp",name:"Experiencia",html:()=>`
      <p>Los bichos sueltan cristales. La experiencia es <b>de todo el equipo</b>: al subir de nivel cada uno elige una mejora. El color dice cuánto vale.</p>
      ${Oe.map(e=>$(e.color,e.name,e.text,"gema")).join("")}
      ${$("#ff5068","Vida","El cristal rojo no da experiencia: cura al que lo junta.","gema")}
      <p>Si ves un violeta o un dorado tirado, vale la pena desviarse.</p>`},{id:"mejoras",name:"Mejoras",html:()=>`
      <p>Cada carta tiene una rareza. Cuanto más rara, más fuerte llega.</p>
      ${de.map(e=>$(e.color,e.name,e.power?`Habilidades: +${Math.round(e.power*100)}% de daño para siempre. Objetos: valen ${e.points} puntos.`:"La carta base.")).join("")}
      ${$("var(--hueso)","Evolución","La da el jefe de cada sector: transforma una habilidad que ya tenés.")}
      ${$("var(--cinta)","Contrato",`Tener la habilidad y el objeto del mismo sponsor: esa habilidad pega ${Math.round(_e*100)}% más.`)}
      <h3>Habilidades</h3>
      ${X.map(e=>$(e.color,`${e.name} · ${e.sponsor}`,`${e.desc}. Evoluciona a <b>${e.evo}</b>: ${e.evoDesc.toLowerCase()}.`)).join("")}
      <h3>Objetos</h3>
      ${je.map(e=>$("var(--tenue)",`${e.name} · ${e.sponsor}`,`${e.text.replace("#",String(e.amount))} por punto. ${ze[e.sponsor]||""}`)).join("")}`},{id:"bichos",name:"Bichos",html:()=>`
      ${We.map(e=>$("var(--peligro)",e.name,e.text)).join("")}
      <h3>Minijefes</h3>
      <p>Cada tanto aparece uno al azar, con su maña. Sueltan un cristal Mega o Giga y vida.</p>
      ${Xe.map(e=>$("var(--cinta)",e[0],e[1])).join("")}`},{id:"jefes",name:"Jefes",html:()=>`
      <p>Los tres primeros sectores sortean <b>uno de dos jefes</b>. En el último te espera Kernel Panic.</p>
      ${Object.keys(Q).map(e=>$("var(--peligro)",`${Q[e].name} · sector ${Q[e].sector+1}`,Q[e].hint+" "+(Je[e]||""))).join("")}
      <h3>Incidentes</h3>
      <p>Del sector 2 en adelante, cada sector llega con un incidente al azar.</p>
      ${Ve.map(e=>$("var(--cinta)",e.name,`${e.desc}.`)).join("")}`}];function $(e,a,t,n=""){return`<div class="g-fila ${n}" style="--c:${e}"><i></i><div><b>${a}</b><span>${t}</span></div></div>`}let T=null,fe="jugar";function ce(){T||(T=document.createElement("div"),T.className="guia",document.body.appendChild(T));const e=()=>{const a=se.find(t=>t.id===fe)||se[0];T.innerHTML=`
      <div class="g-cab"><div><span class="tag">Data Center 2.0</span><div class="title">Guía</div></div><button class="btn" id="g-cerrar">Cerrar</button></div>
      <div class="g-tabs">${se.map(t=>`<button class="btn ${t.id===a.id?"on":""}" data-tab="${t.id}">${t.name}</button>`).join("")}</div>
      <div class="g-cuerpo">${a.html()}</div>`,T.querySelectorAll("[data-tab]").forEach(t=>{t.onclick=()=>{fe=t.dataset.tab,e()}}),T.querySelector("#g-cerrar").onclick=()=>{T.classList.remove("abierta")}};e(),T.classList.add("abierta")}const Ke="modulepreload",Qe=function(e,a){return new URL(e,a).href},ge={},$e=function(a,t,n){let o=Promise.resolve();if(t&&t.length>0){let i=function(u){return Promise.all(u.map(m=>Promise.resolve(m).then(g=>({status:"fulfilled",value:g}),g=>({status:"rejected",reason:g}))))};const l=document.getElementsByTagName("link"),s=document.querySelector("meta[property=csp-nonce]"),h=(s==null?void 0:s.nonce)||(s==null?void 0:s.getAttribute("nonce"));o=i(t.map(u=>{if(u=Qe(u,n),u in ge)return;ge[u]=!0;const m=u.endsWith(".css"),g=m?'[rel="stylesheet"]':"";if(n)for(let b=l.length-1;b>=0;b--){const v=l[b];if(v.href===u&&(!m||v.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${u}"]${g}`))return;const r=document.createElement("link");if(r.rel=m?"stylesheet":Ke,m||(r.as="script"),r.crossOrigin="",r.href=u,h&&r.setAttribute("nonce",h),document.head.appendChild(r),m)return new Promise((b,v)=>{r.addEventListener("load",b),r.addEventListener("error",()=>v(new Error(`Unable to preload CSS for ${u}`)))})}))}function c(l){const s=new Event("vite:preloadError",{cancelable:!0});if(s.payload=l,window.dispatchEvent(s),!s.defaultPrevented)throw l}return o.then(l=>{for(const s of l||[])s.status==="rejected"&&c(s.reason);return a().catch(c)})};function Ye(){const e=document.createElement("canvas");e.className="vitrina-lienzo";let a="dev",t=5017087,n=null;return Promise.all([$e(()=>import("./three-module-Dljb2UHm.js"),[],import.meta.url),$e(()=>import("./gfx-9XdkTZw_.js"),__vite__mapDeps([0,1,2]),import.meta.url)]).then(([o,c])=>{const l=new o.WebGLRenderer({canvas:e,antialias:!0,alpha:!0});l.setPixelRatio(Math.min(2,window.devicePixelRatio||1));const s=new o.Scene,h=new o.PerspectiveCamera(30,1,.1,50);h.position.set(0,1.9,6.2),h.lookAt(0,1,0),c.UNIFORMS.uReach.value=1e4;const i=new o.Group;s.add(i);const u=new o.Mesh(new o.RingGeometry(.95,1.08,40).rotateX(-Math.PI/2),new o.MeshBasicMaterial({color:t,transparent:!0,opacity:.9}));u.position.y=.02,s.add(u);let m=null,g=null,r=null,b=null,v=0;c.loadModels().then(B=>{n=()=>{for(;i.children.length;)i.remove(i.children[0]);const R=c.modelMaterial(0,t),k=j=>{const q=`hero_${a}_${j}`,M=new o.Mesh(B.geo[q],R);return M.position.copy(B.pivot[q]),i.add(M),M};k("body"),r=k("armL"),b=k("armR"),m=k("legL"),g=k("legR"),u.material.color.setHex(t),v=1},n();let D=performance.now(),P=0;const K=R=>{if(requestAnimationFrame(K),!e.isConnected||!e.clientWidth){D=R;return}const k=Math.min(.05,(R-D)/1e3);D=R,P+=k;const j=e.clientWidth,q=e.clientHeight;e.width!==Math.round(j*l.getPixelRatio())&&(l.setSize(j,q,!1),h.aspect=j/q,h.updateProjectionMatrix()),v=Math.max(0,v-k*3),i.rotation.y=P*(Math.PI*2/5);const M=1.45*(1+v*v*.18);i.scale.set(M,1.45*(1-v*v*.1),M),i.position.y=Math.abs(Math.sin(P*6.5))*.07;const d=Math.sin(P*6.5)*.7;m&&g&&r&&b&&(m.rotation.x=d,g.rotation.x=-d,r.rotation.x=-d*.8,b.rotation.x=d*.8),c.UNIFORMS.uTime.value=P,l.render(s,h)};requestAnimationFrame(K)}).catch(()=>{})}).catch(()=>{}),{canvas:e,show(o,c){o===a&&c===t||(a=o,t=c,n&&n())}}}Me();Te();const pe=new URLSearchParams(location.hash.slice(1));var we;const Z=(we=pe.get("r"))!=null?we:"",Ze=pe.get("c")==="1",w=document.getElementById("app"),ue=e=>`#${e.toString(16).padStart(6,"0")}`,ae=e=>e.replace(/[&<>"']/g,a=>`&#${a.charCodeAt(0)};`),le=(e,a)=>{try{localStorage.setItem(e,a)}catch{}},ne=e=>{navigator.vibrate&&navigator.vibrate(e)};let U=null,re=sessionStorage.getItem(`gd.enjambre.k.${Z}`)||"",ee=pe.get("n")||localStorage.getItem("gd.jname")||"",W=localStorage.getItem("gd.enjambre.lefty")==="1",f=null,H=!1,L=!1,me=null,A="",G="",N=0,O=0,ke=!1,Se=!1,oe=!1,Y=null,C=()=>{};window.addEventListener("blur",()=>C());window.addEventListener("pagehide",()=>C());window.addEventListener("orientationchange",()=>C());document.addEventListener("visibilitychange",()=>{document.hidden&&C()});const Ie=Pe(()=>({t:"join",room:Z,name:ee||"Jugador",key:re}),e=>{if(e.t==="joined"){U=e.id,re=e.key,ee||(ee=e.name);try{sessionStorage.setItem(`gd.enjambre.k.${Z}`,re)}catch{}const a=localStorage.getItem("gd.enjambre.hero");a&&x({a:"hero",hero:a}),V()}else e.t==="all"?(f=e.d,V()):e.t==="error"&&(me=e.code,e.code==="out"&&sessionStorage.removeItem(`gd.enjambre.k.${Z}`),C(),document.body.classList.remove("playing"),V())},e=>{e||C(),H=e,ve="",V()});function x(e){Ie.send({t:"cmd",d:e})}let ve="",ye=0;function z(){if(!H||!f||f.phase!=="play")return;const e=Math.round(N*100)/100,a=Math.round(O*100)/100,t=ke?1:0,n=Se?1:0,o=`${e},${a},${t},${n}`,c=Date.now();o===ve&&c-ye<240||(ve=o,ye=c,Ie.send({t:"in",s:0,x:e,y:a,b:0,n:t,k:n}))}setInterval(z,40);function et(){if(!(!f||U===null))return f.seats.find(e=>e.id===U)}function Ce(e){const a=e.settings||He,t=(n,o,c,l)=>`<button class="btn chico ${l?"on":""}" data-set="${n}" data-v="${o}">${c}</button>`;return`
    <div class="ajuste"><span>Volumen</span><div class="vol">
      <button class="btn chico" data-set="vol" data-v="${Math.max(0,a.vol-1)}">−</button>
      <div class="vol-bar">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<i class="${n<=a.vol?"on":""}" data-set="vol" data-v="${n}"></i>`).join("")}</div>
      <button class="btn chico" data-set="vol" data-v="${Math.min(10,a.vol+1)}">+</button>
    </div></div>
    <div class="ajuste"><span>Temblor de cámara</span><div>${t("shake",0,"No",a.shake===0)}${t("shake",1,"Poco",a.shake===1)}${t("shake",2,"Normal",a.shake===2)}</div></div>
    <div class="ajuste"><span>Números de daño</span><div>${t("nums",1,"Sí",a.nums)}${t("nums",0,"No",!a.nums)}</div></div>
    <div class="ajuste"><span>Cuadros por segundo</span><div>${t("fps",1,"Ver",a.fps)}${t("fps",0,"Ocultar",!a.fps)}</div></div>`}function Le(){w.querySelectorAll("[data-set]").forEach(e=>{e.onclick=()=>x({a:"set",k:e.dataset.set,v:Number(e.dataset.v)})})}function tt(e){const a=e.stats,t=(n,o)=>`<div><small>${n}</small><b>${o}</b></div>`;return`
    <div class="hoja">${a?t("Daño",`${a.dmg}%`)+t("Ritmo",`${a.rate}%`)+t("Área",`${a.area}%`)+t("Velocidad",`${a.speed}%`)+t("Crítico",`${a.crit}%`)+t("Armadura",`${a.armor}%`):""}</div>
    ${e.skills.map(n=>{const o=X.find(l=>l.id===n.id),c=Math.round((n.pow+(n.contract?.25:0))*100);return`<div class="linea" style="--c:${o.color}"><b>${n.evo?o.evo:o.name}</b><small>${o.sponsor} · nivel ${n.lv}${c?` · +${c}% daño`:""}${n.contract?" · contrato":""}</small></div>`}).join("")}
    ${e.items.map(n=>{const o=je.find(c=>c.id===n.id);return`<div class="linea obj"><b>${o.name}</b><small>${o.sponsor} · nivel ${n.lv}</small></div>`}).join("")}`}function F(e){return te.find(a=>a.id===e)||te[0]}function Ee(e){const a=F(e).start;return X.find(t=>t.id===a)||X[0]}function at(e,a){const t=Ue(e);if(!t)return"";const n=de[e.rarity]||de[0],o=e.kind==="evo"?"Evolución":n.name;return`<button class="cardx r${e.rarity}${e.kind==="evo"?" evo":""}" data-card="${a}" style="--c:${t.color};--r:${n.color}">
    <small><span>${t.from}</span><i>${o}</i></small><b>${t.title}</b>${t.desc}
    ${t.bonus?`<em>${t.bonus}</em>`:""}<u>${t.why}</u></button>`}function V(){if(me){A="afuera",w.innerHTML=Re(me),Ne(w);return}if(!f){A="wait",w.innerHTML=`<div class="screen"><div class="box"><span class="tag">Data Center 2.0</span><div class="title">Enjambre</div><div style="margin-top:8px;opacity:.75">${H?"Entrando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}const e=et(),a=f.phase==="play"&&!!e;document.body.classList.toggle("playing",a&&!L),a||(C(),C=()=>{},L=!1,oe=!1);const t=U!==null&&f.lead===U;if(a&&e){G="";const n=L?`play|${JSON.stringify(f.settings)}|${e.skills.length}|${e.items.length}`:"play";A!==n&&(A=n,ot(e,t)),it(e);return}if(f.phase==="pick"&&e){A="pick";const n=f.pickWhy==="cofre"?"Cofre escondido · épicas o mejores":f.pickWhy==="token"?"Cayó el jefe":`Nivel ${f.level}`,o=`pick|${e.picked}|${JSON.stringify(e.cards)}|${e.rerolls}`;if(o!==G){G=o,ne(30),w.innerHTML=`
        <div class="screen">
          <div class="head" style="display:flex;justify-content:space-between;align-items:center">
            <div><span class="tag">${n}</span><div class="title">Elegí tu mejora</div></div>
            <div class="badge" id="pick-time">${f.pickTime} s</div>
          </div>
          ${e.picked?'<div class="box" style="text-align:center;font-size:var(--f4)">Listo. Esperando al resto…</div>':`<div class="cards">${e.cards.map(at).join("")}</div>
               <button class="btn" id="reroll" ${e.rerolls>0?"":'disabled style="opacity:.4"'}>Cambiar cartas (${e.rerolls})</button>`}
        </div>`,w.querySelectorAll("[data-card]").forEach(l=>{l.onclick=()=>{ne(15),w.querySelectorAll("[data-card]").forEach(s=>s.classList.add(s===l?"elegida":"fuera")),x({a:"pick",i:Number(l.dataset.card)})}});const c=document.getElementById("reroll");c&&(c.onclick=()=>x({a:"reroll"}))}else{const c=document.getElementById("pick-time");c&&(c.textContent=`${f.pickTime} s`)}return}G="",nt(e,t)}function nt(e,a){const t=f,n=`${t.phase}|${a}|${H}|${t.difficulty}|${e?`${e.hero}${e.name}${e.color}`:"x"}|${t.seats.length}|${W}|${JSON.stringify(t.settings)}`;if(A==="lobby"&&n===G||A==="lobby"&&document.activeElement&&document.activeElement.id==="name-in")return;A="lobby",G=n;const o=t.phase==="over"||t.phase==="won",c=!e&&U!==null;w.innerHTML=`
    <div class="screen">
      ${Ae({juego:"Data Center 2.0",estado:Be(H,a),color:e?ue(e.color):void 0,volver:Ze})}
      <div class="title-row"><div><span class="tag">Cooperativo · hasta 4</span><div class="title">Enjambre</div></div><button class="btn guide-btn" id="guia">Guía</button></div>
      ${c?'<div class="box">La sala ya tiene cuatro jugadores. Mirá la partida desde el sillón.</div>':""}
      ${o?`
        <div class="box">
          <div class="label">${t.phase==="won"?"Datacenter recuperado":`Cayeron en ${Fe[t.sector].name}`}</div>
          <div style="font-size:var(--f5);margin-bottom:8px">Nivel ${t.level} · ${e?e.kills:0} bajas · ${t.secrets} secretos</div>
          ${a?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:.75">Esperando al líder…</div>'}
          ${qe(t.card)}
        </div>`:""}
      ${e?`
      <div class="box">
        <div class="label">Tu nombre</div>
        <div class="row">
          <input type="text" id="name-in" maxlength="14" value="${ae(e.name)}" placeholder="Tu nombre">
          <button class="btn" id="save-name">Guardar</button>
        </div>
      </div>`:""}
      ${e&&t.phase==="lobby"?`
      <div class="box vitrina" style="--c:${ue(e.color)}">
        <div class="vitrina-arriba">
          <div class="vitrina-marco" id="vitrina"></div>
          <div class="vitrina-ficha">
            <div class="label">Tu personaje</div>
            <b>${F(e.hero).name}</b>
            <small>${F(e.hero).role}</small>
            <p>${F(e.hero).passive}</p>
            <div class="vitrina-datos"><span>Vida <b>${F(e.hero).hp}</b></span><span>Paso <b>${F(e.hero).speed}</b></span></div>
            <div class="vitrina-arma" style="--c:${Ee(e.hero).color}">Arranca con <b>${Ee(e.hero).name}</b></div>
          </div>
        </div>
        <div class="heroes">${te.map(i=>`<button class="hero ${e.hero===i.id?"on":""}" data-hero="${i.id}"><b>${i.name}</b><small>${i.role}</small></button>`).join("")}</div>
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
      ${a&&t.phase==="lobby"?`
        <div class="box">
          <div class="label">Dificultad</div>
          <div class="row">${Ge.map(i=>`<button class="btn ${t.difficulty===i.id?"on":""}" data-diff="${i.id}">${i.name}</button>`).join("")}</div>
          <button class="btn primary" id="start">Entrar al datacenter</button>
        </div>
        <div class="box">
          <div class="label">Ajustes del proyector</div>
          ${Ce(t)}
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:t.phase==="lobby"?'<div class="box" style="text-align:center;opacity:.8">Esperando a que el líder arranque…</div>':""}
    </div>`;const l=(i,u)=>{const m=document.getElementById(i);m&&(m.onclick=u)};l("guia",ce),l("guia2",ce);const s=document.getElementById("vitrina");s&&e&&(Y||(Y=Ye()),Y.show(e.hero,e.color),s.appendChild(Y.canvas)),l("save-name",()=>{var u;const i=document.getElementById("name-in").value.trim().slice(0,14);i&&(ee=i,le("gd.jname",i),(u=document.activeElement)==null||u.blur(),x({a:"name",name:i}))}),w.querySelectorAll("[data-hero]").forEach(i=>{i.onclick=()=>{le("gd.enjambre.hero",i.dataset.hero),x({a:"hero",hero:i.dataset.hero})}}),w.querySelectorAll("[data-diff]").forEach(i=>{i.onclick=()=>x({a:"difficulty",difficulty:i.dataset.diff})});const h=i=>()=>{W=i,le("gd.enjambre.lefty",i?"1":"0"),V()};l("hand-r",h(!1)),l("hand-l",h(!0)),Le(),l("start",()=>x({a:"start"})),l("again",()=>x({a:"again"})),De(w,o?t.card:null),l("to-lobby",()=>x({a:"lobby"})),l("exit-game",()=>x({a:"exit"}))}function ot(e,a){var M;C();const t=(M=w.querySelector(".modal-card"))==null?void 0:M.scrollTop;w.innerHTML=`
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
    ${L?`
    <div class="modal"><div class="modal-card">
      <div class="title" style="margin-bottom:16px">${ae(e.name)}</div>
      ${tt(e)}
      ${a&&f?`<div class="label" style="margin-top:8px">Ajustes del proyector</div>${Ce(f)}`:""}
      <button class="btn on" id="m-resume">Seguir</button>
      <button class="btn" id="m-guia">Guía</button>
      ${a?'<button class="btn" id="m-again">Reiniciar partida</button><button class="btn" id="m-lobby">Volver a la sala</button><button class="btn danger" id="m-exit">Cerrar en el proyector</button>':""}
    </div></div>`:""}`;const n=document.getElementById("track"),o=document.getElementById("stick-base"),c=document.getElementById("stick-knob"),l=document.getElementById("pad");L&&(l.inert=!0);let s=56,h=0,i=0;const u=()=>H&&!L&&!oe&&!document.hidden;let m=null,g=0,r=0;const b=d=>{let y=d.clientX-g,S=d.clientY-r;const p=Math.hypot(y,S);p>s&&(g+=y/p*(p-s),r+=S/p*(p-s),y=y/p*s,S=S/p*s,v());const I=6,_=p>I?(Math.min(p,s)-I)/((s-I)*Math.min(p,s)):0,J=N*N+O*O<=.12**2;N=y*_,O=S*_,J&&N*N+O*O>.12**2&&z(),c.style.transform=`translate(${y}px,${S}px)`},v=()=>{o.style.transform=`translate(${g-h}px,${r-i}px)`};n.addEventListener("pointerdown",d=>{if(d.preventDefault(),m!==null||d.button!==0||!u())return;const y=n.getBoundingClientRect();h=y.left,i=y.top,s=Math.max(28,Math.min(56,Math.min(y.width,y.height)*.3)),m=d.pointerId,n.setPointerCapture(d.pointerId),g=d.clientX,r=d.clientY,v(),n.classList.add("on"),b(d)}),n.addEventListener("pointermove",d=>{d.pointerId===m&&(d.preventDefault(),b(d))});const B=()=>{const d=m;m=null,d!==null&&n.hasPointerCapture(d)&&n.releasePointerCapture(d),N=O=0,n.classList.remove("on")},D=d=>{d.pointerId===m&&(B(),z())};n.addEventListener("pointerup",D),n.addEventListener("pointercancel",D),n.addEventListener("lostpointercapture",D);const P=(d,y,S)=>{const p=document.getElementById(d);let I=null,_;const J=()=>{window.clearTimeout(_),y(!1),p.classList.remove("on")},ie=()=>{const E=I;I=null,E!==null&&p.hasPointerCapture(E)&&p.releasePointerCapture(E)},be=()=>{window.clearTimeout(_),y(!0),p.classList.add("on"),ne(S),z(),_=window.setTimeout(()=>{J(),z()},120)};p.addEventListener("pointerdown",E=>{E.button!==0||I!==null||!u()||(E.preventDefault(),I=E.pointerId,p.setPointerCapture(I),be())}),p.addEventListener("pointerup",E=>{E.pointerId===I&&ie()});const he=E=>{E.pointerId===I&&(ie(),J(),z())};return p.addEventListener("pointercancel",he),p.addEventListener("lostpointercapture",he),p.addEventListener("keydown",E=>{E.key!=="Enter"&&E.key!==" "||!u()||(E.preventDefault(),E.repeat||be())}),()=>{ie(),J()}},K=P("btn-dash",d=>{ke=d},20),R=P("btn-ult",d=>{Se=d},40);C=()=>{B(),K(),R(),z()};const k=w.querySelector(".modal-card");k&&t!==void 0&&(k.scrollTop=t);const j=(d,y)=>{const S=document.getElementById(d);S&&(S.onclick=y)},q=d=>()=>{L=d,A="",V()};j("open-menu",q(!0)),Le(),j("m-resume",q(!1)),j("m-again",()=>{L=!1,x({a:"again"})}),j("m-lobby",()=>{L=!1,x({a:"lobby"})}),j("m-guia",ce),j("m-exit",()=>{L=!1,x({a:"exit"})})}let xe="";function it(e){var i,u,m,g;const a=document.getElementById("hp-fill");if(a){const r=e.hp/e.maxHp;a.style.width=`${Math.max(0,Math.min(100,r*100))}%`,a.style.background=e.downed?"var(--caido)":r>.4?"var(--ok)":"var(--peligro)";const b=document.getElementById("hp-ghost");b&&(b.style.width=a.style.width);const v=document.getElementById("hp-num");v&&(v.textContent=e.downed?"CAÍDO":`${Math.max(0,e.hp)} / ${e.maxHp}`)}const t=document.getElementById("pad");if(t==null||t.classList.toggle("down",e.downed),t==null||t.classList.toggle("receiving",e.downed&&!!((i=e.rescue)!=null&&i.active)),e.downed&&!oe&&(C(),ne(200)),oe=e.downed,e.downed&&t){const r=(m=(u=e.rescue)==null?void 0:u.percent)!=null?m:0,b=!!((g=e.rescue)!=null&&g.active),v=document.getElementById("rescue-title"),B=b?"Rescate en curso":r?"Progreso guardado":"Esperando ayuda";v.textContent!==B&&(v.textContent=B),document.getElementById("rescue-percent").textContent=`${r}%`,document.getElementById("rescue-fill").style.transform=`scaleX(${r/100})`,document.getElementById("caido-txt").textContent=e.back?`Volvés automáticamente en ${e.back} s`:"Esperá a un compañero"}const n=document.getElementById("btn-dash");if(n){n.classList.toggle("ready",e.dashReady);const r=n.querySelector("small");r&&(r.textContent=e.dashReady?"Listo":e.dashWait?`${(e.dashWait/10).toFixed(1).replace(".",",")} s`:"Recargando")}const o=document.getElementById("btn-ult");o&&o.classList.toggle("ready",e.ult>=1);const c=document.getElementById("ult-fill");c&&(c.style.height=`${Math.round(e.ult*100)}%`);const l=document.getElementById("ult-txt");l&&(l.textContent=e.ult>=1?"¡Lista!":`${Math.round(e.ult*100)}%`);const s=e.skills.map(r=>`${r.id}${r.lv}${r.evo}`).join(),h=document.getElementById("mis");h&&(s!==xe||!h.firstChild)&&(xe=s,h.innerHTML=e.skills.map(r=>{const b=X.find(v=>v.id===r.id);return`<span class="${r.evo?"evo":""}" style="--c:${b.color}"><em>${ae(b.name)}</em>${r.lv}</span>`}).join(""))}V();
