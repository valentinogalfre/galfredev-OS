import{c as X,l as Y}from"./link-Czo2AuNb.js";import{h as W,g as G}from"./touch-BGY8oz9L.js";import{S as Z,H as _,D as ee,a as q,I as te}from"./protocol-CxGM6BNC.js";W();G();const R=new URLSearchParams(location.hash.slice(1));var V;const D=(V=R.get("r"))!=null?V:"",ae=R.get("c")==="1",g=document.getElementById("app"),O=e=>`#${e.toString(16).padStart(6,"0")}`,P=e=>e.replace(/[&<>"']/g,l=>`&#${l.charCodeAt(0)};`),T=(e,l)=>{try{localStorage.setItem(e,l)}catch{}},C=e=>{navigator.vibrate&&navigator.vibrate(e)};let h=null,M=sessionStorage.getItem(`gd.enjambre.k.${D}`)||"",w=R.get("n")||localStorage.getItem("gd.jname")||"",E=localStorage.getItem("gd.enjambre.lefty")==="1",d=null,B=!1,x=!1,f="",I="",S=0,L=0,K=!1,J=!1,F=!1;const Q=X(()=>({t:"join",room:D,name:w||"Jugador",key:M}),e=>{if(e.t==="joined"){h=e.id,M=e.key,w||(w=e.name);try{sessionStorage.setItem(`gd.enjambre.k.${D}`,M)}catch{}const l=localStorage.getItem("gd.enjambre.hero");l&&m({a:"hero",hero:l}),$()}else e.t==="all"&&(d=e.d,$())},e=>{B=e,$()});function m(e){Q.send({t:"cmd",d:e})}function A(){!d||d.phase!=="play"||Q.send({t:"in",s:0,x:Math.round(S*100)/100,y:Math.round(L*100)/100,b:0,n:K?1:0,k:J?1:0})}setInterval(A,40);function ne(){if(!(!d||h===null))return d.seats.find(e=>e.id===h)}function le(e,l){if(e.kind==="heal")return`<button class="cardx" data-card="${l}" style="--c:#4fd97a"><small>Mantenimiento</small><b>Reparar</b>Recuperás la mitad de la vida</button>`;if(e.kind==="item"){const i=te.find(c=>c.id===e.id);return i?`<button class="cardx" data-card="${l}" style="--c:#f1ede6"><small>Objeto · nivel ${e.level}</small><b>${i.name}</b>${i.per}</button>`:""}const t=q.find(i=>i.id===e.id);return t?e.kind==="evo"?`<button class="cardx evo" data-card="${l}" style="--c:${t.color}"><small>${t.sponsor} · evolución</small><b>${t.evo}</b>${t.evoDesc}</button>`:`<button class="cardx" data-card="${l}" style="--c:${t.color}"><small>${t.sponsor} · ${e.level===1?"nueva":`nivel ${e.level}`}</small><b>${t.name}</b>${e.level===1?t.desc:t.levels[e.level-2]}</button>`:""}function $(){if(!d){f="wait",g.innerHTML=`<div class="screen"><div class="box"><div class="title">Enjambre</div><div style="margin-top:8px;opacity:.75">${B?"Entrando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}document.body.classList.toggle("playing",d.phase==="play");const e=ne(),l=h!==null&&d.lead===h;if(d.phase==="play"&&e){f!=="play"&&(f="play",ie(e,l)),oe(e);return}if(d.phase==="pick"&&e){f="pick";const t=d.pickWhy==="cofre"?"Cofre escondido":d.pickWhy==="token"?"Cayó el jefe":`Nivel ${d.level}`,i=`pick|${e.picked}|${JSON.stringify(e.cards)}|${e.rerolls}`;if(i!==I){I=i,C(30),g.innerHTML=`
        <div class="screen">
          <div class="head" style="display:flex;justify-content:space-between;align-items:center">
            <div><span class="tag">${t}</span><div class="title">Elegí tu mejora</div></div>
            <div class="badge" id="pick-time">${d.pickTime} s</div>
          </div>
          ${e.picked?'<div class="box" style="text-align:center;font-size:16px">Listo. Esperando al resto…</div>':`<div class="cards">${e.cards.map(le).join("")}</div>
               <button class="btn" id="reroll" ${e.rerolls>0?"":'disabled style="opacity:.4"'}>Cambiar cartas (${e.rerolls})</button>`}
        </div>`,g.querySelectorAll("[data-card]").forEach(r=>{r.onclick=()=>{C(15),m({a:"pick",i:Number(r.dataset.card)})}});const c=document.getElementById("reroll");c&&(c.onclick=()=>m({a:"reroll"}))}else{const c=document.getElementById("pick-time");c&&(c.textContent=`${d.pickTime} s`)}return}I="",se(e,l)}function se(e,l){const t=d,i=`${t.phase}|${l}|${B}|${t.difficulty}|${e?`${e.hero}${e.name}${e.color}`:"x"}|${t.seats.length}|${E}`;if(f==="lobby"&&i===I||f==="lobby"&&document.activeElement&&document.activeElement.id==="name-in")return;f="lobby",I=i;const c=t.phase==="over"||t.phase==="won",r=!e&&h!==null;g.innerHTML=`
    <div class="screen">
      <header>
        <img src="${Y}" alt="galfredev">
        <div class="head-right">
          ${ae?'<a class="back-remote" href="/">← Control</a>':""}
          <span class="badge" style="color:${e?O(e.color):"#f1ede6"}">${l?"Líder":B?"Conectado":"Sin conexión"}</span>
        </div>
      </header>
      <div><span class="tag">Cooperativo · hasta 4</span><div class="title">Enjambre</div></div>
      ${r?'<div class="box">La sala ya tiene cuatro jugadores. Mirá la partida desde el sillón.</div>':""}
      ${c?`
        <div class="box">
          <div class="label">${t.phase==="won"?"Datacenter recuperado":`Cayeron en ${Z[t.sector].name}`}</div>
          <div style="font-size:19px;font-weight:600;margin-bottom:6px">Nivel ${t.level} · ${e?e.kills:0} bajas · ${t.secrets} secretos</div>
          ${l?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:.75">Esperando al líder…</div>'}
        </div>`:""}
      ${e?`
      <div class="box">
        <div class="label">Tu nombre</div>
        <div class="row">
          <input type="text" id="name-in" maxlength="14" value="${P(e.name)}" placeholder="Tu nombre">
          <button class="btn" id="save-name">Guardar</button>
        </div>
      </div>`:""}
      ${e&&t.phase==="lobby"?`
      <div class="box">
        <div class="label">Tu personaje</div>
        <div class="heroes">${_.map(a=>`<button class="hero ${e.hero===a.id?"on":""}" data-hero="${a.id}"><b>${a.name}</b><small>${a.role}</small>${a.passive}</button>`).join("")}</div>
      </div>`:""}
      <div class="box">
        <div class="label">Cómo se juega</div>
        <div class="legend" style="margin-bottom:10px">
          <div><b>TRACKPAD</b> Arrastrá para moverte</div>
          <div><b>ATAQUES</b> Salen solos</div>
          <div><b>ESQUIVE</b> Impulso sin daño; rompe paredes rajadas</div>
          <div><b>DEFINITIVA</b> Se carga matando bichos</div>
        </div>
        <div class="row">
          <button class="btn ${E?"":"on"}" id="hand-r">Diestro</button>
          <button class="btn ${E?"on":""}" id="hand-l">Zurdo</button>
        </div>
      </div>
      ${l&&t.phase==="lobby"?`
        <div class="box">
          <div class="label">Dificultad</div>
          <div class="row">${ee.map(a=>`<button class="btn ${t.difficulty===a.id?"on":""}" data-diff="${a.id}">${a.name}</button>`).join("")}</div>
          <button class="btn primary" id="start">Entrar al datacenter</button>
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:t.phase==="lobby"?'<div class="box" style="text-align:center;opacity:.8">Esperando a que el líder arranque…</div>':""}
    </div>`;const o=(a,s)=>{const y=document.getElementById(a);y&&(y.onclick=s)};o("save-name",()=>{var s;const a=document.getElementById("name-in").value.trim().slice(0,14);a&&(w=a,T("gd.jname",a),(s=document.activeElement)==null||s.blur(),m({a:"name",name:a}))}),g.querySelectorAll("[data-hero]").forEach(a=>{a.onclick=()=>{T("gd.enjambre.hero",a.dataset.hero),m({a:"hero",hero:a.dataset.hero})}}),g.querySelectorAll("[data-diff]").forEach(a=>{a.onclick=()=>m({a:"difficulty",difficulty:a.dataset.diff})});const p=a=>()=>{E=a,T("gd.enjambre.lefty",a?"1":"0"),$()};o("hand-r",p(!1)),o("hand-l",p(!0)),o("start",()=>m({a:"start"})),o("again",()=>m({a:"again"})),o("to-lobby",()=>m({a:"lobby"})),o("exit-game",()=>m({a:"exit"}))}function ie(e,l){S=L=0,g.innerHTML=`
    <div class="pad" id="pad">
      <div class="hud-bar">
        <div class="hp-wrap">
          <span id="my-name" style="font-size:13px;font-weight:700;color:${O(e.color)}">${P(e.name)}</span>
          <div class="hp-bar"><div class="hp-fill" id="hp-fill"></div></div>
        </div>
        <div class="mis" id="mis"></div>
        <button class="wep-btn" id="open-menu">Menú</button>
      </div>
      <div class="controls ${E?"lefty":""}">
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
    ${x?`
    <div class="modal"><div class="modal-card">
      <div class="title" style="margin-bottom:14px">Menú</div>
      <button class="btn on" id="m-resume">Seguir</button>
      ${l?'<button class="btn" id="m-again">Reiniciar partida</button><button class="btn" id="m-lobby">Volver a la sala</button><button class="btn danger" id="m-exit">Cerrar en el proyector</button>':""}
    </div></div>`:""}`;const t=document.getElementById("track"),i=document.getElementById("stick-base"),c=document.getElementById("stick-knob"),r=56;let o=null,p=0,a=0;const s=n=>{let b=n.clientX-p,v=n.clientY-a;const u=Math.hypot(b,v);u>r&&(p+=b/u*(u-r),a+=v/u*(u-r),b=b/u*r,v=v/u*r,y());const j=u<6;S=j?0:b/r,L=j?0:v/r,c.style.transform=`translate(${b}px,${v}px)`},y=()=>{const n=t.getBoundingClientRect();i.style.transform=`translate(${p-n.left}px,${a-n.top}px)`};t.addEventListener("pointerdown",n=>{n.preventDefault(),o===null&&(o=n.pointerId,t.setPointerCapture(n.pointerId),p=n.clientX,a=n.clientY,y(),t.classList.add("on"),s(n))}),t.addEventListener("pointermove",n=>{n.pointerId===o&&(n.preventDefault(),s(n))});const H=n=>{n.pointerId===o&&(o=null,S=L=0,t.classList.remove("on"),A())};t.addEventListener("pointerup",H),t.addEventListener("pointercancel",H);const N=(n,b,v)=>{const u=document.getElementById(n);u.addEventListener("pointerdown",j=>{j.preventDefault(),b(!0),u.classList.add("on"),C(v),A(),setTimeout(()=>{b(!1),u.classList.remove("on")},120)})};N("btn-dash",n=>{K=n},20),N("btn-ult",n=>{J=n},40);const k=(n,b)=>{const v=document.getElementById(n);v&&(v.onclick=b)},z=n=>()=>{x=n,f="",$()};k("open-menu",z(!0)),k("m-resume",z(!1)),k("m-again",()=>{x=!1,m({a:"again"})}),k("m-lobby",()=>{x=!1,m({a:"lobby"})}),k("m-exit",()=>{x=!1,m({a:"exit"})})}let U="";function oe(e){const l=document.getElementById("hp-fill");if(l){const s=e.hp/e.maxHp;l.style.width=`${Math.max(0,Math.min(100,s*100))}%`,l.style.background=e.downed?"#ff9f1c":s>.4?"#7dff6b":"#ff5555"}const t=document.getElementById("pad");t&&t.classList.toggle("down",e.downed),e.downed&&!F&&C(200),F=e.downed;const i=document.getElementById("btn-dash");i&&i.classList.toggle("ready",e.dashReady);const c=document.getElementById("btn-ult");c&&c.classList.toggle("ready",e.ult>=1);const r=document.getElementById("ult-fill");r&&(r.style.width=e.ult>=1?"0":`${Math.round(e.ult*100)}%`);const o=document.getElementById("ult-txt");o&&(o.textContent=e.ult>=1?"¡Lista!":`${Math.round(e.ult*100)}%`);const p=e.skills.map(s=>`${s.id}${s.lv}${s.evo}`).join(),a=document.getElementById("mis");a&&(p!==U||!a.firstChild)&&(U=p,a.innerHTML=e.skills.map(s=>`<span class="${s.evo?"evo":""}" style="background:${q.find(y=>y.id===s.id).color}">${s.lv}</span>`).join(""))}$();
