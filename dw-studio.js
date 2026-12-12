/* DarkWall Studio · dw-studio.js · v1
 * Ponto de entrada ÚNICO do editor. Abre o ambiente unificado para foto, vídeo e projetos mistos.
 * Preserva: evento darkwall:open-media-studio (tratado por dw-midia.js), botão #mstudio e eventos darkwall:studio-open / darkwall:studio-video / dwstudio:select.
 * Depende de: todos os módulos dw-studio-*.js. Namespace: window.DWStudio.Studio
 */
(function(root){
'use strict';
var S=root.DWStudio;
['Project','Cmd','Effects','Media','Timeline','Canvas','Render','UI'].forEach(function(n){if(!S||!S[n]){console.error('[DarkWall Studio] módulo ausente: '+n);}});
if(!S||!S.UI)return;
if(S.Studio&&S.Studio._v)return;
var P=S.Project,T=S.Timeline,host=null,ui=null,opening=false,migrated=false;

function isOpen(){return!!host}
function ensureProject(){
 if(P.current)return Promise.resolve(false);
 return P.recoverable().then(function(r){
  if(r)return P.open(r.id).then(function(){return true},function(){P.blank({width:1080,height:1920});return false});
  P.blank({width:1080,height:1920});return false;
 });
}
function open(opts){
 if(host||opening)return Promise.resolve();
 opening=true;
 return ensureProject().then(function(recovered){
  host=document.createElement('div');host.id='dwst';host.setAttribute('role','dialog');host.setAttribute('aria-label','DarkWall Studio');
  document.body.appendChild(host);
  ui=S.UI.build(host);
  if(recovered)ui.toast('Projeto recuperado da última sessão ✓');
  if(!migrated){migrated=true;P.migrateLegacy().catch(function(e){ui&&ui.toast('Migração de projetos antigos: '+e.message)})}
  P.emit('studio',{open:true});
 }).catch(function(e){alert('Não foi possível abrir o Studio: '+(e&&e.message||'erro'))}).then(function(){opening=false});
}
function teardown(){
 T.pause();T.dispose();
 if(ui){ui.destroy();ui=null}
 if(host){host.remove();host=null}
 S.Media.release();S.Canvas.releaseScratch();
 P.closeSession();
 P.emit('studio',{open:false});
}
function requestClose(){
 if(!host)return Promise.resolve(true);
 var go=function(){teardown();return true};
 if(!P.isDirty())return Promise.resolve(go());
 /* autosave: tenta gravar em silêncio; só pergunta (salvar/descartar/cancelar) se a gravação falhar */
 return P.save({thumb:true}).then(go,function(err){
  return ui.askClose(err&&err.message).then(function(r){
   if(r==='cancel')return false;
   if(r==='save')return P.save({thumb:true}).then(go,function(e){ui.toast('Não foi possível salvar: '+e.message);return false});
   return go();
  });
 });
}
function newProject(){P.blank({width:1080,height:1920})}
/* abre uma mídia já autorizada (Blob) em um projeto novo — usado por dw-midia.js via DWVideoEditor.openFromBlob */
function openMedia(blob,name,origin){
 return open().then(function(){
  P.blank({width:1080,height:1920});
  var f=new File([blob],name||'darkwall-midia',{type:blob.type||''});
  return S.Media.importFile(f,{origin:origin||null}).then(function(a){var c=S.Media.addToProject(a);S.Sel.set(c.id);return c});
 }).catch(function(e){if(ui)ui.toast(e.message);else alert(e.message)});
}

root.addEventListener('darkwall:studio-open',function(){open()});
root.addEventListener('darkwall:studio-video',function(){open()});
root.addEventListener('dwstudio:select',function(e){var id=e.detail&&e.detail.id;if(id)S.Sel.set(id)});

function inject(){
 var nav=document.getElementById('nav');if(!nav||nav.querySelector('[data-studio-launch]'))return;
 var b=document.createElement('button');b.type='button';b.className='chip';b.dataset.studioLaunch='1';b.textContent='✦ Studio';b.setAttribute('aria-label','Abrir Studio Criativo');b.title='Abrir Studio Criativo';nav.appendChild(b);
}
var navEl=document.getElementById('nav');
if(navEl)new MutationObserver(inject).observe(navEl,{childList:true});
inject();
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-studio-launch]')){e.preventDefault();open()}});
/* salva ao ocultar a página e protege contra fechamento com salvamento pendente */
document.addEventListener('visibilitychange',function(){if(document.hidden&&P.current&&P.isDirty())P.save().catch(function(){})});
root.addEventListener('pagehide',function(){if(P.current&&P.isDirty())P.save().catch(function(){})});

S.Studio={_v:1,open:open,close:requestClose,requestClose:requestClose,isOpen:isOpen,newProject:newProject,openMedia:openMedia};
})(window);
