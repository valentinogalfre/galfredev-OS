import{c as W}from"./link-BlOJfVdo.js";import{l as Z}from"./logo-BtF50ysd.js";import{h as _,g as tt}from"./touch-BGY8oz9L.js";import{S as et,H as at,D as st,a as P,c as nt,R as F,b as it,I as lt}from"./protocol-DQj1MipT.js";_();tt();const H=new URLSearchParams(location.hash.slice(1));var z;const N=(z=H.get("r"))!=null?z:"",ot=H.get("c")==="1",f=document.getElementById("app"),J=t=>`#${t.toString(16).padStart(6,"0")}`,D=t=>t.replace(/[&<>"']/g,a=>`&#${a.charCodeAt(0)};`),A=(t,a)=>{try{localStorage.setItem(t,a)}catch{}},C=t=>{navigator.vibrate&&navigator.vibrate(t)};let k=null,M=sessionStorage.getItem(`gd.enjambre.k.${N}`)||"",w=H.get("n")||localStorage.getItem("gd.jname")||"",I=localStorage.getItem("gd.enjambre.lefty")==="1",r=null,B=!1,h=!1,y="",j="",L=0,T=0,K=!1,Q=!1,O=!1;const X=W(()=>({t:"join",room:N,name:w||"Jugador",key:M}),t=>{if(t.t==="joined"){k=t.id,M=t.key,w||(w=t.name);try{sessionStorage.setItem(`gd.enjambre.k.${N}`,M)}catch{}const a=localStorage.getItem("gd.enjambre.hero");a&&v({a:"hero",hero:a}),g()}else t.t==="all"&&(r=t.d,g())},t=>{B=t,g()});function v(t){X.send({t:"cmd",d:t})}function R(){!r||r.phase!=="play"||X.send({t:"in",s:0,x:Math.round(L*100)/100,y:Math.round(T*100)/100,b:0,n:K?1:0,k:Q?1:0})}setInterval(R,40);function dt(){if(!(!r||k===null))return r.seats.find(t=>t.id===k)}function Y(t){const a=t.settings||it,e=(n,l,o,d)=>`<button class="btn chico ${d?"on":""}" data-set="${n}" data-v="${l}">${o}</button>`;return`
    <div class="ajuste"><span>Volumen</span><div class="vol">
      <button class="btn chico" data-set="vol" data-v="${Math.max(0,a.vol-1)}">−</button>
      <div class="vol-bar">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<i class="${n<=a.vol?"on":""}" data-set="vol" data-v="${n}"></i>`).join("")}</div>
      <button class="btn chico" data-set="vol" data-v="${Math.min(10,a.vol+1)}">+</button>
    </div></div>
    <div class="ajuste"><span>Temblor de cámara</span><div>${e("shake",0,"No",a.shake===0)}${e("shake",1,"Poco",a.shake===1)}${e("shake",2,"Normal",a.shake===2)}</div></div>
    <div class="ajuste"><span>Números de daño</span><div>${e("nums",1,"Sí",a.nums)}${e("nums",0,"No",!a.nums)}</div></div>
    <div class="ajuste"><span>Cuadros por segundo</span><div>${e("fps",1,"Ver",a.fps)}${e("fps",0,"Ocultar",!a.fps)}</div></div>`}function G(){f.querySelectorAll("[data-set]").forEach(t=>{t.onclick=()=>v({a:"set",k:t.dataset.set,v:Number(t.dataset.v)})})}function rt(t){const a=t.stats,e=(n,l)=>`<div><small>${n}</small><b>${l}</b></div>`;return`
    <div class="hoja">${a?e("Daño",`${a.dmg}%`)+e("Ritmo",`${a.rate}%`)+e("Área",`${a.area}%`)+e("Velocidad",`${a.speed}%`)+e("Crítico",`${a.crit}%`)+e("Armadura",`${a.armor}%`):""}</div>
    ${t.skills.map(n=>{const l=P.find(d=>d.id===n.id),o=Math.round((n.pow+(n.contract?.25:0))*100);return`<div class="linea" style="--c:${l.color}"><b>${n.evo?l.evo:l.name}</b><small>${l.sponsor} · nivel ${n.lv}${o?` · +${o}% daño`:""}${n.contract?" · contrato":""}</small></div>`}).join("")}
    ${t.items.map(n=>{const l=lt.find(o=>o.id===n.id);return`<div class="linea obj"><b>${l.name}</b><small>${l.sponsor} · nivel ${n.lv}</small></div>`}).join("")}`}function ct(t,a){const e=nt(t);if(!e)return"";const n=F[t.rarity]||F[0],l=t.kind==="evo"?"Evolución":n.name;return`<button class="cardx r${t.rarity}${t.kind==="evo"?" evo":""}" data-card="${a}" style="--c:${e.color};--r:${n.color}">
    <small><span>${e.from}</span><i>${l}</i></small><b>${e.title}</b>${e.desc}
    ${e.bonus?`<em>${e.bonus}</em>`:""}<u>${e.why}</u></button>`}function g(){if(!r){y="wait",f.innerHTML=`<div class="screen"><div class="box"><div class="title">Enjambre</div><div style="margin-top:8px;opacity:.75">${B?"Entrando a la sala…":"Buscando el proyector…"}</div></div></div>`;return}document.body.classList.toggle("playing",r.phase==="play");const t=dt(),a=k!==null&&r.lead===k;if(r.phase==="play"&&t){const e=h?`play|${JSON.stringify(r.settings)}|${t.skills.length}|${t.items.length}`:"play";y!==e&&(y=e,mt(t,a)),ut(t);return}if(r.phase==="pick"&&t){y="pick";const e=r.pickWhy==="cofre"?"Cofre escondido · épicas o mejores":r.pickWhy==="token"?"Cayó el jefe":`Nivel ${r.level}`,n=`pick|${t.picked}|${JSON.stringify(t.cards)}|${t.rerolls}`;if(n!==j){j=n,C(30),f.innerHTML=`
        <div class="screen">
          <div class="head" style="display:flex;justify-content:space-between;align-items:center">
            <div><span class="tag">${e}</span><div class="title">Elegí tu mejora</div></div>
            <div class="badge" id="pick-time">${r.pickTime} s</div>
          </div>
          ${t.picked?'<div class="box" style="text-align:center;font-size:var(--f4)">Listo. Esperando al resto…</div>':`<div class="cards">${t.cards.map(ct).join("")}</div>
               <button class="btn" id="reroll" ${t.rerolls>0?"":'disabled style="opacity:.4"'}>Cambiar cartas (${t.rerolls})</button>`}
        </div>`,f.querySelectorAll("[data-card]").forEach(o=>{o.onclick=()=>{C(15),f.querySelectorAll("[data-card]").forEach(d=>d.classList.add(d===o?"elegida":"fuera")),v({a:"pick",i:Number(o.dataset.card)})}});const l=document.getElementById("reroll");l&&(l.onclick=()=>v({a:"reroll"}))}else{const l=document.getElementById("pick-time");l&&(l.textContent=`${r.pickTime} s`)}return}j="",vt(t,a)}function vt(t,a){const e=r,n=`${e.phase}|${a}|${B}|${e.difficulty}|${t?`${t.hero}${t.name}${t.color}`:"x"}|${e.seats.length}|${I}|${JSON.stringify(e.settings)}`;if(y==="lobby"&&n===j||y==="lobby"&&document.activeElement&&document.activeElement.id==="name-in")return;y="lobby",j=n;const l=e.phase==="over"||e.phase==="won",o=!t&&k!==null;f.innerHTML=`
    <div class="screen">
      <header>
        <img src="${Z}" alt="galfredev">
        <div class="head-right">
          ${ot?'<a class="back-remote" href="/">← Control</a>':""}
          <span class="badge" style="color:${t?J(t.color):"var(--hueso)"}">${a?"Líder":B?"Conectado":"Sin conexión"}</span>
        </div>
      </header>
      <div><span class="tag">Cooperativo · hasta 4</span><div class="title">Enjambre</div></div>
      ${o?'<div class="box">La sala ya tiene cuatro jugadores. Mirá la partida desde el sillón.</div>':""}
      ${l?`
        <div class="box">
          <div class="label">${e.phase==="won"?"Datacenter recuperado":`Cayeron en ${et[e.sector].name}`}</div>
          <div style="font-size:var(--f5);margin-bottom:8px">Nivel ${e.level} · ${t?t.kills:0} bajas · ${e.secrets} secretos</div>
          ${a?'<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>':'<div style="opacity:.75">Esperando al líder…</div>'}
        </div>`:""}
      ${t?`
      <div class="box">
        <div class="label">Tu nombre</div>
        <div class="row">
          <input type="text" id="name-in" maxlength="14" value="${D(t.name)}" placeholder="Tu nombre">
          <button class="btn" id="save-name">Guardar</button>
        </div>
      </div>`:""}
      ${t&&e.phase==="lobby"?`
      <div class="box">
        <div class="label">Tu personaje</div>
        <div class="heroes">${at.map(s=>`<button class="hero ${t.hero===s.id?"on":""}" data-hero="${s.id}"><b>${s.name}</b><small>${s.role}</small>${s.passive}</button>`).join("")}</div>
      </div>`:""}
      <div class="box">
        <div class="label">Cómo se juega</div>
        <div class="legend" style="margin-bottom:12px">
          <div><b>TRACKPAD</b> Arrastrá para moverte</div>
          <div><b>ATAQUES</b> Salen solos</div>
          <div><b>ESQUIVE</b> Impulso sin daño; rompe paredes rajadas</div>
          <div><b>DEFINITIVA</b> Se carga matando bichos</div>
        </div>
        <div class="row">
          <button class="btn ${I?"":"on"}" id="hand-r">Diestro</button>
          <button class="btn ${I?"on":""}" id="hand-l">Zurdo</button>
        </div>
      </div>
      ${a&&e.phase==="lobby"?`
        <div class="box">
          <div class="label">Dificultad</div>
          <div class="row">${st.map(s=>`<button class="btn ${e.difficulty===s.id?"on":""}" data-diff="${s.id}">${s.name}</button>`).join("")}</div>
          <button class="btn primary" id="start">Entrar al datacenter</button>
        </div>
        <div class="box">
          <div class="label">Ajustes del proyector</div>
          ${Y(e)}
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      `:e.phase==="lobby"?'<div class="box" style="text-align:center;opacity:.8">Esperando a que el líder arranque…</div>':""}
    </div>`;const d=(s,c)=>{const $=document.getElementById(s);$&&($.onclick=c)};d("save-name",()=>{var c;const s=document.getElementById("name-in").value.trim().slice(0,14);s&&(w=s,A("gd.jname",s),(c=document.activeElement)==null||c.blur(),v({a:"name",name:s}))}),f.querySelectorAll("[data-hero]").forEach(s=>{s.onclick=()=>{A("gd.enjambre.hero",s.dataset.hero),v({a:"hero",hero:s.dataset.hero})}}),f.querySelectorAll("[data-diff]").forEach(s=>{s.onclick=()=>v({a:"difficulty",difficulty:s.dataset.diff})});const p=s=>()=>{I=s,A("gd.enjambre.lefty",s?"1":"0"),g()};d("hand-r",p(!1)),d("hand-l",p(!0)),G(),d("start",()=>v({a:"start"})),d("again",()=>v({a:"again"})),d("to-lobby",()=>v({a:"lobby"})),d("exit-game",()=>v({a:"exit"}))}function mt(t,a){L=T=0,f.innerHTML=`
    <div class="pad" id="pad">
      <div class="hud-bar">
        <div class="hp-wrap">
          <span id="my-name" style="font-size:var(--f3);color:${J(t.color)}">${D(t.name)}</span>
          <div class="hp-bar"><div class="hp-ghost" id="hp-ghost"></div><div class="hp-fill" id="hp-fill"></div><b id="hp-num"></b></div>
        </div>
        <div class="mis" id="mis"></div>
        <button class="wep-btn" id="open-menu">Menú</button>
      </div>
      <div class="controls ${I?"lefty":""}">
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
    ${h?`
    <div class="modal"><div class="modal-card">
      <div class="title" style="margin-bottom:16px">${D(t.name)}</div>
      ${rt(t)}
      ${a&&r?`<div class="label" style="margin-top:8px">Ajustes del proyector</div>${Y(r)}`:""}
      <button class="btn on" id="m-resume">Seguir</button>
      ${a?'<button class="btn" id="m-again">Reiniciar partida</button><button class="btn" id="m-lobby">Volver a la sala</button><button class="btn danger" id="m-exit">Cerrar en el proyector</button>':""}
    </div></div>`:""}`;const e=document.getElementById("track"),n=document.getElementById("stick-base"),l=document.getElementById("stick-knob"),o=56;let d=null,p=0,s=0;const c=i=>{let u=i.clientX-p,b=i.clientY-s;const m=Math.hypot(u,b);m>o&&(p+=u/m*(m-o),s+=b/m*(m-o),u=u/m*o,b=b/m*o,$());const S=m<6;L=S?0:u/o,T=S?0:b/o,l.style.transform=`translate(${u}px,${b}px)`},$=()=>{const i=e.getBoundingClientRect();n.style.transform=`translate(${p-i.left}px,${s-i.top}px)`};e.addEventListener("pointerdown",i=>{i.preventDefault(),d===null&&(d=i.pointerId,e.setPointerCapture(i.pointerId),p=i.clientX,s=i.clientY,$(),e.classList.add("on"),c(i))}),e.addEventListener("pointermove",i=>{i.pointerId===d&&(i.preventDefault(),c(i))});const E=i=>{i.pointerId===d&&(d=null,L=T=0,e.classList.remove("on"),R())};e.addEventListener("pointerup",E),e.addEventListener("pointercancel",E);const V=(i,u,b)=>{const m=document.getElementById(i);m.addEventListener("pointerdown",S=>{S.preventDefault(),u(!0),m.classList.add("on"),C(b),R(),setTimeout(()=>{u(!1),m.classList.remove("on")},120)})};V("btn-dash",i=>{K=i},20),V("btn-ult",i=>{Q=i},40);const x=(i,u)=>{const b=document.getElementById(i);b&&(b.onclick=u)},q=i=>()=>{h=i,y="",g()};x("open-menu",q(!0)),G(),x("m-resume",q(!1)),x("m-again",()=>{h=!1,v({a:"again"})}),x("m-lobby",()=>{h=!1,v({a:"lobby"})}),x("m-exit",()=>{h=!1,v({a:"exit"})})}let U="";function ut(t){const a=document.getElementById("hp-fill");if(a){const c=t.hp/t.maxHp;a.style.width=`${Math.max(0,Math.min(100,c*100))}%`,a.style.background=t.downed?"var(--caido)":c>.4?"var(--ok)":"var(--peligro)";const $=document.getElementById("hp-ghost");$&&($.style.width=a.style.width);const E=document.getElementById("hp-num");E&&(E.textContent=`${Math.max(0,t.hp)} / ${t.maxHp}`)}const e=document.getElementById("pad");e&&e.classList.toggle("down",t.downed),t.downed&&!O&&C(200),O=t.downed;const n=document.getElementById("btn-dash");n&&n.classList.toggle("ready",t.dashReady);const l=document.getElementById("btn-ult");l&&l.classList.toggle("ready",t.ult>=1);const o=document.getElementById("ult-fill");o&&(o.style.width=t.ult>=1?"0":`${Math.round(t.ult*100)}%`);const d=document.getElementById("ult-txt");d&&(d.textContent=t.ult>=1?"¡Lista!":`${Math.round(t.ult*100)}%`);const p=t.skills.map(c=>`${c.id}${c.lv}${c.evo}`).join(),s=document.getElementById("mis");s&&(p!==U||!s.firstChild)&&(U=p,s.innerHTML=t.skills.map(c=>`<span class="${c.evo?"evo":""}" style="background:${P.find($=>$.id===c.id).color}">${c.lv}</span>`).join(""))}g();
