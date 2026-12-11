/* DarkWall · Wallpaper animado (MP4 / WebM / GIF) + música de ambiente
   Módulo aditivo, carregado DEPOIS de dw-loop.js:  <script src="dw-midia.js"></script>
   - Cada wallpaper continua tendo a imagem parada (capa/miniatura). A animação e a música são CAMPOS EXTRAS:
       w.anim      URL pública da animação (item grátis)        w.animPriv  caminho no espaço PRIVADO (item pago)
       w.animType  mp4 | webm | gif                              w.audio     URL pública da música (só toca no site)
   - Admin: ao editar um item aparece o bloco "🎞️ Mídia" para enviar/remover animação e música.
   - Site: a animação toca ao abrir o wallpaper; música começa DESLIGADA, com botão 🔊/🔇 que lembra a escolha.
   - Download: baixa a animação original, sem áudio. A música nunca vai no download.
   - Item pago: a animação fica no espaço privado e só sai para quem comprou (função order-access, which:'anim'). */
(function(){
var root=window;
var REQ=[typeof $,typeof all,typeof card,typeof open,typeof download,typeof renderMain,typeof mgRefresh,typeof commit,typeof run,typeof sb,typeof unl,typeof fn,typeof BUCKET,typeof PRIV,typeof items,typeof bump];
if(REQ.indexOf('undefined')>-1){console.warn('[DarkWall] mídia: módulos base não encontrados');return}

var MAX_ANIM=40*1024*1024,MAX_AUD=10*1024*1024;
var MIME={mp4:'video/mp4',webm:'video/webm',gif:'image/gif',mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',ogg:'audio/ogg'};
var ANIM_EXT=['mp4','webm','gif'],AUD_EXT=['mp3','m4a','aac','ogg'];
function ext(f){var m=/\.([a-z0-9]+)$/i.exec(f&&f.name||'');return m?m[1].toLowerCase():''}
function isAnim(w){return !!(w&&(w.anim||w.animPriv))}
function mb(n){return(n/1048576).toFixed(1).replace('.',',')+' MB'}

var st=document.createElement('style');st.id='dwmd-css';
st.textContent='.w .dwpl{position:absolute;right:8px;bottom:46px;z-index:3;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(8,9,13,.62);color:#fff;font-size:15px;line-height:1;padding:0;cursor:pointer;backdrop-filter:blur(6px)}.w .dwpl[hidden]{display:none}#big .dwpv{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;width:68px;height:68px;border-radius:50%;border:2px solid rgba(255,255,255,.55);background:rgba(8,9,13,.55);color:#fff;font-size:28px;line-height:1;padding:0;cursor:pointer}.dwbd{position:absolute;left:8px;top:44px;z-index:2;font-size:12px;line-height:1;background:rgba(8,9,13,.62);color:#fff;border-radius:99px;padding:4px 7px;backdrop-filter:blur(6px);pointer-events:none}'
+'#big.dwhas{overflow:hidden}#big .dwav{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit;pointer-events:none;background:transparent}'
+'#big .dwlab{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:3;font-size:12px;font-weight:700;background:rgba(8,9,13,.68);color:#fff;border-radius:99px;padding:5px 11px;white-space:nowrap;pointer-events:none}'
+'#big #dwsnd{position:absolute;top:10px;right:10px;z-index:4;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(8,9,13,.62);color:#fff;font-size:18px;cursor:pointer;padding:0;backdrop-filter:blur(6px)}'
+'.dwmedia{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:1px dashed var(--line);padding-top:8px;margin-top:4px;font-size:13px}.dwmedia label{display:flex;flex-direction:column;gap:2px}.dwmedia .ok{color:var(--dw-ok,#38c98a)}';
document.head.appendChild(st);

/* ───────── cartões do feed: selo + animação tocando ───────── */
var MAXV=6;
function cardAnimSrc(w){if(!w)return null;if(w.anim&&(!w.premium||unl(w)))return w.anim;return w.animPrev||null}
var _card=card;
card=function(w){var h=_card(w);if(!w||!(isAnim(w)||w.audio))return h;
 var ins='',src=cardAnimSrc(w);
 if(src){var ps=esc(safeUrl(w.thumb||w.url||'')),ss=esc(safeUrl(src));
  ins=w.animType==='gif'&&src!==w.animPrev?'<img class="dwcv" alt="" draggable="false" decoding="async" data-src="'+ss+'">'
   :'<video class="dwcv" muted loop playsinline preload="none" disablepictureinpicture'+(ps?' poster="'+ps+'"':'')+' data-src="'+ss+'"></video>';
  ins+='<button class="dwpl" type="button" hidden aria-label="Reproduzir animação">▶</button>'}
 var b='<div class="dwbd" title="'+(isAnim(w)?'Animado':'')+(isAnim(w)&&w.audio?' · ':'')+(w.audio?'Com música':'')+'">'+(isAnim(w)?'🎞️':'')+(w.audio?'🎵':'')+'</div>';
 var k=h.indexOf('<button class="hf');if(k<0){k=h.lastIndexOf('</div>')}
 return k>-1?h.slice(0,k)+ins+h.slice(k,h.lastIndexOf('</div>'))+b+h.slice(h.lastIndexOf('</div>')):h+ins+b};
/* só toca o que está na tela, no máximo MAXV ao mesmo tempo; o resto volta para a imagem parada.
   Se o aparelho barrar o autoplay (economia de bateria/dados, "reduzir movimento"), aparece o botão ▶ no card. */
var VOBS=null,PLAY=[];
function btnOf(n){return n.parentNode&&n.parentNode.querySelector('.dwpl')}
function showBtn(n,on,playing){var b=btnOf(n);if(!b)return;b.hidden=!on;b.textContent=playing?'⏸':'▶';b.setAttribute('aria-label',playing?'Pausar animação':'Reproduzir animação')}
function vStop(n){var i=PLAY.indexOf(n);if(i>-1)PLAY.splice(i,1);try{if(n.pause)n.pause()}catch(e){}
 if(n.getAttribute('src')){n.removeAttribute('src');if(n.load)try{n.load()}catch(e){}}
 n.removeAttribute('data-man');if(n.dataset.bad!=='1')showBtn(n,calm()||!!n.dataset.blk,false)}
function vStart(n,manual){if(!n.dataset.src||n.dataset.bad==='1')return;
 if(calm()&&!manual){showBtn(n,true,false);return}
 if(n.getAttribute('src')!==n.dataset.src)n.src=n.dataset.src;
 if(PLAY.indexOf(n)<0)PLAY.push(n);
 if(n.play){var p=n.play();if(p&&p.then)p.then(function(){n.removeAttribute('data-blk');showBtn(n,!!manual,true)}).catch(function(){n.dataset.blk='1';showBtn(n,true,false)});else showBtn(n,!!manual,true)}
 else showBtn(n,!!manual,true);   /* GIF: o próprio <img> anima */
 while(PLAY.length>MAXV)vStop(PLAY[0])}
function onVis(es){es.forEach(function(e){if(e.isIntersecting)vStart(e.target);else vStop(e.target)})}
function scanFeed(){if(!VOBS)return;[].forEach.call(document.querySelectorAll('.w .dwcv:not([data-o])'),function(n){n.setAttribute('data-o','1');VOBS.observe(n)})}
document.addEventListener('click',function(e){var b=e.target&&e.target.closest?e.target.closest('.w .dwpl'):null;if(!b)return;
 e.stopPropagation();e.preventDefault();var n=b.parentNode.querySelector('.dwcv');if(!n)return;
 if(n.getAttribute('src')&&(n.dataset.man==='1')){vStop(n);showBtn(n,true,false)}
 else{n.dataset.man='1';n.removeAttribute('data-blk');vStart(n,true)}},true);
document.addEventListener('error',function(e){var n=e.target;if(n&&n.classList&&n.classList.contains('dwcv')&&n.getAttribute('src')){n.dataset.bad='1';showBtn(n,false,false);console.warn('[DarkWall] animação não pôde ser reproduzida neste aparelho (formato?):',n.dataset.src)}},true);
(function(){if(typeof IntersectionObserver==='undefined')return;
 VOBS=new IntersectionObserver(onVis,{rootMargin:'120px 0px',threshold:.2});
 var t=null;if(window.MutationObserver)new MutationObserver(function(){clearTimeout(t);t=setTimeout(scanFeed,60)}).observe(document.body,{childList:true,subtree:true});
 scanFeed()})();

/* ───────── viewer: animação + música ───────── */
var AU=new Audio();AU.loop=true;AU.preload='auto';AU.volume=.7;
var urlCache={},resume={a:false,v:false};
function pref(v){try{if(v===undefined)return localStorage.getItem('dw_snd')==='1';localStorage.setItem('dw_snd',v?'1':'0')}catch(e){return false}}
function calm(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches||!!(navigator.connection&&navigator.connection.saveData)}catch(e){return false}}
function base(w){return(w.title||'wallpaper').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w-]+/g,'_').replace(/^_+|_+$/g,'')||'wallpaper'}
async function animUrl(w){
 if(w.anim&&(!w.premium||unl(w)))return w.anim;
 if(!w.animPriv||!unl(w))return null;
 var c=urlCache[w.id];if(c&&Date.now()-c.t<240000)return c.u;
 var r=await fn('order-access',{action:'download',wid:w.id,which:'anim'});
 if(!r||!r.url)throw {message:'Link da animação indisponível.'};
 urlCache[w.id]={u:r.url,t:Date.now()};return r.url}
