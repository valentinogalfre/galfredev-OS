import"./tarjeta-dqOH7a-h.js";import{w as te,W as z,P as ae,a as ne,C as oe,A as se,M as ie,d as le}from"./fighter-CLt2MOvr.js";import{h as de,g as ce,c as re,e as me}from"./touch-BhpeFEoA.js";import{c as ue,b as pe,e as be}from"./compartir-BPCH02eU.js";import{p as ve,e as ye}from"./afuera-Db6AD_EI.js";de();ce();const U=new URLSearchParams(location.hash.slice(1));var K;const T=(K=U.get("r"))!=null?K:"",fe=U.get("c")==="1";var W;const ge=(W=U.get("n"))!=null?W:"",m=document.getElementById("app"),X=e=>`#${e.toString(16).padStart(6,"0")}`,he=e=>e.replace(/[&<>"']/g,s=>`&#${s.charCodeAt(0)};`);let A=null,P=sessionStorage.getItem(`gd.boxhead.k.${T}`)||"",C=ge||localStorage.getItem("gd.jname")||"",S=localStorage.getItem("gd.boxhead.lefty")==="1",L=localStorage.getItem("gd.boxhead.vibe")!=="0",n=null,H=!1,$=!1,D=null,h="",O=0,q=0,F=!1,N=!1,V=!1,R=null,G=0,J=0;const Z=ue(()=>({t:"join",room:T,name:C||"Jugador",key:P}),e=>{if(e.t==="joined"){A=e.id,P=e.key,C||(C=e.name);try{sessionStorage.setItem(`gd.boxhead.k.${T}`,P)}catch{}u(!0)}else e.t==="all"?(n=e.d,document.body.classList.toggle("playing",n.phase==="play"),n.phase==="play"&&h==="play"&&!$?Y():u(!1)):e.t==="error"&&(D=e.code,e.code==="out"&&sessionStorage.removeItem(`gd.boxhead.k.${T}`),document.body.classList.remove("playing"),u(!0))},e=>{H=e,(D||h!=="play")&&u(!0)});function l(e){Z.send({t:"cmd",d:e})}let Q="",_=0;function v(){if(!n||n.phase!=="play")return;const e=Math.round(O*100)/100,s=Math.round(q*100)/100,t=V?1:0,o=N?1:0,d=F?1:0,c=`${e},${s},${t},${o},${d}`,p=Date.now();c===Q&&p-_<240||(Q=c,_=p,Z.send({t:"in",s:0,x:e,y:s,b:t,n:o,k:d}))}setInterval(()=>{n&&n.phase==="play"&&v()},40);function ee(){if(!(!n||A===null))return n.seats.find(e=>e.id===A)}function Y(){const e=ee();if(!e||!n)return;const s=document.getElementById("hp-fill");s&&(s.style.width=`${Math.max(0,Math.min(100,e.hp/e.maxHp*100))}%`,s.style.background=e.downed?"#ff9f1c":e.hp>40?"#7dff6b":"#ff5555");const t=document.getElementById("wep-name"),o=document.getElementById("wep-icon");if(o&&o.dataset.weapon!==e.weapon&&(o.textContent="",o.appendChild(te(e.weapon)),o.dataset.weapon=e.weapon),t){const p=z[e.weapon];t.textContent=`${p.name}${e.ammo>=0?` (${e.ammo})`:" ∞"}`}const d=document.getElementById("btn-dash");d&&d.classList.toggle("ready",e.dashReady);const c=document.getElementById("my-score");c&&(c.textContent=e.downed?"¡CAÍDO!":e.dead?"MUERTO":`${e.score} pts`)}function u(e){if(D){h="afuera",m.innerHTML=ve(D),ye(m);return}if(!n){h="wait",m.innerHTML=`<div class="screen"><div class="box"><div class="title">Boxhead: Horda</div><div style="margin-top:8px;opacity:0.75">${H?"Conectando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}const s=A!==null&&n.lead===A,t=ee(),o=t?X(t.color):"#2e8bff";if(n.phase==="perk"){h="perk";const a=t?t.perkChoices:[],f=t&&t.pickedPerk?`<div class="box" style="text-align:center;font-size:16px">¡Mejora elegida! Esperando al resto… (${n.perkTime} s)</div>`:`<div class="perks">${a.map(g=>{const M=ae[g];return`<button class="perk-card" data-perk="${g}" style="border-color:${M.color}"><b style="color:${M.color}">${M.title}</b><span>${M.desc}</span></button>`}).join("")}</div>`;m.innerHTML=`
      <div class="screen">
        <div class="head">
          <div class="title">Oleada ${n.wave} superada</div>
          <div class="badge">${n.perkTime} s</div>
        </div>
        ${f}
      </div>`,m.querySelectorAll("[data-perk]").forEach(g=>{g.onclick=()=>l({a:"perk",perk:g.dataset.perk})});return}if(n.phase==="play"){if(h==="play"&&!e&&!$){Y();return}h="play";const a=t?z[t.weapon]:z.pistol;m.innerHTML=`
      <div class="pad">
        <div class="hud-bar">
          <div class="hp-wrap">
            <span id="my-score" style="font-size:13px;font-weight:600;color:${o}">${t?t.score:0} pts</span>
            <div class="hp-bar"><div class="hp-fill" id="hp-fill" style="width:${t?t.hp/t.maxHp*100:100}%"></div></div>
          </div>
          <div class="wep-bar">
            <button class="wep-btn" id="wep-prev">‹</button>
            <span id="wep-icon" aria-hidden="true"></span>
            <div class="wep-name" id="wep-name">${a.name}${t&&t.ammo>=0?` (${t.ammo})`:" ∞"}</div>
            <button class="wep-btn" id="wep-next">›</button>
          </div>
          <button class="wep-btn" id="open-menu">Menú</button>
        </div>
        <div class="controls ${S?"lefty":""}">
          <div class="zone" id="joy-zone">
            <div class="stick-base" id="stick-base"><div class="stick-knob" id="stick-knob"></div></div>
          </div>
          <div class="actions">
            <div class="side-col">
              <button class="act-btn small ready" id="btn-dash">ESQUIVE<small>Dash</small></button>
              <button class="act-btn small" id="btn-alt">BARRIL<small>Explosivo</small></button>
            </div>
            <button class="act-btn fire" id="btn-fire">DISPARAR<small>Mantener</small></button>
          </div>
        </div>
      </div>
      ${$?ke(s):""}`,Y(),$e(),xe(s);return}h=n.phase;const d=ne.map(a=>`<div class="swatch ${t&&t.color===a?"on":""}" data-color="${a}" style="background:${X(a)}"></div>`).join(""),c=oe.map((a,f)=>`<button class="look ${t&&t.look===f?"on":""}" data-look="${f}"><canvas width="132" height="132"></canvas><b>${a.name}</b><span>${a.tag}</span></button>`).join(""),p=se.map(a=>`<button class="btn ${n.arena===a.id?"on":""}" data-arena="${a.id}">${a.name}</button>`).join(""),j=ie.map(a=>`<button class="btn ${n.mode===a.id?"on":""}" data-mode="${a.id}">${a.name}</button>`).join("");m.innerHTML=`
    <div class="screen">
      ${re({juego:"Horda",estado:me(H,s),color:o,volver:fe})}
      <div class="title-row"><div><span class="tag">Oleadas · hasta 6</span><div class="title">Horda</div></div></div>

      ${n.phase==="over"?`
        <div class="box">
          <div class="label">Fin de la horda</div>
          <div style="font-size:19px;font-weight:600;margin-bottom:6px">Oleada ${n.wave} · Tu puntaje: ${t?t.score:0}</div>
          ${s?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:0.75">Esperando al líder…</div>'}
          ${pe(n.card)}
        </div>`:""}

      <div class="box">
        <div class="label">Tu personaje</div>
        <div class="row" style="margin-bottom:10px">
          <input type="text" id="name-in" maxlength="14" value="${he(t?t.name:C)}" placeholder="Tu nombre">
          <button class="btn" id="save-name" style="margin:0 0 0 8px">Guardar</button>
        </div>
        <div class="swatches">${d}</div>
        <div class="label" style="margin-top:12px">Quién sos</div>
        <div class="looks">${c}</div>
      </div>

      <div class="box">
        <div class="label">Controles</div>
        <div class="legend" style="margin-bottom:10px">
          <div><b>DISPARAR</b> Tira hacia donde mirás</div>
          <div><b>ESQUIVE</b> Impulso rápido sin daño</div>
          <div><b>BARRIL</b> Planta barril o tira granada</div>
          <div><b>‹ / ›</b> Cambia de arma</div>
          <div><b>CÁPSULA</b> Esperá el aterrizaje y acercate para recargar y curarte.</div>
        </div>
        <div class="row">
          <button class="btn ${S?"":"on"}" id="hand-r">Diestro</button>
          <button class="btn ${S?"on":""}" id="hand-l">Zurdo</button>
          <button class="btn ${L?"on":""}" id="vibe-tog">Vibración: ${L?"Sí":"No"}</button>
        </div>
        <details style="margin-top:8px"><summary>Créditos de sonido</summary>
          Disparos: Gunshot Sounds, © 2009 Vincent Sevedge (Tabasco), CC BY 3.0
          (creativecommons.org/licenses/by/3.0/); recortes, mezcla y conversión a mono.
          Voces: artisticdude. Explosiones: Iwan Gabovitch. Foley: qubodup, magnuswaker, seth-m y strexet.
        </details>
      </div>

      ${s&&n.phase==="lobby"?`
        <div class="box">
          <div class="label">Mapa</div>
          <div class="row">${p}</div>
          <div class="label" style="margin-top:6px">Modo</div>
          <div class="row">${j}<button class="btn ${n.friendlyFire?"on":""}" id="toggle-ff">Fuego amigo: ${n.friendlyFire?"Sí":"No"}</button></div>
          <button class="btn primary" id="start">Empezar oleada</button>
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:n.phase==="lobby"?`
        <div class="box" style="text-align:center;opacity:0.8">Esperando a que el líder arranque la oleada…</div>
      `:""}
    </div>`;const r=document.getElementById("save-name"),k=document.getElementById("name-in");r&&k&&(r.onclick=()=>{const a=k.value.trim().slice(0,14);if(a){C=a;try{localStorage.setItem("gd.jname",a)}catch{}l({a:"name",name:a})}}),m.querySelectorAll("[data-look]").forEach(a=>{const f=Number(a.dataset.look),g=a.querySelector("canvas").getContext("2d");g.setTransform(2.4,0,0,2.4,0,0),le(g,20,33,{look:f,color:o,aimX:.94,aimY:.34,bob:0,stride:0,weapon:["shotgun","uzi","railgun","rocket","pistol","uzi"][f],recoil:0,flash:0,hit:!1,dash:!1}),a.onclick=()=>l({a:"look",look:f})}),m.querySelectorAll("[data-color]").forEach(a=>{a.onclick=()=>l({a:"color",color:Number(a.dataset.color)})}),m.querySelectorAll("[data-arena]").forEach(a=>{a.onclick=()=>l({a:"arena",arena:a.dataset.arena})}),m.querySelectorAll("[data-mode]").forEach(a=>{a.onclick=()=>l({a:"mode",mode:a.dataset.mode})});const i=document.getElementById("toggle-ff");i&&(i.onclick=()=>l({a:"ff",on:!n.friendlyFire}));const b=document.getElementById("hand-r");b&&(b.onclick=()=>{S=!1;try{localStorage.setItem("gd.boxhead.lefty","0")}catch{}u(!0)});const x=document.getElementById("hand-l");x&&(x.onclick=()=>{S=!0;try{localStorage.setItem("gd.boxhead.lefty","1")}catch{}u(!0)});const E=document.getElementById("vibe-tog");E&&(E.onclick=()=>{L=!L;try{localStorage.setItem("gd.boxhead.vibe",L?"1":"0")}catch{}u(!0)});const y=document.getElementById("start");y&&(y.onclick=()=>l({a:"start"}));const I=document.getElementById("again");I&&(I.onclick=()=>l({a:"again"})),be(document,n.phase==="over"?n.card:null);const w=document.getElementById("to-lobby");w&&(w.onclick=()=>l({a:"lobby"}));const B=document.getElementById("exit-game");B&&(B.onclick=()=>l({a:"exit"}))}function $e(){const e=document.getElementById("joy-zone"),s=document.getElementById("stick-knob"),t=46;if(e&&s){const r=(i,b)=>{const x=i-G,E=b-J,y=Math.hypot(x,E),I=Math.min(y,t),w=y>.1?x/y*I:0,B=y>.1?E/y*I:0;O=w/t,q=B/t,s.style.transform=`translate(${w}px, ${B}px)`,v()};e.addEventListener("pointerdown",i=>{i.preventDefault(),R=i.pointerId,e.setPointerCapture(i.pointerId);const b=document.getElementById("stick-base").getBoundingClientRect();G=b.left+b.width*.5,J=b.top+b.height*.5,r(i.clientX,i.clientY)}),e.addEventListener("pointermove",i=>{i.pointerId===R&&(i.preventDefault(),r(i.clientX,i.clientY))});const k=i=>{i.pointerId===R&&(R=null,O=0,q=0,s.style.transform="translate(0px, 0px)",v())};e.addEventListener("pointerup",k),e.addEventListener("pointercancel",k)}const o=document.getElementById("btn-fire");if(o){o.addEventListener("pointerdown",k=>{k.preventDefault(),F=!0,o.classList.add("active"),navigator.vibrate&&navigator.vibrate(12),v()});const r=()=>{F=!1,o.classList.remove("active"),v()};o.addEventListener("pointerup",r),o.addEventListener("pointercancel",r),o.addEventListener("pointerleave",r)}const d=document.getElementById("btn-dash");d&&d.addEventListener("pointerdown",r=>{r.preventDefault(),N=!0,navigator.vibrate&&navigator.vibrate(20),v(),setTimeout(()=>{N=!1,v()},60)});const c=document.getElementById("btn-alt");c&&c.addEventListener("pointerdown",r=>{r.preventDefault(),V=!0,navigator.vibrate&&navigator.vibrate(16),v(),setTimeout(()=>{V=!1,v()},60)});const p=document.getElementById("wep-prev");p&&(p.onclick=()=>l({a:"weapon",dir:-1}));const j=document.getElementById("wep-next");j&&(j.onclick=()=>l({a:"weapon",dir:1}))}function ke(e){return`
    <div class="modal">
      <div class="modal-card">
        <div class="title" style="margin-bottom:14px">Menú</div>
        <button class="btn on" id="m-resume">Seguir</button>
        ${e?`
          <button class="btn" id="m-again">Reiniciar oleada</button>
          <button class="btn" id="m-lobby">Volver a la sala</button>
          <button class="btn danger" id="m-exit">Cerrar en el proyector</button>
        `:""}
      </div>
    </div>`}function xe(e){const s=document.getElementById("open-menu");s&&(s.onclick=()=>{$=!0,u(!0)});const t=document.getElementById("m-resume");if(t&&(t.onclick=()=>{$=!1,u(!0)}),e){const o=document.getElementById("m-again");o&&(o.onclick=()=>{$=!1,l({a:"again"})});const d=document.getElementById("m-lobby");d&&(d.onclick=()=>{$=!1,l({a:"lobby"})});const c=document.getElementById("m-exit");c&&(c.onclick=()=>{$=!1,l({a:"exit"})})}}u(!0);
