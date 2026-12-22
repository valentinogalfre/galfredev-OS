import"./tarjeta-dqOH7a-h.js";import{h as V,g as _,c as J,e as K}from"./touch-BhpeFEoA.js";import{c as W,b as Y,e as Q}from"./compartir-BPCH02eU.js";import{p as X,e as Z}from"./afuera-Db6AD_EI.js";import{C as ee,M as ae,a as te,b as oe,P as d,T as ne,A as se}from"./protocol-DQqHtWR0.js";V();_();const B=new URLSearchParams(location.hash.slice(1));var G;const g=(G=B.get("r"))!=null?G:"",ie=B.get("c")==="1";var H;const le=(H=B.get("n"))!=null?H:"",i=document.getElementById("app"),R=a=>`#${a.toString(16).padStart(6,"0")}`,y=a=>a.replace(/[&<>"']/g,e=>`&#${e.charCodeAt(0)};`);let p=null,f=sessionStorage.getItem(`gd.gravedad.k.${g}`)||"",c=le||localStorage.getItem("gd.jname")||localStorage.getItem("gd.gravedad.n")||"",de=localStorage.getItem("gd.gravedad.vibe")!=="0",o=null,$=!1,r=!1,x=null,h=!1,E=!1;const k=W(()=>({t:"join",room:g,name:c||"Jugador",key:f}),a=>{if(a.t==="joined"){p=a.id,f=a.key,c||(c=a.name);try{sessionStorage.setItem(`gd.gravedad.k.${g}`,f)}catch{}l()}else a.t==="all"?(o=a.d,document.body.classList.toggle("playing",o.phase==="play"||o.phase==="count"),l()):a.t==="error"&&(x=a.code,a.code==="out"&&sessionStorage.removeItem(`gd.gravedad.k.${g}`),document.body.classList.remove("playing"),l())},a=>{$=a,l()});function s(a){k.send({t:"cmd",d:a})}function re(){k.send({t:"in",s:0,x:0,y:0,b:0,n:0,k:1}),setTimeout(()=>k.send({t:"in",s:0,x:0,y:0,b:0,n:0,k:0}),55),de&&navigator.vibrate&&navigator.vibrate(18),E=!0;const a=document.getElementById("flip-zone");a&&(a.classList.add("hit"),setTimeout(()=>{E=!1,a.classList.remove("hit")},80))}function ce(){if(!(!o||p===null))return o.seats.find(a=>a.id===p)}function l(){var z,A,q;if(x){i.innerHTML=X(x),Z(i);return}if(!o){i.innerHTML=`<div class="screen"><div class="box"><div class="title">Gravedad</div><div style="margin-top:8px;opacity:0.75">${$?"Conectando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}const a=p!==null&&o.lead===p,e=ce(),n=e?R(e.color):"#38e8ff";if(o.phase==="play"||o.phase==="count"||o.phase==="round"){const t=e?e.alive:!1,O=e?e.dir:1,N=O===1?"▲":"▼",u=[];e!=null&&e.shield&&u.push("Escudo"),e!=null&&e.turbo&&u.push("Turbo"),e&&e.airFlips>0&&u.push(`Doble x${e.airFlips}`);const D=!t&&o.phase==="play"?"#111111":O===1?`linear-gradient(180deg, #111111 0%, ${n}2b 100%)`:`linear-gradient(0deg, #111111 0%, ${n}2b 100%)`;i.innerHTML=`
      <div class="pad" style="background:${D}">
        <div class="top-bar">
          <div class="status-chip" style="border-color:${n}">${y(e?e.name:c)} · ${(z=e==null?void 0:e.percent)!=null?z:0}% · ${pe(e)}${u.length?` · ${u.join(" · ")}`:""}</div>
          <button class="menu-btn" id="open-menu">Menú</button>
        </div>
        <button class="flip-zone ${E?"hit":""}" id="flip-zone" ${!t&&o.phase==="play"?"disabled":""}>
          <div class="arrow" style="color:${t?n:"#777"}">${o.phase==="count"?"●":t?N:"✕"}</div>
          <div class="flip-text">${o.phase==="count"?"Preparate":o.phase==="round"?"Fin de ronda":e!=null&&e.arrived?"¡Meta!":t?"Invertir":"Eliminado"}</div>
          <div class="flip-sub">${t?"Tocá en cualquier parte de la pantalla":e!=null&&e.arrived?`Llegaste con ${e.sparks} chispas`:"Esperando la siguiente ronda"}</div>
        </button>
      </div>
      ${r?ge(a):""}`;const P=document.getElementById("flip-zone");P&&o.phase==="play"&&t&&P.addEventListener("pointerdown",U=>{U.preventDefault(),re()}),ye(a);return}const v=ee.map(t=>`<div class="swatch ${e&&e.color===t?"on":""}" data-color="${t}" style="background:${R(t)}"></div>`).join(""),m=ae.map(t=>`<button class="btn ${o.map===t.id?"on":""}" data-map="${t.id}">${t.name}</button>`).join(""),b=te.map(t=>`<button class="btn ${o.mode===t.id?"on":""}" data-mode="${t.id}">${t.name}</button>`).join(""),F=[0,1,2,3,4].map(t=>`<button class="btn ${o.bots===t?"on":""}" data-bots="${t}">${t}</button>`).join("");i.innerHTML=`
    <div class="screen">
      ${J({juego:"Gravedad",estado:K($,a),color:n,volver:ie})}
      <div class="title-row">
        <div><span class="tag">Carrera · 1 botón</span><div class="title">Gravedad</div></div>
        <button class="btn guide-btn" id="open-guide">Guía</button>
      </div>

      ${o.phase==="over"?`
        <div class="box">
          <div class="label">Resultado</div>
          <div style="font-size:20px;font-weight:600;margin-bottom:8px">${o.winner?`Primer puesto: ${y(o.winner)}`:"Partida terminada"}</div>
          <div style="opacity:0.75;margin-bottom:10px">Tu recorrido: ${(A=e==null?void 0:e.percent)!=null?A:0}% · Total: ${(q=e==null?void 0:e.points)!=null?q:0} puntos</div>
          ${a?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:0.7">Esperando al líder…</div>'}
          ${Y(o.card)}
        </div>`:""}

      <div class="box">
        <div class="label">Tu corredor</div>
        <div class="row" style="margin-bottom:10px">
          <input type="text" id="name-in" maxlength="14" value="${y(e?e.name:c)}" placeholder="Tu nombre">
          <button class="btn" id="save-name" style="margin:0 0 0 8px">Guardar</button>
        </div>
        <div class="swatches">${v}</div>
      </div>

      ${a&&o.phase==="lobby"?`
        <div class="box">
          <div class="label">Mapa</div>
          <div class="row">${m}</div>
          <div class="map-note">${oe[o.map]} m · ${ue[o.map]}</div>
          <div class="label" style="margin-top:6px">Modo</div>
          <div class="row">${b}</div>
          <div class="label" style="margin-top:6px">Bots</div>
          <div class="row">${F}</div>
          <button class="btn primary" id="start">Empezar</button>
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:o.phase==="lobby"?`
        <div class="box" style="text-align:center;opacity:0.8">Esperando a que el líder largue la partida…</div>
      `:""}
    </div>
    ${h?be():""}`;const I=document.getElementById("open-guide");I&&(I.onclick=()=>{h=!0,l()});const S=document.getElementById("close-guide");S&&(S.onclick=()=>{h=!1,l()});const w=document.getElementById("save-name"),M=document.getElementById("name-in");w&&M&&(w.onclick=()=>{const t=M.value.trim().slice(0,14);if(t){c=t;try{localStorage.setItem("gd.jname",t)}catch{}s({a:"name",name:t})}}),i.querySelectorAll("[data-color]").forEach(t=>{t.onclick=()=>s({a:"color",color:Number(t.dataset.color)})}),i.querySelectorAll("[data-map]").forEach(t=>{t.onclick=()=>s({a:"map",map:t.dataset.map})}),i.querySelectorAll("[data-mode]").forEach(t=>{t.onclick=()=>s({a:"mode",mode:t.dataset.mode})}),i.querySelectorAll("[data-bots]").forEach(t=>{t.onclick=()=>s({a:"bots",bots:Number(t.dataset.bots)})});const T=document.getElementById("start");T&&(T.onclick=()=>s({a:"start"}));const j=document.getElementById("again");j&&(j.onclick=()=>s({a:"again"})),Q(document,o.phase==="over"?o.card:null);const C=document.getElementById("to-lobby");C&&(C.onclick=()=>s({a:"lobby"}));const L=document.getElementById("exit-game");L&&(L.onclick=()=>s({a:"exit"}))}const ue={lab:"la más tranquila, para aprender",reactor:"pisos que suben y bajan",inversor:"zonas que te dan vuelta solas",caos:"de todo, y cada vez más rápido"};function pe(a){return a?a.lives===1?"última vida":`${a.lives} vidas`:""}const ve={escudo:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" fill="none"/>',pulso:'<circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="6" fill="none"/><circle cx="12" cy="12" r="9.5" fill="none" opacity=".5"/>',turbo:'<path d="M14 2L5 13h6l-2 9 9-12h-6z" fill="currentColor" stroke="none"/>',doble:'<path d="M5 11l7-7 7 7M5 20l7-7 7 7" fill="none"/>',quiebre:'<path d="M2 8h7l2 4-4 4H2M22 8h-6l2 4-4 4h8" fill="none"/>'};function me(a){return`<span class="token" style="color:${d[a].color}"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ve[a]}</svg></span>`}function be(){const a=Object.keys(d).map(n=>`
    <div class="g-row">
      ${me(n)}
      <div class="g-text"><b style="color:${d[n].color}">${d[n].label}</b><span>${d[n].what}</span><i>${d[n].tip}</i></div>
    </div>`).join(""),e=ne.map(n=>`
    <div class="g-row">
      <span class="chip" style="background:${n.color}"></span>
      <div class="g-text"><b>${n.name}</b><span>${n.what}</span></div>
    </div>`).join("");return`
    <div class="modal guide" id="guide">
      <div class="guide-card">
        <div class="guide-head"><div class="title">Guía</div><button class="btn" id="close-guide">Cerrar</button></div>
        <div class="guide-body">
          <div class="label">Cómo se juega</div>
          <p>Tu corredor avanza solo. Tocá la pantalla para dar vuelta la gravedad y pasar del piso al techo.</p>
          <p>Tenés 3 vidas por ronda: si te caés, volvés un poco más atrás. Sin vidas quedás afuera hasta la próxima.</p>
          <div class="label">Puntos</div>
          <p>1 punto por cada 1 % de pista, 1 por chispa, y un extra por llegar a la meta: ${se.join(", ")} según el orden.</p>
          <div class="label">Fichas de poder</div>
          <p>Giran en la pista. Se usan solas al tocarlas.</p>
          ${a}
          <div class="label">En la pista</div>
          ${e}
        </div>
      </div>
    </div>`}function ge(a){return`
    <div class="modal" id="modal">
      <div class="modal-card">
        <div class="title" style="margin-bottom:14px">Menú</div>
        <button class="btn on" id="m-resume">Seguir</button>
        ${a?`
          <button class="btn" id="m-again">Reiniciar partida</button>
          <button class="btn" id="m-lobby">Volver a la sala</button>
          <button class="btn danger" id="m-exit">Cerrar en el proyector</button>
        `:""}
      </div>
    </div>`}function ye(a){const e=document.getElementById("open-menu");e&&(e.onclick=()=>{r=!0,l()});const n=document.getElementById("m-resume");if(n&&(n.onclick=()=>{r=!1,l()}),a){const v=document.getElementById("m-again");v&&(v.onclick=()=>{r=!1,s({a:"again"})});const m=document.getElementById("m-lobby");m&&(m.onclick=()=>{r=!1,s({a:"lobby"})});const b=document.getElementById("m-exit");b&&(b.onclick=()=>{r=!1,s({a:"exit"})})}}l();
