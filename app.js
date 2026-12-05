const $ = id => document.getElementById(id);
const PRESETS = ['#c4122f','#e11d48','#9f1239','#b45309','#7c3aed','#0f766e','#e5e5e5'];
const YEAR = CONFIG.YEAR || new Date().getFullYear();
const MONTH = CONFIG.MONTH;

let role = null;            // 'admin' | 'user'
let C = {days:{}, album:[]}; // contenido (lo que ve el invitado / borrador del admin)
let P = {};                  // preferencias personales
let loginTab = 'user';

/* ---------- utilidades ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function toast(t){const e=$('ts');e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2200)}
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)) } catch(e){ return null } };
const lsSet = (k,v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch(e){ toast('Memoria llena: usa fotos más pequeñas'); return false } };
async function sha256(t){
  if(!(window.crypto && crypto.subtle)) throw new Error('nocrypto');
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function compress(f){return new Promise(r=>{const fr=new FileReader();fr.onload=()=>{const i=new Image();i.onload=()=>{const k=Math.min(1,700/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',.78))};i.src=fr.result};fr.readAsDataURL(f)})}

/* ---------- sesión ---------- */
function setTab(t){loginTab=t;$('tU').classList.toggle('on',t==='user');$('tA').classList.toggle('on',t==='admin');$('le').textContent='';$('pw').value='';$('pw').focus()}
$('tU').onclick=()=>setTab('user'); $('tA').onclick=()=>setTab('admin');
$('pw').addEventListener('keydown',e=>{if(e.key==='Enter')$('go').click()});
$('go').onclick = async () => {
  try{
    const h = await sha256($('pw').value);
    const ok = h === (loginTab==='admin' ? CONFIG.ADMIN_HASH : CONFIG.USER_HASH);
    if(!ok){ $('le').textContent='Contraseña incorrecta'; const c=$('lc'); c.classList.remove('err'); void c.offsetWidth; c.classList.add('err'); return }
    try{ sessionStorage.setItem('cadv_role', loginTab) }catch(e){}
    start(loginTab);
  }catch(e){ $('le').textContent='Abre la página con https o Live Server (el navegador bloquea el cifrado en este modo).' }
};
$('out').onclick = () => { try{sessionStorage.removeItem('cadv_role')}catch(e){} location.reload() };

function start(r){
  role = r;
  const draft = lsGet('cadv_draft');
  C = JSON.parse(JSON.stringify(r==='admin' && draft ? draft : (window.CONTENT || {days:{},album:[]})));
  C.days = C.days || {}; C.album = C.album || [];
  P = Object.assign({name:'',avatar:'',accent:'#c4122f',gray:false,anim:true,opened:{},personal:[],all:false}, lsGet('cadv_prefs_'+r) || {});
  if(r!=='admin') P.all = false;
  $('login').classList.add('hidden'); $('app').classList.remove('hidden');
  $('adm').classList.toggle('hidden', r!=='admin'); $('bd').classList.toggle('hidden', r!=='admin');
  $('who').textContent = r==='admin' ? 'Panel de administrador' : 'Mi espacio';
  theme(); profile(); album(); render(); progress();
}

/* ---------- guardado ---------- */
const savePrefs = () => lsSet('cadv_prefs_'+role, P);
const saveDraft = () => lsSet('cadv_draft', C);

/* ---------- datos de un día ---------- */
function day(n){ const d = DAYS[n-1]; return Object.assign({title:d[0],phrase:d[1],desc:d[2],img:d[3]||''}, C.days[n]||{}) }
function unlocked(n){ return P.all || new Date() >= new Date(YEAR, MONTH, n) }

/* ---------- tema ---------- */
PRESETS.forEach(c=>{const b=document.createElement('button');b.style.background=c;b.dataset.c=c;b.onclick=()=>{P.accent=c;theme();savePrefs()};$('sw').appendChild(b)});
function theme(){
  const r=document.documentElement.style; r.setProperty('--red',P.accent); r.setProperty('--bg',P.gray?'#16161a':'#08080a');
  $('cc').value=P.accent; $('gr').checked=P.gray; $('an').checked=P.anim; $('ua').checked=!!P.all;
  [...$('sw').children].forEach(b=>b.classList.toggle('on',b.dataset.c===P.accent));
}
$('cc').oninput=e=>{P.accent=e.target.value;theme();savePrefs()};
$('gr').onchange=e=>{P.gray=e.target.checked;theme();savePrefs()};
$('an').onchange=e=>{P.anim=e.target.checked;savePrefs()};
$('ua').onchange=e=>{if(role!=='admin')return;P.all=e.target.checked;render();savePrefs();toast(P.all?'Todos los días desbloqueados':'Fechas reales activadas')};