function clearMedia(){var b=$('big');if(b){[].forEach.call(b.querySelectorAll('.dwav,.dwlab,#dwsnd,#dwplv'),function(n){if(n.pause)try{n.pause()}catch(e){}n.remove()});b.classList.remove('dwhas')}}
function stopAll(){clearMedia();try{AU.pause()}catch(e){}}
function paintSnd(){var b=$('dwsnd');if(!b)return;var on=!AU.paused;b.textContent=on?'🔊':'🔇';b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Desligar a música':'Ligar a música');b.title=on?'Desligar a música':'Ligar a música'}
function media(w){
 clearMedia();var big=$('big');
 if(!w||!big){stopAll();return}
 var anim=isAnim(w),aud=!!w.audio;
 /* música */
 if(aud){
  if(AU.getAttribute('data-src')!==w.audio){AU.src=w.audio;AU.setAttribute('data-src',w.audio)}
  var sb2=document.createElement('button');sb2.type='button';sb2.id='dwsnd';
  sb2.onclick=function(ev){ev.stopPropagation();if(AU.paused){AU.play().then(function(){pref(true);paintSnd()}).catch(function(){paintSnd()})}else{AU.pause();pref(false);paintSnd()}};
  big.appendChild(sb2);paintSnd();
  if(pref()){AU.play().then(paintSnd).catch(paintSnd)}else{try{AU.pause()}catch(e){}paintSnd()}
 }else{try{AU.pause()}catch(e){}}
 /* selo informativo */
 if(anim||aud){var lb=document.createElement('div');lb.className='dwlab';lb.textContent=(anim?'🎞️ Animado':'')+(anim&&aud?' · ':'')+(aud?'🎵 Com música':'');big.appendChild(lb)}
 /* animação */
 if(!anim)return;
 var me=w;animUrl(w).then(function(u){
  u=u||me.animPrev;
  if(!u||cur!==me||!$('big'))return;
  var poster=me.url||me.thumb||'',el,btn=null,gif=me.animType==='gif';
  if(gif){el=document.createElement('img');el.alt='';el.decoding='async'}
  else{el=document.createElement('video');el.muted=true;el.defaultMuted=true;el.loop=true;el.playsInline=true;el.setAttribute('playsinline','');el.setAttribute('muted','');el.preload='auto';el.disablePictureInPicture=true;el.setAttribute('controlslist','nodownload noremoteplayback');if(poster)el.poster=poster;
   el.addEventListener('contextmenu',function(e){e.preventDefault()});el.src=u}
  el.className='dwav';big.classList.add('dwhas');big.insertBefore(el,big.firstChild);
  function mkBtn(){if(btn||!$('big'))return;btn=document.createElement('button');btn.type='button';btn.id='dwplv';btn.className='dwpv';btn.textContent='▶';btn.setAttribute('aria-label','Reproduzir animação');
   btn.onclick=function(ev){ev.stopPropagation();btn.remove();btn=null;go()};big.appendChild(btn)}
  function go(){if(gif){el.src=u;return}var p=el.play();if(p&&p.catch)p.catch(mkBtn)}
  if(calm())mkBtn();else go();
 }).catch(function(e){console.warn('[DarkWall] animação',e&&e.message||e)})}
var _open=open;
open=function(id){_open(id);try{media(cur)}catch(e){console.warn('[DarkWall] mídia',e)}};
(function(){var m=$('modal');if(!m||!window.MutationObserver)return;new MutationObserver(function(){if(!m.classList.contains('on'))stopAll()}).observe(m,{attributes:true,attributeFilter:['class']})})();
document.addEventListener('visibilitychange',function(){
 if(document.hidden){resume.a=!AU.paused;var v=document.querySelector('#big video.dwav');resume.v=!!(v&&!v.paused);try{AU.pause()}catch(e){}if(v)v.pause()}
 else{var v2=document.querySelector('#big video.dwav');if(resume.a&&$('dwsnd'))AU.play().then(paintSnd).catch(paintSnd);if(resume.v&&v2)v2.play().catch(function(){})}});

/* ───────── download: baixa a animação original (sem áudio) ───────── */
var _dl=download;
download=async function(w){
 if(!isAnim(w))return _dl(w);
 var btn=$('md'),old=btn&&btn.textContent;if(btn){btn.disabled=true;btn.textContent='Baixando…'}
 try{
  var src=await animUrl(w);if(!src)throw {message:'Compre este wallpaper para baixar a animação.'};
  var e=w.animType||'mp4',name=base(w)+'.'+e;
  if(typeof IN_APP!=='undefined'&&IN_APP){window.open(typeof forceDl==='function'?forceDl(src,base(w)):src,'_blank');bump(w,'downloads');return}
  var blob;
  try{var r=await fetch(src);if(!r.ok)throw new Error('HTTP '+r.status);blob=await r.blob()}
  catch(x){console.warn('fetch falhou, usando download direto',x);var a=document.createElement('a');a.href=typeof forceDl==='function'?forceDl(src,base(w)):src;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();bump(w,'downloads');return}
  if(!blob||!blob.size)throw {message:'Arquivo vazio.'};
  if(typeof dl!=='undefined'&&dl)await dl.save({filename:name,data:blob});else saveBlob(blob,name);
  bump(w,'downloads')
 }catch(x){console.error('download anim',x);if(!(x&&x.code==='declined'))alert('Não foi possível baixar.'+(x&&x.message?'\n'+x.message:''))}
 finally{if(btn){btn.disabled=false;btn.textContent=old}}};


/* Abrir mídia liberada/comprada no estúdio de vídeo. O acesso privado continua passando por order-access. */
window.addEventListener('darkwall:open-media-studio',async function(e){
 var id=e.detail&&e.detail.id,w=all().find(function(x){return x.id===id});
 if(!w||!unl(w)||!isAnim(w)){alert('Este vídeo ainda não está liberado para edição.');return}
 try{
  var src=await animUrl(w);if(!src)throw new Error('Vídeo original indisponível.');
  var r=await fetch(src,{mode:'cors',cache:'no-store'});if(!r.ok)throw new Error('Não foi possível carregar o vídeo ('+r.status+').');
  var blob=await r.blob();if(!blob.size)throw new Error('O arquivo recebido está vazio.');
  if((w.animType||'').toLowerCase()==='gif'){
   if(!root.DWS)throw new Error('Estúdio de imagem indisponível nesta versão.');
   var gf=new File([blob],(w.title||'darkwall')+'.gif',{type:'image/gif'});root.DWS.novo();var gl=await root.DWS.addImage(gf);root.dispatchEvent(new CustomEvent('darkwall:studio-open'));root.dispatchEvent(new CustomEvent('dwstudio:select',{detail:{id:gl.id}}));return;
  }
  if(!root.DWVideoEditor||!root.DWVideoEditor.openFromBlob)throw new Error('Estúdio de vídeo indisponível nesta versão.');
  root.DWVideoEditor.openFromBlob(blob,(w.title||'darkwall-video')+'.'+((w.animType||'mp4').toLowerCase()==='webm'?'webm':'mp4'));
 }catch(x){alert('Não foi possível abrir o vídeo no estúdio: '+(x.message||'erro de acesso'))}
});
/* capa automática: primeiro quadro do vídeo vira a imagem parada (miniatura, prévia e original) */
var FR=new WeakMap();
function isVid(f){return !!f&&(/^video\//.test(f.type||'')||/\.(mp4|webm)$/i.test(f.name||''))}
function isAnimFile(f){return isVid(f)||(!!f&&(/^image\/gif$/.test(f.type||'')||/\.gif$/i.test(f.name||'')))}
function frameOf(file){if(FR.has(file))return FR.get(file);
 var p=new Promise(function(res,rej){var u=URL.createObjectURL(file),v=document.createElement('video'),done=false;
  function fin(err,b){if(done)return;done=true;try{URL.revokeObjectURL(u)}catch(e){}err?rej(err):res(b)}
  v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';
  v.onerror=function(){fin({message:'Não foi possível ler o vídeo. Use MP4 (H.264) ou WebM.'})};
  v.onloadeddata=function(){try{v.currentTime=Math.min(.3,(v.duration||1)/2)}catch(e){fin(e)}};
  v.onseeked=function(){var c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;if(!c.width){fin({message:'Vídeo sem imagem.'});return}
   try{c.getContext('2d').drawImage(v,0,0)}catch(e){fin(e);return}c.toBlob(function(b){b?fin(null,b):fin({message:'Falha ao gerar a capa do vídeo.'})},'image/jpeg',.92)};
  v.src=u;setTimeout(function(){fin({message:'Tempo esgotado ao ler o vídeo.'})},20000)});
 FR.set(file,p);return p}
var _shrink=shrink;
shrink=async function(file,max,q,wm,lg){if(isVid(file))file=await frameOf(file);return _shrink(file,max,q,wm,lg)};

/* prévia pública do item pago: 360 px, até 6 s, com marca-d'água. O original continua privado. */
function makePreview(file){return new Promise(function(res,rej){
 var M=window.MediaRecorder,type=M&&['video/mp4','video/webm;codecs=vp8','video/webm'].filter(function(t){return M.isTypeSupported(t)})[0];
 if(!type)return rej({message:'Este navegador não grava vídeo.'});
 var u=URL.createObjectURL(file),v=document.createElement('video'),c=document.createElement('canvas'),rec,raf,tm,parts=[];
 function end(err,b){clearTimeout(tm);cancelAnimationFrame(raf);v.pause();URL.revokeObjectURL(u);err?rej(err):res(b)}
 v.muted=true;v.playsInline=true;v.loop=true;v.onerror=function(){end({message:'Vídeo ilegível.'})};
 v.onloadeddata=function(){
  c.width=360;c.height=2*Math.round(180*v.videoHeight/v.videoWidth);var x=c.getContext('2d');
  function draw(){x.drawImage(v,0,0,c.width,c.height);x.save();x.translate(c.width/2,c.height/2);x.rotate(-.6);x.font='800 48px system-ui';x.textAlign='center';x.fillStyle='rgba(255,255,255,.4)';x.fillText('DARKWALL',0,0);x.restore();raf=requestAnimationFrame(draw)}
  v.play().then(function(){draw();rec=new M(c.captureStream(24),{mimeType:type,videoBitsPerSecond:600000});
   rec.ondataavailable=function(e){if(e.data.size)parts.push(e.data)};
   rec.onstop=function(){var t=type.split(';')[0],b=new Blob(parts,{type:t});b.size?end(null,b):end({message:'Prévia vazia.'})};
   rec.start();clearTimeout(tm);tm=setTimeout(function(){rec.stop()},Math.min(6,v.duration||6)*1000)}).catch(end)};
 tm=setTimeout(function(){end({message:'Tempo esgotado.'})},20000);v.src=u})}

/* ───────── admin: bloco "Mídia" na edição do item ───────── */
var _mg=mgRefresh;
mgRefresh=function(){_mg();try{adminBlock()}catch(e){console.warn('[DarkWall] mídia admin',e)}};
function adminBlock(){
 addForm();
 if(typeof editId==='undefined'||!editId)return;var w=items.find(function(x){return x.id===editId});if(!w)return;
 var sv=document.querySelector('button[data-a="save"][data-id="'+editId+'"]'),row=sv&&sv.closest('.row');if(!row||row.querySelector('.dwmedia'))return;
 var has=isAnim(w),h='<div class="dwmedia" data-id="'+esc(w.id)+'"><b>🎞️ Mídia</b>'
 +'<label>Animação (MP4, WebM ou GIF · até '+mb(MAX_ANIM)+')<input type="file" class="dwa" accept="video/mp4,video/webm,image/gif,.mp4,.webm,.gif"></label>'
 +'<label>🎵 Música (MP3 ou M4A · até '+mb(MAX_AUD)+')<input type="file" class="dwu" accept="audio/mpeg,audio/mp4,audio/aac,audio/ogg,.mp3,.m4a,.aac,.ogg"></label>'
 +'<button class="chip" type="button" data-dwm="up">⬆ Enviar mídia</button>'
 +(has?'<span class="ok">✓ animação ('+esc(w.animType||'mp4')+(w.animPriv?', protegida':'')+')</span><button class="chip" type="button" data-dwm="rma">Remover animação</button>':'')
 +(w.audio?'<span class="ok">✓ música</span><button class="chip" type="button" data-dwm="rmu">Remover música</button>':'')
 +'<small class="sub" style="flex:1 1 100%">A animação segue o estado salvo do item ('+(w.premium?'Pago: fica protegida e só sai para quem comprou':'Grátis: pública')+'). Se mudar Pago/Grátis depois, envie a animação de novo. A capa continua sendo a imagem parada. Use música própria ou com licença comercial.</small></div>';
 row.insertAdjacentHTML('beforeend',h)}
async function putMedia(w,fa,fu){
 var ts=Date.now().toString(36);
 if(fa){var ea=ext(fa);if(ANIM_EXT.indexOf(ea)<0)throw {message:'Animação: use MP4, WebM ou GIF.'};
  if(fa.size>MAX_ANIM)throw {message:'Animação com '+mb(fa.size)+'. O limite é '+mb(MAX_ANIM)+'. Reduza a duração ou a resolução (1080×1920, até 15 s).'};
  if(ea==='gif'&&fa.size>15*1048576)say('GIF pesado ('+mb(fa.size)+'): em MP4 o mesmo clipe fica bem menor.');
  var pa='anim/'+w.id+'_'+ts+'.'+ea,bk=w.premium?PRIV:BUCKET;
  say('Enviando animação…');fail(await sb.storage.from(bk).upload(pa,fa,{upsert:true,contentType:MIME[ea],cacheControl:'31536000'}));
  if(w.premium){w.animPriv=pa;delete w.anim}else{w.anim=sb.storage.from(BUCKET).getPublicUrl(pa).data.publicUrl;delete w.animPriv}
  w.animType=ea;delete w.animPrev;
  if(w.premium&&ea!=='gif'){try{say('Gerando prévia para o feed… deixe esta tela aberta.');
    var pv=await makePreview(fa),pp='prev/'+w.id+'_'+ts+(pv.type==='video/mp4'?'.mp4':'.webm');
    fail(await sb.storage.from(BUCKET).upload(pp,pv,{contentType:pv.type,cacheControl:'31536000'}));
    w.animPrev=sb.storage.from(BUCKET).getPublicUrl(pp).data.publicUrl}
   catch(x){alert('Animação salva, mas a prévia do feed falhou: '+(x&&x.message||x))}}}
 if(fu){var eu=ext(fu);if(AUD_EXT.indexOf(eu)<0)throw {message:'Música: use MP3, M4A, AAC ou OGG.'};
  if(fu.size>MAX_AUD)throw {message:'Música com '+mb(fu.size)+'. O limite é '+mb(MAX_AUD)+'. Use um trecho de 30 a 60 segundos em loop.'};
  var pu='audio/'+w.id+'_'+ts+'.'+eu;say('Enviando música…');
  fail(await sb.storage.from(BUCKET).upload(pu,fu,{upsert:true,contentType:MIME[eu],cacheControl:'31536000'}));
  w.audio=sb.storage.from(BUCKET).getPublicUrl(pu).data.publicUrl}}
document.addEventListener('click',function(e){
 var b=e.target&&e.target.closest?e.target.closest('[data-dwm]'):null;if(!b)return;
 var box=b.closest('.dwmedia'),w=box&&items.find(function(x){return x.id===box.dataset.id}),k=b.dataset.dwm;if(!w)return;
 if(k==='rma')return run(async function(){need();delete w.anim;delete w.animPriv;delete w.animType;delete w.animPrev;say('Salvando catálogo…');await commit()},'Animação removida ✓');
 if(k==='rmu')return run(async function(){need();delete w.audio;say('Salvando catálogo…');await commit()},'Música removida ✓');
 if(k!=='up')return;
 run(async function(){
  need();var fa=box.querySelector('.dwa').files[0],fu=box.querySelector('.dwu').files[0];
  if(!fa&&!fu)throw {message:'Escolha um arquivo de animação e/ou de música.'};
  await putMedia(w,fa,fu);
  say('Salvando catálogo…');await commit();
  try{logAct('wallpaper_media',w.title+(fa?' · animação':'')+(fu?' · música':''),w.id)}catch(x){}
 },'Mídia salva ✓ Já aparece no site.')});

/* ───────── admin: animação/música também no formulário "Adicionar wallpaper" ───────── */
function addForm(){
 var af=$('af');if(!af||document.getElementById('dwadd'))return;var pn=af.closest('.panel'),btn=$('ab');if(!pn||!btn)return;
 af.setAttribute('accept','image/*,video/mp4,video/webm,.mp4,.webm,.gif');
 btn.insertAdjacentHTML('beforebegin','<div id="dwadd" class="dwmedia" style="margin:8px 0"><b>🎞️ Animação e música (opcional)</b>'
  +'<label>Animação (MP4, WebM ou GIF · até '+mb(MAX_ANIM)+')<input type="file" id="dwaa" accept="video/mp4,video/webm,image/gif,.mp4,.webm,.gif"></label>'
  +'<label>🎵 Música (MP3 ou M4A · até '+mb(MAX_AUD)+')<input type="file" id="dwau" accept="audio/mpeg,audio/mp4,audio/aac,audio/ogg,.mp3,.m4a,.aac,.ogg"></label>'
  +'<small class="sub" style="flex:1 1 100%"><b>Pode enviar o MP4, WebM ou GIF direto no campo de arquivos acima</b>: a capa é gerada sozinha do primeiro quadro, e vale para vários arquivos de uma vez. Estes dois campos servem para juntar uma animação ou música a UMA imagem comum, ou colocar música no item. Para animar itens que já existem, use o botão editar do item. (módulo mídia v4)</small></div>')}
document.addEventListener('click',function(e){
 var t=e.target&&e.target.closest?e.target.closest('#ab'):null;if(!t)return;
 var a=$('dwaa'),u=$('dwau'),f=$('af');if(!a||!u||!f)return;
 var fs=[].slice.call(f.files),bad=null;
 if((a.files[0]||u.files[0])&&fs.length!==1)bad='Para juntar uma animação ou música separada, escolha UMA imagem por vez. (Arquivos MP4/GIF no campo principal podem ir vários de uma vez.)';
 else if(a.files[0]&&isAnimFile(fs[0]))bad='O arquivo principal já é uma animação. Deixe o campo "Animação" vazio.';
 else fs.forEach(function(x){if(isAnimFile(x)&&x.size>MAX_ANIM)bad='"'+x.name+'" tem '+mb(x.size)+'. O limite é '+mb(MAX_ANIM)+'. Reduza a duração ou a resolução (1080×1920, até 15 s).'});
 if(bad){e.stopPropagation();e.preventDefault();say(bad)}
},true);

/* ───────── limpeza: arquivos que deixaram de ser usados saem do armazenamento ───────── */
function refs(){var r=[];items.forEach(function(w){
 var a=w.anim&&String(w.anim).split('/'+BUCKET+'/')[1],u=w.audio&&String(w.audio).split('/'+BUCKET+'/')[1];
 var p=w.animPrev&&String(w.animPrev).split('/'+BUCKET+'/')[1];if(p)r.push(BUCKET+'|'+p);
 if(a)r.push(BUCKET+'|'+a.split('?')[0]);if(u)r.push(BUCKET+'|'+u.split('?')[0]);if(w.animPriv)r.push(PRIV+'|'+w.animPriv)});return r}
var SNAP=null,KNOWN=null;
var _rm=renderMain;
renderMain=function(){_rm();try{SNAP=refs();KNOWN={};items.forEach(function(x){KNOWN[x.id]=1})}catch(e){}};
var _commit=commit;
commit=async function(){
 try{var af=$('af'),fs=af?[].slice.call(af.files):[],fa1=$('dwaa')&&$('dwaa').files[0],fu1=$('dwau')&&$('dwau').files[0];
  if(KNOWN&&fs.length){var fresh=items.filter(function(x){return !KNOWN[x.id]});
   if(fresh.length&&fresh.length===fs.length){
    for(var i=0;i<fresh.length;i++){var f=fs[i],an=isAnimFile(f)?f:(fs.length===1?fa1:null),au=fs.length===1?fu1:null;
     if(an||au){say('Enviando mídia '+(i+1)+'/'+fresh.length+'…');await putMedia(fresh[i],an,au)}}}}}
 catch(e){throw e}
 await _commit();
 try{var now=refs();if(SNAP){var gone=SNAP.filter(function(x){return now.indexOf(x)<0}),g={};
  gone.forEach(function(x){var i=x.indexOf('|'),b=x.slice(0,i),p=x.slice(i+1);(g[b]=g[b]||[]).push(p)});
  for(var b in g){try{await sb.storage.from(b).remove(g[b])}catch(e){}}}
  SNAP=now}catch(e){console.warn('[DarkWall] limpeza de mídia',e)}};
try{if(all().length)render()}catch(e){}
})();
