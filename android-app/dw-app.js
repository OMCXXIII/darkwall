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

/* mídia própria: foto ou vídeo escolhido no aparelho; nada é enviado ao servidor */
var mf=document.createElement('button');mf.type='button';mf.className='chip';mf.textContent='＋ Usar minha imagem ou vídeo';
mf.style.cssText='display:block;margin:8px auto';
var v=document.getElementById('view');v.parentNode.insertBefore(mf,v);
mf.onclick=async function(){
 if(mf.disabled)return;mf.disabled=true;
 try{
  var videoChoice=confirm('Como deseja adicionar seu plano de fundo?\\n\\nOK = escolher VÍDEO\\nCancelar = escolher IMAGEM');
  if(videoChoice){
   if(typeof P.pickVideo!=='function'||typeof P.applyLocalVideo!=='function')throw new Error('A seleção de vídeo exige a versão Android atualizada do DarkWall.');
   var picked=await P.pickVideo();
   if(!picked||picked.cancelled)return;
   if(!picked.path)throw new Error('O Android não retornou o arquivo de vídeo.');
   await P.applyLocalVideo({path:picked.path});
   alert('Vídeo enviado para aplicação como plano de fundo animado.');
  }else{
   var ok=await escolheEfeito();if(!ok)return;
   await P.pick();
  }
 }catch(x){alert((x&&x.message)||'Não foi possível usar a mídia selecionada.')}
 finally{mf.disabled=false}
};

/* pergunta, na hora de aplicar uma foto, se quer o efeito de profundidade ou a imagem fixa */
function perguntar(){return new Promise(function(res){
 var o=document.createElement('div');
 o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');
 o.style.cssText='position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(4,5,8,.9)';
 o.innerHTML='<div class="panel" style="max-width:340px;width:100%"><b>Como deseja aplicar a foto?</b>'
 +'<p class="sub" style="margin:8px 0 12px">Com profundidade, a foto se mexe de leve quando você inclina o celular. A foto preenche a tela toda.</p>'
 +'<div style="display:grid;gap:8px"><button type="button" class="btn gold" data-v="1">✨ Com profundidade</button>'
 +'<button type="button" class="btn" data-v="0">🖼 Imagem fixa</button>'
 +'<button type="button" class="btn" data-v="x">Cancelar</button></div></div>';
 o.onclick=function(e){var v=e.target.getAttribute&&e.target.getAttribute('data-v');
  if(v===null&&e.target!==o)return;
  document.body.removeChild(o);res(v==='1'?true:v==='0'?false:null)};
 document.body.appendChild(o)})}
async function escolheEfeito(){var on=await perguntar();if(on===null)return false;await P.setMotion({on:on});return true}

/* Release metadata is parsed from the GitHub API response body to avoid WebView CORS redirects. */
/* Trigger build using the synchronized release workflow. */
/* Atualizações contínuas DarkWall:
   - OTA: HTML/CSS/JS via ZIP verificado por SHA-256 e distribuído nas Releases.
   - APK: obrigatório quando o manifesto indica alteração nativa.
   - notifyAppReady confirma a inicialização; o updater reverte bundles que falharem. */