/* ---------- perfil ---------- */
function profile(){
  $('nm').value=P.name; const a=$('av'); a.style.backgroundImage=P.avatar?'url('+P.avatar+')':''; a.textContent=P.avatar?'':'👤';
  $('hello').textContent = P.name ? 'Hola, '+P.name+'. Cada día te espera un producto sorpresa.' : '24 días, 24 productos sorpresa para alegrarte diciembre.';
}
$('nm').oninput=e=>{P.name=e.target.value;savePrefs();profile()};
$('av').onclick=()=>$('avf').click();
$('avf').onchange=async e=>{if(e.target.files[0]){P.avatar=await compress(e.target.files[0]);savePrefs();profile()}};

/* ---------- calendario ---------- */
function render(){
  const g=$('gd'); g.innerHTML='';
  for(let n=1;n<=24;n++){
    const u=unlocked(n), o=P.opened[n], d=day(n), b=document.createElement('button');
    b.className='box '+(!u?'locked':o?'opened':'ready'); b.style.animationDelay=(n*30)+'ms';
    b.innerHTML=(o&&d.img?'<div class="thumb" style="background-image:url(\''+esc(d.img)+'\')"></div>':'')+'<span class="mon">Dic</span><span class="num">'+n+'</span><span class="lock">'+(!u?'🔒':o?EMOJIS[n-1]:'🎁')+'</span>';
    b.onclick=()=>{
      if(!unlocked(n)){const f=new Date(YEAR,MONTH,n);toast('Se abre el '+n+' de diciembre ('+Math.max(1,Math.ceil((f-new Date())/864e5))+' días)');return}
      if(!P.opened[n]){b.classList.add('flip');setTimeout(()=>{P.opened[n]=1;savePrefs();burst();openDay(n);render();progress()},450)}
      else openDay(n);
    };
    g.appendChild(b);
  }
}
function progress(){const c=Object.keys(P.opened).length;$('pb').style.width=(c/24*100)+'%';$('pt').textContent=c+' de 24 cajas abiertas'}

/* ---------- ventana del día ---------- */
function openDay(n,edit){
  const d=day(n), m=$('md');
  const hero='<div class="hero" style="'+(d.img?'background-image:url(\''+esc(d.img)+'\')':'')+'">'+(d.img?'':EMOJIS[n-1])+'</div>';
  if(!edit || role!=='admin'){
    m.innerHTML=hero+'<div class="mb"><div class="date">'+n+' de diciembre</div><h2>'+esc(d.title)+'</h2><p class="quote">'+esc(d.phrase)+'</p><p>'+esc(d.desc)+'</p><div class="row">'+(role==='admin'?'<button class="btn" id="ed">✎ Editar</button>':'')+'<button class="btn p" id="ok">Cerrar</button></div></div>';
    if(role==='admin') $('ed').onclick=()=>openDay(n,true);
    $('ok').onclick=closeOv;
  } else {
    m.innerHTML=hero+'<div class="mb"><div class="date">Editando día '+n+'</div><label class="l">Foto</label><br><button class="btn" id="up" style="margin:6px 0 12px">Subir imagen</button><input type="file" id="uf" accept="image/*" hidden><br><label class="l">Título</label><input type="text" id="et" value="'+esc(d.title)+'"><label class="l">Frase</label><textarea id="ep">'+esc(d.phrase)+'</textarea><label class="l">Descripción</label><textarea id="edd">'+esc(d.desc)+'</textarea><div class="row"><button class="btn p" id="sv">Guardar borrador</button><button class="btn" id="cx">Cancelar</button></div></div>';
    let img=d.img;
    $('up').onclick=()=>$('uf').click();
    $('uf').onchange=async e=>{if(e.target.files[0]){img=await compress(e.target.files[0]);const h=m.querySelector('.hero');h.style.backgroundImage='url('+img+')';h.textContent=''}};
    $('sv').onclick=()=>{C.days[n]={title:$('et').value,phrase:$('ep').value,desc:$('edd').value,img};saveDraft();render();openDay(n);toast('Borrador guardado ✓')};
    $('cx').onclick=()=>openDay(n);
  }
  $('ov').classList.add('on');
}
function closeOv(){$('ov').classList.remove('on')}
$('ov').onclick=e=>{if(e.target.id==='ov')closeOv()};

/* ---------- menú lateral ---------- */
function dr(on){$('dr').classList.toggle('on',on);$('sc').classList.toggle('on',on)}
$('bg').onclick=()=>dr(true); $('cl').onclick=()=>dr(false); $('sc').onclick=()=>dr(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){dr(false);closeOv()}});

