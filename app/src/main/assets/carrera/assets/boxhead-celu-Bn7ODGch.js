import{c as G,l as Z}from"./link-Czo2AuNb.js";import{h as ee,g as te}from"./touch-BGY8oz9L.js";import{W as A,P as ae,a as ne,A as oe,M as ie}from"./protocol-D_WJ1ZPO.js";ee();te();const F=new URLSearchParams(location.hash.slice(1));var Y;const T=(Y=F.get("r"))!=null?Y:"",se=F.get("c")==="1";var J;const le=(J=F.get("n"))!=null?J:"",u=document.getElementById("app"),q=e=>`#${e.toString(16).padStart(6,"0")}`,de=e=>e.replace(/[&<>"']/g,o=>`&#${o.charCodeAt(0)};`);let L=null,C=sessionStorage.getItem(`gd.boxhead.k.${T}`)||"",S=le||localStorage.getItem("gd.jname")||"",B=localStorage.getItem("gd.boxhead.lefty")==="1",w=localStorage.getItem("gd.boxhead.vibe")!=="0",n=null,P=!1,y=!1,X=!1,f="",D=0,H=0,O=!1,z=!1,N=!1,j=null,U=0,V=0;const _=G(()=>({t:"join",room:T,name:S||"Jugador",key:C}),e=>{if(e.t==="joined"){L=e.id,C=e.key,S||(S=e.name);try{sessionStorage.setItem(`gd.boxhead.k.${T}`,C)}catch{}r(!0)}else e.t==="all"?(n=e.d,document.body.classList.toggle("playing",n.phase==="play"),n.phase==="play"&&f==="play"&&!y?Q():r(!1)):e.t==="you"&&e.d.kicked&&(X=!0,r(!0))},e=>{P=e,f!=="play"&&r(!0)});function l(e){_.send({t:"cmd",d:e})}function b(){!n||n.phase!=="play"||_.send({t:"in",s:0,x:Math.round(D*100)/100,y:Math.round(H*100)/100,b:N?1:0,n:z?1:0,k:O?1:0})}setInterval(()=>{n&&n.phase==="play"&&b()},40);function K(){if(!(!n||L===null))return n.seats.find(e=>e.id===L)}function Q(){const e=K();if(!e||!n)return;const o=document.getElementById("hp-fill");o&&(o.style.width=`${Math.max(0,Math.min(100,e.hp/e.maxHp*100))}%`,o.style.background=e.downed?"#ff9f1c":e.hp>40?"#7dff6b":"#ff5555");const t=document.getElementById("wep-name");if(t){const m=A[e.weapon];t.textContent=`${m.name}${e.ammo>=0?` (${e.ammo})`:" ∞"}`}const s=document.getElementById("btn-dash");s&&s.classList.toggle("ready",e.dashReady);const c=document.getElementById("my-score");c&&(c.textContent=e.downed?"¡CAÍDO!":e.dead?"MUERTO":`${e.score} pts`)}function r(e){if(X){f="kicked",u.innerHTML='<div class="screen"><div class="box"><div class="title">Te sacaron de la sala</div></div></div>';return}if(!n){f="wait",u.innerHTML=`<div class="screen"><div class="box"><div class="title">Boxhead: Horda</div><div style="margin-top:8px;opacity:0.75">${P?"Conectando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}const o=L!==null&&n.lead===L,t=K(),s=t?q(t.color):"#2e8bff";if(n.phase==="perk"){f="perk";const a=t?t.perkChoices:[],W=t&&t.pickedPerk?`<div class="box" style="text-align:center;font-size:16px">¡Mejora elegida! Esperando al resto… (${n.perkTime} s)</div>`:`<div class="perks">${a.map(I=>{const R=ae[I];return`<button class="perk-card" data-perk="${I}" style="border-color:${R.color}"><b style="color:${R.color}">${R.title}</b><span>${R.desc}</span></button>`}).join("")}</div>`;u.innerHTML=`
      <div class="screen">
        <div class="head">
          <div class="title">Oleada ${n.wave} superada</div>
          <div class="badge">${n.perkTime} s</div>
        </div>
        ${W}
      </div>`,u.querySelectorAll("[data-perk]").forEach(I=>{I.onclick=()=>l({a:"perk",perk:I.dataset.perk})});return}if(n.phase==="play"){if(f==="play"&&!e&&!y){Q();return}f="play";const a=t?A[t.weapon]:A.pistol;u.innerHTML=`
      <div class="pad">
        <div class="hud-bar">
          <div class="hp-wrap">
            <span id="my-score" style="font-size:13px;font-weight:600;color:${s}">${t?t.score:0} pts</span>
            <div class="hp-bar"><div class="hp-fill" id="hp-fill" style="width:${t?t.hp/t.maxHp*100:100}%"></div></div>
          </div>
          <div class="wep-bar">
            <button class="wep-btn" id="wep-prev">‹</button>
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
      ${y?re(o):""}`,ce(),me(o);return}f=n.phase;const c=ne.map(a=>`<div class="swatch ${t&&t.color===a?"on":""}" data-color="${a}" style="background:${q(a)}"></div>`).join(""),m=oe.map(a=>`<button class="btn ${n.arena===a.id?"on":""}" data-arena="${a.id}">${a.name}</button>`).join(""),M=ie.map(a=>`<button class="btn ${n.mode===a.id?"on":""}" data-mode="${a.id}">${a.name}</button>`).join("");u.innerHTML=`
    <div class="screen">
      <header>
        <img src="${Z}" alt="galfredev">
        <div class="head-right">
          ${se?'<a class="back-remote" href="/">← Control</a>':""}
          <span class="badge" style="color:${s}">${o?"Líder":P?"Conectado":"Sin conexión"}</span>
        </div>
      </header>
      <div><span class="tag">Boxhead · Horda 6P</span><div class="title">Boxhead: Horda</div></div>

      ${n.phase==="over"?`
        <div class="box">
          <div class="label">Fin de la horda</div>
          <div style="font-size:19px;font-weight:600;margin-bottom:6px">Oleada ${n.wave} · Tu puntaje: ${t?t.score:0}</div>
          ${o?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:0.75">Esperando al líder…</div>'}
        </div>`:""}

      <div class="box">
        <div class="label">Tu personaje</div>
        <div class="row" style="margin-bottom:10px">
          <input type="text" id="name-in" maxlength="14" value="${de(t?t.name:S)}" placeholder="Tu nombre">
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
        </div>
        <div class="row">
          <button class="btn ${B?"":"on"}" id="hand-r">Diestro</button>
          <button class="btn ${B?"on":""}" id="hand-l">Zurdo</button>
          <button class="btn ${w?"on":""}" id="vibe-tog">Vibración: ${w?"Sí":"No"}</button>
        </div>
      </div>

      ${o&&n.phase==="lobby"?`
        <div class="box">
          <div class="label">Mapa</div>
          <div class="row">${m}</div>
          <div class="label" style="margin-top:6px">Modo</div>
          <div class="row">${M}<button class="btn ${n.friendlyFire?"on":""}" id="toggle-ff">Fuego amigo: ${n.friendlyFire?"Sí":"No"}</button></div>
          <button class="btn primary" id="start">Empezar oleada</button>
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:n.phase==="lobby"?`
        <div class="box" style="text-align:center;opacity:0.8">Esperando a que el líder arranque la oleada…</div>
      `:""}
    </div>`;const h=document.getElementById("save-name"),d=document.getElementById("name-in");h&&d&&(h.onclick=()=>{const a=d.value.trim().slice(0,14);if(a){S=a;try{localStorage.setItem("gd.jname",a)}catch{}l({a:"name",name:a})}}),u.querySelectorAll("[data-color]").forEach(a=>{a.onclick=()=>l({a:"color",color:Number(a.dataset.color)})}),u.querySelectorAll("[data-arena]").forEach(a=>{a.onclick=()=>l({a:"arena",arena:a.dataset.arena})}),u.querySelectorAll("[data-mode]").forEach(a=>{a.onclick=()=>l({a:"mode",mode:a.dataset.mode})});const g=document.getElementById("toggle-ff");g&&(g.onclick=()=>l({a:"ff",on:!n.friendlyFire}));const i=document.getElementById("hand-r");i&&(i.onclick=()=>{B=!1;try{localStorage.setItem("gd.boxhead.lefty","0")}catch{}r(!0)});const v=document.getElementById("hand-l");v&&(v.onclick=()=>{B=!0;try{localStorage.setItem("gd.boxhead.lefty","1")}catch{}r(!0)});const x=document.getElementById("vibe-tog");x&&(x.onclick=()=>{w=!w;try{localStorage.setItem("gd.boxhead.vibe",w?"1":"0")}catch{}r(!0)});const k=document.getElementById("start");k&&(k.onclick=()=>l({a:"start"}));const p=document.getElementById("again");p&&(p.onclick=()=>l({a:"again"}));const $=document.getElementById("to-lobby");$&&($.onclick=()=>l({a:"lobby"}));const E=document.getElementById("exit-game");E&&(E.onclick=()=>l({a:"exit"}))}function ce(){const e=document.getElementById("joy-zone"),o=document.getElementById("stick-knob"),t=46;if(e&&o){const d=(i,v)=>{const x=i-U,k=v-V,p=Math.hypot(x,k),$=Math.min(p,t),E=p>.1?x/p*$:0,a=p>.1?k/p*$:0;D=E/t,H=a/t,o.style.transform=`translate(${E}px, ${a}px)`,b()};e.addEventListener("pointerdown",i=>{i.preventDefault(),j=i.pointerId,e.setPointerCapture(i.pointerId);const v=document.getElementById("stick-base").getBoundingClientRect();U=v.left+v.width*.5,V=v.top+v.height*.5,d(i.clientX,i.clientY)}),e.addEventListener("pointermove",i=>{i.pointerId===j&&(i.preventDefault(),d(i.clientX,i.clientY))});const g=i=>{i.pointerId===j&&(j=null,D=0,H=0,o.style.transform="translate(0px, 0px)",b())};e.addEventListener("pointerup",g),e.addEventListener("pointercancel",g)}const s=document.getElementById("btn-fire");if(s){s.addEventListener("pointerdown",g=>{g.preventDefault(),O=!0,s.classList.add("active"),navigator.vibrate&&navigator.vibrate(12),b()});const d=()=>{O=!1,s.classList.remove("active"),b()};s.addEventListener("pointerup",d),s.addEventListener("pointercancel",d),s.addEventListener("pointerleave",d)}const c=document.getElementById("btn-dash");c&&c.addEventListener("pointerdown",d=>{d.preventDefault(),z=!0,navigator.vibrate&&navigator.vibrate(20),b(),setTimeout(()=>{z=!1,b()},60)});const m=document.getElementById("btn-alt");m&&m.addEventListener("pointerdown",d=>{d.preventDefault(),N=!0,navigator.vibrate&&navigator.vibrate(16),b(),setTimeout(()=>{N=!1,b()},60)});const M=document.getElementById("wep-prev");M&&(M.onclick=()=>l({a:"weapon",dir:-1}));const h=document.getElementById("wep-next");h&&(h.onclick=()=>l({a:"weapon",dir:1}))}function re(e){return`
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
    </div>`}function me(e){const o=document.getElementById("open-menu");o&&(o.onclick=()=>{y=!0,r(!0)});const t=document.getElementById("m-resume");if(t&&(t.onclick=()=>{y=!1,r(!0)}),e){const s=document.getElementById("m-again");s&&(s.onclick=()=>{y=!1,l({a:"again"})});const c=document.getElementById("m-lobby");c&&(c.onclick=()=>{y=!1,l({a:"lobby"})});const m=document.getElementById("m-exit");m&&(m.onclick=()=>{y=!1,l({a:"exit"})})}}r(!0);