var U=(C.Plugins&&C.Plugins.CapacitorUpdater)||(C.registerPlugin&&C.registerPlugin('CapacitorUpdater'));
var OTA_CHANNEL='development';
function otaLog(kind,message){
 try{
  var a=JSON.parse(localStorage.getItem('dw_ota_log')||'[]');
  a.unshift({at:new Date().toISOString(),kind:kind,message:String(message||'')});
  localStorage.setItem('dw_ota_log',JSON.stringify(a.slice(0,30)));
 }catch(e){}
 try{console[kind==='error'?'error':'info']('[DarkWall OTA]',message)}catch(e){}
}
function otaBadge(message){
 var f=document.getElementById('ft');if(!f)return;
 var el=document.getElementById('dw-ota-status');
 if(!el){el=document.createElement('p');el.id='dw-ota-status';el.style.cssText='font-size:10px;opacity:.75;margin:8px 0 0';f.appendChild(el)}
 el.textContent=String(message||'');
}
function appReady(){
 if(U&&typeof U.notifyAppReady==='function'){
  U.notifyAppReady().then(function(){otaLog('info','Bundle atual confirmado como inicializado.')})
   .catch(function(e){otaLog('error','Falha ao confirmar inicialização: '+(e.message||e))});
 }
}
function validarManifesto(data){
 if(!data||data.schema!==1||!/^\d+\.\d+\.\d+$/.test(String(data.version||'')))throw new Error('Manifesto OTA inválido.');
 if(data.channel!==OTA_CHANNEL)throw new Error('Canal de atualização diferente do canal instalado.');
 var u=new URL(String(data.bundleUrl||''));
 if(u.protocol!=='https:'||u.hostname!=='github.com')throw new Error('Origem do pacote OTA não autorizada.');
 if(!/^[a-f0-9]{64}$/i.test(String(data.sha256||'')))throw new Error('Hash SHA-256 inválido.');
 return data;
}
/* 1) Fonte principal: arquivo estático na branch "ota" (raw.githubusercontent.com).
      Não usa a API do GitHub, que bloqueia com 403 após 60 consultas/hora por IP sem login. */
