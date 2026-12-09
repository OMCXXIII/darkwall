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
 try{var f=await fonte(w);if(f.type!=='image'||await escolheEfeito())await P.apply(f)}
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
 escolheEfeito().then(function(ok){if(ok)return P.pick()}).catch(function(x){alert((x&&x.message)||'Não foi possível usar a foto.')})
  .then(function(){mf.disabled=false})};

/* pergunta, na hora de aplicar uma foto, se quer o efeito de profundidade ou a imagem fixa */
function perguntar(){return new Promise(function(res){
 var o=document.createElement('div');
 o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');
 o.style.cssText='position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(4,5,8,.9)';
 o.innerHTML='<div class="panel" style="max-width:340px;width:100%"><b>Como deseja aplicar a foto?</b>'
 +'<p class="sub" style="margin:8px 0 12px">Com profundidade, a foto se mexe de leve quando você inclina o celular. A foto aparece inteira, sem recorte.</p>'
 +'<div style="display:grid;gap:8px"><button type="button" class="btn gold" data-v="1">✨ Com profundidade</button>'
 +'<button type="button" class="btn" data-v="0">🖼 Imagem fixa</button>'
 +'<button type="button" class="btn" data-v="x">Cancelar</button></div></div>';
 o.onclick=function(e){var v=e.target.getAttribute&&e.target.getAttribute('data-v');
  if(v===null&&e.target!==o)return;
  document.body.removeChild(o);res(v==='1'?true:v==='0'?false:null)};
 document.body.appendChild(o)})}
async function escolheEfeito(){var on=await perguntar();if(on===null)return false;await P.setMotion({on:on});return true}

/* Atualização do app: verifica a release estável e só baixa após confirmação do usuário. */
async function verificarAtualizacao(){
 try{
  var chave='dw_update_check',agora=Date.now();
  var ultima=Number(localStorage.getItem(chave)||0);
  if(agora-ultima<8*60*60*1000)return;
  localStorage.setItem(chave,String(agora));
  if(typeof P.getVersion!=='function')return;
  var instalada=await P.getVersion();
  var resposta=await fetch('https://api.github.com/repos/OMCXXIII/darkwall/releases/latest',{
   headers:{'Accept':'application/vnd.github+json'},cache:'no-store'
  });
  if(!resposta.ok)return;
  var release=await resposta.json();
  var publicada=parseInt(String(release.tag_name||'').replace(/^app-v/,''),10);
  if(!Number.isFinite(publicada)||publicada<=Number(instalada.versionCode||0))return;
  if(confirm('Há uma atualização do DarkWall disponível. Deseja baixar agora?')){
   var url='https://github.com/OMCXXIII/darkwall/releases/latest/download/darkwall.apk';
   var Browser=C.Plugins&&C.Plugins.Browser;
   if(Browser&&typeof Browser.open==='function')await Browser.open({url:url});
   else window.open(url,'_system');
  }
 }catch(e){}
}
setTimeout(verificarAtualizacao,3000);
})();