/* ---------- álbum ---------- */
// Fotos del álbum: las del admin (C.album, compartidas) + las personales del usuario (P.personal)
function allPhotos(){return [...C.album.map((p,i)=>({p,i,shared:true})), ...P.personal.map((p,i)=>({p,i,shared:false}))]}
function album(){
  const a=$('al'); a.innerHTML=''; const L=allPhotos();
  L.forEach(x=>{const d=document.createElement('div');d.style.backgroundImage='url(\''+x.p.src+'\')';d.onclick=()=>lightbox(x);a.appendChild(d)});
  $('ale').textContent=L.length?'':'Aún no hay fotos. ¡Añade la primera!';
}
$('addp').onclick=()=>$('alf').click();
$('alf').onchange=async e=>{
  for(const f of e.target.files){const item={src:await compress(f),cap:''}; if(role==='admin'){C.album.push(item)}else{P.personal.push(item)}}
  role==='admin'?saveDraft():savePrefs(); album(); toast('Fotos añadidas'); e.target.value='';
};
function lightbox(x){
  const p=x.p, m=$('md'), canEdit = role==='admin' ? x.shared : !x.shared;
  m.innerHTML='<div class="mb lb" style="padding-top:26px"><img src="'+p.src+'" alt="">'+(canEdit?'<label class="l">Descripción</label><textarea id="cp" placeholder="Escribe un recuerdo...">'+esc(p.cap)+'</textarea><div class="row"><button class="btn p" id="s">Guardar</button><button class="btn" id="dl">Eliminar</button><button class="btn" id="c">Cerrar</button></div>':'<p>'+esc(p.cap||'')+'</p><div class="row"><button class="btn p" id="c">Cerrar</button></div>')+'</div>';
  if(canEdit){
    $('s').onclick=()=>{p.cap=$('cp').value;role==='admin'?saveDraft():savePrefs();toast('Guardado ✓')};
    $('dl').onclick=()=>{(x.shared?C.album:P.personal).splice(x.i,1);role==='admin'?saveDraft():savePrefs();album();closeOv()};
  }
  $('c').onclick=closeOv; $('ov').classList.add('on');
}

/* ---------- administración ---------- */
$('ex').onclick=()=>{
  const txt='/* Generado por el panel de administrador — '+new Date().toLocaleString()+' */\nwindow.CONTENT = '+JSON.stringify(C,null,1)+';\n';
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([txt],{type:'text/javascript'})); a.download='content.js'; a.click(); URL.revokeObjectURL(a.href);
  toast('content.js descargado ✓');
};
$('rs').onclick=()=>{ if($('rs').dataset.c!=='1'){$('rs').dataset.c='1';$('rs').textContent='Pulsa otra vez para confirmar';setTimeout(()=>{$('rs').dataset.c='';$('rs').textContent='Descartar borrador'},3000);return}
  try{localStorage.removeItem('cadv_draft')}catch(e){} location.reload() };

/* ---------- efectos ---------- */
const cv=$('fx'),cx=cv.getContext('2d');let petals=[],bursts=[];
function rs(){cv.width=innerWidth;cv.height=innerHeight} rs(); addEventListener('resize',rs);
for(let i=0;i<28;i++)petals.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:2+Math.random()*4,v:.3+Math.random()*.7,s:Math.random()*6,w:.5+Math.random()});
function burst(){for(let i=0;i<60;i++)bursts.push({x:innerWidth/2,y:innerHeight/2,vx:(Math.random()-.5)*14,vy:(Math.random()-.8)*12,r:3+Math.random()*4,l:1})}
function loop(){
  cx.clearRect(0,0,cv.width,cv.height); cx.fillStyle=(P&&P.accent)||'#c4122f';
  if(P&&P.anim!==false) petals.forEach(p=>{p.y+=p.v;p.s+=.02;p.x+=Math.sin(p.s)*p.w;if(p.y>cv.height+10){p.y=-10;p.x=Math.random()*cv.width}cx.globalAlpha=.35;cx.beginPath();cx.ellipse(p.x,p.y,p.r,p.r*1.7,p.s,0,7);cx.fill()});
  bursts=bursts.filter(b=>b.l>0); bursts.forEach(b=>{b.x+=b.vx;b.y+=b.vy;b.vy+=.35;b.l-=.015;cx.globalAlpha=Math.max(b.l,0);cx.beginPath();cx.arc(b.x,b.y,b.r,0,7);cx.fill()});
  requestAnimationFrame(loop);
}
loop();

/* ---------- restaurar sesión ---------- */
try{const s=sessionStorage.getItem('cadv_role'); if(s==='admin'||s==='user') start(s); else setTab('user')}catch(e){setTab('user')}