async function manifestoEstatico(){
 var bucket=Math.floor(Date.now()/300000);
 var r=await fetch('https://raw.githubusercontent.com/OMCXXIII/darkwall/ota/darkwall-ota.json?b='+bucket,{cache:'no-store'});
 if(!r.ok)throw new Error('manifesto estático indisponível ('+r.status+')');
 return validarManifesto(await r.json());
}
/* 2) Reserva: corpo da Release pela API (mantido para publicações anteriores à branch "ota"). */
async function manifestoApi(){
 var r=await fetch('https://api.github.com/repos/OMCXXIII/darkwall/releases/latest',{
  headers:{'Accept':'application/vnd.github+json'},cache:'no-store'
 });
 if(!r.ok){var er=new Error('Não foi possível consultar a publicação ('+r.status+').');er.status=r.status;throw er}
 var release=await r.json(),data=null;
 /* O manifesto fica embutido no corpo da Release. Isso evita buscar browser_download_url,
    cujo redirecionamento para release-assets pode falhar por CORS no Android WebView. */
 var embedded=String(release.body||'').match(/<!-- DARKWALL_OTA_BEGIN -->([\s\S]*?)<!-- DARKWALL_OTA_END -->/);
 if(embedded){try{data=JSON.parse(embedded[1].trim())}catch(e){throw new Error('Manifesto OTA embutido inválido.')}}
 else {
  var asset=(release.assets||[]).find(function(a){return a.name==='darkwall-ota.json'});
  if(!asset||!asset.browser_download_url)return null;
  throw new Error('Esta publicação usa o manifesto antigo. Aguarde a próxima publicação corrigida.');
 }
 return validarManifesto(data);
}
async function releaseManifest(){
 try{return await manifestoEstatico()}
 catch(e){otaLog('info','Manifesto estático não usado: '+((e&&e.message)||e)+'. Tentando a API.')}
 return manifestoApi();
}
async function abrirAPK(){
 var url='https://github.com/OMCXXIII/darkwall/releases/latest/download/darkwall.apk';
 var Browser=C.Plugins&&C.Plugins.Browser;
 if(Browser&&typeof Browser.open==='function')await Browser.open({url:url});
 else window.open(url,'_system');
}
async function verificarAtualizacao(){
 if(!C.isNativePlatform||!C.isNativePlatform())return;
 var agora=Date.now(),chave='dw_ota_check',pausa='dw_ota_retry',ultima=Number(localStorage.getItem(chave)||0);
 if(agora-ultima<15*60*1000)return;
 if(agora<Number(localStorage.getItem(pausa)||0))return;
 try{
  if(!P||typeof P.getVersion!=='function')return;
  var instalada=await P.getVersion(),nativeCode=Number(instalada.versionCode)||0;
  otaBadge('DarkWall Android '+nativeCode+' · verificando canal '+OTA_CHANNEL+'…');
  var manifest=await releaseManifest();
  if(!manifest){otaBadge('DarkWall Android '+nativeCode+' · aguardando primeiro manifesto OTA');return}
  var minNative=Number(manifest.nativeVersionCode)||0;
  if(minNative>nativeCode){
   localStorage.setItem(chave,String(agora));
   otaBadge('Atualização do aplicativo '+minNative+' necessária · versão instalada '+nativeCode);
   otaLog('info','Atualização nativa necessária: '+nativeCode+' → '+minNative);
   if(confirm('O DarkWall precisa atualizar os componentes Android para continuar recebendo atualizações. Baixar o APK '+minNative+' agora?'))await abrirAPK();
   return;
  }
  if(manifest.nativeRequired){
   localStorage.setItem(chave,String(agora));
   otaBadge('DarkWall Android '+nativeCode+' · base nativa atualizada · canal '+OTA_CHANNEL);
   otaLog('info','A versão publicada contém alterações nativas; esta base já as inclui.');
   return;
  }
  if(!U||typeof U.download!=='function'||typeof U.next!=='function'){
   otaBadge('DarkWall Android '+nativeCode+' · mecanismo OTA ausente; APK-base necessário');
   otaLog('error','Plugin CapacitorUpdater não disponível nesta instalação.');
   return;
  }
  var current=await U.current(),active=String((current.bundle&&current.bundle.version)||current.native||'');
  var activeCode=parseInt(active,10)||nativeCode,targetCode=parseInt(manifest.version,10)||0;
  if(targetCode<=activeCode){
   localStorage.setItem(chave,String(agora));
   otaBadge('DarkWall Android '+nativeCode+' · web '+(active||'builtin')+' · atualizado');
   return;
  }
  otaBadge('DarkWall Android '+nativeCode+' · nova versão web '+manifest.version+' disponível');
  otaLog('info','Pacote OTA disponível: '+manifest.version);
  if(!confirm('Nova atualização do DarkWall disponível ('+manifest.version+'). Baixar e preparar agora?')){
   localStorage.setItem(chave,String(agora));return;
  }
  var bundle=await U.download({url:manifest.bundleUrl,version:manifest.version,checksum:manifest.sha256});
  if(!bundle||!bundle.id)throw new Error('O pacote foi baixado, mas não retornou um identificador válido.');
  await U.next({id:bundle.id});
  localStorage.setItem(chave,String(agora));
  otaBadge('Atualização web '+manifest.version+' preparada · feche e abra o DarkWall');
  otaLog('info','Pacote '+manifest.version+' baixado, validado e agendado para ativação.');
  alert('Atualização '+manifest.version+' baixada e validada. Ela será ativada quando você sair e abrir novamente o DarkWall. Se a inicialização falhar, o sistema tentará voltar à versão anterior.');
 }catch(e){
  var msg=(e&&e.message)||'Erro desconhecido',limite=(e&&(e.status===403||e.status===429))||/\((403|429)\)/.test(msg);
  /* Falha NÃO pode gerar nova consulta a cada abertura do app: registra a tentativa e espera. */
  try{localStorage.setItem(chave,String(agora));localStorage.setItem(pausa,String(agora+(limite?60:15)*60*1000))}catch(x){}
  otaLog('error',msg);
  if(limite){
   otaBadge('Atualização adiada · limite de consultas do GitHub · nova tentativa em 1 h · versão atual preservada');
   return;
  }
  otaBadge('Falha na atualização · a versão atual foi preservada');
  alert('Não foi possível concluir a atualização: '+msg+'. O DarkWall continuará usando a versão atual.');
 }
}
window.dwCheckOta=verificarAtualizacao;
window.dwOtaLogs=function(){try{return JSON.parse(localStorage.getItem('dw_ota_log')||'[]')}catch(e){return[]}};
setTimeout(appReady,1200);
setTimeout(verificarAtualizacao,3500);


})();
