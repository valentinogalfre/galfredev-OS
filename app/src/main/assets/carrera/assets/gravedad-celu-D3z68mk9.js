import{c as G}from"./link-BlOJfVdo.js";import{l as N}from"./logo-BtF50ysd.js";import{h as D,g as J}from"./touch-BGY8oz9L.js";import{C as U,M as V,a as K}from"./protocol-VHHoSpfm.js";D();J();const x=new URLSearchParams(location.hash.slice(1));var q;const y=(q=x.get("r"))!=null?q:"",Q=x.get("c")==="1";var A;const W=(A=x.get("n"))!=null?A:"",s=document.getElementById("app"),C=a=>`#${a.toString(16).padStart(6,"0")}`,b=a=>a.replace(/[&<>"']/g,t=>`&#${t.charCodeAt(0)};`);let m=null,g=sessionStorage.getItem(`gd.gravedad.k.${y}`)||"",r=W||localStorage.getItem("gd.jname")||localStorage.getItem("gd.gravedad.n")||"",X=localStorage.getItem("gd.gravedad.vibe")!=="0",n=null,f=!1,d=!1,P=!1,h=!1;const $=G(()=>({t:"join",room:y,name:r||"Jugador",key:g}),a=>{if(a.t==="joined"){m=a.id,g=a.key,r||(r=a.name);try{sessionStorage.setItem(`gd.gravedad.k.${y}`,g)}catch{}l()}else a.t==="all"?(n=a.d,document.body.classList.toggle("playing",n.phase==="play"||n.phase==="count"),l()):a.t==="you"&&a.d.kicked&&(P=!0,l())},a=>{f=a,l()});function o(a){$.send({t:"cmd",d:a})}function Y(){$.send({t:"in",s:0,x:0,y:0,b:0,n:0,k:1}),setTimeout(()=>$.send({t:"in",s:0,x:0,y:0,b:0,n:0,k:0}),55),X&&navigator.vibrate&&navigator.vibrate(18),h=!0;const a=document.getElementById("flip-zone");a&&(a.classList.add("hit"),setTimeout(()=>{h=!1,a.classList.remove("hit")},80))}function Z(){if(!(!n||m===null))return n.seats.find(a=>a.id===m)}function l(){var M,T,L;if(P){s.innerHTML='<div class="screen"><div class="box"><div class="title">Te sacaron de la sala</div><div style="margin-top:8px;opacity:0.75">Escaneá de nuevo el QR si querés volver a entrar.</div></div></div>';return}if(!n){s.innerHTML=`<div class="screen"><div class="box"><div class="title">Gravedad</div><div style="margin-top:8px;opacity:0.75">${f?"Conectando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}const a=m!==null&&n.lead===m,t=Z(),i=t?C(t.color):"#38e8ff";if(n.phase==="play"||n.phase==="count"||n.phase==="round"){const e=t?t.alive:!1,j=t?t.dir:1,F=j===1?"▲":"▼",c=[];t!=null&&t.shield&&c.push("Escudo"),t!=null&&t.turbo&&c.push("Turbo"),t&&t.airFlips>0&&c.push(`Doble x${t.airFlips}`);const H=!e&&n.phase==="play"?"#111111":j===1?`linear-gradient(180deg, #111111 0%, ${i}2b 100%)`:`linear-gradient(0deg, #111111 0%, ${i}2b 100%)`;s.innerHTML=`
      <div class="pad" style="background:${H}">
        <div class="top-bar">
          <div class="status-chip" style="border-color:${i}">${b(t?t.name:r)} · ${(M=t==null?void 0:t.percent)!=null?M:0}%${c.length?` · ${c.join(" · ")}`:""}</div>
          <button class="menu-btn" id="open-menu">Menú</button>
        </div>
        <button class="flip-zone ${h?"hit":""}" id="flip-zone" ${!e&&n.phase==="play"?"disabled":""}>
          <div class="arrow" style="color:${e?i:"#777"}">${n.phase==="count"?"●":e?F:"✕"}</div>
          <div class="flip-text">${n.phase==="count"?"Preparate":n.phase==="round"?"Fin de ronda":t!=null&&t.arrived?"¡Meta!":e?"Invertir":"Eliminado"}</div>
          <div class="flip-sub">${e?"Tocá en cualquier parte de la pantalla":"Esperando la siguiente ronda"}</div>
        </button>
      </div>
      ${d?_(a):""}`;const z=document.getElementById("flip-zone");z&&n.phase==="play"&&e&&z.addEventListener("pointerdown",O=>{O.preventDefault(),Y()}),ee(a);return}const u=U.map(e=>`<div class="swatch ${t&&t.color===e?"on":""}" data-color="${e}" style="background:${C(e)}"></div>`).join(""),p=V.map(e=>`<button class="btn ${n.map===e.id?"on":""}" data-map="${e.id}">${e.name}</button>`).join(""),v=K.map(e=>`<button class="btn ${n.mode===e.id?"on":""}" data-mode="${e.id}">${e.name}</button>`).join(""),R=[0,1,2,3,4].map(e=>`<button class="btn ${n.bots===e?"on":""}" data-bots="${e}">${e}</button>`).join("");s.innerHTML=`
    <div class="screen">
      <header>
        <img src="${N}" alt="galfredev">
        <div class="head-right">
          ${Q?'<a class="back-remote" href="/">← Control</a>':""}
          <span class="badge" style="color:${i}">${a?"Líder":f?"Conectado":"Sin conexión"}</span>
        </div>
      </header>
      <div><span class="tag">Gravedad · 1 botón</span><div class="title">Gravedad</div></div>

      ${n.phase==="over"?`
        <div class="box">
          <div class="label">Resultado</div>
          <div style="font-size:20px;font-weight:600;margin-bottom:8px">${n.winner?`Primer puesto: ${b(n.winner)}`:"Partida terminada"}</div>
          <div style="opacity:0.75;margin-bottom:10px">Tu recorrido: ${(T=t==null?void 0:t.percent)!=null?T:0}% · Total: ${(L=t==null?void 0:t.points)!=null?L:0} puntos</div>
          ${a?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:0.7">Esperando al líder…</div>'}
        </div>`:""}

      <div class="box">
        <div class="label">Tu corredor</div>
        <div class="row" style="margin-bottom:10px">
          <input type="text" id="name-in" maxlength="14" value="${b(t?t.name:r)}" placeholder="Tu nombre">
          <button class="btn" id="save-name" style="margin:0 0 0 8px">Guardar</button>
        </div>
        <div class="swatches">${u}</div>
      </div>

      ${a&&n.phase==="lobby"?`
        <div class="box">
          <div class="label">Mapa</div>
          <div class="row">${p}</div>
          <div class="label" style="margin-top:6px">Modo</div>
          <div class="row">${v}</div>
          <div class="label" style="margin-top:6px">Bots</div>
          <div class="row">${R}</div>
          <button class="btn primary" id="start">Empezar</button>
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:n.phase==="lobby"?`
        <div class="box" style="text-align:center;opacity:0.8">Esperando a que el líder largue la partida…</div>
      `:""}
    </div>`;const k=document.getElementById("save-name"),E=document.getElementById("name-in");k&&E&&(k.onclick=()=>{const e=E.value.trim().slice(0,14);if(e){r=e;try{localStorage.setItem("gd.jname",e)}catch{}o({a:"name",name:e})}}),s.querySelectorAll("[data-color]").forEach(e=>{e.onclick=()=>o({a:"color",color:Number(e.dataset.color)})}),s.querySelectorAll("[data-map]").forEach(e=>{e.onclick=()=>o({a:"map",map:e.dataset.map})}),s.querySelectorAll("[data-mode]").forEach(e=>{e.onclick=()=>o({a:"mode",mode:e.dataset.mode})}),s.querySelectorAll("[data-bots]").forEach(e=>{e.onclick=()=>o({a:"bots",bots:Number(e.dataset.bots)})});const B=document.getElementById("start");B&&(B.onclick=()=>o({a:"start"}));const I=document.getElementById("again");I&&(I.onclick=()=>o({a:"again"}));const S=document.getElementById("to-lobby");S&&(S.onclick=()=>o({a:"lobby"}));const w=document.getElementById("exit-game");w&&(w.onclick=()=>o({a:"exit"}))}function _(a){return`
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
    </div>`}function ee(a){const t=document.getElementById("open-menu");t&&(t.onclick=()=>{d=!0,l()});const i=document.getElementById("m-resume");if(i&&(i.onclick=()=>{d=!1,l()}),a){const u=document.getElementById("m-again");u&&(u.onclick=()=>{d=!1,o({a:"again"})});const p=document.getElementById("m-lobby");p&&(p.onclick=()=>{d=!1,o({a:"lobby"})});const v=document.getElementById("m-exit");v&&(v.onclick=()=>{d=!1,o({a:"exit"})})}}l();
