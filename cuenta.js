/* Juegitos que se juegan · Cuentas, amigos, chat e invitaciones
   Necesita firebase-config.js (con los datos de tu proyecto de Firebase). */
(function(){
'use strict';
var cfg=window.JUEGITOS_FIREBASE||{};
if(!cfg.apiKey||/PEGA/i.test(cfg.apiKey)){
  window.Cuenta={enabled:false,invite:function(){alert('Las cuentas todavía no están configuradas en este sitio.')}};
  return;
}
var MODO=window.JUEGITOS_MODO||'usuario';           // 'usuario' = sin correo real · 'correo' = con correo real
var VER='10.12.2',FB='https://www.gstatic.com/firebasejs/'+VER+'/';
var GAMES={penales:['penales-online.html','Penales 1 vs 1','⚽'],carreras:['carreras.html','Carreras','🏎️'],chafanautas:['chafanautas.html','Chafanautas','🕵️'],pulpo:['pulpo.html','El juego del pulpo','🐙']};
var ONLINE_MS=270000,BEAT_MS=180000;

/* ---------- personajes (mismas caras de los juegos) ---------- */
var CH=[
{skin:'#e8b98a',hair:'#3b2314',st:'short',kit:'#d62828'},{skin:'#8d5524',hair:'#141414',st:'afro',kit:'#1d70b8'},
{skin:'#f1c27d',hair:'#141414',st:'spiky',kit:'#2a9d8f'},{skin:'#ffdbac',hair:'#c0392b',st:'pony',kit:'#8e44ad'},
{skin:'#6b4226',hair:'#222222',st:'bald',kit:'#f4a261',beard:1},{skin:'#c68642',hair:'#7b3f9e',st:'bun',kit:'#e76f51'},
{skin:'#ffdbac',hair:'#f2d338',st:'mohawk',kit:'#264653'},{skin:'#e0ac69',hair:'#5a3825',st:'long',kit:'#ff4d6d',glasses:1},
{skin:'#f1c27d',hair:'#9a9a9a',st:'short',kit:'#6a994e',stache:1},{skin:'#8d5524',hair:'#ff5ca8',st:'bob',kit:'#118ab2'}];
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
function drawFace(c,i,x,y,r){
  var h=CH[i]||CH[0];c.save();c.translate(x,y);c.scale(r/12,r/12);
  c.fillStyle=h.skin;c.beginPath();c.arc(0,0,12,0,7);c.fill();c.fillStyle=h.hair;
  var cap=function(){c.beginPath();c.arc(0,0,12.8,Math.PI,0);c.fill()};
  switch(h.st){
    case 'afro':c.beginPath();c.arc(0,-4,17,0,7);c.fill();c.fillStyle=h.skin;c.beginPath();c.arc(0,3,11,0,7);c.fill();break;
    case 'spiky':cap();for(var k=-2;k<=2;k++){c.beginPath();c.moveTo(k*5-3.5,-9);c.lineTo(k*5,-21);c.lineTo(k*5+3.5,-9);c.fill()}break;
    case 'mohawk':cap();rr(c,-3.5,-23,7,16,3);c.fill();break;
    case 'pony':cap();c.beginPath();c.ellipse(14,6,5,11,.35,0,7);c.fill();break;
    case 'bun':cap();c.beginPath();c.arc(0,-15,6.5,0,7);c.fill();break;
    case 'long':cap();c.fillRect(-12.8,0,5,24);c.fillRect(7.8,0,5,24);break;
    case 'bob':cap();c.fillRect(-13.2,0,6,13);c.fillRect(7.2,0,6,13);break;
    case 'short':cap();break;
  }
  c.fillStyle='#1b1b1b';c.beginPath();c.arc(-4.5,1.5,1.9,0,7);c.arc(4.5,1.5,1.9,0,7);c.fill();
  if(h.beard){c.fillStyle=h.hair;c.beginPath();c.moveTo(-11.5,3);c.quadraticCurveTo(0,20,11.5,3);c.quadraticCurveTo(0,8,-11.5,3);c.fill()}
  if(h.stache){c.fillStyle=h.hair;c.beginPath();c.ellipse(0,5,5.5,1.9,0,0,7);c.fill()}
  c.strokeStyle='#7a2e2e';c.lineWidth=1.6;c.lineCap='round';c.beginPath();c.arc(0,4.5,4,.2*Math.PI,.8*Math.PI);c.stroke();
  if(h.glasses){c.strokeStyle='#222';c.lineWidth=1.4;c.beginPath();c.arc(-4.5,1.5,4,0,7);c.moveTo(8.5,1.5);c.arc(4.5,1.5,4,0,7);c.moveTo(-.5,1.5);c.lineTo(.5,1.5);c.stroke()}
  c.restore();
}
function faceCanvas(i,s){var cv=document.createElement('canvas');cv.width=cv.height=s;var c=cv.getContext('2d');
  c.fillStyle=(CH[i]||CH[0]).kit;c.beginPath();c.arc(s/2,s/2,s/2,0,7);c.fill();drawFace(c,i,s/2,s/2+1,s*.34);return cv}

/* ---------- utilidades ---------- */
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e}
function btn(t,fn,c){var b=el('button',c||'',t);b.type='button';b.onclick=fn;return b}
function load(src){return new Promise(function(res,rej){var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
var MSG={
  'auth/email-already-in-use':'Ese usuario ya existe. Prueba con otro.',
  'auth/invalid-email':'El correo o usuario no es válido.',
  'auth/weak-password':'La contraseña debe tener al menos 6 caracteres.',
  'auth/wrong-password':'Usuario o contraseña incorrectos.','auth/user-not-found':'Usuario o contraseña incorrectos.','auth/invalid-credential':'Usuario o contraseña incorrectos.',
  'auth/too-many-requests':'Demasiados intentos. Espera un momento.','auth/network-request-failed':'No hay conexión con el servidor.',
  'auth/operation-not-allowed':'Falta activar "Correo/contraseña" en Firebase Authentication.',
  'permission-denied':'No tienes permiso. Revisa las reglas de Firestore (están en reglas-firestore.txt).','unavailable':'No hay conexión con el servidor.'};
function errText(e){return (e&&e.m)||MSG[e&&e.code]||('Ocurrió un error ('+((e&&e.code)||'desconocido')+').')}

/* ---------- estado ---------- */
var auth,db,user=null,S={me:null,fr:{},users:{},view:'friends',chat:null,unsubs:[],open:false,msgs:[],beat:null,poll:null};
var CSS='.jc-fab{position:fixed;right:12px;top:12px;z-index:9000;width:46px;height:46px;border-radius:50%;border:2px solid rgba(255,255,255,.65);background:rgba(18,25,43,.92);color:#fff;font-size:22px;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;font-family:inherit}'+
'.jc-fab b{position:absolute;top:-5px;right:-5px;min-width:19px;height:19px;border-radius:10px;background:#e63946;font-size:11px;line-height:19px;text-align:center;padding:0 4px;font-weight:800}'+
'.jc-back{position:fixed;inset:0;z-index:9500;background:rgba(5,8,14,.55)}'+
'.jc-panel{position:fixed;top:0;right:0;bottom:0;width:min(390px,100vw);z-index:9600;background:#12192b;color:#eef2f7;font:15px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column;box-shadow:-6px 0 24px rgba(0,0,0,.5)}'+
'.jc-panel *{box-sizing:border-box}.jc-hd{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #26314d;font-weight:800;font-size:17px}.jc-hd span{flex:1}'+
'.jc-hd button{width:auto;padding:4px 10px;background:transparent;border:0;color:#fff;font-size:20px;cursor:pointer}'+
'.jc-tabs{display:flex;border-bottom:1px solid #26314d}.jc-tabs button{flex:1;padding:10px 2px;background:transparent;border:0;color:#93a0b4;font:inherit;font-size:13px;font-weight:700;cursor:pointer;border-bottom:3px solid transparent;position:relative}'+
'.jc-tabs button.on{color:#fff;border-color:#e63946}.jc-tabs button i{font-style:normal;background:#e63946;border-radius:9px;color:#fff;font-size:10px;padding:1px 5px;margin-left:3px}'+
'.jc-body{flex:1;overflow:auto;padding:12px 14px}.jc-body p{margin:6px 0;color:#b8c4d6;font-size:14px}.jc-body h4{margin:14px 0 6px;font-size:13px;color:#93a0b4;text-transform:uppercase;letter-spacing:.5px}'+
'.jc-row{display:flex;align-items:center;gap:10px;background:#1a2440;border-radius:12px;padding:8px 10px;margin-bottom:8px}.jc-row canvas{width:38px;height:38px;flex:none}.jc-row .nm{flex:1;min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
'.jc-row .st{font-size:12px;color:#93a0b4;font-weight:500}.jc-row.tap{cursor:pointer}.jc-dot{width:10px;height:10px;border-radius:50%;background:#e63946;flex:none}'+
'.jc-panel button.jc-b,.jc-m button.jc-b{font:inherit;font-weight:700;border:0;border-radius:10px;padding:9px 12px;background:#e63946;color:#fff;cursor:pointer;width:auto}'+
'.jc-panel button.jc-b.alt,.jc-m button.jc-b.alt{background:transparent;border:2px solid #4a5878;color:#eef2f7}.jc-panel button.jc-b.sm{padding:6px 10px;font-size:13px}.jc-panel button.jc-b.full,.jc-m button.jc-b.full{width:100%}'+
'.jc-panel input,.jc-m input{font:inherit;width:100%;padding:11px;border-radius:10px;border:2px solid #34405a;background:#0b0f1a;color:#eef2f7;margin:6px 0}'+
'.jc-err{color:#ff7b6b;font-size:14px;min-height:18px}.jc-ok{color:#7be495;font-size:14px}'+
'.jc-chat{display:flex;flex-direction:column;height:100%}.jc-msgs{flex:1;overflow:auto;display:flex;flex-direction:column;gap:6px;padding-bottom:6px}'+
'.jc-msg{max-width:80%;padding:7px 11px;border-radius:14px;background:#1f2b4d;word-wrap:break-word;font-size:14px;align-self:flex-start}.jc-msg.me{align-self:flex-end;background:#a8232f}'+
'.jc-form{display:flex;gap:6px}.jc-form input{margin:0;flex:1}.jc-pick{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.jc-pick canvas{width:100%;height:auto;border-radius:50%;border:3px solid transparent;cursor:pointer}.jc-pick canvas.sel{border-color:#ffd60a}'+
'.jc-toasts{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:9700;display:flex;flex-direction:column;gap:8px;width:min(420px,94vw)}'+
'.jc-t{background:#1b2540;color:#fff;border:2px solid #4a5878;border-radius:14px;padding:11px 13px;font:14px system-ui,sans-serif;display:flex;align-items:center;gap:10px;box-shadow:0 6px 20px rgba(0,0,0,.5)}.jc-t span{flex:1}'+
'.jc-t button{font:inherit;font-weight:700;border:0;border-radius:9px;padding:7px 11px;background:#e63946;color:#fff;cursor:pointer;width:auto}.jc-t button.alt{background:transparent;border:2px solid #4a5878}'+
'.jc-m{position:fixed;inset:0;z-index:9650;background:rgba(5,8,14,.75);display:flex;align-items:center;justify-content:center;padding:14px}.jc-m>div{background:#12192b;color:#eef2f7;border-radius:18px;padding:18px;width:min(400px,100%);max-height:90vh;overflow:auto;font:15px system-ui,sans-serif}'+
'.jc-m h3{margin:0 0 8px}.jc-m p{color:#b8c4d6;font-size:14px;margin:6px 0}.jc-m *{box-sizing:border-box}';

/* ---------- arranque ---------- */
(async function(){
  try{
    await load(FB+'firebase-app-compat.js');
    await Promise.all([load(FB+'firebase-auth-compat.js'),load(FB+'firebase-firestore-compat.js')]);
    firebase.initializeApp(cfg);auth=firebase.auth();db=firebase.firestore();
    var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
    buildShell();
    auth.onAuthStateChanged(function(u){user=u;if(u)startSession();else{stopSession();render();updateBadge()}});
  }catch(e){console.warn('Cuenta: no se pudo cargar Firebase',e)}
})();

var fab,badge,panel,back,toasts;
function buildShell(){
  fab=el('button','jc-fab','👥');fab.type='button';fab.title='Amigos';badge=el('b','','');badge.hidden=true;fab.appendChild(badge);
  fab.onclick=function(){setOpen(true)};document.body.appendChild(fab);
  toasts=el('div','jc-toasts');document.body.appendChild(toasts);
  setInterval(function(){var g=document.getElementById('game');fab.style.display=(g&&!g.hidden)?'none':'flex'},500);
}
function setOpen(v){
  S.open=v;
  if(v){
    back=el('div','jc-back');back.onclick=function(){setOpen(false)};panel=el('div','jc-panel');document.body.appendChild(back);document.body.appendChild(panel);
    if(user){refreshUsers();clearInterval(S.poll);S.poll=setInterval(refreshUsers,60000)}
    render();
  }else{
    clearInterval(S.poll);leaveChat();
    if(back){back.remove();back=null}if(panel){panel.remove();panel=null}
  }
}

/* ---------- sesión ---------- */
function startSession(){
  var uid=user.uid;
  S.unsubs.push(db.collection('users').doc(uid).onSnapshot(function(d){
    S.me=d.exists?Object.assign({uid:uid},d.data()):null;
    window.Cuenta.profile=S.me?{uid:uid,name:S.me.name,ch:S.me.ch||0}:null;
    if(S.me)window.dispatchEvent(new CustomEvent('cuenta-perfil',{detail:window.Cuenta.profile}));
    softRender();
  },function(e){console.warn(e)}));
  var first=true;
  S.unsubs.push(db.collection('friendships').where('members','array-contains',uid).onSnapshot(function(snap){
    var old=S.fr,fr={},quiet=first;first=false;
    snap.forEach(function(d){
      var x=d.data(),o=x.members[0]===uid?x.members[1]:x.members[0];
      fr[o]={uid:o,pair:d.id,status:x.status,requester:x.requester,last:x.last||null};
    });
    S.fr=fr;
    Object.keys(fr).forEach(function(o){
      var f=fr[o],p=old[o];
      if(!S.users[o])fetchUser(o);
      if(!quiet&&f.last&&f.last.from!==uid&&(!p||!p.last||p.last.t<f.last.t)&&!(S.view==='chat'&&S.chat===o&&S.open)){
        (function(o,f){fetchUser(o).then(function(){toast('💬 '+nameOf(o)+': '+f.last.text,[{t:'Abrir',fn:function(){openChat(o)}}])})})(o,f);
      }
      if(!quiet&&f.status==='pending'&&f.requester!==uid&&(!p)){(function(o){fetchUser(o).then(function(){toast('👋 '+nameOf(o)+' quiere ser tu amigo',[{t:'Ver',fn:function(){S.view='requests';setOpen(true)}}])})})(o)}
    });
    softRender();updateBadge();
  },function(e){console.warn(e)}));
  S.unsubs.push(db.collection('invites').where('to','==',uid).onSnapshot(function(snap){
    snap.docChanges().forEach(function(ch){
      if(ch.type!=='added')return;var d=ch.doc.data(),id=ch.doc.id;
      if(Date.now()-d.t>10*60*1000){ch.doc.ref.delete().catch(function(){});return}
      var g=GAMES[d.game];if(!g)return;
      toast(g[2]+' '+d.fromName+' te invita a '+g[1],[
        {t:'Unirme',fn:function(){ch.doc.ref.delete().catch(function(){});location.href=g[0]+'?sala='+encodeURIComponent(d.code)}},
        {t:'Ignorar',alt:1,fn:function(){ch.doc.ref.delete().catch(function(){})}}],25000);
    });
  },function(e){console.warn(e)}));
  beat();clearInterval(S.beat);S.beat=setInterval(beat,BEAT_MS);
  document.addEventListener('visibilitychange',onVis);
}
function onVis(){if(!document.hidden&&user)beat()}
function beat(){if(user&&!document.hidden)db.collection('users').doc(user.uid).update({lastSeen:Date.now()}).catch(function(){})}
function stopSession(){
  S.unsubs.forEach(function(u){try{u()}catch(e){}});S.unsubs=[];clearInterval(S.beat);document.removeEventListener('visibilitychange',onVis);
  S.me=null;S.fr={};S.users={};window.Cuenta.profile=null;leaveChat();
}
function fetchUser(uid){return db.collection('users').doc(uid).get().then(function(d){if(d.exists){S.users[uid]=d.data();softRender()}}).catch(function(){})}
function refreshUsers(){Object.keys(S.fr).forEach(fetchUser)}
function nameOf(uid){return S.users[uid]?S.users[uid].name:'Un amigo'}
function isOnline(uid){var u=S.users[uid];return !!(u&&u.lastSeen&&Date.now()-u.lastSeen<ONLINE_MS)}
function pendingIn(){return Object.keys(S.fr).filter(function(o){return S.fr[o].status==='pending'&&S.fr[o].requester!==user.uid})}
function unread(o){var f=S.fr[o];if(!f||!f.last||f.last.from===user.uid)return false;return f.last.t>(+localStorage.getItem('jc-read-'+f.pair)||0)}
function updateBadge(){
  if(!badge)return;var n=0;
  if(user){n=pendingIn().length+Object.keys(S.fr).filter(unread).length}
  badge.textContent=n;badge.hidden=!n;
}

/* ---------- acciones de cuenta ---------- */
async function signup(id,pw,mail){
  var low=id.toLowerCase();
  if(!/^[a-z0-9_]{3,14}$/.test(low))throw{m:'El usuario debe tener de 3 a 14 letras, números o _ (sin espacios).'};
  if(MODO==='correo'&&!/^\S+@\S+\.\S+$/.test(mail||''))throw{m:'Escribe un correo válido.'};
  var cred=await auth.createUserWithEmailAndPassword(MODO==='correo'?mail:low+'@chafa.local',pw);
  var uid=cred.user.uid;
  try{
    var b=db.batch();
    b.set(db.collection('usernames').doc(low),{uid:uid});
    b.set(db.collection('users').doc(uid),{name:id,low:low,ch:0,lastSeen:Date.now(),created:Date.now()});
    await b.commit();
  }catch(e){try{await cred.user.delete()}catch(x){}
    throw(e&&e.code==='permission-denied')?{m:'Ese usuario ya existe. Prueba con otro.'}:e}
}
async function login(id,pw){
  var mail=MODO==='correo'&&id.indexOf('@')>0?id:id.toLowerCase()+'@chafa.local';
  await auth.signInWithEmailAndPassword(mail,pw);
}
async function addFriend(name){
  var low=name.trim().toLowerCase();if(!low)throw{m:'Escribe el usuario de tu amigo.'};
  var u=await db.collection('usernames').doc(low).get();
  if(!u.exists)throw{m:'No existe ningún usuario con ese nombre.'};
  var other=u.data().uid,me=user.uid;
  if(other===me)throw{m:'Ese eres tú 😅'};
  var ex=S.fr[other];
  if(ex){
    if(ex.status==='accepted')throw{m:'Ya son amigos.'};
    if(ex.requester!==me){await accept(other);return 'Ya te había enviado solicitud: ¡ahora son amigos!'}
    throw{m:'Ya enviaste una solicitud, espera a que la acepte.'};
  }
  var m=[me,other].sort();
  await db.collection('friendships').doc(m.join('_')).set({members:m,requester:me,status:'pending',t:Date.now()});
  return 'Solicitud enviada a '+name.trim()+'.';
}
function accept(o){return db.collection('friendships').doc(S.fr[o].pair).update({status:'accepted'})}
function removeFriend(o){return db.collection('friendships').doc(S.fr[o].pair).delete()}
async function setChar(i){await db.collection('users').doc(user.uid).update({ch:i})}
async function deleteAccount(pw){
  var cred=firebase.auth.EmailAuthProvider.credential(user.email,pw);
  await user.reauthenticateWithCredential(cred);
  var uid=user.uid,fs=await db.collection('friendships').where('members','array-contains',uid).get();
  var b=db.batch();fs.forEach(function(d){b.delete(d.ref)});
  b.delete(db.collection('users').doc(uid));if(S.me&&S.me.low)b.delete(db.collection('usernames').doc(S.me.low));
  await b.commit();await user.delete();
}

/* ---------- chat ---------- */
function openChat(o){
  S.view='chat';S.chat=o;S.msgs=[];
  if(!S.open){setOpen(true);return}
  startChatListener();render();
}
function startChatListener(){
  var o=S.chat,f=S.fr[o];if(!f)return;
  if(S.chatUnsub)S.chatUnsub();
  S.chatUnsub=db.collection('chats').doc(f.pair).collection('messages').orderBy('t').limitToLast(60).onSnapshot(function(snap){
    S.msgs=[];snap.forEach(function(d){S.msgs.push(d.data())});
    try{localStorage.setItem('jc-read-'+f.pair,String(Date.now()))}catch(e){}
    if(S.view==='chat')renderChatMsgs();updateBadge();
  },function(e){console.warn(e)});
}
function leaveChat(){if(S.chatUnsub){S.chatUnsub();S.chatUnsub=null}S.chat=null}
async function sendMsg(text){
  var o=S.chat,f=S.fr[o];text=text.trim().slice(0,200);if(!f||!text)return;
  var t=Date.now();
  await db.collection('chats').doc(f.pair).collection('messages').add({from:user.uid,text:text,t:t});
  await db.collection('friendships').doc(f.pair).update({last:{from:user.uid,text:text.slice(0,60),t:t}});
}
function renderChatMsgs(){
  var box=panel&&panel.querySelector('.jc-msgs');if(!box)return;box.innerHTML='';
  S.msgs.forEach(function(m){box.appendChild(el('div','jc-msg'+(m.from===user.uid?' me':''),m.text))});
  box.scrollTop=1e9;
}

/* ---------- avisos ---------- */
function toast(text,actions,ms){
  if(!toasts)return;
  var t=el('div','jc-t'),close=function(){t.remove()};t.appendChild(el('span','',text));
  (actions||[]).forEach(function(a){t.appendChild(btn(a.t,function(){close();a.fn()},a.alt?'alt':''))});
  toasts.appendChild(t);setTimeout(close,ms||7000);
}

/* ---------- interfaz ---------- */
function softRender(){
  if(user&&S.me&&(S.view==='chat'||S.view==='add')&&panel&&panel.querySelector('input'))return;
  render();
}
function render(){
  if(!panel)return;
  panel.innerHTML='';
  var hd=el('div','jc-hd');
  if(user&&S.view==='chat'&&S.chat){hd.appendChild(btn('←',function(){leaveChat();S.view='friends';render()}));hd.appendChild(el('span','',nameOf(S.chat)))}
  else hd.appendChild(el('span','','👥 Amigos'));
  hd.appendChild(btn('✕',function(){setOpen(false)}));panel.appendChild(hd);
  if(!user){panel.appendChild(loginView());return}
  if(!S.me){var b0=el('div','jc-body');b0.appendChild(el('p','','Cargando tu perfil…'));panel.appendChild(b0);return}
  if(S.view==='chat'&&S.chat){panel.appendChild(chatView());return}
  var tabs=el('div','jc-tabs'),nin=pendingIn().length;
  [['friends','Amigos'],['requests','Solicitudes'],['add','Agregar'],['profile','Perfil']].forEach(function(t){
    var b=btn(t[1],function(){S.view=t[0];S.addMsg=null;render()},S.view===t[0]?'on':'');
    if(t[0]==='requests'&&nin)b.appendChild(el('i','',String(nin)));
    tabs.appendChild(b);
  });
  panel.appendChild(tabs);
  panel.appendChild(S.view==='requests'?requestsView():S.view==='add'?addView():S.view==='profile'?profileView():friendsView());
}
function friendRow(o,extra){
  var f=S.fr[o],u=S.users[o]||{},r=el('div','jc-row'+(f.status==='accepted'?' tap':''));
  r.appendChild(faceCanvas(u.ch||0,76));
  var nm=el('div','nm',u.name||'…'),st=el('div','st',f.status==='accepted'?(isOnline(o)?'🟢 En línea':'⚪ Desconectado'):'Pendiente');
  var w=el('div','nm');w.appendChild(nm);w.appendChild(st);r.appendChild(w);nm.style.flex='none';
  if(extra)extra.forEach(function(x){r.appendChild(x)});
  return r;
}
function friendsView(){
  var b=el('div','jc-body'),list=Object.keys(S.fr).filter(function(o){return S.fr[o].status==='accepted'});
  if(!list.length){b.appendChild(el('p','','Todavía no tienes amigos. Ve a "Agregar" y escribe el usuario de un amigo.'))}
  list.sort(function(a,c){return (isOnline(c)-isOnline(a))||nameOf(a).localeCompare(nameOf(c))});
  list.forEach(function(o){
    var ex=[];if(unread(o))ex.push(el('span','jc-dot'));
    ex.push(btn('✕',function(e){e.stopPropagation();if(confirm('¿Eliminar a '+nameOf(o)+' de tus amigos?'))removeFriend(o).catch(function(x){alert(errText(x))})},'jc-b alt sm'));
    var r=friendRow(o,ex);r.onclick=function(){openChat(o)};b.appendChild(r);
  });
  return b;
}
function requestsView(){
  var b=el('div','jc-body'),inc=pendingIn(),out=Object.keys(S.fr).filter(function(o){return S.fr[o].status==='pending'&&S.fr[o].requester===user.uid});
  b.appendChild(el('h4','','Te enviaron'));if(!inc.length)b.appendChild(el('p','','Sin solicitudes nuevas.'));
  inc.forEach(function(o){b.appendChild(friendRow(o,[btn('Aceptar',function(){accept(o).catch(function(x){alert(errText(x))})},'jc-b sm'),btn('✕',function(){removeFriend(o)},'jc-b alt sm')]))});
  b.appendChild(el('h4','','Enviadas'));if(!out.length)b.appendChild(el('p','','No tienes solicitudes pendientes.'));
  out.forEach(function(o){b.appendChild(friendRow(o,[btn('Cancelar',function(){removeFriend(o)},'jc-b alt sm')]))});
  return b;
}
function addView(){
  var b=el('div','jc-body');b.appendChild(el('p','','Escribe el nombre de usuario exacto de tu amigo para enviarle una solicitud.'));
  var inp=document.createElement('input');inp.placeholder='usuario';inp.maxLength=14;inp.autocomplete='off';b.appendChild(inp);
  var msg=el('div',S.addMsg&&S.addMsg.ok?'jc-ok':'jc-err',S.addMsg?S.addMsg.t:'');
  var go=btn('Enviar solicitud',function(){
    msg.className='jc-err';msg.textContent='';go.disabled=true;
    addFriend(inp.value).then(function(t){S.addMsg={ok:1,t:t};msg.className='jc-ok';msg.textContent=t;inp.value=''}).catch(function(e){S.addMsg={ok:0,t:errText(e)};msg.textContent=S.addMsg.t}).then(function(){go.disabled=false});
  },'jc-b full');
  inp.onkeydown=function(e){if(e.key==='Enter')go.click()};
  b.appendChild(go);b.appendChild(msg);
  b.appendChild(el('p','','Tu usuario es: '+(S.me.name)+'. Compártelo con tus amigos para que te agreguen.'));
  return b;
}
function profileView(){
  var b=el('div','jc-body'),me=S.me;
  var r=el('div','jc-row');r.appendChild(faceCanvas(me.ch||0,76));var w=el('div','nm',me.name);r.appendChild(w);b.appendChild(r);
  b.appendChild(el('h4','','Tu personaje favorito'));
  var pk=el('div','jc-pick');
  CH.forEach(function(_,i){var c=faceCanvas(i,96);if(i===(me.ch||0))c.className='sel';c.onclick=function(){setChar(i).catch(function(e){alert(errText(e))})};pk.appendChild(c)});
  b.appendChild(pk);
  b.appendChild(el('p','','Los juegos lo usarán automáticamente cuando entres con tu cuenta.'));
  b.appendChild(el('h4','','Cuidado'));
  b.appendChild(el('p','','No compartas tu contraseña ni datos personales (nombre real, escuela, teléfono). Solo puedes chatear con tus amigos aceptados.'));
  b.appendChild(btn('Cerrar sesión',function(){setOpen(false);auth.signOut()},'jc-b alt full'));
  b.appendChild(el('h4','','Eliminar mi cuenta'));
  b.appendChild(el('p','','Borra tu perfil y tus amistades de forma permanente.'));
  b.appendChild(btn('Eliminar mi cuenta',function(){
    var pw=prompt('Para eliminar tu cuenta escribe tu contraseña:');if(!pw)return;
    deleteAccount(pw).then(function(){setOpen(false)}).catch(function(e){alert(errText(e))});
  },'jc-b alt full'));
  return b;
}
function chatView(){
  var wrap=el('div','jc-body'),c=el('div','jc-chat');
  var box=el('div','jc-msgs');c.appendChild(box);
  var f=el('form','jc-form'),inp=document.createElement('input');inp.maxLength=200;inp.placeholder='Escribe un mensaje…';inp.autocomplete='off';
  f.appendChild(inp);var s=btn('➤',function(){},'jc-b');s.type='submit';f.appendChild(s);
  f.onsubmit=function(e){e.preventDefault();var t=inp.value;inp.value='';sendMsg(t).catch(function(x){alert(errText(x))})};
  c.appendChild(f);
  c.appendChild(btn('🚩 Reportar a este usuario',function(){
    var why=prompt('¿Qué pasó? (un adulto de confianza o el administrador lo revisará)');if(!why)return;
    db.collection('reports').add({from:user.uid,about:S.chat,text:why.slice(0,300),t:Date.now()}).then(function(){alert('Reporte enviado. Gracias.')}).catch(function(x){alert(errText(x))});
  },'jc-b alt sm'));
  wrap.appendChild(c);wrap.style.display='flex';c.style.flex='1';
  setTimeout(function(){if(!S.chatUnsub)startChatListener();renderChatMsgs();inp.focus()},0);
  return wrap;
}
function loginView(){
  var b=el('div','jc-body'),mode='login';
  var title=el('h4','','Entra a tu cuenta');b.appendChild(title);
  var mail=document.createElement('input');mail.type='email';mail.placeholder='Correo electrónico';mail.autocomplete='email';
  var id=document.createElement('input');id.placeholder=MODO==='correo'?'Usuario (así te verán tus amigos)':'Usuario';id.maxLength=MODO==='correo'?14:30;id.autocomplete='username';id.autocapitalize='off';
  var idl=document.createElement('input');idl.placeholder=MODO==='correo'?'Correo o usuario':'Usuario';idl.autocomplete='username';idl.autocapitalize='off';
  var pw=document.createElement('input');pw.type='password';pw.placeholder='Contraseña';pw.autocomplete='current-password';
  var err=el('div','jc-err'),note=el('p','','');
  var go=btn('Entrar',function(){
    err.textContent='';go.disabled=true;
    var p=mode==='login'?login(idl.value.trim(),pw.value):signup(id.value.trim(),pw.value,mail.value.trim());
    p.catch(function(e){err.textContent=errText(e)}).then(function(){go.disabled=false});
  },'jc-b full');
  var sw=btn('',function(){mode=mode==='login'?'signup':'login';draw()},'jc-b alt full');sw.style.marginTop='8px';
  function draw(){
    var l=mode==='login';title.textContent=l?'Entra a tu cuenta':'Crea tu cuenta';go.textContent=l?'Entrar':'Crear cuenta';
    sw.textContent=l?'No tengo cuenta: crear una':'Ya tengo cuenta: entrar';
    [mail,id,idl,pw,err,go,sw,note].forEach(function(x){if(x.parentNode)x.parentNode.removeChild(x)});
    if(l)b.appendChild(idl);else{if(MODO==='correo')b.appendChild(mail);b.appendChild(id)}
    pw.autocomplete=l?'current-password':'new-password';
    b.appendChild(pw);b.appendChild(err);b.appendChild(go);b.appendChild(sw);
    note.textContent=l?'':(MODO==='correo'?'Usarás tu correo para entrar. ':'No pedimos tu correo: entras con tu usuario y contraseña. ')+'Elige un usuario que NO sea tu nombre real y una contraseña que no uses en otros sitios. Guárdala bien: si la olvidas no se puede recuperar.';
    b.appendChild(note);
  }
  draw();pw.onkeydown=function(e){if(e.key==='Enter')go.click()};
  return b;
}

/* ---------- invitar amigos a una sala ---------- */
function invite(game,code){
  if(!user){setOpen(true);return}
  var g=GAMES[game];if(!g||!code)return;
  var m=el('div','jc-m'),card=el('div');m.appendChild(card);
  card.appendChild(el('h3','','Invitar amigos a '+g[1]));card.appendChild(el('p','','Código de la sala: '+code));
  var friends=Object.keys(S.fr).filter(function(o){return S.fr[o].status==='accepted'});
  if(!friends.length)card.appendChild(el('p','','Aún no tienes amigos agregados.'));
  friends.sort(function(a,c){return isOnline(c)-isOnline(a)});
  friends.forEach(function(o){
    var b=btn('Invitar',function(){
      b.disabled=true;
      db.collection('invites').add({to:o,from:user.uid,fromName:S.me.name,game:game,code:code,pair:S.fr[o].pair,t:Date.now()})
        .then(function(){b.textContent='Enviada ✓'}).catch(function(e){b.disabled=false;alert(errText(e))});
    },'jc-b sm');
    card.appendChild(friendRow(o,[b]));
  });
  var c=btn('Cerrar',function(){m.remove()},'jc-b alt full');c.style.marginTop='8px';card.appendChild(c);
  document.body.appendChild(m);refreshUsers();setTimeout(function(){},0);
}

window.Cuenta={enabled:true,profile:null,invite:invite,open:function(){setOpen(true)},ready:function(fn){if(window.Cuenta.profile)fn(window.Cuenta.profile);window.addEventListener('cuenta-perfil',function(e){fn(e.detail)})}};
})();
