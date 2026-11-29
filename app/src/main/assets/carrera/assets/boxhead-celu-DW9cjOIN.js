import{c as Z}from"./link-BlOJfVdo.js";import{w as ee,W as P,P as te,a as ae,C as ne,A as oe,M as se,d as ie}from"./fighter-CLt2MOvr.js";import{l as le}from"./logo-BtF50ysd.js";import{h as de,g as ce}from"./touch-BGY8oz9L.js";de();ce();const Y=new URLSearchParams(location.hash.slice(1));var J;const z=(J=Y.get("r"))!=null?J:"",re=Y.get("c")==="1";var Q;const me=(Q=Y.get("n"))!=null?Q:"",m=document.getElementById("app"),U=e=>`#${e.toString(16).padStart(6,"0")}`,pe=e=>e.replace(/[&<>"']/g,s=>`&#${s.charCodeAt(0)};`);let M=null,T=sessionStorage.getItem(`gd.boxhead.k.${z}`)||"",L=me||localStorage.getItem("gd.jname")||"",S=localStorage.getItem("gd.boxhead.lefty")==="1",C=localStorage.getItem("gd.boxhead.vibe")!=="0",n=null,D=!1,h=!1,_=!1,g="",H=0,O=0,q=!1,F=!1,N=!1,A=null,X=0,G=0;const K=Z(()=>({t:"join",room:z,name:L||"Jugador",key:T}),e=>{if(e.t==="joined"){M=e.id,T=e.key,L||(L=e.name);try{sessionStorage.setItem(`gd.boxhead.k.${z}`,T)}catch{}p(!0)}else e.t==="all"?(n=e.d,document.body.classList.toggle("playing",n.phase==="play"),n.phase==="play"&&g==="play"&&!h?V():p(!1)):e.t==="you"&&e.d.kicked&&(_=!0,p(!0))},e=>{D=e,g!=="play"&&p(!0)});function l(e){K.send({t:"cmd",d:e})}function v(){!n||n.phase!=="play"||K.send({t:"in",s:0,x:Math.round(H*100)/100,y:Math.round(O*100)/100,b:N?1:0,n:F?1:0,k:q?1:0})}setInterval(()=>{n&&n.phase==="play"&&v()},40);function W(){if(!(!n||M===null))return n.seats.find(e=>e.id===M)}function V(){const e=W();if(!e||!n)return;const s=document.getElementById("hp-fill");s&&(s.style.width=`${Math.max(0,Math.min(100,e.hp/e.maxHp*100))}%`,s.style.background=e.downed?"#ff9f1c":e.hp>40?"#7dff6b":"#ff5555");const a=document.getElementById("wep-name"),o=document.getElementById("wep-icon");if(o&&o.dataset.weapon!==e.weapon&&(o.textContent="",o.appendChild(ee(e.weapon)),o.dataset.weapon=e.weapon),a){const x=P[e.weapon];a.textContent=`${x.name}${e.ammo>=0?` (${e.ammo})`:" ∞"}`}const c=document.getElementById("btn-dash");c&&c.classList.toggle("ready",e.dashReady);const r=document.getElementById("my-score");r&&(r.textContent=e.downed?"¡CAÍDO!":e.dead?"MUERTO":`${e.score} pts`)}function p(e){if(_){g="kicked",m.innerHTML='<div class="screen"><div class="box"><div class="title">Te sacaron de la sala</div></div></div>';return}if(!n){g="wait",m.innerHTML=`<div class="screen"><div class="box"><div class="title">Boxhead: Horda</div><div style="margin-top:8px;opacity:0.75">${D?"Conectando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}const s=M!==null&&n.lead===M,a=W(),o=a?U(a.color):"#2e8bff";if(n.phase==="perk"){g="perk";const t=a?a.perkChoices:[],y=a&&a.pickedPerk?`<div class="box" style="text-align:center;font-size:16px">¡Mejora elegida! Esperando al resto… (${n.perkTime} s)</div>`:`<div class="perks">${t.map(f=>{const j=te[f];return`<button class="perk-card" data-perk="${f}" style="border-color:${j.color}"><b style="color:${j.color}">${j.title}</b><span>${j.desc}</span></button>`}).join("")}</div>`;m.innerHTML=`
      <div class="screen">
        <div class="head">
          <div class="title">Oleada ${n.wave} superada</div>
          <div class="badge">${n.perkTime} s</div>
        </div>
        ${y}
      </div>`,m.querySelectorAll("[data-perk]").forEach(f=>{f.onclick=()=>l({a:"perk",perk:f.dataset.perk})});return}if(n.phase==="play"){if(g==="play"&&!e&&!h){V();return}g="play";const t=a?P[a.weapon]:P.pistol;m.innerHTML=`
      <div class="pad">
        <div class="hud-bar">
          <div class="hp-wrap">
            <span id="my-score" style="font-size:13px;font-weight:600;color:${o}">${a?a.score:0} pts</span>
            <div class="hp-bar"><div class="hp-fill" id="hp-fill" style="width:${a?a.hp/a.maxHp*100:100}%"></div></div>
          </div>
          <div class="wep-bar">
            <button class="wep-btn" id="wep-prev">‹</button>
            <span id="wep-icon" aria-hidden="true"></span>
            <div class="wep-name" id="wep-name">${t.name}${a&&a.ammo>=0?` (${a.ammo})`:" ∞"}</div>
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
      ${h?ve(s):""}`,V(),ue(),be(s);return}g=n.phase;const c=ae.map(t=>`<div class="swatch ${a&&a.color===t?"on":""}" data-color="${t}" style="background:${U(t)}"></div>`).join(""),r=ne.map((t,y)=>`<button class="look ${a&&a.look===y?"on":""}" data-look="${y}"><canvas width="132" height="132"></canvas><b>${t.name}</b><span>${t.tag}</span></button>`).join(""),x=oe.map(t=>`<button class="btn ${n.arena===t.id?"on":""}" data-arena="${t.id}">${t.name}</button>`).join(""),R=se.map(t=>`<button class="btn ${n.mode===t.id?"on":""}" data-mode="${t.id}">${t.name}</button>`).join("");m.innerHTML=`
    <div class="screen">
      <header>
        <img src="${le}" alt="galfredev">
        <div class="head-right">
          ${re?'<a class="back-remote" href="/">← Control</a>':""}
          <span class="badge" style="color:${o}">${s?"Líder":D?"Conectado":"Sin conexión"}</span>
        </div>
      </header>
      <div><span class="tag">Boxhead · Horda 6P</span><div class="title">Boxhead: Horda</div></div>

      ${n.phase==="over"?`
        <div class="box">
          <div class="label">Fin de la horda</div>
          <div style="font-size:19px;font-weight:600;margin-bottom:6px">Oleada ${n.wave} · Tu puntaje: ${a?a.score:0}</div>
          ${s?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:0.75">Esperando al líder…</div>'}
        </div>`:""}

      <div class="box">
        <div class="label">Tu personaje</div>
        <div class="row" style="margin-bottom:10px">
          <input type="text" id="name-in" maxlength="14" value="${pe(a?a.name:L)}" placeholder="Tu nombre">
          <button class="btn" id="save-name" style="margin:0 0 0 8px">Guardar</button>
        </div>
        <div class="swatches">${c}</div>
        <div class="label" style="margin-top:12px">Quién sos</div>
        <div class="looks">${r}</div>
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
          <button class="btn ${C?"on":""}" id="vibe-tog">Vibración: ${C?"Sí":"No"}</button>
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
          <div class="row">${x}</div>
          <div class="label" style="margin-top:6px">Modo</div>
          <div class="row">${R}<button class="btn ${n.friendlyFire?"on":""}" id="toggle-ff">Fuego amigo: ${n.friendlyFire?"Sí":"No"}</button></div>
          <button class="btn primary" id="start">Empezar oleada</button>
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:n.phase==="lobby"?`
        <div class="box" style="text-align:center;opacity:0.8">Esperando a que el líder arranque la oleada…</div>
      `:""}
    </div>`;const d=document.getElementById("save-name"),k=document.getElementById("name-in");d&&k&&(d.onclick=()=>{const t=k.value.trim().slice(0,14);if(t){L=t;try{localStorage.setItem("gd.jname",t)}catch{}l({a:"name",name:t})}}),m.querySelectorAll("[data-look]").forEach(t=>{const y=Number(t.dataset.look),f=t.querySelector("canvas").getContext("2d");f.setTransform(2.4,0,0,2.4,0,0),ie(f,20,33,{look:y,color:o,aimX:.94,aimY:.34,bob:0,stride:0,weapon:["shotgun","uzi","railgun","rocket","pistol","uzi"][y],recoil:0,flash:0,hit:!1,dash:!1}),t.onclick=()=>l({a:"look",look:y})}),m.querySelectorAll("[data-color]").forEach(t=>{t.onclick=()=>l({a:"color",color:Number(t.dataset.color)})}),m.querySelectorAll("[data-arena]").forEach(t=>{t.onclick=()=>l({a:"arena",arena:t.dataset.arena})}),m.querySelectorAll("[data-mode]").forEach(t=>{t.onclick=()=>l({a:"mode",mode:t.dataset.mode})});const i=document.getElementById("toggle-ff");i&&(i.onclick=()=>l({a:"ff",on:!n.friendlyFire}));const u=document.getElementById("hand-r");u&&(u.onclick=()=>{S=!1;try{localStorage.setItem("gd.boxhead.lefty","0")}catch{}p(!0)});const $=document.getElementById("hand-l");$&&($.onclick=()=>{S=!0;try{localStorage.setItem("gd.boxhead.lefty","1")}catch{}p(!0)});const E=document.getElementById("vibe-tog");E&&(E.onclick=()=>{C=!C;try{localStorage.setItem("gd.boxhead.vibe",C?"1":"0")}catch{}p(!0)});const b=document.getElementById("start");b&&(b.onclick=()=>l({a:"start"}));const w=document.getElementById("again");w&&(w.onclick=()=>l({a:"again"}));const I=document.getElementById("to-lobby");I&&(I.onclick=()=>l({a:"lobby"}));const B=document.getElementById("exit-game");B&&(B.onclick=()=>l({a:"exit"}))}function ue(){const e=document.getElementById("joy-zone"),s=document.getElementById("stick-knob"),a=46;if(e&&s){const d=(i,u)=>{const $=i-X,E=u-G,b=Math.hypot($,E),w=Math.min(b,a),I=b>.1?$/b*w:0,B=b>.1?E/b*w:0;H=I/a,O=B/a,s.style.transform=`translate(${I}px, ${B}px)`,v()};e.addEventListener("pointerdown",i=>{i.preventDefault(),A=i.pointerId,e.setPointerCapture(i.pointerId);const u=document.getElementById("stick-base").getBoundingClientRect();X=u.left+u.width*.5,G=u.top+u.height*.5,d(i.clientX,i.clientY)}),e.addEventListener("pointermove",i=>{i.pointerId===A&&(i.preventDefault(),d(i.clientX,i.clientY))});const k=i=>{i.pointerId===A&&(A=null,H=0,O=0,s.style.transform="translate(0px, 0px)",v())};e.addEventListener("pointerup",k),e.addEventListener("pointercancel",k)}const o=document.getElementById("btn-fire");if(o){o.addEventListener("pointerdown",k=>{k.preventDefault(),q=!0,o.classList.add("active"),navigator.vibrate&&navigator.vibrate(12),v()});const d=()=>{q=!1,o.classList.remove("active"),v()};o.addEventListener("pointerup",d),o.addEventListener("pointercancel",d),o.addEventListener("pointerleave",d)}const c=document.getElementById("btn-dash");c&&c.addEventListener("pointerdown",d=>{d.preventDefault(),F=!0,navigator.vibrate&&navigator.vibrate(20),v(),setTimeout(()=>{F=!1,v()},60)});const r=document.getElementById("btn-alt");r&&r.addEventListener("pointerdown",d=>{d.preventDefault(),N=!0,navigator.vibrate&&navigator.vibrate(16),v(),setTimeout(()=>{N=!1,v()},60)});const x=document.getElementById("wep-prev");x&&(x.onclick=()=>l({a:"weapon",dir:-1}));const R=document.getElementById("wep-next");R&&(R.onclick=()=>l({a:"weapon",dir:1}))}function ve(e){return`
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
    </div>`}function be(e){const s=document.getElementById("open-menu");s&&(s.onclick=()=>{h=!0,p(!0)});const a=document.getElementById("m-resume");if(a&&(a.onclick=()=>{h=!1,p(!0)}),e){const o=document.getElementById("m-again");o&&(o.onclick=()=>{h=!1,l({a:"again"})});const c=document.getElementById("m-lobby");c&&(c.onclick=()=>{h=!1,l({a:"lobby"})});const r=document.getElementById("m-exit");r&&(r.onclick=()=>{h=!1,l({a:"exit"})})}}p(!0);
