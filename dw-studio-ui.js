/* DarkWall Studio · dw-studio-ui.js · v1
 * Interface única. Desktop: barra superior · ferramentas · canvas · inspetor · timeline/camadas. Mobile: prévia máxima, barra inferior,
 * timeline rolável, painéis em folhas expansíveis que NÃO bloqueiam a prévia. Todos os controles têm ação implementada.
 * Depende de: todos os módulos anteriores. Namespace: window.DWStudio.UI
 */
(function(root){
'use strict';
var S=root.DWStudio;
['Project','Cmd','Effects','Media','Timeline','Canvas','Render'].forEach(function(n){if(!S||!S[n])throw new Error('dw-studio-ui.js exige o módulo '+n+' antes.')});
if(S.UI&&S.UI._v)return;
var P=S.Project,C=S.Cmd,E=S.Effects,M=S.Media,T=S.Timeline,CV=S.Canvas,R=S.Render,clamp=P.clamp;
var FONTS=['Arial','Georgia','Times New Roman','Impact','Verdana','monospace','serif'];
var TOOLS=[['media','Mídia','▧'],['text','Texto','T'],['shapes','Elementos','◆'],['audio','Áudio','♪'],['filters','Filtros','◐'],['effects','Efeitos','✦'],['crop','Recorte','⌗']];
var ASPECTS=[['Original',0],['9:20',9/20],['9:16',9/16],['4:5',4/5],['1:1',1],['16:9',16/9]];

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmtT(t){t=Math.max(0,t);var m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1)}

var CSS='#dwst{position:fixed;inset:0;z-index:10060;display:flex;flex-direction:column;background:#0b0e14;color:#f2f5f9;font:14px/1.4 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;--a:#1fd8ee;--line:#2a3442;--mut:#9aa6b6;--pan:#10161f;-webkit-tap-highlight-color:transparent;overscroll-behavior:contain}'
+'#dwst *{box-sizing:border-box}#dwst button,#dwst select,#dwst input,#dwst textarea{font:inherit;color:inherit}'
+'#dwst button{background:#1b2431;border:1px solid #334052;border-radius:10px;padding:0 10px;min-height:40px;min-width:40px;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;white-space:nowrap}'
+'#dwst button:disabled{opacity:.4;cursor:default}#dwst button.pri,#dwst button.on{background:var(--a);border-color:var(--a);color:#04161a;font-weight:800}'
+'#dwst input[type=text],#dwst input[type=number],#dwst select,#dwst textarea{width:100%;min-width:0;background:#0b1119;border:1px solid #334052;border-radius:9px;padding:7px 9px;min-height:38px}'
+'#dwst input[type=range]{width:100%;accent-color:var(--a);height:24px;margin:0}#dwst input[type=color]{width:100%;height:36px;padding:2px;background:#0b1119;border:1px solid #334052;border-radius:9px}'
+'#dwst .st-top{flex:none;display:flex;align-items:center;gap:6px;padding:calc(6px + env(safe-area-inset-top,0px)) 10px 6px;background:var(--pan);border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}'
+'#dwst .st-top .nm{flex:1 1 120px;min-width:90px}#dwst .st-top .nm input{background:transparent;border:0;font-weight:600;font-size:15px}#dwst .st-brand{font-size:12px;font-weight:700;letter-spacing:.04em;white-space:nowrap}#dwst .st-brand i{font-style:normal;color:var(--a)}'
+'#dwst .st-ss{font-size:11px;color:var(--mut);white-space:nowrap;min-width:64px;text-align:center}#dwst .st-ss.err{color:#ff7b7b}'
+'#dwst .st-main{flex:1;min-height:0;position:relative;display:flex;flex-direction:column}'
+'#dwst .st-stage{position:relative;flex:1 1 auto;min-height:120px;overflow:hidden;background:#0e131a}'
+'#dwst .st-host{position:absolute;inset:0;display:flex;overflow:auto;background-image:linear-gradient(45deg,#151c26 25%,transparent 25%),linear-gradient(-45deg,#151c26 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#151c26 75%),linear-gradient(-45deg,transparent 75%,#151c26 75%);background-size:22px 22px;background-position:0 0,0 11px,11px -11px,-11px 0}'
+'#dwst .st-vp{position:relative;margin:auto;flex:none;box-shadow:0 8px 30px #000a}#dwst .st-vp canvas{position:absolute;inset:0;width:100%;height:100%;display:block}#dwst .st-vp canvas.st-ov{touch-action:none;cursor:default}'
+'#dwst .st-stbar{position:absolute;right:8px;top:8px;z-index:3;display:flex;gap:6px}#dwst .st-stbar button{min-height:34px;min-width:34px;padding:0 8px;background:#0c1118e6;font-size:13px}'
+'#dwst .st-empty{position:absolute;inset:0;display:none;place-content:center;justify-items:center;gap:10px;text-align:center;color:var(--mut);pointer-events:none;padding:20px;z-index:2}#dwst .st-empty.on{display:grid}#dwst .st-empty button{pointer-events:auto}'
+'#dwst .st-toast{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);max-width:92%;background:#0c1118f2;border:1px solid var(--line);border-radius:12px;padding:8px 14px;font-size:12.5px;z-index:9;opacity:0;pointer-events:none;transition:opacity .2s}#dwst .st-toast.show{opacity:1}'
+'#dwst .st-tools{flex:none;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding:6px 8px;background:var(--pan);border-top:1px solid var(--line)}#dwst .st-tools button{flex:0 0 auto;flex-direction:column;gap:2px;min-width:58px;font-size:11px;padding:4px 6px;background:transparent;border-color:transparent;color:var(--mut)}#dwst .st-tools button.on{background:#1b2431;color:#fff;border-color:var(--a)}#dwst .st-tools button b{font-size:17px;font-weight:600;line-height:1}'
+'#dwst .st-panel,#dwst .st-insp{display:none;position:absolute;left:0;right:0;bottom:0;max-height:48%;overflow:auto;z-index:5;background:var(--pan);border-top:1px solid var(--line);border-radius:16px 16px 0 0;padding:10px 12px 14px;box-shadow:0 -10px 30px #0008}#dwst .st-panel.open,#dwst .st-insp.open{display:block}'
+'#dwst .st-sheethd{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;color:var(--mut);font-size:11px;letter-spacing:.1em;font-weight:700}#dwst .st-sheethd button{min-height:32px}'
+'#dwst .st-bottom{flex:none;height:200px;display:flex;flex-direction:column;background:var(--pan);border-top:1px solid var(--line);min-height:0}'
+'#dwst .st-btabs{display:flex;gap:4px;padding:4px 8px 0}#dwst .st-btabs button{min-height:30px;font-size:12px;background:transparent;border-color:transparent;color:var(--mut)}#dwst .st-btabs button.on{background:#1b2431;color:#fff;border-color:var(--a)}'
+'#dwst .st-bbody{flex:1;min-height:0;position:relative}#dwst .st-bbody>div{position:absolute;inset:0;overflow:auto}#dwst [hidden]{display:none!important}'
+'#dwst .tl-bar{display:flex;align-items:center;gap:4px;padding:4px 8px;position:sticky;left:0;top:0;z-index:4;background:var(--pan);overflow-x:auto;scrollbar-width:none}#dwst .tl-bar button{min-height:32px;min-width:34px;padding:0 6px;font-size:14px}#dwst .tl-bar button.on{border-color:var(--a)}#dwst .tl-time{font-size:12px;color:var(--mut);white-space:nowrap;margin-left:6px}#dwst .tl-sp{flex:1}'
+'#dwst .tl-scroll{overflow:auto;position:absolute;inset:40px 0 0 0}#dwst .tl-body{position:relative;min-height:100%;touch-action:pan-x pan-y}#dwst .tl-ruler{position:sticky;top:0;height:22px;background:#0d1219;border-bottom:1px solid var(--line);z-index:3;touch-action:none;margin-bottom:2px}#dwst .tl-ruler .tk{position:absolute;top:4px;font-size:10px;color:var(--mut);padding-left:3px;border-left:1px solid #334052;height:18px}'
+'#dwst .tl-lane{position:relative;border-bottom:1px solid #1a222d}#dwst .tl-lbl{position:sticky;left:0;display:block;width:54px;font-size:10px;color:var(--mut);padding:4px;z-index:2;background:var(--pan);height:100%;position:absolute;left:0;top:0}#dwst .tl-empty{padding:16px;color:var(--mut);font-size:12px}'
+'#dwst .tl-clip{position:absolute;height:28px;border-radius:7px;border:1px solid #fff3;display:flex;align-items:center;padding:0 10px;font-size:11px;overflow:hidden;touch-action:none;cursor:grab;background:#2c6fb7}#dwst .tl-clip b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none}'
+'#dwst .tl-clip.t-video{background:#2f7a5f}#dwst .tl-clip.t-image{background:#2c6fb7}#dwst .tl-clip.t-text{background:#8a5a1c}#dwst .tl-clip.t-shape{background:#6b3c86}#dwst .tl-clip.t-audio{background:#a2435f}#dwst .tl-clip.on{outline:2px solid var(--a);z-index:2}#dwst .tl-clip.lk{opacity:.7}#dwst .tl-clip.hid{opacity:.4}'
+'#dwst .tl-clip .h{position:absolute;top:0;bottom:0;width:12px;background:#ffffff40;cursor:ew-resize}#dwst .tl-clip .h.l{left:0}#dwst .tl-clip .h.r{right:0}'
+'#dwst .tl-ph{position:absolute;top:0;bottom:0;width:2px;background:#ff4d6d;z-index:5;pointer-events:none}#dwst .tl-snapline{position:absolute;top:0;bottom:0;width:1px;background:#ff3df2;z-index:5;pointer-events:none}'
+'#dwst .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}#dwst .tile{flex-direction:column;min-height:84px;padding:6px;font-size:11px;white-space:normal;text-align:center;line-height:1.15;position:relative}#dwst .tile img,#dwst .tile canvas{width:100%;height:54px;object-fit:cover;border-radius:6px;background:#0b1119}#dwst .tile.on{border-color:var(--a)}'
+'#dwst .f{display:grid;grid-template-columns:1fr auto;gap:3px 8px;margin:8px 0;font-size:12px;color:var(--mut);align-items:center}#dwst .f>input,#dwst .f>select,#dwst .f>textarea,#dwst .f>span{grid-column:1/-1}#dwst .f2{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px}#dwst .f output{color:#fff}#dwst h4{margin:12px 0 4px;font-size:11px;letter-spacing:.12em;color:var(--mut);font-weight:700}#dwst .hint{font-size:12px;color:var(--mut);margin:6px 0}#dwst .row{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#dwst .row>*{flex:1 1 auto}'
+'#dwst .lrow{display:flex;gap:4px;align-items:center;margin-bottom:4px;padding:0 6px}#dwst .lrow .nm{flex:1;min-width:0;justify-content:flex-start;overflow:hidden}#dwst .lrow.on .nm{border-color:var(--a)}#dwst .lrow button.sq{min-width:34px;min-height:34px;padding:0}#dwst .lrow button.off{opacity:.45}#dwst .lrow.over{outline:1px dashed var(--a)}'
+'#dwst .dlg-bg{position:absolute;inset:0;z-index:20;background:#03060bdd;display:flex;align-items:center;justify-content:center;padding:12px}#dwst .dlg{width:min(520px,100%);max-height:92%;overflow:auto;background:#151c27;border:1px solid var(--line);border-radius:16px;padding:16px}#dwst .dlg h3{margin:0 0 8px}#dwst .bar{height:8px;background:#0b1119;border-radius:9px;overflow:hidden;margin:10px 0}#dwst .bar i{display:block;height:100%;width:0;background:var(--a)}#dwst .err{color:#ff8a8a;font-size:12px}#dwst .warn{color:#ffd37a;font-size:12px}'
+'#dwst.prev .st-top,#dwst.prev .st-tools,#dwst.prev .st-bottom,#dwst.prev .st-panel,#dwst.prev .st-insp,#dwst.prev .st-stbar{display:none!important}#dwst .st-prevx{display:none}#dwst.prev .st-prevx{display:inline-flex;position:absolute;top:10px;right:10px;z-index:6}'
+'#dwst .mob-only{display:inline-flex}#dwst .dsk{display:none}#dwst .st-brand{display:none}#dwst .st-ss{display:none}#dwst .st-top .nm{flex:1 1 40px;min-width:40px}#dwst .st-top{gap:4px;padding-left:6px;padding-right:6px}#dwst .st-top button{min-width:38px;padding:0 8px}#dwst .st-panel,#dwst .st-insp{max-height:42%}'
+'@media(min-width:600px){#dwst .dsk{display:inline}#dwst .ic{display:none}#dwst .st-brand{display:inline}#dwst .st-ss{display:inline}}@media(min-width:900px){#dwst .st-main{display:grid;grid-template-columns:64px 290px minmax(0,1fr) 310px;grid-template-rows:minmax(0,1fr)}#dwst .st-tools{grid-column:1;flex-direction:column;border-top:0;border-right:1px solid var(--line);overflow-y:auto}#dwst .st-panel{grid-column:2;grid-row:1;position:static;display:block;max-height:none;border-radius:0;border-top:0;border-right:1px solid var(--line);box-shadow:none}#dwst .st-stage{grid-column:3;grid-row:1}#dwst .st-insp{grid-column:4;grid-row:1;position:static;display:block;max-height:none;border-radius:0;border-top:0;border-left:1px solid var(--line);box-shadow:none}#dwst .st-sheethd button,#dwst .mob-only{display:none}#dwst .st-bottom{height:230px}}';

/* ------------------------------------------------------------------ */
function build(host){
 var off=[],tool='media',btab='tl',insOpen=false,panOpen=false,exp=null,toastT=0,lastInspKey='';
 host.innerHTML='<style id="dwst-css">'+CSS+'</style>'
  +'<header class="st-top"><button data-a="back" aria-label="Voltar">←<span class="mob-only"></span></button><label class="nm"><input type="text" data-name maxlength="80" aria-label="Nome do projeto"></label><b class="st-brand">DARKWALL <i>STUDIO</i></b><span class="st-ss" data-ss role="status"></span>'
  +'<button data-a="undo" aria-label="Desfazer" title="Desfazer (Ctrl+Z)">↶</button><button data-a="redo" aria-label="Refazer" title="Refazer (Ctrl+Y)">↷</button><button data-a="save" aria-label="Salvar" title="Salvar"><span class="ic">💾</span><span class="dsk">Salvar</span></button><button data-a="projects" aria-label="Projetos" title="Projetos"><span class="ic">📁</span><span class="dsk">Projetos</span></button><button data-a="preview" aria-label="Pré-visualizar" title="Pré-visualizar"><span class="ic">▶</span><span class="dsk">Prévia</span></button><button class="pri" data-a="export">Exportar</button></header>'
  +'<div class="st-main"><div class="st-stage"><div class="st-host" data-host></div><div class="st-empty" data-empty><div>Comece importando uma foto, vídeo ou áudio.</div><button class="pri" data-a="import">Importar mídia</button></div>'
  +'<div class="st-stbar"><button data-a="zout" aria-label="Reduzir zoom">−</button><button data-a="zfit" aria-label="Ajustar à tela">⤢</button><button data-a="zin" aria-label="Aumentar zoom">+</button><button data-a="compare" aria-label="Segurar para comparar com o original" title="Segure para ver o original">◐</button><button data-a="full" aria-label="Tela cheia">⛶</button></div>'
  +'<button class="st-prevx pri" data-a="prevx">Sair da prévia</button><div class="st-toast" data-toast role="status"></div></div>'
  +'<nav class="st-tools" data-tools></nav><section class="st-panel" data-panel></section><aside class="st-insp" data-insp></aside></div>'
  +'<section class="st-bottom"><div class="st-btabs"><button data-bt="tl" class="on">Timeline</button><button data-bt="ly">Camadas</button></div><div class="st-bbody"><div data-tl></div><div data-ly hidden></div></div></section>'
  +'<input type="file" data-file multiple hidden>';
 var $=function(s){return host.querySelector(s)};
 function on(t,ev,fn,o){t.addEventListener(ev,fn,o);off.push(function(){t.removeEventListener(ev,fn,o)})}
 function toast(m){var e=$('[data-toast]');if(!e)return;e.textContent=m;e.classList.add('show');clearTimeout(toastT);toastT=setTimeout(function(){e.classList.remove('show')},4200)}
 function cur(){var id=S.Sel.get();var f=id&&P.findClip(id);return f?f.clip:null}
 function fxTarget(){var c=cur();if(c&&c.type!=='audio')return c;var a=P.visualClips().filter(function(x){return x.type==='image'||x.type==='video'});return a[a.length-1]||null}

 /* ---------- seleção de arquivos ---------- */
 var fileCb=null;
 function pick(accept,cb){var i=$('[data-file]');i.accept=accept;i.multiple=true;fileCb=cb;i.value='';i.click()}
 on($('[data-file]'),'change',function(e){var f=Array.prototype.slice.call(e.target.files||[]);e.target.value='';if(f.length&&fileCb)fileCb(f)});
 function pickVideoNative(){
  var C0=root.Capacitor,pl=R.isNative()&&C0.Plugins&&C0.Plugins.DwWallpaper;
  if(!pl||typeof pl.pickVideo!=='function')return false;
  toast('Abrindo a galeria de vídeos…');
  pl.pickVideo().then(function(pk){
   if(!pk||pk.cancelled)return;
   var src=C0.convertFileSrc?C0.convertFileSrc(pk.path):'file://'+pk.path;
   return fetch(src).then(function(r){return r.blob()}).then(function(b){return importAndAdd([new File([b],pk.name||'video.mp4',{type:pk.mimeType||'video/mp4'})])});
  }).catch(function(e){toast('Não foi possível abrir a galeria: '+(e&&e.message||'erro'))});
  return true;
 }
 function importAndAdd(files,opts){
  toast('Importando…');
  return M.importFiles(files).then(function(r){
   var last=null;
   r.assets.forEach(function(a){if(opts&&opts.libraryOnly)return;try{last=M.addToProject(a)}catch(e){toast(e.message)}});
   if(last)S.Sel.set(last.id);
   if(r.errors.length)toast(r.errors[0].message);else toast(r.assets.length?(opts&&opts.libraryOnly?'Mídia adicionada à biblioteca ✓':'Mídia adicionada ✓'):'Nada importado.');
   renderPanel();
  });
 }

 /* ---------- ferramentas / painel ---------- */
 $('[data-tools]').innerHTML=TOOLS.map(function(t){return'<button data-tool="'+t[0]+'"><b>'+t[2]+'</b><span>'+t[1]+'</span></button>'}).join('')+'<button class="mob-only" data-a="insp"><b>☰</b><span>Propriedades</span></button>';
 function setTool(t){tool=t;panOpen=true;$$('[data-tool]').forEach(function(b){b.classList.toggle('on',b.dataset.tool===t)});renderPanel()}
 function $$(s){return Array.prototype.slice.call(host.querySelectorAll(s))}
 function sheet(el,open){el.classList.toggle('open',!!open)}
 function hd(t,close){return'<div class="st-sheethd"><span>'+t+'</span><button data-a="'+close+'" aria-label="Fechar painel">✕</button></div>'}
 function fld(label,path,type,min,max,step,val){
  var v=val;if(type==='pct')v=Math.round(v*100);
  return'<label class="f">'+esc(label)+'<output data-o="'+path+'">'+(v==null?'':esc(v))+'</output><input type="range" data-p="'+path+'" data-t="'+type+'" min="'+min+'" max="'+max+'" step="'+(step||1)+'" value="'+(v==null?0:esc(v))+'"></label>';
 }
 function renderPanel(){
  var el=$('[data-panel]'),p=P.current,h='',c=cur();
  if(!p)return;
  if(tool==='media'||tool==='audio'){
   var aud=tool==='audio',list=p.assets.filter(function(a){return aud?a.kind==='audio':true});
   h=hd(aud?'ÁUDIO':'MÍDIA','pclose')+'<div class="row"><button class="pri" data-a="'+(aud?'impaudio':'import')+'">'+(aud?'Importar áudio':'Importar foto/vídeo/áudio')+'</button>'+(aud?'':'<button data-a="impvideo">Importar vídeo</button>')+'</div>'
   +'<p class="hint">Aceita '+esc(M.FORMATS)+'. GIFs entram como imagem estática. Mídia fica só neste aparelho.</p>'
   +(list.length?'<div class="grid">'+list.map(function(a){var n=M.usedBy(a.id).length;return'<button class="tile" data-asset="'+esc(a.id)+'" title="Inserir no playhead">'+(a.thumb?'<img alt="" src="'+esc(a.thumb)+'">':a.kind==='image'?'<img alt="" data-ia="'+esc(a.id)+'">':'<canvas width="1" height="1"></canvas>')+'<span>'+(a.kind==='audio'?'♪ ':a.kind==='video'?'▶ ':'')+esc(a.name.slice(0,22))+(n?' · '+n:'')+'</span></button>'}).join('')+'</div><div class="row"><button data-a="assetdup">Duplicar</button><button data-a="assetdel">Remover</button></div><p class="hint">Toque numa mídia para inserir. “Duplicar/Remover” agem na última tocada (remover só se não estiver em uso).</p>':'<p class="hint">A biblioteca deste projeto está vazia.</p>');
  }else if(tool==='text'){
   h=hd('TEXTO','pclose')+'<div class="row"><button class="pri" data-a="addtext">Adicionar texto</button></div><h4>ESTILOS RÁPIDOS</h4><div class="row"><button data-a="tx-title">Título</button><button data-a="tx-cap">Legenda</button><button data-a="tx-box">Destaque</button></div><p class="hint">Edite conteúdo, fonte, contorno e animações no inspetor. Duplo clique no texto abre a edição.</p>';
  }else if(tool==='shapes'){
   h=hd('ELEMENTOS','pclose')+'<div class="row"><button data-a="sh-rect">▭ Retângulo</button><button data-a="sh-ellipse">◯ Círculo</button><button data-a="sh-line">╱ Linha</button></div><p class="hint">Cor, contorno, cantos e máscaras ficam no inspetor.</p>';
  }else if(tool==='filters'){
   var t=fxTarget();
   h=hd('FILTROS','pclose')+(t&&t.type!=='shape'?'':'<p class="hint">Selecione uma foto, vídeo ou texto para aplicar filtros.</p>')+(E.supportsFilter()?'':'<p class="warn">Este navegador não renderiza filtros de cor; eles não aparecerão na prévia nem na exportação.</p>')
   +'<div class="grid" data-fgrid>'+E.PRESETS.map(function(pr){return'<button class="tile'+(t&&(t.fx.preset===pr.id||!t.fx.preset&&E.matchPreset(t.fx)===pr.id)?' on':'')+'" data-preset="'+pr.id+'"><canvas width="72" height="54"></canvas><span>'+esc(pr.name)+'</span></button>'}).join('')+'</div>'
   +'<div class="row"><button data-a="fxreset">Redefinir</button></div><p class="hint">Segure ◐ no canvas para comparar com o original.</p>';
  }else if(tool==='effects'){
   var t2=fxTarget();
   h=hd('EFEITOS E AJUSTES','pclose');
   if(!t2)h+='<p class="hint">Selecione um elemento para ajustar.</p>';
   else{
    var grp='';E.PARAMS.forEach(function(x){if(x.group!==grp){grp=x.group;h+='<h4>'+grp.toUpperCase()+'</h4>'}h+=fld(x.label,'fx.'+x.key,'n',x.min,x.max,x.step,t2.fx[x.key])});
    h+='<div class="row"><button data-a="fxreset">Redefinir tudo</button></div>';
   }
   h+='<h4>INDISPONÍVEIS NESTE MOTOR</h4>'+E.UNAVAILABLE.map(function(u){return'<div class="hint">🔒 <b>'+esc(u.label)+'</b> — '+esc(u.reason)+'</div>'}).join('');
  }else if(tool==='crop'){
   h=hd('RECORTE E PROJETO','pclose')+'<h4>PROPORÇÃO</h4><div class="row">'+ASPECTS.map(function(a){return'<button data-asp="'+a[1]+'">'+a[0]+'</button>'}).join('')+'</div>'
   +'<h4>RECORTE LIVRE</h4><div class="row"><button data-a="cropgo" '+(CV.view&&CV.view.cropping?'class="on"':'')+'>Iniciar recorte</button><button data-a="cropok">Aplicar</button><button data-a="cropno">Cancelar</button></div><p class="hint">Arraste os cantos e a área no canvas. Escolha uma proporção acima antes de iniciar para travá-la.</p>'
   +'<h4>TAMANHO</h4><div class="f2"><label class="f">Largura<input type="number" data-pw min="16" max="8192" value="'+p.width+'"></label><label class="f">Altura<input type="number" data-ph min="16" max="8192" value="'+p.height+'"></label></div><div class="row"><button data-a="setsize">Aplicar tamanho</button><button data-a="rot90">Girar 90°</button><button data-a="fitall">Ajustar mídia à tela</button></div>'
   +'<label class="f">Fundo<input type="color" data-bg value="'+(/^#[0-9a-f]{6}$/i.test(p.bg)?p.bg:'#08090d')+'"></label>';
  }
  el.innerHTML=h;sheet(el,panOpen);
  if(tool==='filters')paintPresetThumbs();
  if(tool==='media'||tool==='audio')$$('img[data-ia]').forEach(function(im){M.url(im.dataset.ia).then(function(u){im.src=u})});
 }
 var lastAsset=null;
 function paintPresetThumbs(){
  var t=fxTarget(),src=t&&t.type==='image'?M.image(t.asset):null;
  $$('[data-fgrid] canvas').forEach(function(cv,i){
   var x=cv.getContext('2d');x.filter=E.supportsFilter()?E.filterString(E.applyPreset({},E.PRESETS[i].id),1):'none';
   if(src){var s=Math.min(src.width,src.height);x.drawImage(src,(src.width-s)/2,(src.height-s)/2,s,s,0,0,72,54)}
   else{var g=x.createLinearGradient(0,0,72,54);g.addColorStop(0,'#10253a');g.addColorStop(.5,'#20bfd2');g.addColorStop(1,'#dc548e');x.fillStyle=g;x.fillRect(0,0,72,54)}
  });
 }

 /* ---------- inspetor ---------- */
 function sel(label,path,opts,val){return'<label class="f">'+esc(label)+'<select data-p="'+path+'" data-t="s">'+opts.map(function(o){o=Array.isArray(o)?o:[o,o];return'<option value="'+esc(o[0])+'"'+(String(o[0])===String(val)?' selected':'')+'>'+esc(o[1])+'</option>'}).join('')+'</select></label>'}
 function numF(label,path,val,step,min){return'<label class="f">'+esc(label)+'<input type="number" data-p="'+path+'" data-t="n" step="'+(step||1)+'"'+(min!=null?' min="'+min+'"':'')+' value="'+(Math.round(val*1000)/1000)+'"></label>'}
 function colF(label,path,val){return'<label class="f">'+esc(label)+'<input type="color" data-p="'+path+'" data-t="s" value="'+(/^#[0-9a-f]{6}$/i.test(val)?val:'#000000')+'"></label>'}
 function renderInsp(){
  var el=$('[data-insp]'),c=cur(),p=P.current,h;
  if(!p)return;
  if(!c){
   lastInspKey='';
   h=hd('PROJETO','iclose')+'<p class="hint">Nenhum elemento selecionado. Toque num elemento do canvas, da timeline ou das camadas.</p>'
   +'<label class="f">Nome<input type="text" data-pn maxlength="80" value="'+esc(p.name)+'"></label><div class="f2"><label class="f">Largura<input type="number" data-iw value="'+p.width+'" min="16" max="8192"></label><label class="f">Altura<input type="number" data-ih value="'+p.height+'" min="16" max="8192"></label></div><div class="row"><button data-a="isize">Aplicar tamanho</button></div>'
   +'<label class="f">FPS do projeto<select data-pfps>'+[24,30,60].map(function(f){return'<option'+(f===p.fps?' selected':'')+'>'+f+'</option>'}).join('')+'</select></label>'
   +'<p class="hint">Duração: '+fmtT(p.duration)+' · '+P.clips().length+' elemento(s) · '+p.assets.length+' mídia(s)</p>';
   el.innerHTML=h;sheet(el,insOpen);return;
  }
  lastInspKey=c.id;
  var vis=c.type!=='audio',media=c.type==='video'||c.type==='audio';
  h=hd(esc(P.TRACK_NAME[c.type]).toUpperCase(),'iclose')+'<label class="f">Nome<input type="text" data-p="name" data-t="s" maxlength="80" value="'+esc(c.name)+'"></label>';
  if(c.type==='text'){
   var X=c.text;
   h+='<h4>TEXTO</h4><label class="f">Conteúdo<textarea rows="3" data-p="text.content" data-t="s">'+esc(X.content)+'</textarea></label><div class="f2">'+sel('Fonte','text.font',FONTS,X.font)+sel('Peso','text.weight',[[400,'Normal'],[600,'Semibold'],[700,'Negrito'],[900,'Extra forte']],X.weight)+sel('Alinhamento','text.align',[['left','Esquerda'],['center','Centro'],['right','Direita']],X.align)+sel('Estilo','text.style',[['normal','Normal'],['italic','Itálico']],X.style)+'</div>'
   +fld('Tamanho','text.size','n',18,400,1,X.size)+fld('Largura da caixa','w','n',100,4000,10,c.w)+fld('Espaçamento entre letras','text.letter','n',-5,40,1,X.letter)+fld('Entrelinha','text.lineHeight','n',.8,2.4,.05,X.lineHeight)
   +'<div class="f2">'+colF('Cor','text.color',X.color)+colF('Contorno','text.stroke',X.stroke||'#000000')+colF('Fundo','text.bg',X.bg||'#000000')+'</div>'+fld('Espessura do contorno','text.strokeWidth','n',0,40,1,X.strokeWidth)
   +'<div class="row"><button data-a="tbgoff">Sem fundo</button><button data-a="tstrokeoff">Sem contorno</button><button data-a="tgrad">Gradiente</button></div>';
  }
  if(c.type==='shape'){
   var Y=c.shape;
   h+='<h4>FORMA</h4><div class="f2">'+(Y.kind==='line'?colF('Cor da linha','shape.stroke',Y.stroke):colF('Preenchimento','shape.fill',Y.fill||'#d4af37')+colF('Contorno','shape.stroke',Y.stroke))+'</div>'+fld(Y.kind==='line'?'Espessura':'Espessura do contorno','shape.strokeWidth','n',0,80,1,Y.strokeWidth)
   +(Y.kind==='line'?fld('Comprimento','w','n',50,4000,10,c.w):fld('Largura','w','n',20,4000,10,c.w)+fld('Altura','h','n',20,4000,10,c.h))+(Y.kind==='rect'?fld('Cantos','shape.radius','n',0,400,1,Y.radius):'');
  }
  if(vis){
   h+='<h4>TRANSFORMAÇÃO</h4><div class="f2">'+numF('X','x',c.x,1)+numF('Y','y',c.y,1)+'</div>'+fld('Escala (%)','scale','pct',2,800,1,c.scale)+fld('Rotação','rot','n',-180,180,1,c.rot)+fld('Opacidade','opacity','n',0,100,1,c.opacity)+fld('Sombra','shadow','n',0,80,1,c.shadow)
   +'<div class="f2">'+sel('Mesclagem','blend',[['source-over','Normal'],['multiply','Multiplicar'],['screen','Tela'],['overlay','Sobrepor'],['soft-light','Luz suave'],['hard-light','Luz forte'],['lighten','Clarear'],['darken','Escurecer'],['difference','Diferença']],c.blend)+sel('Máscara','mask.kind',[['none','Nenhuma'],['ellipse','Elipse'],['round','Cantos arredondados']],c.mask.kind)+'</div>'
   +(c.mask.kind==='round'?fld('Raio da máscara','mask.radius','n',0,600,1,c.mask.radius):'')
   +'<div class="row"><button data-a="flip">Espelhar</button></div>';
  }
  h+='<h4>TEMPO</h4><div class="f2">'+numF('Início (s)','start',c.start,.1,0)+numF('Duração (s)','duration',c.duration,.1,.1)+'</div>';
  if(media)h+='<div class="f2">'+numF('Corte inicial (s)','in',c.in,.1,0)+sel('Velocidade','speed',[[.25,'0,25×'],[.5,'0,5×'],[.75,'0,75×'],[1,'1× normal'],[1.25,'1,25×'],[1.5,'1,5×'],[2,'2×'],[3,'3×'],[4,'4×']],c.speed)+'</div>';
  if(vis){h+='<h4>ANIMAÇÃO</h4><div class="f2">'+sel('Entrada','anim.in',CV.ANIMS,c.anim.in)+sel('Saída','anim.out',CV.ANIMS,c.anim.out)+'</div>'+fld('Duração da animação (s)','anim.dur','n',.1,3,.1,c.anim.dur)}
  if(media){h+='<h4>ÁUDIO</h4>'+fld('Volume (%)','audio.volume','vol',0,100,1,c.audio.volume)+fld('Fade in (s)','audio.fadeIn','n',0,10,.1,c.audio.fadeIn)+fld('Fade out (s)','audio.fadeOut','n',0,10,.1,c.audio.fadeOut)+'<label class="f"><span><input type="checkbox" data-p="audio.muted" data-t="b"'+(c.audio.muted?' checked':'')+'> Sem áudio</span></label>'}
  h+='<h4>AÇÕES</h4><div class="row"><button data-a="isplit">✂ Dividir</button><button data-a="idup">⧉ Duplicar</button><button data-a="idel">🗑 Excluir</button></div>'
  +'<div class="row"><button data-a="ilock">'+(c.locked?'🔓 Destravar':'🔒 Travar')+'</button><button data-a="ihide">'+(c.visible?'👁 Ocultar':'👁 Mostrar')+'</button></div>'
  +(vis?'<div class="row"><button data-a="ztop">⤒ Frente</button><button data-a="zup">↑</button><button data-a="zdown">↓</button><button data-a="zbot">⤓ Fundo</button></div>':'')
  +(c.type==='image'||media?'<div class="row"><button data-a="ireplace">Substituir mídia</button>'+(media?'<button data-a="irepeat">Repetir ×2</button>':'')+(c.type==='video'?'<button data-a="ifreeze">Congelar quadro</button><button data-a="icover">Salvar capa</button>':'')+'</div>':'');
  el.innerHTML=h;sheet(el,insOpen);
 }
 function syncInsp(){
  var c=cur();if(!c){return}
  $$('[data-insp] [data-p]').forEach(function(e){
   if(document.activeElement===e)return;
   var path=e.dataset.p,v=path.split('.').reduce(function(o,k){return o==null?o:o[k]},c);
   if(e.dataset.t==='pct')v=Math.round(v*100);else if(e.dataset.t==='vol')v=Math.round(v*100);else if(e.dataset.t==='b'){e.checked=!!v;return}
   if(v==null)v='';if(e.type==='color'&&!/^#[0-9a-f]{6}$/i.test(v))return;
   e.value=v;var o=host.querySelector('[data-insp] output[data-o="'+path+'"]');if(o)o.textContent=v;
  });
 }
 function applyField(e){
  var c=cur(),path=e.dataset.p;if(!c||!path)return;
  var v=e.type==='checkbox'?e.checked:e.value,t=e.dataset.t;
  if(t==='n'||t==='pct'||t==='vol'){v=Number(v);if(!isFinite(v))return;if(t==='pct')v/=100;if(t==='vol')v/=100}
  else if(t==='s'&&(path==='speed'||path==='text.weight'))v=Number(v);
  if(path==='speed')v=Number(v);
  var o={};o[path]=v;
  if(path.indexOf('fx.')===0&&path!=='fx.preset')o['fx.preset']='';
  C.patch(c.id,o,{key:'insp:'+c.id+':'+path,label:'Propriedade'});
  var out=host.querySelector('output[data-o="'+path+'"]');if(out)out.textContent=t==='pct'||t==='vol'?Math.round(v*100):v;
 }
 on($('[data-insp]'),'input',function(e){if(e.target.dataset.p)applyField(e.target)});
 on($('[data-insp]'),'change',function(e){if(e.target.dataset.p&&(e.target.tagName==='SELECT'||e.target.type==='checkbox')&&e.target.dataset.p==='mask.kind')renderInsp()});
 on($('[data-panel]'),'input',function(e){
  var t=e.target;
  if(t.dataset.p)return applyField(t);
  if(t.matches&&t.matches('[data-bg]'))C.setProject({bg:t.value},{key:'bg',label:'Fundo'});
 });

 /* ---------- camadas ---------- */
 var dragId=null;
 function renderLayers(){
  var el=$('[data-ly]'),p=P.current;if(!p||!el)return;
  var vis=P.visualClips().reverse(),aud=P.clips().filter(function(c){return c.type==='audio'}),id=S.Sel.get();
  function row(c){return'<div class="lrow'+(c.id===id?' on':'')+'" draggable="'+(c.type==='audio'?'false':'true')+'" data-lid="'+esc(c.id)+'"><button class="nm" data-lsel="'+esc(c.id)+'">'+({image:'🖼',video:'🎞',text:'T',shape:'◆',audio:'♪'}[c.type])+' <span>'+esc(c.name)+'</span></button>'
   +'<button class="sq'+(c.visible?'':' off')+'" data-lact="vis" data-id="'+esc(c.id)+'" aria-label="Mostrar ou ocultar">👁</button><button class="sq'+(c.locked?'':' off')+'" data-lact="lock" data-id="'+esc(c.id)+'" aria-label="Travar">🔒</button>'
   +(c.type==='audio'?'':'<button class="sq" data-lact="up" data-id="'+esc(c.id)+'" aria-label="Subir">↑</button><button class="sq" data-lact="down" data-id="'+esc(c.id)+'" aria-label="Descer">↓</button>')+'</div>'}
  el.innerHTML=(vis.length||aud.length)?'<div style="padding-top:6px">'+vis.map(row).join('')+aud.map(row).join('')+'</div>':'<p class="hint" style="padding:12px">Nenhuma camada ainda.</p>';
 }
 on($('[data-ly]'),'click',function(e){
  var b=e.target.closest('[data-lsel]');if(b)return S.Sel.set(b.dataset.lsel);
  b=e.target.closest('[data-lact]');if(!b)return;
  var id=b.dataset.id,f=P.findClip(id);if(!f)return;
  if(b.dataset.lact==='vis')C.patch(id,{visible:!f.clip.visible},{label:'Visibilidade'});
  if(b.dataset.lact==='lock')C.patch(id,{locked:!f.clip.locked},{label:'Bloqueio'});
  if(b.dataset.lact==='up')C.reorder(id,'up');if(b.dataset.lact==='down')C.reorder(id,'down');
 });
 on($('[data-ly]'),'dragstart',function(e){var r=e.target.closest('[data-lid]');if(!r)return;dragId=r.dataset.lid;try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragId)}catch(x){}});
 on($('[data-ly]'),'dragover',function(e){var r=e.target.closest('[data-lid]');if(!r||!dragId)return;e.preventDefault();$$('.lrow.over').forEach(function(x){x.classList.remove('over')});r.classList.add('over')});
 on($('[data-ly]'),'drop',function(e){
  var r=e.target.closest('[data-lid]');if(!r||!dragId)return;e.preventDefault();
  var tid=r.dataset.lid,from=dragId;dragId=null;if(tid===from)return;
  var list=P.visualClips();var fi=-1,ti=-1;list.forEach(function(c,i){if(c.id===from)fi=i;if(c.id===tid)ti=i});
  if(fi<0||ti<0)return;var m=list.splice(fi,1)[0];list.splice(ti,0,m);
  C.batch('Ordem das camadas',function(){list.forEach(function(c,i){if(c.z!==i+1)C.patch(c.id,{z:i+1})})});
 });
 on($('[data-ly]'),'dragend',function(){dragId=null;$$('.lrow.over').forEach(function(x){x.classList.remove('over')})});

 /* ---------- ações ---------- */
 function addText(o){
  var c=C.addClip(Object.assign({type:'text',name:'Texto',x:P.current.width/2,y:P.current.height/2,start:T.t},o||{}));
  S.Sel.set(c.id);insOpen=true;renderInsp();return c;
 }
 function addShape(kind){
  var W=P.current.width,H=P.current.height,s=Math.round(Math.min(W,H)*.35),spec={type:'shape',name:kind==='rect'?'Retângulo':kind==='ellipse'?'Círculo':'Linha',x:W/2,y:H/2,start:T.t,w:kind==='line'?Math.round(W*.6):s,h:s,shape:{kind:kind,fill:kind==='line'?'':'#d4af37',stroke:kind==='line'?'#d4af37':'#000000',strokeWidth:kind==='line'?12:0,radius:0}};
  var c=C.addClip(spec);S.Sel.set(c.id);
 }
 function fitAll(){
  var p=P.current;C.batch('Ajustar à tela',function(){P.clips().forEach(function(c){if(c.type==='image'||c.type==='video')C.patch(c.id,{x:p.width/2,y:p.height/2,scale:Math.max(p.width/c.w,p.height/c.h)})})});
 }
 function setSize(w,h){w=Math.round(w);h=Math.round(h);if(!(w>=16&&h>=16&&w<=8192&&h<=8192)){toast('Tamanho inválido (16 a 8192).');return}C.resize(w,h);renderPanel();renderInsp()}
 function aspect(r){
  var p=P.current;if(!r)return;
  if(CV.view&&CV.view.cropping){CV.view.cropBegin(r);return}
  var w=p.width,h=p.height;if(w/h>r)w=Math.round(h*r);else h=Math.round(w/r);
  C.resize(P.even(w),P.even(h));renderPanel();
 }
 function act(a,b){
  var p=P.current,c=cur(),id=c&&c.id;
  switch(a){
   case 'back':return S.Studio.requestClose();
   case 'undo':C.undo();return;case 'redo':C.redo();return;
   case 'save':return P.save({thumb:true}).then(function(){toast('Projeto salvo neste aparelho ✓')},function(e){toast(e.message)});
   case 'projects':return openProjects();
   case 'preview':return setPreview(true);case 'prevx':return setPreview(false);
   case 'export':return openExport();
   case 'zin':CV.view&&CV.view.zoomBy(1.25);return;case 'zout':CV.view&&CV.view.zoomBy(.8);return;case 'zfit':CV.view&&CV.view.fit();return;
   case 'full':if(host.requestFullscreen)host.requestFullscreen().catch(function(){});return;
   case 'import':return pick('image/*,video/*,audio/*,.mp4,.mov,.webm,.mp3,.m4a,.wav,.ogg',function(f){importAndAdd(f)});
   case 'impvideo':if(pickVideoNative())return;return pick('video/*,.mp4,.mov,.webm,.3gp',function(f){importAndAdd(f)});
   case 'impaudio':return pick('audio/*,.mp3,.m4a,.wav,.ogg',function(f){importAndAdd(f)});
   case 'assetdup':if(lastAsset)M.duplicateAsset(lastAsset).then(renderPanel,function(e){toast(e.message)});else toast('Toque numa mídia primeiro.');return;
   case 'assetdel':if(!lastAsset)return toast('Toque numa mídia primeiro.');M.removeAsset(lastAsset).then(function(ok){toast(ok?'Mídia removida.':'Esta mídia está em uso. Exclua os clipes que a usam antes.');if(ok)lastAsset=null;renderPanel()});return;
   case 'addtext':return addText();
   case 'tx-title':return addText({name:'Título',text:{content:'TÍTULO',size:160,weight:900,stroke:'#000000',strokeWidth:6}});
   case 'tx-cap':return addText({name:'Legenda',y:Math.round(p.height*.88),text:{content:'Legenda',size:64,weight:700,stroke:'#000000',strokeWidth:4}});
   case 'tx-box':return addText({name:'Destaque',text:{content:'Destaque',size:90,weight:800,color:'#04161a',bg:'#1fd8ee',bgPad:28}});
   case 'sh-rect':return addShape('rect');case 'sh-ellipse':return addShape('ellipse');case 'sh-line':return addShape('line');
   case 'fxreset':{var t=fxTarget();if(t)C.patch(t.id,{fx:P.clone(P.FX_DEF)},{label:'Redefinir efeitos'});renderPanel();return}
   case 'cropgo':if(CV.view)CV.view.cropBegin(0);renderPanel();return;
   case 'cropok':if(CV.view&&CV.view.cropping){CV.view.cropApply();renderPanel()}else toast('Inicie o recorte primeiro.');return;
   case 'cropno':if(CV.view)CV.view.cropEnd();renderPanel();return;
   case 'setsize':return setSize(Number($('[data-pw]').value),Number($('[data-ph]').value));
   case 'isize':return setSize(Number($('[data-iw]').value),Number($('[data-ih]').value));
   case 'rot90':C.rotate90();return;case 'fitall':return fitAll();
   case 'flip':if(c)C.patch(id,{flip:c.flip*-1},{label:'Espelhar'});return;
   case 'isplit':if(c){var n=C.split(id,T.t);if(n)S.Sel.set(n.id);else toast('Posicione o playhead dentro do clipe.')}return;
   case 'idup':if(c){var d=C.duplicate(id);if(d)S.Sel.set(d.id)}return;
   case 'idel':if(c)C.remove(id);return;
   case 'ilock':if(c)C.patch(id,{locked:!c.locked},{label:'Bloqueio'});renderInsp();return;
   case 'ihide':if(c)C.patch(id,{visible:!c.visible},{label:'Visibilidade'});renderInsp();return;
   case 'ztop':C.reorder(id,'top');return;case 'zup':C.reorder(id,'up');return;case 'zdown':C.reorder(id,'down');return;case 'zbot':C.reorder(id,'bottom');return;
   case 'tbgoff':if(c)C.patch(id,{'text.bg':''});renderInsp();return;
   case 'tstrokeoff':if(c)C.patch(id,{'text.stroke':'','text.strokeWidth':0});renderInsp();return;
   case 'tgrad':if(c)C.patch(id,{'text.gradient':c.text.gradient?null:['#1fd8ee','#dc548e']});return;
   case 'ireplace':if(!c)return;return pick(c.type==='image'?'image/*':c.type==='video'?'video/*':'audio/*',function(f){M.replace(id,f[0]).then(function(){toast('Mídia substituída ✓');renderPanel();renderInsp()},function(e){toast(e.message)})});
   case 'irepeat':if(c){C.repeat(id,2);toast('Clipe repetido.')}return;
   case 'ifreeze':return freeze(c);
   case 'icover':return cover(c);
   case 'insp':insOpen=!insOpen;renderInsp();return;
   case 'pclose':panOpen=false;sheet($('[data-panel]'),false);return;
   case 'iclose':insOpen=false;sheet($('[data-insp]'),false);return;
  }
 }
 function frameBlob(c,t){
  return M.url(c.asset).then(function(u){return new Promise(function(ok,no){
   var v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
   var kill=function(){try{v.removeAttribute('src');v.load()}catch(e){}};
   v.onloadeddata=function(){v.onseeked=function(){var cv=document.createElement('canvas');cv.width=v.videoWidth;cv.height=v.videoHeight;cv.getContext('2d').drawImage(v,0,0);kill();cv.toBlob(function(b){cv.width=cv.height=1;b?ok(b):no(new Error('Falha ao capturar o quadro.'))},'image/png')};v.currentTime=Math.max(0,c.in+(t-c.start)*c.speed)};
   v.onerror=function(){kill();no(new Error('Não foi possível ler o vídeo.'))};v.src=u;
  })});
 }
 function freeze(c){
  if(!c||c.type!=='video')return;if(!(T.t>c.start+.1&&T.t<c.start+c.duration-.1))return toast('Posicione o playhead dentro do vídeo.');
  var t=T.t;toast('Capturando quadro…');
  frameBlob(c,t).then(function(b){return M.importFile(new File([b],'quadro-congelado.png',{type:'image/png'}))}).then(function(a){var f=C.freeze(c.id,t,a.id,2);if(f)S.Sel.set(f.id);else toast('Não foi possível congelar aqui.')}).catch(function(e){toast(e.message)});
 }
 function cover(c){
  if(!c||c.type!=='video')return;var t=clamp(T.t,c.start,c.start+c.duration);
  frameBlob(c,t).then(function(b){return R.save(b,(c.name||'capa')+'-capa.png')}).then(function(){toast('Capa exportada ✓')},function(e){toast(e.message)});
 }
 on(host,'click',function(e){
  var b=e.target.closest('[data-a]');if(b&&host.contains(b)&&!b.disabled)return act(b.dataset.a);
  b=e.target.closest('[data-tool]');if(b)return setTool(b.dataset.tool);
  b=e.target.closest('[data-bt]');if(b){btab=b.dataset.bt;$$('[data-bt]').forEach(function(x){x.classList.toggle('on',x===b)});$('[data-tl]').hidden=btab!=='tl';$('[data-ly]').hidden=btab!=='ly';if(btab==='ly')renderLayers();return}
  b=e.target.closest('[data-asset]');if(b){lastAsset=b.dataset.asset;var a=P.asset(lastAsset);if(a)try{var cl=M.addToProject(a);S.Sel.set(cl.id)}catch(x){toast(x.message)}return}
  b=e.target.closest('[data-preset]');if(b){var t=fxTarget();if(!t)return toast('Selecione uma foto, vídeo ou texto.');C.patch(t.id,{fx:E.applyPreset(t.fx,b.dataset.preset)},{label:'Filtro'});renderPanel();return}
  b=e.target.closest('[data-asp]');if(b)return aspect(Number(b.dataset.asp));
 });
 on(host,'pointerdown',function(e){var b=e.target.closest('[data-a="compare"]');if(b&&CV.view)CV.view.setCompare(true)});
 ['pointerup','pointercancel','pointerleave'].forEach(function(n){on(host.querySelector('[data-a="compare"]'),n,function(){if(CV.view)CV.view.setCompare(false)})});
 on($('[data-insp]'),'change',function(e){
  var t=e.target;
  if(t.matches('[data-pn]'))C.setProject({name:t.value},{label:'Nome'});
  if(t.matches('[data-pfps]'))C.setProject({fps:Number(t.value)},{label:'FPS'});
 });
 on($('[data-name]'),'input',function(e){C.setProject({name:e.target.value},{key:'name',label:'Nome'})});

 /* ---------- prévia ---------- */
 function setPreview(v){
  host.classList.toggle('prev',!!v);
  if(v){T.seek(0);T.play()}else T.pause();
  if(CV.view)CV.view.requestPaint();
 }

 /* ---------- diálogos ---------- */
 function dialog(inner){var bg=document.createElement('div');bg.className='dlg-bg';bg.innerHTML='<div class="dlg" role="dialog" aria-modal="true">'+inner+'</div>';host.appendChild(bg);return bg}
 function openProjects(){
  var d=dialog('<h3>Projetos neste aparelho</h3><div data-pl><p class="hint">Carregando…</p></div><div class="row"><button data-x="new">Novo projeto</button><button data-x="close">Fechar</button></div>');
  function load(){
   P.list().then(function(a){
    var box=d.querySelector('[data-pl]');
    box.innerHTML=a.length?a.map(function(x){var dt=x.updatedAt?new Date(x.updatedAt).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
     return'<div class="lrow"><button class="nm" data-open="'+esc(x.id)+'" style="min-height:56px">'+(x.thumbnail?'<img alt="" src="'+esc(x.thumbnail)+'" style="width:34px;height:48px;object-fit:cover;border-radius:5px">':'')+'<span><b>'+esc(x.name)+'</b><br><small style="color:#9aa6b6">'+esc(dt)+(x.legacy?' · formato antigo (migra ao abrir)':'')+'</small></span></button><button class="sq" data-del="'+esc(x.id)+'" aria-label="Excluir projeto">🗑</button></div>'}).join(''):'<p class="hint">Nenhum projeto salvo ainda.</p>';
   }).catch(function(e){d.querySelector('[data-pl]').innerHTML='<p class="err">'+esc(e.message)+'</p>'});
  }
  load();
  d.addEventListener('click',function(e){
   var b=e.target.closest('[data-x],[data-open],[data-del]');if(!b){if(e.target===d)d.remove();return}
   if(b.dataset.x==='close')d.remove();
   if(b.dataset.x==='new'){S.Studio.newProject();d.remove()}
   if(b.dataset.open)P.open(b.dataset.open).then(function(){d.remove();refreshAll()},function(x){toast(x.message)});
   if(b.dataset.del&&confirm('Excluir este projeto e suas mídias deste aparelho?'))P.remove(b.dataset.del).then(load);
  });
 }
 function openExport(){
  var p=P.current,cap=R.capabilities(),hasMov=P.clips().some(function(c){return c.type==='video'||c.type==='audio'}),hasAud=P.clips().some(function(c){return c.type==='audio'||c.type==='video'});
  var st={kind:hasMov?'video':'image',w:p.width,h:p.height,fps:30,bench:null};
  var d=dialog('<h3>Exportar</h3><div data-body></div>');
  var body=d.querySelector('[data-body]'),job=null,result=null;
  function sizeFor(pr){
   if(!pr)return{w:p.width,h:p.height};
   var ar=p.width/p.height,s=Math.min(pr.w/p.width,pr.h/p.height),w=Math.round(p.width*s),h=Math.round(p.height*s);
   var big=Math.max(pr.w,pr.h);if(ar>=1){w=Math.min(w,big)}return{w:P.even(w),h:P.even(h)};
  }
  function draw(){
   var vid=st.kind==='video',fmts=vid?[['mp4','MP4'+(cap.mp4?'':' (indisponível)')],['webm','WebM'+(cap.webm?'':' (indisponível)')]]:[['image/png','PNG'],['image/jpeg','JPEG'],['image/webp','WebP'+(cap.webp?'':' (indisponível)')]];
   if(!st.fmt||!fmts.some(function(f){return f[0]===st.fmt}))st.fmt=vid?(cap.mp4?'mp4':'webm'):'image/png';
   var v=R.validate({kind:st.kind,width:st.w,height:st.h,type:st.fmt,format:st.fmt,from:st.from!=null?st.from:0,to:st.to!=null?st.to:p.duration,audio:st.audio!==false&&hasAud,estimateBytes:(st.br||5)*1e6/8*((st.to!=null?st.to:p.duration)-(st.from||0))});
   var fpsOk=st.bench?st.bench.fps:[24,30];
   body.innerHTML='<div class="row"><button data-k="image" class="'+(!vid?'on':'')+'">Imagem</button><button data-k="video" class="'+(vid?'on':'')+'">Vídeo</button></div>'
   +'<label class="f">Preset<select data-pre><option value="">Projeto atual ('+p.width+'×'+p.height+')</option>'+R.PRESETS.map(function(x){return'<option value="'+x.id+'"'+(st.pre===x.id?' selected':'')+'>'+esc(x.name)+' · '+x.w+'×'+x.h+'</option>'}).join('')+'</select></label>'
   +'<div class="f2"><label class="f">Largura<input type="number" data-w value="'+st.w+'"></label><label class="f">Altura<input type="number" data-h value="'+st.h+'"></label></div>'
   +'<label class="f">Formato<select data-fmt>'+fmts.map(function(f){return'<option value="'+f[0]+'"'+(f[0]===st.fmt?' selected':'')+'>'+f[1]+'</option>'}).join('')+'</select></label>'
   +(vid?'<div class="f2"><label class="f">FPS<select data-fps>'+[24,30,60].map(function(f){return'<option value="'+f+'"'+(f===st.fps?' selected':'')+(fpsOk.indexOf(f)<0?' disabled':'')+'>'+f+(fpsOk.indexOf(f)<0?' (acima da capacidade medida)':'')+'</option>'}).join('')+'</select></label><label class="f">Qualidade<select data-br>'+[[2,'Baixa · 2 Mbps'],[5,'Média · 5 Mbps'],[10,'Alta · 10 Mbps']].map(function(q){return'<option value="'+q[0]+'"'+((st.br||5)===q[0]?' selected':'')+'>'+q[1]+'</option>'}).join('')+'</select></label></div>'
    +'<div class="f2"><label class="f">De (s)<input type="number" step=".1" min="0" data-from value="'+(st.from||0)+'"></label><label class="f">Até (s)<input type="number" step=".1" data-to value="'+(st.to!=null?st.to:Math.round(p.duration*10)/10)+'"></label></div>'
    +(hasAud?'<label class="f"><span><input type="checkbox" data-aud'+(st.audio!==false?' checked':'')+'> Incluir áudio</span></label>':'')
    :'<label class="f">Qualidade <output>'+Math.round((st.q||.92)*100)+'%</output><input type="range" data-q min="40" max="100" value="'+Math.round((st.q||.92)*100)+'"></label><label class="f"><span><input type="checkbox" data-tr'+(st.tr?' checked':'')+'> Fundo transparente (PNG/WebP)</span></label><p class="hint">Exporta o quadro no playhead ('+fmtT(T.t)+').</p>')
   +v.errors.map(function(m){return'<div class="err">⚠ '+esc(m)+'</div>'}).join('')+v.warns.map(function(m){return'<div class="warn">• '+esc(m)+'</div>'}).join('')
   +(vid&&!cap.mp4&&cap.webm?'<div class="warn">• MP4 não está disponível neste aparelho; o WebM será usado.</div>':'')
   +'<p class="hint">O original nunca é alterado: a exportação gera um arquivo novo.</p>'
   +'<div class="bar" data-bar hidden><i></i></div><div class="hint" data-msg></div>'
   +'<div class="row" data-btns><button data-x="close">Fechar</button><button class="pri" data-x="go"'+(v.ok?'':' disabled')+'>Exportar</button></div>';
  }
  function run(){
   var msg=body.querySelector('[data-msg]'),bar=body.querySelector('[data-bar]'),btns=body.querySelector('[data-btns]');
   bar.hidden=false;
   if(st.kind==='image'){
    msg.textContent='Gerando imagem…';
    R.exportImage({width:st.w,height:st.h,type:st.fmt,quality:st.q||.92,transparent:!!st.tr}).then(function(r){done(r)},function(e){msg.textContent=e.message;bar.hidden=true});return;
   }
   btns.innerHTML='<button data-x="cancel">Cancelar exportação</button>';
   msg.textContent='Gravando em tempo real… mantenha esta tela aberta.';
   job=R.exportVideo({format:st.fmt,width:st.w,height:st.h,fps:st.fps,bitrate:st.br||5,audio:st.audio!==false&&hasAud,from:st.from||0,to:st.to!=null?st.to:p.duration},{onProgress:function(x){var i=bar.querySelector('i');if(i)i.style.width=Math.round(x*100)+'%'}});
   job.promise.then(function(r){job=null;done(r)},function(e){job=null;bar.hidden=true;msg.textContent=e.cancelled?'Exportação cancelada.':e.message;btns.innerHTML='<button data-x="close">Fechar</button><button class="pri" data-x="back">Voltar</button>'});
  }
  function done(r){
   result=r;var name=(p.name||'darkwall')+(r.fps?'-editado':'')+'.'+r.ext,msg=body.querySelector('[data-msg]'),btns=body.querySelector('[data-btns]');
   body.querySelector('[data-bar] i').style.width='100%';
   var canApply=R.isNative()&&r.mime==='video/mp4'&&r.blob.size<=R.NATIVE_MAX;
   msg.innerHTML='<b>Pronto:</b> '+esc(name)+' · '+(r.blob.size/1048576).toFixed(2)+' MB<br>'+(r.mime==='video/mp4'?(R.isNative()?(canApply?'Este MP4 pode ser aplicado como wallpaper animado.':'Acima de 40 MB: o Android não aplica nem salva pelo app. Reduza a qualidade.'):'Aplicar como plano de fundo exige o app Android.'):r.fps?'Aplicar como plano de fundo exige MP4 (o aparelho gerou '+r.ext.toUpperCase()+').':'O app Android não tem função validada para aplicar imagem como plano de fundo; use Salvar.');
   btns.innerHTML='<button data-x="close">Fechar</button><button data-x="share">Compartilhar</button><button data-x="save">Salvar</button><button class="pri" data-x="apply"'+(canApply?'':' disabled')+'>Aplicar como fundo</button>';
   d._name=name;
  }
  draw();
  if(st.kind==='video')try{st.bench=R.benchmark(p,Math.min(st.w,1080),Math.min(st.h,Math.round(1080*st.h/st.w)));draw()}catch(e){}
  function recalc(){var s=sizeFor(R.PRESETS.filter(function(x){return x.id===st.pre})[0]);st.w=s.w;st.h=s.h}
  d.addEventListener('input',function(e){var t=e.target;
   if(t.matches('[data-q]')){st.q=Number(t.value)/100;var o=t.parentNode.querySelector('output');if(o)o.textContent=t.value+'%'}
   if(t.matches('[data-w]'))st.w=Math.round(Number(t.value));if(t.matches('[data-h]'))st.h=Math.round(Number(t.value));
   if(t.matches('[data-from]'))st.from=Number(t.value);if(t.matches('[data-to]'))st.to=Number(t.value);
  });
  d.addEventListener('change',function(e){var t=e.target;
   if(t.matches('[data-pre]')){st.pre=t.value;recalc()}
   if(t.matches('[data-fmt]'))st.fmt=t.value;if(t.matches('[data-fps]'))st.fps=Number(t.value);if(t.matches('[data-br]'))st.br=Number(t.value);
   if(t.matches('[data-aud]'))st.audio=t.checked;if(t.matches('[data-tr]'))st.tr=t.checked;
   draw();
  });
  d.addEventListener('click',function(e){
   var b=e.target.closest('[data-k],[data-x]');if(!b)return;
   if(b.dataset.k){st.kind=b.dataset.k;st.fmt='';draw();if(st.kind==='video'&&!st.bench)try{st.bench=R.benchmark(p,Math.min(st.w,1080),Math.min(st.h,Math.round(1080*st.h/st.w)));draw()}catch(x){}return}
   var x=b.dataset.x;
   if(x==='close'){if(job)job.cancel();d.remove();exp=null}
   if(x==='back')draw();
   if(x==='go')run();
   if(x==='cancel'&&job)job.cancel();
   if(x==='save'&&result)R.save(result.blob,d._name).then(function(h){body.querySelector('[data-msg]').textContent=h==='native'?'Salvo em Downloads > DarkWall Studio ✓':'Arquivo salvo/baixado ✓'},function(er){body.querySelector('[data-msg]').textContent='Não foi possível salvar: '+er.message});
   if(x==='share'&&result)R.save(result.blob,d._name,{share:true}).then(function(h){body.querySelector('[data-msg]').textContent=h==='share'?'Enviado ao menu de compartilhamento ✓':'Este aparelho não compartilha arquivos direto; o arquivo foi salvo.'},function(er){body.querySelector('[data-msg]').textContent=er&&er.name==='AbortError'?'Compartilhamento cancelado.':'Falha: '+er.message});
   if(x==='apply'&&result)R.applyWallpaper(result.blob).then(function(){body.querySelector('[data-msg]').textContent='Enviado ao Android. Confirme a tela de aplicação do wallpaper.'},function(er){body.querySelector('[data-msg]').textContent=er.message});
  });
  exp={cancel:function(){if(job)job.cancel();d.remove()}};
 }
 function askClose(why){
  return new Promise(function(ok){
   var d=dialog('<h3>Alterações não salvas</h3><p class="hint">Há alterações ainda não gravadas neste aparelho.</p>'+(why?'<p class="err">'+esc(why)+'</p>':'')+'<div class="row"><button data-x="cancel">Cancelar</button><button data-x="discard">Descartar</button><button class="pri" data-x="save">Salvar</button></div>');
   d.addEventListener('click',function(e){var b=e.target.closest('[data-x]');if(!b)return;d.remove();ok(b.dataset.x)});
  });
 }

 /* ---------- sincronização ---------- */
 function refreshAll(){renderPanel();renderInsp();renderLayers();hdr()}
 function hdr(){
  var p=P.current;if(!p)return;
  var nm=$('[data-name]');if(nm&&document.activeElement!==nm)nm.value=p.name;
  var hs=S.History.state;$('[data-a="undo"]').disabled=!hs.undo;$('[data-a="redo"]').disabled=!hs.redo;
  $('[data-empty]').classList.toggle('on',P.clips().length===0);
 }
 on(root,'dwstudio:selection',function(){renderInsp();if(btab==='ly')renderLayers();if(tool==='filters'||tool==='effects')renderPanel();hdr()});
 on(root,'dwstudio:project',refreshAll);
 var chT=0;
 on(root,'dwstudio:change',function(e){
  hdr();syncInsp();
  var d=e.detail||{};if(!cur()&&d.structure&&!(tool==='none'))renderInsp();
  if(d.structure){clearTimeout(chT);chT=setTimeout(function(){if(btab==='ly')renderLayers();if(tool==='media'||tool==='audio')renderPanel();},60)}
 });
 on(root,'dwstudio:history',function(){hdr();syncInsp();if(btab==='ly')renderLayers()});
 on(root,'dwstudio:savestate',function(e){var s=e.detail.state,el=$('[data-ss]');if(!el)return;el.className='st-ss'+(s==='error'?' err':'');el.textContent={saving:'Salvando…',saved:'Salvo ✓',pending:'Alterado',error:'Erro ao salvar',idle:''}[s]||'';if(s==='error')el.title=e.detail.message||''});
 on(root,'dwstudio:warn',function(e){toast(e.detail.message)});
 on(root,'dwstudio:error',function(e){toast(e.detail.message)});
 on(root,'dwstudio:editrequest',function(e){insOpen=true;renderInsp();var t=host.querySelector('[data-insp] textarea,[data-insp] input[type=text]');if(t)setTimeout(function(){t.focus()},30)});
 on(root,'dwstudio:cropstate',function(){if(tool==='crop')renderPanel()});
 on(root,'dwstudio:migrated',function(e){var d=e.detail;toast(d.failed&&d.failed.length?'Alguns projetos antigos não migraram; os originais foram preservados.':d.ok+' projeto(s) antigo(s) migrado(s) ✓')});
 /* atalhos */
 on(document,'keydown',function(e){
  if(!host.isConnected)return;
  var tg=e.target,typing=tg&&(tg.tagName==='INPUT'&&tg.type!=='range'&&tg.type!=='checkbox'||tg.tagName==='TEXTAREA'||tg.tagName==='SELECT'||tg.isContentEditable);
  var k=e.key,mod=e.ctrlKey||e.metaKey;
  if(mod&&(k==='z'||k==='Z')){e.preventDefault();e.shiftKey?C.redo():C.undo();return}
  if(mod&&(k==='y'||k==='Y')){e.preventDefault();C.redo();return}
  if(typing||host.querySelector('.dlg-bg'))return;
  if(k===' '){e.preventDefault();T.toggle();return}
  if(host.classList.contains('prev')&&k==='Escape'){setPreview(false);return}
  var c=cur();if(!c)return;
  if(k==='Delete'||k==='Backspace'){e.preventDefault();C.remove(c.id)}
  else if(mod&&(k==='d'||k==='D')){e.preventDefault();var n=C.duplicate(c.id);if(n)S.Sel.set(n.id)}
  else if(k==='s'||k==='S'){var b=C.split(c.id,T.t);if(b)S.Sel.set(b.id)}
  else if(k.indexOf('Arrow')===0&&c.type!=='audio'&&!c.locked){e.preventDefault();var st=e.shiftKey?20:2;C.patch(c.id,{x:c.x+(k==='ArrowRight'?st:k==='ArrowLeft'?-st:0),y:c.y+(k==='ArrowDown'?st:k==='ArrowUp'?-st:0)},{key:'nudge:'+c.id,label:'Mover'})}
 });
 /* montagem */
 var view=CV.mount($('[data-host]')),tl=T.mount($('[data-tl]'));
 setTool('media');panOpen=false;sheet($('[data-panel]'),false);refreshAll();
 return{
  askClose:askClose,toast:toast,refresh:refreshAll,
  destroy:function(){
   if(exp)exp.cancel();exp=null;clearTimeout(chT);clearTimeout(toastT);
   off.forEach(function(f){f()});off=[];CV.unmount();T.unmount();host.innerHTML='';
  }
 };
}
S.UI={_v:1,build:build,esc:esc};
})(window);
