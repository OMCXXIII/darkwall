/* DarkWall · app Android: "usar como fundo" para fotos e animações, com a mesma trava de compartilhamento do site */
(function(){
var C=window.Capacitor;
if(!C||!C.isNativePlatform||!C.isNativePlatform())return;
var P=C.Plugins.DwWallpaper||C.registerPlugin('DwWallpaper');
var m=document.getElementById('modal'),act=document.getElementById('mact'),md=document.getElementById('md');
if(!P||!m||!act||!md)return;

/* dentro do app o endereço é localhost: troca pelo endereço público ao compartilhar */
var SITE='https://omcxxiii.github.io/darkwall/',LOCAL=location.origin+location.pathname.replace(/[^/]*$/,'');
function pub(s){return String(s).split(encodeURIComponent(LOCAL)).join(encodeURIComponent(SITE)).split(LOCAL).join(SITE)}
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('#shp a');if(a)a.href=pub(a.href)},true);
try{var wt=navigator.clipboard.writeText.bind(navigator.clipboard);navigator.clipboard.writeText=function(t){return wt(pub(t))}}catch(e){}

var b=document.createElement('button');b.type='button';b.className='btn gold';
b.style.cssText='grid-column:1/-1;flex:1 1 100%';act.insertBefore(b,act.firstChild);
var busy=false,quer=null;

function aberto(){try{return m.classList.contains('on')&&cur&&!cur.demo&&(cur.url||cur.anim)?cur:null}catch(e){return null}}
function precisaCompartilhar(w){return !w.premium&&!isAdmin&&ls.get('dw_shared',[]).indexOf(w.id)<0}
function rotulo(w){
 if(!unl(w))return 'Compre para usar como fundo';
 return precisaCompartilhar(w)?'🔒 Compartilhe para usar como fundo':'📱 Usar como fundo'}
function paint(){
 var w=aberto(),d=w?'':'none';
 if(b.style.display!==d)b.style.display=d;
 if(w&&!busy){var t=rotulo(w);if(b.textContent!==t)b.textContent=t}}

async function fonte(w){
 if(w.anim||w.animPriv){
  var t=w.animType||'mp4';
  if(w.anim&&(!w.premium||unl(w)))return {url:w.anim,type:t};
  var r=await fn('order-access',{action:'download',wid:w.id,which:'anim'});
  return {url:r&&r.url,type:t}}
 return {url:new URL(await dlUrl(w),SITE).href,type:'image'}}
async function aplicar(w){
 if(busy)return;busy=true;b.disabled=true;b.textContent='Preparando…';
 try{await P.apply(await fonte(w))}
 catch(x){alert((x&&x.message)||'Falha ao aplicar.')}
 busy=false;b.disabled=false;paint()}

/* depois de compartilhar, o site chama download(); se o pedido veio deste botão, aplica como fundo */
var _dl=download;
download=function(w){
 if(quer&&w&&quer===w.id){quer=null;return aplicar(w)}
 return _dl.apply(this,arguments)};
/* se a pessoa tocar no botão Baixar do site, volta a ser download */
md.addEventListener('click',function(e){if(e.isTrusted)quer=null},true);

b.onclick=function(e){
 e.stopPropagation();var w=aberto();if(!w)return;
 if(!unl(w)){quer=null;md.click();return}
 if(precisaCompartilhar(w)){quer=w.id;md.click();return}
 aplicar(w)};

new MutationObserver(function(){if(!m.classList.contains('on'))quer=null;paint()})
 .observe(m,{attributes:true,childList:true,subtree:true,characterData:true});
paint();

/* foto do próprio usuário com o mesmo efeito (não passa por compartilhamento nem é enviada a servidor) */
var mf=document.createElement('button');mf.type='button';mf.className='chip';mf.textContent='🖼 Usar minha foto';
mf.style.cssText='display:block;margin:8px auto';
var v=document.getElementById('view');v.parentNode.insertBefore(mf,v);
mf.onclick=function(){mf.disabled=true;
 P.pick().catch(function(x){alert((x&&x.message)||'Não foi possível usar a foto.')})
  .then(function(){mf.disabled=false})};

/* efeito de profundidade opcional: ligado = a foto se move; desligado = imagem parada tradicional */
var ef=document.createElement('button');ef.type='button';ef.className='chip';ef.style.cssText='display:block;margin:8px auto';
v.parentNode.insertBefore(ef,v);
var motion=ls.get('dw_motion',true);
function rot(){ef.textContent=motion?'✨ Profundidade nas fotos: ligada':'Profundidade nas fotos: desligada';ef.setAttribute('aria-pressed',motion)}
ef.onclick=function(){var novo=!motion;
 P.setMotion({on:novo}).then(function(){motion=novo;ls.set('dw_motion',novo);rot()})
  .catch(function(x){alert((x&&x.message)||'Não foi possível mudar o efeito.')})};
rot();
})();
