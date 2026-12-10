/* DarkWall Studio — editor visual de imagem, toque, mouse e teclado */
(function(root){
'use strict';
var S=root.DWS;if(!S)return;
var app=null,canvas=null,stage=null,side=null,selected=null,original=false,previewScale=1,tool='select',drag=null,cropRect=null,cropStart=null,cropRatio='free',projectsCache=[],lastFocus=null,renderQueued=false,pendingImageExport=null;
var $=function(q){return app&&app.querySelector(q)};
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
var layer=function(){return S.layerById(selected)};
var msg=function(t){var e=$('[data-msg]');if(e)e.textContent=t||''};
var TYPES={image:'Foto',text:'Texto',rect:'Retângulo',circle:'Círculo',ellipse:'Elipse',line:'Linha'};
var css='#dws{position:fixed;inset:0;z-index:9500;display:none;flex-direction:column;background:#0d0f14;color:#f3f5f8;font:13px/1.45 Inter,system-ui,-apple-system,Segoe UI,sans-serif;--a:#36d6e7;--p:#171b23;--p2:#202631;--line:#303846;--mut:#9aa5b4;overscroll-behavior:contain}'+
'#dws.on{display:flex}#dws *{box-sizing:border-box}#dws button,#dws input,#dws select,#dws textarea{font:inherit}#dws button{border:1px solid var(--line);border-radius:9px;background:var(--p2);color:#f3f5f8;padding:8px 10px;cursor:pointer}'+
'#dws button:hover{border-color:var(--a)}#dws button:disabled{opacity:.4;cursor:not-allowed}#dws button.primary{background:var(--a);border-color:var(--a);color:#061317;font-weight:800}#dws button.active{border-color:var(--a);color:var(--a);background:#173039}'+
'#dws .top{display:flex;flex-direction:column;gap:5px;padding:7px 12px;background:#141820;border-bottom:1px solid var(--line);z-index:2}#dws .top-main,#dws .top-actions{display:flex;align-items:center;gap:7px;min-height:35px}#dws .top-main [data-name]{flex:1;max-width:220px}#dws .brand{font-weight:900;letter-spacing:1.5px;margin-left:auto;white-space:nowrap}#dws .brand i{color:var(--a);font-style:normal}'+
'#dws input,#dws select,#dws textarea{background:#0d1118;border:1px solid var(--line);border-radius:8px;color:#f4f6f8;padding:8px;min-width:0}#dws [data-name]{width:150px}#dws .grow{flex:1}#dws .status{color:var(--mut);font-size:12px;min-width:60px}'+
'#dws .workspace{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 310px;grid-template-rows:auto minmax(0,1fr)}#dws .tools{grid-column:1;grid-row:1;display:flex;flex-direction:row;gap:7px;padding:8px 10px;background:#141820;border-bottom:1px solid var(--line);overflow-x:auto;overflow-y:hidden}#dws .tools button{flex:0 0 auto;min-width:76px;padding:7px 10px;font-size:11px;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:6px}#dws .tools{flex-direction:column;align-items:stretch}#dws .tool-tabs{display:flex;gap:14px;overflow-x:auto;white-space:nowrap;border-bottom:1px solid var(--line)}#dws .tool-tabs button{background:transparent;border:0;border-radius:0;color:var(--mut);padding:7px 4px;border-bottom:3px solid transparent}#dws .tool-tabs button.active{color:#fff;border-bottom-color:var(--a)}#dws .tool-actions,.filter-strip{display:flex;gap:8px;overflow-x:auto;min-height:64px}#dws .tool-actions[hidden],#dws .filter-strip[hidden]{display:none}#dws .filter-strip button{flex:0 0 76px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:5px 3px;background:#111720;border:1px solid #293544;border-radius:11px;font-size:10px;color:#dbe4ed}#dws .filter-strip button.active{border-color:var(--a);background:#102a32;color:#fff}#dws .filter-thumb{display:block;width:64px;height:46px;border-radius:8px;border:2px solid #3b4656;background:linear-gradient(135deg,#142032,#20c8dc 48%,#e14b83);background-size:cover;background-position:center}#dws .filter-strip button.active .filter-thumb{border:3px solid var(--a);box-shadow:0 0 12px #36d6e755}#dws .f-cinema{filter:contrast(1.25) saturate(.85)}#dws .f-vintage{filter:sepia(.5)}#dws .f-mono{filter:grayscale(1)}#dws .f-cyber{filter:hue-rotate(65deg) saturate(1.5)}#dws .f-warm{filter:sepia(.2) saturate(1.3)}#dws .f-cool{filter:hue-rotate(25deg)}#dws .f-dramatic{filter:contrast(1.5) brightness(.85)}#dws aside details{border-bottom:1px solid var(--line);padding:9px 0}#dws aside summary{cursor:pointer;color:#dbe3ec;font-weight:700;list-style:none}#dws aside summary::-webkit-details-marker{display:none}#dws aside summary:after{content:"＋";float:right;color:var(--a)}#dws aside details[open] summary:after{content:"−"}#dws aside details .detail-body{padding-top:8px}'+
'#dws .stage{grid-column:1;grid-row:2;position:relative;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;overflow:auto;padding:22px;background-color:#10141b;background-image:linear-gradient(45deg,#171c25 25%,transparent 25%),linear-gradient(-45deg,#171c25 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#171c25 75%),linear-gradient(-45deg,transparent 75%,#171c25 75%);background-size:22px 22px;background-position:0 0,0 11px,11px -11px,-11px 0}#dws canvas{display:block;flex:0 0 auto;max-width:none;box-shadow:0 18px 50px #0009;touch-action:none;user-select:none}#dws aside{grid-column:2;grid-row:1 / 3;min-width:0;overflow:auto;background:#141820;border-left:1px solid var(--line);padding:12px}'+
'#dws .section{border-bottom:1px solid var(--line);padding:0 0 13px;margin:0 0 13px}#dws h3{font-size:11px;letter-spacing:1.3px;text-transform:uppercase;color:#aab6c6;margin:0 0 9px}#dws .field{display:grid;grid-template-columns:90px minmax(0,1fr);gap:8px;align-items:center;margin:8px 0}#dws .field>span{color:#c4ccd7;font-size:12px}#dws .field input[type=range]{width:100%;padding:0;accent-color:var(--a)}#dws .field input[type=color]{width:100%;height:34px;padding:2px}#dws textarea{width:100%;min-height:70px;resize:vertical}'+
'#dws .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#dws .row>*{min-width:0}#dws .two{display:grid;grid-template-columns:1fr 1fr;gap:7px}#dws .layers{display:flex;flex-direction:column;gap:5px}#dws .layer{display:flex;align-items:center;gap:4px;padding:5px;border:1px solid var(--line);border-radius:8px;background:#10141b}#dws .layer.sel{border-color:var(--a);background:#14272e}#dws .layer .pick{flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:0;background:transparent}#dws .layer button.icon{padding:5px 7px;font-size:12px}'+
'#dws .hint{color:var(--mut);font-size:11px;margin:6px 0}#dws .bottom{display:flex;gap:7px;align-items:center;padding:8px 12px;background:#141820;border-top:1px solid var(--line);overflow:auto}#dws .bottom button{white-space:nowrap}#dws .project{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}#dws .project .thumb{width:42px;height:60px;object-fit:cover;background:#08090d;border-radius:5px}#dws .project .meta{flex:1;min-width:0}.meta b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
'#dws .modal{position:absolute;inset:0;background:#05070bd9;display:flex;align-items:center;justify-content:center;padding:18px;z-index:5}#dws .dialog{width:min(520px,100%);max-height:90%;overflow:auto;background:#171d27;border:1px solid #3b4656;border-radius:16px;padding:17px;box-shadow:0 25px 80px #000b}#dws .dialog h2{font-size:18px;margin:0 0 12px}#dws .dialog .field{grid-template-columns:120px 1fr}#dws .dialog .field select,#dws .dialog .field input{width:100%}#dws .cropbar{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:2;background:#151b24;padding:7px;border-radius:10px;display:flex;gap:6px}#dws .mobile-close{display:none}'+
'@media(max-width:850px){#dws .workspace{display:flex;flex-direction:column;min-height:0;gap:0}#dws .stage{order:0;flex:1 1 0;min-height:240px;width:100%;padding:10px;overflow:auto}#dws aside{order:1;flex:0 1 auto;width:100%;max-height:28vh;min-height:96px;border-left:0;border-top:1px solid var(--line);padding:9px}#dws .tools{order:2;flex:0 0 auto;width:100%;flex-direction:column;overflow:hidden;padding:7px 9px;gap:6px;border-top:1px solid var(--line);border-right:0;border-bottom:0}#dws .tool-tabs button{flex:0 0 auto;min-height:0;padding:7px 4px}#dws .tool-actions button{flex:0 0 72px;min-height:58px;padding:6px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px}#dws .tool-actions button b{font-size:19px}#dws .top{gap:4px;padding:6px}#dws .top-main,#dws .top-actions{gap:5px;min-height:32px}#dws .top-main [data-name]{width:110px;flex:0 1 125px}#dws .top-main button,#dws .top-actions button{padding:7px 9px;font-size:11px}#dws .bottom{display:none}}'+
'@media(max-width:520px){#dws .stage{padding:7px;min-height:190px}#dws .top button{padding:7px}#dws .brand{font-size:12px;letter-spacing:.7px}#dws .tool-actions button{font-size:10px;flex-basis:64px;padding:6px 3px}#dws aside{max-height:27vh;min-height:90px;padding:8px}#dws .status{display:none}#dws .mobile-close{display:inline-flex}#dws .field{grid-template-columns:76px minmax(0,1fr);gap:6px}#dws .bottom{display:none}}';
css += '#dws .video-entry{border-color:#167f8a;background:#102c34;color:#bffaff;font-weight:750}#dws .top-actions{overflow-x:auto;scrollbar-width:none}#dws .top-actions::-webkit-scrollbar{display:none}#dws .tool-tabs{scrollbar-width:none}#dws .tool-tabs::-webkit-scrollbar,#dws .tool-actions::-webkit-scrollbar,#dws .filter-strip::-webkit-scrollbar{display:none}#dws .tool-actions button{border-radius:12px;background:#1b2430;border-color:#354253;min-width:70px}#dws .tool-actions button.active{background:#10323a;border-color:var(--a);box-shadow:0 0 0 1px #36d6e733}#dws aside{scrollbar-width:thin}#dws aside .section{padding:12px 0;border-bottom:1px solid #2b3542}#dws aside .section:first-child{padding-top:2px}#dws .filter-strip{padding:7px 2px 4px;min-height:82px;align-items:stretch}#dws .filter-thumb{flex:0 0 46px}#dws .filter-strip button{justify-content:flex-start}#dws .filter-strip button.active{transform:translateY(-2px)}@media(max-width:850px){#dws .workspace{gap:0}#dws .stage{flex:1 1 auto;min-height:30vh}#dws aside{max-height:23vh;min-height:82px;border-radius:14px 14px 0 0;border:1px solid #2b3542;border-bottom:0}#dws .tools{max-height:160px;padding-bottom:max(8px,env(safe-area-inset-bottom));background:#111720;border-top:1px solid #303b49}#dws .tool-tabs{gap:18px}#dws .tool-tabs button{font-size:12px;font-weight:650}#dws .tool-actions{min-height:74px}#dws .tool-actions button{flex-basis:70px;min-height:66px}#dws .filter-strip{min-height:82px}#dws .top-actions{flex-wrap:nowrap}#dws .video-entry{flex:0 0 auto}}@media(max-width:520px){#dws .stage{min-height:28vh}#dws aside{max-height:21vh}#dws .tools{max-height:154px}#dws .top-main{min-width:0}#dws .top-main [data-name]{max-width:110px}#dws .top-actions button{flex:0 0 auto}#dws .filter-strip button{flex-basis:72px}}';
function build(){
 if(app)return;
 var st=document.createElement('style');st.id='dw-studio-style';st.textContent=css;document.head.appendChild(st);
 app=document.createElement('div');app.id='dws';app.setAttribute('role','application');app.setAttribute('aria-label','DarkWall Studio editor de imagem');
 app.innerHTML='<div class="top"><div class="top-main"><button data-act="close">← Voltar</button><input data-name aria-label="Nome do projeto" value="Meu projeto"><span class="brand">DARKWALL <i>STUDIO</i></span></div><div class="top-actions"><button data-act="undo" title="Ctrl+Z">↶</button><button data-act="redo" title="Ctrl+Y">↷</button><button data-act="save">Salvar</button><button data-act="projects">Projetos</button><button data-act="video" class="video-entry">Vídeo</button><span class="grow"></span><span class="status" data-msg role="status"></span><button data-act="export" class="primary">Exportar</button></div></div>'+
 '<div class="workspace"><div class="tools"><div class="tool-tabs"><button data-toolcat="photo" class="active">Foto</button><button data-toolcat="filters">Filtros</button><button data-toolcat="diagrams">Diagramas</button><button data-toolcat="tools">Ferramentas</button><button data-toolcat="text">Texto</button><button data-toolcat="shapes">Formas</button></div><div class="tool-actions"><button data-tool="select" class="active"><b>↖</b>Selecionar</button><button data-act="photo"><b>▧</b>Foto</button><button data-act="text"><b>T</b>Texto</button><button data-act="rect"><b>□</b>Forma</button><button data-act="circle"><b>○</b>Círculo</button><button data-act="line"><b>╱</b>Linha</button><button data-act="crop"><b>⌗</b>Recortar</button></div><div class="filter-strip" hidden><button data-filter="original"><span class="filter-thumb f-original"></span>Original</button><button data-filter="cinema"><span class="filter-thumb f-cinema"></span>Cinematic</button><button data-filter="vintage"><span class="filter-thumb f-vintage"></span>Vintage</button><button data-filter="mono"><span class="filter-thumb f-mono"></span>B&W</button><button data-filter="cyber"><span class="filter-thumb f-cyber"></span>Cyber</button><button data-filter="warm"><span class="filter-thumb f-warm"></span>Quente</button><button data-filter="cool"><span class="filter-thumb f-cool"></span>Frio</button><button data-filter="dramatic"><span class="filter-thumb f-dramatic"></span>Dramático</button><button data-filter="fade"><span class="filter-thumb f-dramatic"></span>Fade</button><button data-filter="noir"><span class="filter-thumb f-mono"></span>Noir</button><button data-filter="sunset"><span class="filter-thumb f-warm"></span>Sunset</button><button data-filter="arctic"><span class="filter-thumb f-cool"></span>Ártico</button><button data-filter="soft"><span class="filter-thumb f-vintage"></span>Suave</button><button data-filter="vivid"><span class="filter-thumb f-cyber"></span>Vivo</button><button data-filter="matte"><span class="filter-thumb f-vintage"></span>Matte</button><button data-filter="forest"><span class="filter-thumb f-warm"></span>Floresta</button><button data-filter="rose"><span class="filter-thumb f-vintage"></span>Rosé</button></div></div><div class="stage"><canvas aria-label="Área de edição"></canvas></div><aside></aside></div>'+
 '<div class="bottom"><button data-act="fit">Ajustar à tela</button><button data-act="rotate-left">↶ Girar</button><button data-act="rotate-right">↷ Girar</button><button data-act="background">Fundo</button><button data-act="video">Editor de vídeo</button><button data-act="apply-wallpaper" class="primary">Aplicar wallpaper</button><span class="grow"></span><span class="hint">Arraste para mover · cantos para redimensionar · Delete remove</span></div><input type="file" data-file accept="image/*" multiple hidden><div data-modal></div>';
 document.body.appendChild(app);canvas=$('canvas');stage=$('.stage');side=$('aside');
 app.addEventListener('click',click);app.addEventListener('input',input);app.addEventListener('change',change);
 canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);
 stage.addEventListener('dragover',function(e){e.preventDefault()});stage.addEventListener('drop',function(e){e.preventDefault();var f=e.dataTransfer&&e.dataTransfer.files;if(f&&f.length)importFiles(f)});
 root.addEventListener('resize',draw);root.addEventListener('keydown',keys);
}
function open(){build();lastFocus=document.activeElement;app.classList.add('on');app.querySelector('[data-name]').value=S.doc.name;selected=S.doc.layers.length?S.doc.layers[S.doc.layers.length-1].id:null;draw();panel();msg('Pronto para editar')}
function close(){if(app)app.classList.remove('on');if(lastFocus&&lastFocus.focus)lastFocus.focus()}
function fitScale(){var r=stage.getBoundingClientRect(),w=Math.max(1,r.width-24),h=Math.max(1,r.height-24);return Math.max(.01,Math.min(w/S.doc.width,h/S.doc.height,1))}
function draw(){
 if(!app||!app.classList.contains('on')||!S.doc)return;
 previewScale=fitScale();if(!isFinite(previewScale)||previewScale<=0)previewScale=.2;
 S.render(canvas,previewScale,original);canvas.style.width=Math.round(S.doc.width*previewScale)+'px';canvas.style.height=Math.round(S.doc.height*previewScale)+'px';
 var l=layer();if(l&&tool==='select'&&!l.hide){var c=canvas.getContext('2d'),b=S.box(c,l),w=b[0]*(l.scale||1),h=b[1]*(l.scale||1);c.save();c.setTransform(previewScale,0,0,previewScale,0,0);c.translate(l.x,l.y);c.rotate((l.rot||0)*Math.PI/180);c.strokeStyle='#36d6e7';c.lineWidth=3/previewScale;c.setLineDash([9/previewScale,6/previewScale]);c.strokeRect(-w/2,-h/2,w,h);c.setLineDash([]);var hs=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];c.fillStyle='#fff';c.strokeStyle='#087d8a';c.lineWidth=2/previewScale;hs.forEach(function(p){c.beginPath();c.arc(p[0],p[1],7/previewScale,0,Math.PI*2);c.fill();c.stroke()});c.beginPath();c.moveTo(0,-h/2);c.lineTo(0,-h/2-34/previewScale);c.stroke();c.beginPath();c.arc(0,-h/2-34/previewScale,6/previewScale,0,Math.PI*2);c.fill();c.stroke();c.restore()}
 if(tool==='crop'&&cropRect){var c2=canvas.getContext('2d');c2.save();c2.setTransform(previewScale,0,0,previewScale,0,0);c2.strokeStyle='#fff';c2.lineWidth=4/previewScale;c2.setLineDash([12/previewScale,7/previewScale]);c2.strokeRect(cropRect.x,cropRect.y,cropRect.w,cropRect.h);c2.restore()}
 syncHistory();
}
function syncHistory(){if(!app)return;var u=$('[data-act="undo"]'),r=$('[data-act="redo"]');if(u)u.disabled=!S.historyState.undo;if(r)r.disabled=!S.historyState.redo}
function field(k,n,v,a,b,s){return '<label class="field"><span>'+n+'</span><input type="range" data-prop="'+k+'" min="'+a+'" max="'+b+'" step="'+(s||1)+'" value="'+v+'"></label>'}
function panel(){
 if(!side)return;var l=layer(),h='<div class="section"><h3>Documento</h3><label class="field"><span>Proporção</span><select data-size><option value="1080,2400">Wallpaper 9:20</option><option value="1080,1920">Stories 9:16</option><option value="1440,1920">Retrato 3:4</option><option value="1200,1200">Quadrado 1:1</option><option value="1920,1080">Paisagem 16:9</option><option value="custom">Personalizado</option></select></label><div class="row"><span class="hint">'+S.doc.width+' × '+S.doc.height+' px</span><button data-act="resize-doc">Alterar tamanho</button></div></div>';
 if(l){
  h+='<div class="section"><h3>Camada selecionada</h3><label class="field"><span>Nome</span><input data-layer-label value="'+esc(l.label||TYPES[l.type])+'"></label>';
  if(l.type==='text')h+='<label><span class="hint">Conteúdo do texto</span><textarea data-prop="text">'+esc(l.text)+'</textarea></label><label class="field"><span>Fonte</span><select data-prop="font">'+['Arial','Georgia','Impact','Verdana','Trebuchet MS','Courier New','system-ui','serif','sans-serif','monospace'].map(function(f){return '<option'+(l.font===f?' selected':'')+'>'+f+'</option>'}).join('')+'</select></label><label class="field"><span>Estilo</span><select data-prop="fontWeight"><option value="400" '+(Number(l.fontWeight)===400?'selected':'')+'>Regular</option><option value="700" '+(Number(l.fontWeight)!==400?'selected':'')+'>Negrito</option></select></label><label class="field"><span>Inclinação</span><select data-prop="fontStyle"><option value="normal" '+(l.fontStyle!=='italic'?'selected':'')+'>Normal</option><option value="italic" '+(l.fontStyle==='italic'?'selected':'')+'>Itálico</option></select></label>'+field('fontSize','Tamanho',l.fontSize||l.size,12,420,1)+'<label class="field"><span>Alinhamento</span><select data-prop="align"><option value="left" '+(l.align==='left'?'selected':'')+'>Esquerda</option><option value="center" '+(l.align==='center'?'selected':'')+'>Centro</option><option value="right" '+(l.align==='right'?'selected':'')+'>Direita</option></select></label><label class="field"><span>Cor do texto</span><input type="color" data-prop="color" value="'+esc(l.color)+'"></label><label class="field"><span>Contorno</span><input type="color" data-prop="stroke" value="'+(l.stroke||'#000000')+'"></label>'+field('strokeWidth','Espessura',l.strokeWidth||0,0,24,1);
  if(l.type!=='image'&&l.type!=='text')h+='<label class="field"><span>Cor</span><input type="color" data-prop="color" value="'+esc(l.color)+'"></label>';
  h+=field('scale','Escala',l.scale,.05,5,.01)+field('rot','Rotação',l.rot,-180,180,1)+field('opacity','Opacidade',l.opacity,0,100,1)+field('shadow','Sombra',l.shadow||0,0,80,1)+'<div class="two"><button data-act="flip-h">Espelhar ↔</button><button data-act="flip-v">Espelhar ↕</button></div>';
  if(l.type==='image')h+='<details><summary>Ajustes de imagem</summary><div class="detail-body">'+field('brightness','Brilho',l.brightness,0,200,1)+field('contrast','Contraste',l.contrast,0,200,1)+field('saturation','Saturação',l.saturation,0,200,1)+field('hue','Matiz',l.hue,-180,180,1)+field('blur','Desfoque',l.blur,0,30,1)+field('vignette','Vinheta',l.vignette,0,100,1)+'</div></details><details><summary>Filtros predefinidos</summary><div class="detail-body two"><button data-filter="original">Original</button><button data-filter="cinema">Cinema</button><button data-filter="mono">P&B</button><button data-filter="warm">Quente</button><button data-filter="cool">Frio</button><button data-filter="vintage">Vintage</button><button data-filter="dramatic">Dramático</button><button data-filter="fade">Desbotado</button><button data-filter="noir">Noir</button><button data-filter="sunset">Pôr do sol</button><button data-filter="arctic">Ártico</button><button data-filter="soft">Suave</button><button data-filter="vivid">Vivo</button><button data-filter="matte">Matte</button><button data-filter="forest">Floresta</button><button data-filter="rose">Rosé</button></div></details>';
  h+='<div class="two"><button data-act="duplicate">Duplicar</button><button data-act="delete">Excluir</button></div></div>';
 }else h+='<div class="section"><h3>Seleção</h3><p class="hint">Toque em uma camada na imagem ou na lista para editar. Você também pode adicionar uma foto da galeria.</p><button data-act="photo" class="primary">＋ Adicionar foto</button></div>';
 h+='<div class="section"><h3>Camadas · '+S.doc.layers.length+'</h3><div class="layers">'+S.doc.layers.map(function(x){return '<div class="layer '+(x.id===selected?'sel':'')+'"><button class="pick" data-select="'+x.id+'">'+(x.visible?'◉':'○')+' '+esc(x.label||TYPES[x.type]||'Camada')+'</button><button class="icon" data-layer-act="up" data-id="'+x.id+'" title="Subir camada">↑</button><button class="icon" data-layer-act="down" data-id="'+x.id+'" title="Descer camada">↓</button><button class="icon" data-layer-act="lock" data-id="'+x.id+'" title="Bloquear">'+(x.locked?'🔒':'◇')+'</button><button class="icon" data-layer-act="hide" data-id="'+x.id+'" title="Mostrar / ocultar">'+(x.visible?'◉':'○')+'</button></div>'}).reverse().join('')+'</div></div><div class="section"><h3>Atalhos</h3><p class="hint">Ctrl/⌘ + Z: desfazer · Ctrl/⌘ + Y: refazer · Delete: excluir · Esc: fechar</p></div>';
 side.innerHTML=h;paintFilterThumbs();var sz=$('[data-size]');if(sz){var v=S.doc.width+','+S.doc.height;sz.value=sz.querySelector('option[value="'+v+'"]')?v:'custom'}
}
function select(id){selected=id;tool='select';draw();panel()}
function point(e){var r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)/previewScale,y:(e.clientY-r.top)/previewScale}}
function localPoint(p,l){var a=-(l.rot||0)*Math.PI/180,x=p.x-l.x,y=p.y-l.y;return{x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)}}
function hit(p){var c=canvas.getContext('2d');for(var i=S.doc.layers.length-1;i>=0;i--){var l=S.doc.layers[i];if(!l.visible||l.locked)continue;var b=S.box(c,l),q=localPoint(p,l),w=b[0]*(l.scale||1),h=b[1]*(l.scale||1);if(Math.abs(q.x)<=w/2&&Math.abs(q.y)<=h/2)return l}return null}
function hitHandle(p,l){var q=localPoint(p,l),b=S.box(canvas.getContext('2d'),l),s=l.scale||1,hw=b[0]*s/2,hh=b[1]*s/2,dist=16/previewScale;if(Math.hypot(q.x,q.y+hh+34/previewScale)<dist*1.4)return'rotate';if(Math.hypot(q.x-hw,q.y-hh)<dist||Math.hypot(q.x+hw,q.y+hh)<dist||Math.hypot(q.x-hw,q.y+hh)<dist||Math.hypot(q.x+hw,q.y-hh)<dist)return'resize';return null}
function pointerDown(e){
 if(!app.classList.contains('on'))return;var p=point(e);
 if(tool==='crop'){cropStart=p;cropRect={x:p.x,y:p.y,w:0,h:0};canvas.setPointerCapture(e.pointerId);draw();return}
 var l=layer(),target=l&&hitHandle(p,l);
 if(target&&l){drag={mode:target,id:l.id,start:p,orig:{x:l.x,y:l.y,scale:l.scale,rot:l.rot},moved:false};canvas.setPointerCapture(e.pointerId);return}
 var found=hit(p);
 if(found){selected=found.id;drag={mode:'pending',id:found.id,start:p,orig:{x:found.x,y:found.y},moved:false};canvas.setPointerCapture(e.pointerId)}
 else{selected=null;drag=null;draw();panel()}
}
function pointerMove(e){
 if(tool==='crop'&&cropStart){var p=point(e),dx=p.x-cropStart.x,dy=p.y-cropStart.y,w=Math.abs(dx),h=Math.abs(dy),rat=cropRatio==='free'?0:Number(cropRatio);if(rat){if(w/Math.max(1,h)>rat)w=h*rat;else h=w/rat}cropRect={x:dx<0?cropStart.x-w:cropStart.x,y:dy<0?cropStart.y-h:cropStart.y,w:w,h:h};draw();return}
 if(!drag)return;var p2=point(e),l=S.layerById(drag.id);if(!l)return;
 if(drag.mode==='pending'){if(Math.hypot(p2.x-drag.start.x,p2.y-drag.start.y)<8/Math.max(.01,previewScale))return;drag.mode='move';drag.moved=true}else drag.moved=true;
 if(drag.mode==='move'){l.x=drag.orig.x+p2.x-drag.start.x;l.y=drag.orig.y+p2.y-drag.start.y}
 else if(drag.mode==='resize'){var d0=Math.hypot(drag.start.x-drag.orig.x,drag.start.y-drag.orig.y),d1=Math.hypot(p2.x-drag.orig.x,p2.y-drag.orig.y);l.scale=clamp(drag.orig.scale*d1/Math.max(1,d0),.05,8)}
 else if(drag.mode==='rotate'){l.rot=drag.orig.rot+(Math.atan2(p2.y-l.y,p2.x-l.x)-Math.atan2(drag.start.y-l.y,drag.start.x-l.x))*180/Math.PI}
 draw()
}
function pointerUp(){if(tool==='crop'&&cropStart){cropStart=null;draw();return}if(drag){var moved=drag.moved;drag=null;if(moved)S.commit();draw();panel()}}
async function importFiles(files){for(var i=0;i<files.length;i++){if(!files[i].type.startsWith('image/'))continue;try{var l=await S.addImage(files[i]);selected=l.id}catch(e){msg(e.message)}}draw();panel();msg('Foto adicionada ao projeto')}
function showModal(html){$('[data-modal]').innerHTML='<div class="modal"><div class="dialog">'+html+'</div></div>'}
function hideModal(){$('[data-modal]').innerHTML=''}
function exportDialog(){pendingImageExport=null;showModal('<h2>Exportar imagem</h2><label class="field"><span>Formato</span><select data-export-type><option value="image/png">PNG · qualidade máxima</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></select></label><label class="field"><span>Qualidade</span><input type="range" data-export-quality min=".5" max="1" step=".01" value=".92"></label><label class="field"><span>Resolução</span><select data-export-scale><option value="1">Original · '+S.doc.width+' × '+S.doc.height+'</option><option value="2">2× · alta resolução</option><option value=".75">75% · arquivo menor</option></select></label><p class="hint">Depois de gerar, você poderá salvar a imagem ou aplicá-la como plano de fundo.</p><div class="row"><button data-modal-close>Cancelar</button><button data-modal-export class="primary">Gerar imagem</button></div>')}
function blobDataUrl(blob){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){no(new Error('Não foi possível preparar o arquivo.'))};r.readAsDataURL(blob)})}
async function exportNow(){
 var btn=$('[data-modal-export]'),type=$('[data-export-type]').value,q=+$('[data-export-quality]').value,k=+$('[data-export-scale]').value;
 if(btn){btn.disabled=true;btn.textContent='Gerando…'}msg('Preparando exportação…');
 try{
  var blob=await S.exportBlob({type:type,quality:q,scale:k,background:S.doc.bg});
  var ext=type.split('/')[1].replace('jpeg','jpg'),name=(S.doc.name||'DarkWall').replace(/[^a-zA-Z0-9_-]+/g,'_')+'.'+ext;
  pendingImageExport={blob:blob,name:name,type:type};
  showModal('<h2>Imagem pronta</h2><p class="hint">'+esc(name)+' · '+(blob.size/1048576).toFixed(2)+' MB</p><p>O que deseja fazer com a imagem?</p><div class="row"><button data-modal-close>Cancelar</button><button data-image-save>Salvar no aparelho</button><button data-image-wallpaper class="primary">Aplicar como plano de fundo</button></div>');
  msg('Imagem gerada. Escolha como deseja usá-la.');
 }catch(e){msg('Não foi possível gerar a imagem: '+(e.message||'erro'));if(btn){btn.disabled=false;btn.textContent='Gerar imagem'}}
}
async function saveImageExport(){
 if(!pendingImageExport)return;var p=pendingImageExport;
 try{
  var native=root.Capacitor&&typeof root.Capacitor.isNativePlatform==='function'&&root.Capacitor.isNativePlatform();
  var plugin=native&&root.Capacitor.Plugins&&root.Capacitor.Plugins.DwWallpaper;
  if(plugin&&typeof plugin.saveMedia==='function'){
   await plugin.saveMedia({data:await blobDataUrl(p.blob),fileName:p.name,mimeType:p.type});
   hideModal();pendingImageExport=null;msg('Imagem salva em Imagens > DarkWall Studio ✓');return;
  }
  var file=new File([p.blob],p.name,{type:p.type});
  if(root.navigator.share&&root.navigator.canShare&&root.navigator.canShare({files:[file]})){
   await root.navigator.share({files:[file],title:'DarkWall Studio',text:'Imagem exportada'});hideModal();pendingImageExport=null;msg('Imagem compartilhada ✓');return;
  }
  var url=URL.createObjectURL(p.blob),a=document.createElement('a');a.href=url;a.download=p.name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},15000);
  hideModal();pendingImageExport=null;msg('Imagem enviada para os downloads do navegador ✓');
 }catch(e){msg('Não foi possível salvar a imagem: '+(e.message||'erro'))}
}
async function applyImageExport(){
 if(!pendingImageExport)return;var p=pendingImageExport;
 try{
  if(!(root.Capacitor&&typeof root.Capacitor.isNativePlatform==='function'&&root.Capacitor.isNativePlatform()))throw new Error('A aplicação direta como plano de fundo está disponível no aplicativo Android. No navegador, salve a imagem e defina-a pela galeria.');
  await applyBlob(p.blob,p.name);hideModal();pendingImageExport=null;msg('Imagem enviada ao Android. Confirme a tela de aplicação do wallpaper.');
 }catch(e){msg('Não foi possível aplicar como plano de fundo: '+(e.message||'erro'))}
}
async function projects(){
 try{S.doc.name=String($('[data-name]').value||'Meu projeto');await S.salvar();projectsCache=await S.listar()}catch(e){msg(e.message);return}
 var h='<h2>Meus projetos salvos neste aparelho</h2><p class="hint">Os projetos ficam no armazenamento local deste navegador ou dispositivo.</p>';
 if(!projectsCache.length)h+='<p class="hint">Nenhum projeto salvo ainda. Use Salvar para guardar seu trabalho.</p>';
 h+=projectsCache.map(function(p){return '<div class="project"><img class="thumb" src="'+(p.thumbnail||'')+'" alt="Prévia do projeto"><div class="meta"><b>'+esc(p.name)+'</b><span class="hint">'+new Date(p.updatedAt||p.at||Date.now()).toLocaleString('pt-BR')+' · '+p.width+'×'+p.height+'</span></div><button data-project-open="'+p.id+'">Abrir</button><button data-project-delete="'+p.id+'">Excluir</button></div>'}).join('');
 h+='<div class="row" style="margin-top:14px"><button data-modal-close>Fechar</button><button data-project-new class="primary">Novo projeto</button></div>';showModal(h)
}
function cropDialog(){if(!cropRect||cropRect.w<10||cropRect.h<10){msg('Arraste na imagem para marcar a área do recorte.');return}showModal('<h2>Confirmar recorte</h2><p>Nova área: '+Math.round(cropRect.w)+' × '+Math.round(cropRect.h)+' px.</p><p class="hint">O recorte pode ser desfeito.</p><div class="row"><button data-modal-close>Cancelar</button><button data-crop-apply class="primary">Aplicar recorte</button></div>')}
function paintFilterThumbs(){var l=layer();if(!app||!l||l.type!=='image')return;var src=S.doc.assets[l.src];if(!src)return;app.querySelectorAll('.filter-thumb').forEach(function(el){el.style.backgroundImage='url("'+src+'")';el.style.backgroundSize='cover';el.style.backgroundPosition='center'})}
function setFilter(kind){var l=layer();if(!l||l.type!=='image'){for(var i=S.doc.layers.length-1;i>=0;i--){if(S.doc.layers[i].type==='image'&&S.doc.layers[i].visible){l=S.doc.layers[i];selected=l.id;break}}}if(!l||l.type!=='image'){msg('Adicione ou selecione uma foto antes de aplicar um filtro.');return}var presets={original:[100,100,100,0,0],cinema:[108,118,88,-8,12],mono:[100,112,0,0,0],warm:[108,105,112,-18,0],cool:[102,108,92,18,0],vintage:[112,88,72,-12,8],dramatic:[112,135,92,0,22],fade:[108,82,78,-8,5],noir:[92,145,0,0,18],sunset:[118,108,125,-24,8],arctic:[108,110,82,32,0],soft:[106,90,90,0,4],vivid:[108,118,145,-4,0],matte:[108,82,86,0,10],forest:[105,112,112,-28,10],rose:[112,100,115,-16,8],cyber:[115,132,155,58,14]},p=presets[kind];if(!p)return;l.filterPreset=kind;l.brightness=l.bri=p[0];l.contrast=l.con=p[1];l.saturation=l.sat=p[2];l.hue=p[3];l.vignette=l.vig=p[4];S.commit();draw();panel();paintFilterThumbs();app.querySelectorAll('[data-filter]').forEach(function(b){b.classList.toggle('active',b.dataset.filter===kind)})}
function add(type){var l=S.layer(type,{label:TYPES[type]||'Camada'});selected=l.id;tool='select';draw();panel();if(type==='text'){var t=side.querySelector('[data-prop="text"]');if(t){t.focus();t.select()}}}
async function action(a){
 var l=layer();
 if(a==='close')return close();
 if(a==='video'){if(root.DWVideoEditor&&typeof root.DWVideoEditor.open==='function')root.DWVideoEditor.open();else msg('O módulo de vídeo não carregou. Feche e abra o Studio novamente.');return}
 if(a==='undo'){S.undo();draw();panel();return}
 if(a==='redo'){S.redo();draw();panel();return}
 if(a==='original'){original=!original;draw();msg(original?'Visualizando original':'Visualizando edição');return}
 if(a==='photo')return $('[data-file]').click();
 if(a==='text'||a==='rect'||a==='circle'||a==='line')return add(a);
 if(a==='save'){try{S.doc.name=String($('[data-name]').value||'Meu projeto');await S.salvar();msg('Projeto salvo neste aparelho ✓')}catch(e){msg(e.message)}return}
 if(a==='projects')return projects();
 if(a==='export')return exportDialog();
 if(a==='apply-wallpaper'){try{var wb=await S.exportBlob({type:'image/png',scale:1}),wn=String(S.doc.name||'DarkWall').replace(/[^\w-]+/g,'_')+'.png';await applyBlob(wb,wn);msg(root.Capacitor&&root.Capacitor.isNativePlatform&&root.Capacitor.isNativePlatform()?'Imagem enviada ao Android. Escolha onde aplicar na tela que abriu.':'Imagem baixada. Agora escolha “Definir como papel de parede” na galeria.')}catch(x){msg('Não foi possível aplicar: '+(x.message||'erro'))}return}
 if(a==='fit'){draw();return}
 if(a==='crop'){tool=tool==='crop'?'select':'crop';cropRect=null;cropStart=null;app.querySelectorAll('[data-tool]').forEach(function(b){b.classList.toggle('active',b.dataset.tool===tool)});msg(tool==='crop'?'Arraste na imagem para selecionar o recorte':'Seleção normal');draw();if(tool==='crop')showCropBar();return}
 if(a==='rotate-left'||a==='rotate-right'){S.rotateCanvas(a==='rotate-left'?-90:90);draw();panel();return}
 if(a==='background'){showModal('<h2>Cor de fundo</h2><label class="field"><span>Cor</span><input type="color" data-bg value="'+esc(S.doc.bg)+'"></label><div class="row"><button data-modal-close>Cancelar</button><button data-bg-apply class="primary">Aplicar</button></div>');return}
 if(a==='resize-doc'){showModal('<h2>Dimensões do documento</h2><label class="field"><span>Largura</span><input type="number" min="100" max="5000" data-doc-w value="'+S.doc.width+'"></label><label class="field"><span>Altura</span><input type="number" min="100" max="5000" data-doc-h value="'+S.doc.height+'"></label><div class="row"><button data-modal-close>Cancelar</button><button data-doc-apply class="primary">Aplicar tamanho</button></div>');return}
 if(a==='duplicate'&&l){var c=S.clone(l);delete c.id;c.x+=35;c.y+=35;var n=S.layer(c.type,c);selected=n.id;draw();panel();return}
 if(a==='delete'&&l){S.doc.layers=S.doc.layers.filter(function(x){return x.id!==l.id});selected=null;S.commit();draw();panel();return}
 if((a==='flip-h'||a==='flip-v')&&l){l.flip=(l.flip||1)*-1;S.commit();draw();panel();return}
 if(a==='crop-apply')cropDialog()
}
function showCropBar(){var old=$('.cropbar');if(old)old.remove();var b=document.createElement('div');b.className='cropbar';b.innerHTML='<select data-crop-ratio aria-label="Proporção do recorte"><option value="free">Livre</option><option value="1">Quadrado 1:1</option><option value="0.75">Retrato 3:4</option><option value="1.333333">Paisagem 4:3</option><option value="0.5625">Stories 9:16</option><option value="1.777778">Vídeo 16:9</option><option value="0.45">Wallpaper 9:20</option></select><button data-act="crop-apply">Aplicar recorte</button><button data-act="crop-cancel">Cancelar</button>';stage.appendChild(b);var sel=b.querySelector('[data-crop-ratio]');if(sel)sel.value=cropRatio}
function click(e){
 var t=e.target,d=t.dataset||{};
 if(d.toolcat){app.querySelectorAll('[data-toolcat]').forEach(function(x){x.classList.toggle('active',x===t)});var f=$('.filter-strip'),a=$('.tool-actions');if(f)f.hidden=d.toolcat!=='filters';if(a)a.hidden=d.toolcat==='filters';if(d.toolcat==='filters'){paintFilterThumbs();if(layer()&&layer().type==='image')app.querySelectorAll('[data-filter]').forEach(function(b){b.classList.toggle('active',b.dataset.filter===(layer().filterPreset||'original'))})}else if(d.toolcat==='photo'&&a)a.hidden=false;return}
 if(d.act){if(d.act==='crop-apply'){cropDialog();return}if(d.act==='crop-cancel'){tool='select';cropRect=null;cropStart=null;var b=$('.cropbar');if(b)b.remove();draw();return}action(d.act);return}
 if(d.tool){tool=d.tool;app.querySelectorAll('[data-tool]').forEach(function(b){b.classList.toggle('active',b.dataset.tool===tool)});return}
 if(d.select){select(d.select);return}
 if(d.layerAct){var x=S.layerById(d.id);if(!x)return;if(d.layerAct==='up')S.reorder(x.id,1);if(d.layerAct==='down')S.reorder(x.id,-1);if(d.layerAct==='hide')x.visible=!x.visible;if(d.layerAct==='lock')x.locked=!x.locked;S.commit();draw();panel();return}
 if(d.filter){setFilter(d.filter);return}
 if(d.modalClose!==undefined){hideModal();return}
 if(d.modalExport!==undefined){exportNow();return}
 if(d.imageSave!==undefined){saveImageExport();return}
 if(d.imageWallpaper!==undefined){applyImageExport();return}
 if(d.cropApply!==undefined){var r=cropRect;if(r){S.crop(r.x,r.y,r.w,r.h);cropRect=null;tool='select';var bar=$('.cropbar');if(bar)bar.remove();hideModal();draw();panel()}return}
 if(d.bgApply!==undefined){S.doc.bg=$('[data-bg]').value;S.commit();hideModal();draw();return}
 if(d.docApply!==undefined){var w=clamp(+$('[data-doc-w]').value,100,5000),h=clamp(+$('[data-doc-h]').value,100,5000);S.doc.width=S.doc.w=w;S.doc.height=S.doc.h=h;S.commit();hideModal();draw();panel();return}
 if(d.projectOpen){S.abrir(d.projectOpen).then(function(){selected=null;hideModal();draw();panel();msg('Projeto aberto ✓')}).catch(function(x){msg(x.message)});return}
 if(d.projectDelete){if(root.confirm('Excluir este projeto salvo?'))S.apagar(d.projectDelete).then(projects);return}
 if(d.projectNew!==undefined){if(S.doc.layers.length&&!root.confirm('Começar um projeto novo? O projeto atual continuará salvo apenas se você já o salvou.'))return;S.novo();selected=null;hideModal();draw();panel();msg('Novo projeto criado');return}
}
function input(e){
 var t=e.target,d=t.dataset||{},l=layer();
 if(d.name!==undefined){S.doc.name=t.value;return}
 if(d.layerLabel!==undefined&&l){l.label=t.value;return}
 if(d.prop&&l){var v=t.type==='range'?Number(t.value):t.value;l[d.prop]=v;
  if(d.prop==='fontSize')l.size=v;if(d.prop==='opacity')l.op=v;if(d.prop==='brightness')l.bri=v;if(d.prop==='contrast')l.con=v;if(d.prop==='saturation')l.sat=v;if(d.prop==='vignette')l.vig=v;
  if(d.prop==='text')l.height=Math.max(120,String(v).split('\n').length*(l.fontSize||110)*1.2);
  if(!renderQueued){renderQueued=true;requestAnimationFrame(function(){renderQueued=false;draw()})}}
}
function change(e){
 var t=e.target,d=t.dataset||{};
 if(d.cropRatio!==undefined){cropRatio=d.cropRatio;msg(cropRatio==='free'?'Recorte livre selecionado':'Proporção fixa selecionada. Arraste novamente para marcar a área.');return}
 if(d.file!==undefined&&t.files&&t.files.length){importFiles(t.files);t.value='';return}
 if(d.name!==undefined){S.commit();return}
 if(d.prop){S.commit();draw();return}
 if(d.size){if(d.size==='custom')return;var v=d.size.split(',').map(Number);S.doc.width=S.doc.w=v[0];S.doc.height=S.doc.h=v[1];S.commit();draw();panel();return}
 if(d.layerLabel!==undefined){S.commit();panel();return}
}
function keys(e){
 if(!app||!app.classList.contains('on'))return;var tag=(e.target&&e.target.tagName||'').toLowerCase(),editing=tag==='input'||tag==='textarea'||tag==='select';
 if(e.key==='Escape'){hideModal();close();return}
 if(!editing&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();action('delete');return}
 if((e.ctrlKey||e.metaKey)&&!editing){if(e.key.toLowerCase()==='z'){e.preventDefault();action(e.shiftKey?'redo':'undo')}if(e.key.toLowerCase()==='y'){e.preventDefault();action('redo')}if(e.key.toLowerCase()==='s'){e.preventDefault();action('save')}}
}
async function applyBlob(blob,filename){
 if(root.Capacitor&&typeof root.Capacitor.isNativePlatform==='function'&&root.Capacitor.isNativePlatform()){
  var C=root.Capacitor,P=(C.Plugins&&C.Plugins.DwWallpaper)||(C.registerPlugin&&C.registerPlugin('DwWallpaper'));
  if(!P||typeof P.apply!=='function')throw new Error('Integração Android indisponível nesta versão do aplicativo.');
  if(blob.size>25*1024*1024)throw new Error('A imagem ficou maior que 25 MB. Exporte em resolução menor.');
  var dataUrl=await new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){no(new Error('Não foi possível preparar a imagem para o Android.'))};r.readAsDataURL(blob)});
  await P.apply({url:dataUrl,type:'image'});
  return true;
 }
 var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename||'DarkWall.png';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},10000);
 return false;
}
function setupNativeBridge(){root.addEventListener('darkwall:studio-apply-wallpaper',function(e){var d=e.detail||{},blob=d.blob;if(blob)applyBlob(blob,d.filename).catch(function(x){msg('Não foi possível aplicar: '+(x.message||'erro'))})})}
setupNativeBridge();
var launch=document.createElement('button');launch.type='button';launch.textContent='✨ Studio';launch.setAttribute('aria-label','Abrir DarkWall Studio');launch.style.cssText='position:fixed;left:14px;bottom:84px;z-index:45;padding:11px 17px;border:1px solid #36d6e7;border-radius:99px;background:#36d6e7;color:#071317;font-weight:800;box-shadow:0 8px 28px #0008;cursor:pointer';launch.addEventListener('click',open);document.body.appendChild(launch);
root.DarkWallStudio={open:open,close:close,export:exportDialog,applyWallpaper:async function(){try{var b=await S.exportBlob({type:'image/png',scale:1}),n=String(S.doc.name||'DarkWall').replace(/[^\w-]+/g,'_')+'.png';await applyBlob(b,n);msg('Imagem preparada para aplicar.');return b}catch(e){msg(e.message);throw e}}};
})(window);
