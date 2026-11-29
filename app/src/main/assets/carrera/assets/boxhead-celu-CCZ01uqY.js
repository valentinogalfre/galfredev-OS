import{c as W}from"./link-BlOJfVdo.js";import{w as Z,W as A,P as ee,a as te,A as ae,M as ne}from"./protocol-T3_TiZyF.js";import{l as oe}from"./logo-BtF50ysd.js";import{h as ie,g as se}from"./touch-BGY8oz9L.js";ie();se();const q=new URLSearchParams(location.hash.slice(1));var G;const T=(G=q.get("r"))!=null?G:"",de=q.get("c")==="1";var J;const le=(J=q.get("n"))!=null?J:"",u=document.getElementById("app"),V=e=>`#${e.toString(16).padStart(6,"0")}`,ce=e=>e.replace(/[&<>"']/g,i=>`&#${i.charCodeAt(0)};`);let C=null,R=sessionStorage.getItem(`gd.boxhead.k.${T}`)||"",L=le||localStorage.getItem("gd.jname")||"",B=localStorage.getItem("gd.boxhead.lefty")==="1",S=localStorage.getItem("gd.boxhead.vibe")!=="0",n=null,P=!1,f=!1,X=!1,y="",D=0,H=0,z=!1,O=!1,F=!1,j=null,U=0,Y=0;const _=W(()=>({t:"join",room:T,name:L||"Jugador",key:R}),e=>{if(e.t==="joined"){C=e.id,R=e.key,L||(L=e.name);try{sessionStorage.setItem(`gd.boxhead.k.${T}`,R)}catch{}m(!0)}else e.t==="all"?(n=e.d,document.body.classList.toggle("playing",n.phase==="play"),n.phase==="play"&&y==="play"&&!f?N():m(!1)):e.t==="you"&&e.d.kicked&&(X=!0,m(!0))},e=>{P=e,y!=="play"&&m(!0)});function d(e){_.send({t:"cmd",d:e})}function v(){!n||n.phase!=="play"||_.send({t:"in",s:0,x:Math.round(D*100)/100,y:Math.round(H*100)/100,b:F?1:0,n:O?1:0,k:z?1:0})}setInterval(()=>{n&&n.phase==="play"&&v()},40);function K(){if(!(!n||C===null))return n.seats.find(e=>e.id===C)}function N(){const e=K();if(!e||!n)return;const i=document.getElementById("hp-fill");i&&(i.style.width=`${Math.max(0,Math.min(100,e.hp/e.maxHp*100))}%`,i.style.background=e.downed?"#ff9f1c":e.hp>40?"#7dff6b":"#ff5555");const t=document.getElementById("wep-name"),o=document.getElementById("wep-icon");if(o&&o.dataset.weapon!==e.weapon&&(o.textContent="",o.appendChild(Z(e.weapon)),o.dataset.weapon=e.weapon),t){const h=A[e.weapon];t.textContent=`${h.name}${e.ammo>=0?` (${e.ammo})`:" ∞"}`}const c=document.getElementById("btn-dash");c&&c.classList.toggle("ready",e.dashReady);const r=document.getElementById("my-score");r&&(r.textContent=e.downed?"¡CAÍDO!":e.dead?"MUERTO":`${e.score} pts`)}function m(e){if(X){y="kicked",u.innerHTML='<div class="screen"><div class="box"><div class="title">Te sacaron de la sala</div></div></div>';return}if(!n){y="wait",u.innerHTML=`<div class="screen"><div class="box"><div class="title">Boxhead: Horda</div><div style="margin-top:8px;opacity:0.75">${P?"Conectando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}const i=C!==null&&n.lead===C,t=K(),o=t?V(t.color):"#2e8bff";if(n.phase==="perk"){y="perk";const a=t?t.perkChoices:[],Q=t&&t.pickedPerk?`<div class="box" style="text-align:center;font-size:16px">¡Mejora elegida! Esperando al resto… (${n.perkTime} s)</div>`:`<div class="perks">${a.map(w=>{const M=ee[w];return`<button class="perk-card" data-perk="${w}" style="border-color:${M.color}"><b style="color:${M.color}">${M.title}</b><span>${M.desc}</span></button>`}).join("")}</div>`;u.innerHTML=`
      <div class="screen">
        <div class="head">
          <div class="title">Oleada ${n.wave} superada</div>
          <div class="badge">${n.perkTime} s</div>
        </div>
        ${Q}
      </div>`,u.querySelectorAll("[data-perk]").forEach(w=>{w.onclick=()=>d({a:"perk",perk:w.dataset.perk})});return}if(n.phase==="play"){if(y==="play"&&!e&&!f){N();return}y="play";const a=t?A[t.weapon]:A.pistol;u.innerHTML=`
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
        <div class="controls ${B?"lefty":""}">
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
      ${f?me(i):""}`,N(),re(),pe(i);return}y=n.phase;const c=te.map(a=>`<div class="swatch ${t&&t.color===a?"on":""}" data-color="${a}" style="background:${V(a)}"></div>`).join(""),r=ae.map(a=>`<button class="btn ${n.arena===a.id?"on":""}" data-arena="${a.id}">${a.name}</button>`).join(""),h=ne.map(a=>`<button class="btn ${n.mode===a.id?"on":""}" data-mode="${a.id}">${a.name}</button>`).join("");u.innerHTML=`
    <div class="screen">
      <header>
        <img src="${oe}" alt="galfredev">
        <div class="head-right">
          ${de?'<a class="back-remote" href="/">← Control</a>':""}
          <span class="badge" style="color:${o}">${i?"Líder":P?"Conectado":"Sin conexión"}</span>
        </div>
      </header>
      <div><span class="tag">Boxhead · Horda 6P</span><div class="title">Boxhead: Horda</div></div>

      ${n.phase==="over"?`
        <div class="box">
          <div class="label">Fin de la horda</div>
          <div style="font-size:19px;font-weight:600;margin-bottom:6px">Oleada ${n.wave} · Tu puntaje: ${t?t.score:0}</div>
          ${i?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:0.75">Esperando al líder…</div>'}
        </div>`:""}

      <div class="box">
        <div class="label">Tu personaje</div>
        <div class="row" style="margin-bottom:10px">
          <input type="text" id="name-in" maxlength="14" value="${ce(t?t.name:L)}" placeholder="Tu nombre">
          <button class="btn" id="save-name" style="margin:0 0 0 8px">Guardar</button>
        </div>
        <div class="swatches">${c}</div>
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
          <button class="btn ${B?"":"on"}" id="hand-r">Diestro</button>
          <button class="btn ${B?"on":""}" id="hand-l">Zurdo</button>
          <button class="btn ${S?"on":""}" id="vibe-tog">Vibración: ${S?"Sí":"No"}</button>
        </div>
        <details style="margin-top:8px"><summary>Créditos de sonido</summary>
          Disparos: Gunshot Sounds, © 2009 Vincent Sevedge (Tabasco), CC BY 3.0
          (creativecommons.org/licenses/by/3.0/); recortes, mezcla y conversión a mono.
          Voces: artisticdude. Explosiones: Iwan Gabovitch. Foley: qubodup, magnuswaker, seth-m y strexet.
        </details>
      </div>

      ${i&&n.phase==="lobby"?`
        <div class="box">
          <div class="label">Mapa</div>
          <div class="row">${r}</div>
          <div class="label" style="margin-top:6px">Modo</div>
          <div class="row">${h}<button class="btn ${n.friendlyFire?"on":""}" id="toggle-ff">Fuego amigo: ${n.friendlyFire?"Sí":"No"}</button></div>
          <button class="btn primary" id="start">Empezar oleada</button>
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:n.phase==="lobby"?`
        <div class="box" style="text-align:center;opacity:0.8">Esperando a que el líder arranque la oleada…</div>
      `:""}
    </div>`;const x=document.getElementById("save-name"),l=document.getElementById("name-in");x&&l&&(x.onclick=()=>{const a=l.value.trim().slice(0,14);if(a){L=a;try{localStorage.setItem("gd.jname",a)}catch{}d({a:"name",name:a})}}),u.querySelectorAll("[data-color]").forEach(a=>{a.onclick=()=>d({a:"color",color:Number(a.dataset.color)})}),u.querySelectorAll("[data-arena]").forEach(a=>{a.onclick=()=>d({a:"arena",arena:a.dataset.arena})}),u.querySelectorAll("[data-mode]").forEach(a=>{a.onclick=()=>d({a:"mode",mode:a.dataset.mode})});const g=document.getElementById("toggle-ff");g&&(g.onclick=()=>d({a:"ff",on:!n.friendlyFire}));const s=document.getElementById("hand-r");s&&(s.onclick=()=>{B=!1;try{localStorage.setItem("gd.boxhead.lefty","0")}catch{}m(!0)});const p=document.getElementById("hand-l");p&&(p.onclick=()=>{B=!0;try{localStorage.setItem("gd.boxhead.lefty","1")}catch{}m(!0)});const k=document.getElementById("vibe-tog");k&&(k.onclick=()=>{S=!S;try{localStorage.setItem("gd.boxhead.vibe",S?"1":"0")}catch{}m(!0)});const E=document.getElementById("start");E&&(E.onclick=()=>d({a:"start"}));const b=document.getElementById("again");b&&(b.onclick=()=>d({a:"again"}));const $=document.getElementById("to-lobby");$&&($.onclick=()=>d({a:"lobby"}));const I=document.getElementById("exit-game");I&&(I.onclick=()=>d({a:"exit"}))}function re(){const e=document.getElementById("joy-zone"),i=document.getElementById("stick-knob"),t=46;if(e&&i){const l=(s,p)=>{const k=s-U,E=p-Y,b=Math.hypot(k,E),$=Math.min(b,t),I=b>.1?k/b*$:0,a=b>.1?E/b*$:0;D=I/t,H=a/t,i.style.transform=`translate(${I}px, ${a}px)`,v()};e.addEventListener("pointerdown",s=>{s.preventDefault(),j=s.pointerId,e.setPointerCapture(s.pointerId);const p=document.getElementById("stick-base").getBoundingClientRect();U=p.left+p.width*.5,Y=p.top+p.height*.5,l(s.clientX,s.clientY)}),e.addEventListener("pointermove",s=>{s.pointerId===j&&(s.preventDefault(),l(s.clientX,s.clientY))});const g=s=>{s.pointerId===j&&(j=null,D=0,H=0,i.style.transform="translate(0px, 0px)",v())};e.addEventListener("pointerup",g),e.addEventListener("pointercancel",g)}const o=document.getElementById("btn-fire");if(o){o.addEventListener("pointerdown",g=>{g.preventDefault(),z=!0,o.classList.add("active"),navigator.vibrate&&navigator.vibrate(12),v()});const l=()=>{z=!1,o.classList.remove("active"),v()};o.addEventListener("pointerup",l),o.addEventListener("pointercancel",l),o.addEventListener("pointerleave",l)}const c=document.getElementById("btn-dash");c&&c.addEventListener("pointerdown",l=>{l.preventDefault(),O=!0,navigator.vibrate&&navigator.vibrate(20),v(),setTimeout(()=>{O=!1,v()},60)});const r=document.getElementById("btn-alt");r&&r.addEventListener("pointerdown",l=>{l.preventDefault(),F=!0,navigator.vibrate&&navigator.vibrate(16),v(),setTimeout(()=>{F=!1,v()},60)});const h=document.getElementById("wep-prev");h&&(h.onclick=()=>d({a:"weapon",dir:-1}));const x=document.getElementById("wep-next");x&&(x.onclick=()=>d({a:"weapon",dir:1}))}function me(e){return`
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
    </div>`}function pe(e){const i=document.getElementById("open-menu");i&&(i.onclick=()=>{f=!0,m(!0)});const t=document.getElementById("m-resume");if(t&&(t.onclick=()=>{f=!1,m(!0)}),e){const o=document.getElementById("m-again");o&&(o.onclick=()=>{f=!1,d({a:"again"})});const c=document.getElementById("m-lobby");c&&(c.onclick=()=>{f=!1,d({a:"lobby"})});const r=document.getElementById("m-exit");r&&(r.onclick=()=>{f=!1,d({a:"exit"})})}}m(!0);
