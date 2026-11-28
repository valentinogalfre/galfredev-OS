import{c as X,l as Y}from"./link-Czo2AuNb.js";import{h as W,g as G}from"./touch-BGY8oz9L.js";import{S as Z,H as _,D as tt,a as et,c as at,R as F}from"./protocol-DaI2OiHa.js";W();G();const R=new URLSearchParams(location.hash.slice(1));var q;const A=(q=R.get("r"))!=null?q:"",nt=R.get("c")==="1",g=document.getElementById("app"),P=t=>`#${t.toString(16).padStart(6,"0")}`,K=t=>t.replace(/[&<>"']/g,l=>`&#${l.charCodeAt(0)};`),B=(t,l)=>{try{localStorage.setItem(t,l)}catch{}},C=t=>{navigator.vibrate&&navigator.vibrate(t)};let $=null,M=sessionStorage.getItem(`gd.enjambre.k.${A}`)||"",j=R.get("n")||localStorage.getItem("gd.jname")||"",x=localStorage.getItem("gd.enjambre.lefty")==="1",o=null,T=!1,E=!1,f="",I="",S=0,L=0,O=!1,J=!1,U=!1;const Q=X(()=>({t:"join",room:A,name:j||"Jugador",key:M}),t=>{if(t.t==="joined"){$=t.id,M=t.key,j||(j=t.name);try{sessionStorage.setItem(`gd.enjambre.k.${A}`,M)}catch{}const l=localStorage.getItem("gd.enjambre.hero");l&&m({a:"hero",hero:l}),h()}else t.t==="all"&&(o=t.d,h())},t=>{T=t,h()});function m(t){Q.send({t:"cmd",d:t})}function D(){!o||o.phase!=="play"||Q.send({t:"in",s:0,x:Math.round(S*100)/100,y:Math.round(L*100)/100,b:0,n:O?1:0,k:J?1:0})}setInterval(D,40);function lt(){if(!(!o||$===null))return o.seats.find(t=>t.id===$)}function it(t,l){const e=at(t);if(!e)return"";const c=F[t.rarity]||F[0],r=t.kind==="evo"?"Evolución":c.name;return`<button class="cardx r${t.rarity}${t.kind==="evo"?" evo":""}" data-card="${l}" style="--c:${e.color};--r:${c.color}">
    <small><span>${e.from}</span><i>${r}</i></small><b>${e.title}</b>${e.desc}
    ${e.bonus?`<em>${e.bonus}</em>`:""}<u>${e.why}</u></button>`}function h(){if(!o){f="wait",g.innerHTML=`<div class="screen"><div class="box"><div class="title">Enjambre</div><div style="margin-top:8px;opacity:.75">${T?"Entrando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}document.body.classList.toggle("playing",o.phase==="play");const t=lt(),l=$!==null&&o.lead===$;if(o.phase==="play"&&t){f!=="play"&&(f="play",ot(t,l)),dt(t);return}if(o.phase==="pick"&&t){f="pick";const e=o.pickWhy==="cofre"?"Cofre escondido · épicas o mejores":o.pickWhy==="token"?"Cayó el jefe":`Nivel ${o.level}`,c=`pick|${t.picked}|${JSON.stringify(t.cards)}|${t.rerolls}`;if(c!==I){I=c,C(30),g.innerHTML=`
        <div class="screen">
          <div class="head" style="display:flex;justify-content:space-between;align-items:center">
            <div><span class="tag">${e}</span><div class="title">Elegí tu mejora</div></div>
            <div class="badge" id="pick-time">${o.pickTime} s</div>
          </div>
          ${t.picked?'<div class="box" style="text-align:center;font-size:16px">Listo. Esperando al resto…</div>':`<div class="cards">${t.cards.map(it).join("")}</div>
               <button class="btn" id="reroll" ${t.rerolls>0?"":'disabled style="opacity:.4"'}>Cambiar cartas (${t.rerolls})</button>`}
        </div>`,g.querySelectorAll("[data-card]").forEach(d=>{d.onclick=()=>{C(15),m({a:"pick",i:Number(d.dataset.card)})}});const r=document.getElementById("reroll");r&&(r.onclick=()=>m({a:"reroll"}))}else{const r=document.getElementById("pick-time");r&&(r.textContent=`${o.pickTime} s`)}return}I="",st(t,l)}function st(t,l){const e=o,c=`${e.phase}|${l}|${T}|${e.difficulty}|${t?`${t.hero}${t.name}${t.color}`:"x"}|${e.seats.length}|${x}`;if(f==="lobby"&&c===I||f==="lobby"&&document.activeElement&&document.activeElement.id==="name-in")return;f="lobby",I=c;const r=e.phase==="over"||e.phase==="won",d=!t&&$!==null;g.innerHTML=`
    <div class="screen">
      <header>
        <img src="${Y}" alt="galfredev">
        <div class="head-right">
          ${nt?'<a class="back-remote" href="/">← Control</a>':""}
          <span class="badge" style="color:${t?P(t.color):"#f1ede6"}">${l?"Líder":T?"Conectado":"Sin conexión"}</span>
        </div>
      </header>
      <div><span class="tag">Cooperativo · hasta 4</span><div class="title">Enjambre</div></div>
      ${d?'<div class="box">La sala ya tiene cuatro jugadores. Mirá la partida desde el sillón.</div>':""}
      ${r?`
        <div class="box">
          <div class="label">${e.phase==="won"?"Datacenter recuperado":`Cayeron en ${Z[e.sector].name}`}</div>
          <div style="font-size:19px;font-weight:600;margin-bottom:6px">Nivel ${e.level} · ${t?t.kills:0} bajas · ${e.secrets} secretos</div>
          ${l?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:.75">Esperando al líder…</div>'}
        </div>`:""}
      ${t?`
      <div class="box">
        <div class="label">Tu nombre</div>
        <div class="row">
          <input type="text" id="name-in" maxlength="14" value="${K(t.name)}" placeholder="Tu nombre">
          <button class="btn" id="save-name">Guardar</button>
        </div>
      </div>`:""}
      ${t&&e.phase==="lobby"?`
      <div class="box">
        <div class="label">Tu personaje</div>
        <div class="heroes">${_.map(a=>`<button class="hero ${t.hero===a.id?"on":""}" data-hero="${a.id}"><b>${a.name}</b><small>${a.role}</small>${a.passive}</button>`).join("")}</div>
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
          <button class="btn ${x?"":"on"}" id="hand-r">Diestro</button>
          <button class="btn ${x?"on":""}" id="hand-l">Zurdo</button>
        </div>
      </div>
      ${l&&e.phase==="lobby"?`
        <div class="box">
          <div class="label">Dificultad</div>
          <div class="row">${tt.map(a=>`<button class="btn ${e.difficulty===a.id?"on":""}" data-diff="${a.id}">${a.name}</button>`).join("")}</div>
          <button class="btn primary" id="start">Entrar al datacenter</button>
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:e.phase==="lobby"?'<div class="box" style="text-align:center;opacity:.8">Esperando a que el líder arranque…</div>':""}
    </div>`;const s=(a,i)=>{const y=document.getElementById(a);y&&(y.onclick=i)};s("save-name",()=>{var i;const a=document.getElementById("name-in").value.trim().slice(0,14);a&&(j=a,B("gd.jname",a),(i=document.activeElement)==null||i.blur(),m({a:"name",name:a}))}),g.querySelectorAll("[data-hero]").forEach(a=>{a.onclick=()=>{B("gd.enjambre.hero",a.dataset.hero),m({a:"hero",hero:a.dataset.hero})}}),g.querySelectorAll("[data-diff]").forEach(a=>{a.onclick=()=>m({a:"difficulty",difficulty:a.dataset.diff})});const p=a=>()=>{x=a,B("gd.enjambre.lefty",a?"1":"0"),h()};s("hand-r",p(!1)),s("hand-l",p(!0)),s("start",()=>m({a:"start"})),s("again",()=>m({a:"again"})),s("to-lobby",()=>m({a:"lobby"})),s("exit-game",()=>m({a:"exit"}))}function ot(t,l){S=L=0,g.innerHTML=`
    <div class="pad" id="pad">
      <div class="hud-bar">
        <div class="hp-wrap">
          <span id="my-name" style="font-size:13px;font-weight:700;color:${P(t.color)}">${K(t.name)}</span>
          <div class="hp-bar"><div class="hp-fill" id="hp-fill"></div></div>
        </div>
        <div class="mis" id="mis"></div>
        <button class="wep-btn" id="open-menu">Menú</button>
      </div>
      <div class="controls ${x?"lefty":""}">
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
    ${E?`
    <div class="modal"><div class="modal-card">
      <div class="title" style="margin-bottom:14px">Menú</div>
      <button class="btn on" id="m-resume">Seguir</button>
      ${l?'<button class="btn" id="m-again">Reiniciar partida</button><button class="btn" id="m-lobby">Volver a la sala</button><button class="btn danger" id="m-exit">Cerrar en el proyector</button>':""}
    </div></div>`:""}`;const e=document.getElementById("track"),c=document.getElementById("stick-base"),r=document.getElementById("stick-knob"),d=56;let s=null,p=0,a=0;const i=n=>{let b=n.clientX-p,v=n.clientY-a;const u=Math.hypot(b,v);u>d&&(p+=b/u*(u-d),a+=v/u*(u-d),b=b/u*d,v=v/u*d,y());const w=u<6;S=w?0:b/d,L=w?0:v/d,r.style.transform=`translate(${b}px,${v}px)`},y=()=>{const n=e.getBoundingClientRect();c.style.transform=`translate(${p-n.left}px,${a-n.top}px)`};e.addEventListener("pointerdown",n=>{n.preventDefault(),s===null&&(s=n.pointerId,e.setPointerCapture(n.pointerId),p=n.clientX,a=n.clientY,y(),e.classList.add("on"),i(n))}),e.addEventListener("pointermove",n=>{n.pointerId===s&&(n.preventDefault(),i(n))});const H=n=>{n.pointerId===s&&(s=null,S=L=0,e.classList.remove("on"),D())};e.addEventListener("pointerup",H),e.addEventListener("pointercancel",H);const N=(n,b,v)=>{const u=document.getElementById(n);u.addEventListener("pointerdown",w=>{w.preventDefault(),b(!0),u.classList.add("on"),C(v),D(),setTimeout(()=>{b(!1),u.classList.remove("on")},120)})};N("btn-dash",n=>{O=n},20),N("btn-ult",n=>{J=n},40);const k=(n,b)=>{const v=document.getElementById(n);v&&(v.onclick=b)},z=n=>()=>{E=n,f="",h()};k("open-menu",z(!0)),k("m-resume",z(!1)),k("m-again",()=>{E=!1,m({a:"again"})}),k("m-lobby",()=>{E=!1,m({a:"lobby"})}),k("m-exit",()=>{E=!1,m({a:"exit"})})}let V="";function dt(t){const l=document.getElementById("hp-fill");if(l){const i=t.hp/t.maxHp;l.style.width=`${Math.max(0,Math.min(100,i*100))}%`,l.style.background=t.downed?"#ff9f1c":i>.4?"#7dff6b":"#ff5555"}const e=document.getElementById("pad");e&&e.classList.toggle("down",t.downed),t.downed&&!U&&C(200),U=t.downed;const c=document.getElementById("btn-dash");c&&c.classList.toggle("ready",t.dashReady);const r=document.getElementById("btn-ult");r&&r.classList.toggle("ready",t.ult>=1);const d=document.getElementById("ult-fill");d&&(d.style.width=t.ult>=1?"0":`${Math.round(t.ult*100)}%`);const s=document.getElementById("ult-txt");s&&(s.textContent=t.ult>=1?"¡Lista!":`${Math.round(t.ult*100)}%`);const p=t.skills.map(i=>`${i.id}${i.lv}${i.evo}`).join(),a=document.getElementById("mis");a&&(p!==V||!a.firstChild)&&(V=p,a.innerHTML=t.skills.map(i=>`<span class="${i.evo?"evo":""}" style="background:${et.find(y=>y.id===i.id).color}">${i.lv}</span>`).join(""))}h();
