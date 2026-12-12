/* DarkWall Studio UI · layout v2 · barra superior, canvas amplo, painel Documento e abas · OTA-safe release */
(function(w){
'use strict';var D=w.DWS;if(!D)return;
var root=null,cv=null,selected=null,drag=null,tab='photo',noteTimer=0;
var ASPECT=[['9:20','Wallpaper 9:20',1080,2400],['9:16','Story 9:16',1080,1920],['4:5','Retrato 4:5',1080,1350],['1:1','Quadrado 1:1',1080,1080],['16:9','Paisagem 16:9',1920,1080]];
var FILTERS=[['Original',100,100,100,0,0],['Cinematic',95,120,110,-8,28],['Vintage',105,88,70,14,18],['P&B',100,118,0,0,0],['Cyber',105,115,145,-35,0],['Vivo',102,115,135,0,0],['Frio',100,105,85,14,0],['Quente',108,105,112,-12,0]];
var TABS=[['video','Vídeo'],['photo','Foto'],['filters','Filtros'],['adjust','Ajustes'],['text','Texto'],['shapes','Formas'],['layers','Camadas']];
var FONTS=['Arial','Georgia','Times New Roman','Impact','Verdana','monospace','serif'];
var P={
back:'<path d="M19 12H5M12 19l-7-7 7-7"/>',undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
pencil:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',photo:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
video:'<rect x="2" y="5" width="14" height="14" rx="2"/><path d="M22 8l-6 4 6 4z"/>',filters:'<circle cx="9" cy="9" r="5"/><circle cx="15" cy="9" r="5"/><circle cx="12" cy="15" r="5"/>',
text:'<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',shapes:'<rect x="3" y="11" width="10" height="10" rx="2"/><circle cx="15" cy="9" r="6"/>',
adjust:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',layers:'<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 12l10 5 10-5M2 17l10 5 10-5"/>',
crop:'<path d="M4 9h16M4 15h16M10 3L8 21M16 3l-2 18"/>',fit:'<path d="M8 3H5a2 2 0 00-2 2v3M16 3h3a2 2 0 012 2v3M8 21H5a2 2 0 01-2-2v-3M16 21h3a2 2 0 002-2v-3"/>',
rotate:'<path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8"/><path d="M3 3v5h5"/>',bg:'<path d="M3 15l9-9 6 6-7 7H6z"/><path d="M20 20H10"/>',
dup:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>',trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
up:'<path d="M12 19V5M5 12l7-7 7 7"/>',down:'<path d="M12 5v14M5 12l7 7 7-7"/>',lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
eye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',flip:'<path d="M12 3v18M8 7L3 12l5 5V7zM16 7l5 5-5 5V7z"/>',
rect:'<rect x="4" y="6" width="16" height="12" rx="1"/>',circle:'<circle cx="12" cy="12" r="8"/>',line:'<path d="M4 20L20 4"/>',plus:'<path d="M12 5v14M5 12h14"/>',
x:'<path d="M18 6L6 18M6 6l12 12"/>',dl:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
folder:'<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>'};
function $(s){return root&&root.querySelector(s)}
function $$(s){return root?Array.prototype.slice.call(root.querySelectorAll(s)):[]}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])})}
function ico(n,s){s=s||20;return '<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(P[n]||'')+'</svg>'}
function tool(a,i,l){return '<button type="button" class="tool" data-do="'+a+'">'+ico(i,22)+'<span>'+esc(l)+'</span></button>'}
function mini(a,i,l){return '<button type="button" class="mini" data-do="'+a+'">'+ico(i,20)+'<span>'+esc(l)+'</span></button>'}
function num(v,d){v=Number(v);return Number.isFinite(v)?v:d}
function note(s){var e=$('[data-note]'),sn=$('[data-snote]');if(sn)sn.textContent=s||'';if(!e)return;e.textContent=s||'';e.classList.toggle('show',!!s);clearTimeout(noteTimer);if(s)noteTimer=setTimeout(function(){e.classList.remove('show')},3800)}
function current(){return selected&&D.layerById(selected)}
function imgLayer(){var c=current();if(c&&c.type==='image')return c;var a=D.doc.layers;for(var i=a.length-1;i>=0;i--)if(a[i].type==='image'&&a[i].visible)return a[i];return null}
function close(){if(root){root.remove();root=null;cv=null;selected=null;drag=null}}
function closeStudio(){if(D.save)D.save().catch(function(){});close()}
function range(p,l,min,max,step){return '<label>'+l+'<input type="range" min="'+min+'" max="'+max+(step?'" step="'+step:'')+'" data-prop="'+p+'"></label>'}
function html(){
 var css='#dw-studio{position:fixed;inset:0;z-index:10060;display:flex;flex-direction:column;background:#0b0e14;color:#f2f5f9;font:14px/1.4 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;--a:#1fd8ee;--line:#2a3442;--mut:#9aa6b6;-webkit-tap-highlight-color:transparent}'
 +'#dw-studio *{box-sizing:border-box}#dw-studio svg{flex:none;display:block}'
 +'#dw-studio button{font:inherit;color:#f2f5f9;background:#1b2431;border:1px solid #334052;border-radius:12px;padding:0 14px;min-height:42px;display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;white-space:nowrap}'
 +'#dw-studio button:disabled{opacity:.4;cursor:default}#dw-studio button.primary{background:var(--a);border-color:var(--a);color:#04161a;font-weight:800;box-shadow:0 4px 18px #1fd8ee40}'
 +'#dw-studio header{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 8px;background:#10161f;border-bottom:1px solid var(--line)}'
 +'#dw-studio header button{min-height:38px;padding:0 11px;font-size:13px;border-radius:11px}#dw-studio header button.sq{width:36px;padding:0}'
 +'#dw-studio .r1,#dw-studio .r2{display:flex;align-items:center;gap:8px;min-width:0}#dw-studio .r1{flex:1 1 100%}#dw-studio .r2{flex:1 1 100%}#dw-studio .r2 .primary{margin-left:auto;padding:0 14px}'
 +'#dw-studio .nm{flex:1;min-width:0;display:flex;align-items:center;gap:6px;color:var(--mut)}#dw-studio .nm input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:#fff;font-size:15px;font-weight:600;font-family:inherit;padding:6px 0;text-overflow:ellipsis}'
 +'#dw-studio .brand{font-size:13px;font-weight:700;letter-spacing:.04em;white-space:nowrap}#dw-studio .brand i{font-style:normal;color:var(--a)}'
 +'#dw-studio .body{flex:1;min-height:0;display:flex;flex-direction:column}'
 +'#dw-studio .stage{position:relative;flex:1 1 auto;min-height:130px;overflow:hidden;background-color:#0e131a;background-image:linear-gradient(45deg,#151c26 25%,transparent 25%),linear-gradient(-45deg,#151c26 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#151c26 75%),linear-gradient(-45deg,transparent 75%,#151c26 75%);background-size:22px 22px;background-position:0 0,0 11px,11px -11px,-11px 0}'
 +'#dw-studio canvas.main{position:absolute;inset:10px;margin:auto;max-width:calc(100% - 20px);max-height:calc(100% - 20px);width:auto;height:auto;background:#08090d;touch-action:none;box-shadow:0 8px 30px #000a}'
 +'#dw-studio .empty{position:absolute;inset:0;display:none;place-content:center;justify-items:center;gap:12px;text-align:center;color:var(--mut);pointer-events:none;padding:20px}#dw-studio .empty.on{display:grid}#dw-studio .empty button{pointer-events:auto}'
 +'#dw-studio .status{position:absolute;left:50%;top:10px;transform:translateX(-50%);max-width:92%;background:#0c1118ee;border:1px solid var(--line);border-radius:999px;padding:7px 14px;font-size:12px;opacity:0;pointer-events:none;transition:opacity .2s;text-align:center}#dw-studio .status.show{opacity:1}'
 +'#dw-studio .dock{flex:none;display:flex;flex-direction:column;background:#10161f;border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom,0px)}'
 +'#dw-studio .card{margin:8px 12px 0;background:#141b26;border:1px solid var(--line);border-radius:14px;padding:8px 12px;display:grid;gap:6px}#dw-studio .card[hidden]{display:none}'
 +'#dw-studio h3{margin:0;font-size:11px;letter-spacing:.12em;color:var(--mut);font-weight:700}#dw-studio h2{margin:0 0 10px;font-size:17px}'
 +'#dw-studio .row{display:flex;align-items:center;gap:10px}#dw-studio .row>span{color:var(--mut);white-space:nowrap}#dw-studio .row.end{justify-content:flex-end;margin-top:12px;flex-wrap:wrap}'
 +'#dw-studio select,#dw-studio textarea,#dw-studio input:not([type=range]):not([type=color]){width:100%;min-width:0;background:#0b1119;color:#fff;border:1px solid #334052;border-radius:10px;padding:8px 10px;font:inherit;min-height:38px}#dw-studio select{flex:1}'
 +'#dw-studio input[type=range]{width:100%;accent-color:var(--a);height:24px;margin:0}#dw-studio input[type=color]{width:100%;height:38px;padding:2px;background:#0b1119;border:1px solid #334052;border-radius:10px}'
 +'#dw-studio .minis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}#dw-studio .mini{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:50px;padding:5px 2px;font-size:11.5px;white-space:normal;text-align:center;line-height:1.15;position:relative;background:#1b2431;border:1px solid #334052;border-radius:12px;color:#f2f5f9;cursor:pointer}'
 +'#dw-studio .mini input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}'
 +'#dw-studio .sl3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}#dw-studio .sl3 label,#dw-studio .form label{display:grid;gap:4px;color:var(--mut);font-size:12px}'
 +'#dw-studio .tabs{flex:none;display:flex;overflow-x:auto;scrollbar-width:none;margin-top:8px;padding:0 8px;border-bottom:1px solid var(--line)}#dw-studio .tabs::-webkit-scrollbar{display:none}'
 +'#dw-studio .tabs button{flex:0 0 auto;background:transparent;border:0;border-bottom:2px solid transparent;border-radius:0;min-height:42px;padding:0 12px;color:var(--mut);font-weight:600}#dw-studio .tabs button.on{color:#fff;border-bottom-color:var(--a)}'
 +'#dw-studio .pane{display:none;padding:10px 12px 12px;max-height:30dvh;overflow:auto}#dw-studio .pane.on{display:block}'
 +'#dw-studio .tools{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:2px 0}#dw-studio .tools::-webkit-scrollbar{display:none}'
 +'#dw-studio .tool{flex:0 0 76px;min-height:72px;flex-direction:column;gap:6px;font-size:12px;padding:6px 4px;background:#171f2b;white-space:normal;text-align:center;line-height:1.15}#dw-studio .tool.on{border-color:var(--a);box-shadow:0 0 0 1px #1fd8ee66}#dw-studio .tool canvas{width:52px;height:52px;border-radius:8px;display:block}'
 +'#dw-studio .form{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px;margin-top:10px}#dw-studio .form .full{grid-column:1/-1}#dw-studio .hint{margin:8px 0 0;color:var(--mut);font-size:12px}#dw-studio .hint[hidden]{display:none}'
 +'#dw-studio .lrow{display:flex;gap:6px;align-items:center;margin-bottom:6px}#dw-studio .lrow .lname{flex:1;min-width:0;justify-content:flex-start;overflow:hidden}#dw-studio .lrow .lname span{overflow:hidden;text-overflow:ellipsis}#dw-studio .lrow.on .lname{border-color:var(--a);color:#fff}#dw-studio .lrow button.sq{width:38px;min-height:38px;padding:0}#dw-studio .lrow button.off{opacity:.45}'
 +'#dw-studio .sheet-bg{position:absolute;inset:0;z-index:5;background:#03060bdd;display:flex;align-items:flex-end;justify-content:center}#dw-studio .sheet{width:min(520px,100%);max-height:82dvh;overflow:auto;background:#151c27;border:1px solid var(--line);border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));display:grid;gap:12px}'
 +'#dw-studio .sheet label{display:grid;gap:4px;color:var(--mut);font-size:12px}#dw-studio .pcard{display:flex;gap:10px;align-items:center;margin-bottom:8px}#dw-studio .pcard .pthumb{flex:1;min-width:0;justify-content:flex-start;padding:6px;text-align:left;min-height:64px;white-space:normal}#dw-studio .pcard img,#dw-studio .pcard .ph{width:36px;height:52px;object-fit:cover;border-radius:6px;background:#0b1119;flex:none}#dw-studio .pcard small{display:block;color:var(--mut)}'
 +'@media(max-width:420px){#dw-studio .brand{font-size:11px}#dw-studio header button[data-do=close]{padding:0 9px}}'
 +'@media(min-width:900px){#dw-studio .pane{max-height:none;overflow:visible}#dw-studio header{flex-wrap:nowrap}#dw-studio .r1{flex:1 1 auto}#dw-studio .r2{flex:0 0 auto}#dw-studio .body{flex-direction:row}#dw-studio .dock{flex:0 0 380px;overflow:auto;border-top:0;border-left:1px solid var(--line)}#dw-studio .sheet-bg{align-items:center}#dw-studio .sheet{border-radius:18px}}';
 var tabs=TABS.map(function(t){return '<button type="button" data-tab="'+t[0]+'">'+t[1]+'</button>'}).join('');
 var asp='<option value="">Personalizado</option>'+ASPECT.map(function(a){return '<option value="'+a[0]+'">'+a[1]+'</option>'}).join('');
 var fonts=FONTS.map(function(f){return '<option>'+f+'</option>'}).join('');
 return '<style>'+css+'</style>'
 +'<header><div class="r1"><button type="button" data-do="close">'+ico('back',18)+'Voltar</button><label class="nm">'+'<input data-name maxlength="80" aria-label="Nome do projeto">'+ico('pencil',16)+'</label><b class="brand">DARKWALL <i>STUDIO</i></b></div>'
 +'<div class="r2"><button type="button" class="sq" data-do="undo" aria-label="Desfazer">'+ico('undo',18)+'</button><button type="button" class="sq" data-do="redo" aria-label="Refazer">'+ico('redo',18)+'</button><button type="button" data-do="save">Salvar</button><button type="button" data-do="projects">Projetos</button><button type="button" class="primary" data-do="export">Exportar</button></div></header>'
 +'<div class="body"><div class="stage"><canvas class="main" width="540" height="1200"></canvas><div class="empty" data-empty><div>Comece importando uma foto ou vídeo.</div><button type="button" class="primary" data-do="photo">'+ico('photo',18)+'Importar foto</button></div><div class="status" data-note role="status"></div></div>'
 +'<div class="dock">'
 +'<section class="card" data-card="doc"><h3>DOCUMENTO</h3><div class="row"><span>Proporção</span><select data-aspect>'+asp+'</select></div><div class="minis">'+mini('fit','fit','Ajustar à tela')+mini('rotate','rotate','Girar')+'<label class="mini">'+ico('bg',20)+'<span>Fundo</span><input type="color" data-bg value="#08090d"></label>'+mini('duplicate','dup','Duplicar')+'</div></section>'
 +'<section class="card" data-card="layer" hidden><h3 data-ltitle>CAMADA</h3><div class="sl3">'+range('opacity','Opacidade',0,100)+range('scale','Escala',5,800)+range('rot','Rotação',-180,180)+'</div><div class="minis">'+mini('flip','flip','Espelhar')+mini('duplicate','dup','Duplicar')+mini('delete','trash','Excluir')+mini('deselect','x','Desmarcar')+'</div></section>'
 +'<nav class="tabs" role="tablist">'+tabs+'</nav>'
 +'<div class="pane" data-pane="video"><div class="tools">'+tool('video','video','Editor de vídeo')+'</div><p class="hint">Importe um vídeo da galeria para cortar, aplicar filtros, legenda e exportar.</p></div>'
 +'<div class="pane" data-pane="photo"><div class="tools">'+tool('photo','photo','Importar foto')+tool('crop916','crop','Cortar 9:16')+tool('crop45','crop','Cortar 4:5')+tool('crop11','crop','Cortar 1:1')+tool('rotate','rotate','Girar')+tool('flip','flip','Espelhar')+'</div></div>'
 +'<div class="pane" data-pane="filters"><div class="tools" data-fthumbs></div><p class="hint" data-fhint>Os filtros são aplicados na foto selecionada.</p></div>'
 +'<div class="pane" data-pane="adjust"><p class="hint" data-needhint>Toque em uma camada para ajustar.</p><div class="form">'+range('opacity','Opacidade',0,100)+range('scale','Escala',5,800)+range('rot','Rotação',-180,180)+range('brightness','Brilho',0,200)+range('contrast','Contraste',0,200)+range('saturation','Saturação',0,200)+range('hue','Matiz',-180,180)+range('blur','Desfoque',0,20)+range('vignette','Vinheta',0,100)+range('shadow','Sombra',0,80)+'</div></div>'
 +'<div class="pane" data-pane="text"><div class="tools">'+tool('text','text','Adicionar texto')+'</div><p class="hint" data-needhint>Adicione um texto ou toque em um texto no canvas para editar.</p><div class="form"><label class="full">Texto<textarea rows="2" data-prop="text"></textarea></label><label>Fonte<select data-prop="font">'+fonts+'</select></label><label>Alinhamento<select data-prop="align"><option value="center">Centro</option><option value="left">Esquerda</option><option value="right">Direita</option></select></label>'+range('fontSize','Tamanho',18,300)+'<label>Peso<select data-prop="fontWeight"><option value="400">Normal</option><option value="600">Semibold</option><option value="700">Negrito</option><option value="900">Extra forte</option></select></label><label>Cor<input type="color" data-prop="color" value="#ffffff"></label><label>Contorno<input type="color" data-prop="stroke" value="#000000"></label>'+range('strokeWidth','Espessura do contorno',0,30)+range('opacity','Opacidade',0,100)+range('rot','Rotação',-180,180)+'</div></div>'
 +'<div class="pane" data-pane="shapes"><div class="tools">'+tool('rect','rect','Retângulo')+tool('circle','circle','Círculo')+tool('line','line','Linha')+'</div><div class="form"><label>Cor<input type="color" data-prop="color" value="#d4af37"></label><label>Contorno<input type="color" data-prop="stroke" value="#000000"></label>'+range('strokeWidth','Espessura',0,30)+range('opacity','Opacidade',0,100)+range('scale','Escala',5,800)+range('rot','Rotação',-180,180)+'</div></div>'
 +'<div class="pane" data-pane="layers"><div data-layers></div></div>'
 +'</div></div><input type="file" data-file accept="image/png,image/jpeg,image/webp,image/gif,image/avif" hidden>';
}
function open(){
 if(root)return;root=document.createElement('div');root.id='dw-studio';root.innerHTML=html();document.body.appendChild(root);cv=$('canvas.main');bind();setTab(tab);draw();
}
function setTab(t){
 tab=t;$$('[data-tab]').forEach(function(b){b.classList.toggle('on',b.dataset.tab===t)});$$('[data-pane]').forEach(function(p){p.classList.toggle('on',p.dataset.pane===t)});
 if((t==='adjust'||t==='filters')&&!selected){var il=imgLayer();if(il)selected=il.id}
 draw();
}
function draw(){
 if(!root)return;var d=D.doc,k=Math.min(900/d.width,1300/d.height,1);D.render(cv,k);
 var l=current();if(selected&&!l)selected=null;
 var nm=$('[data-name]');if(nm&&document.activeElement!==nm)nm.value=d.name;
 var bg=$('[data-bg]');if(bg)bg.value=/^#[0-9a-f]{6}$/i.test(d.bg)?d.bg:'#08090d';
 var ar=d.width/d.height,sel=$('[data-aspect]');if(sel){var m=ASPECT.filter(function(a){return Math.abs(a[2]/a[3]-ar)<.01})[0];sel.value=m?m[0]:''}
 var cards=tab==='video'||tab==='photo'||tab==='layers';$('[data-card=doc]').hidden=!cards||!!l;$('[data-card=layer]').hidden=!cards||!l;
 if(l)$('[data-ltitle]').textContent=String((l.type==='text'?'Texto':l.type==='image'?'Foto':'Forma')+(l.label&&l.label!==(l.type==='text'?'Texto':'')?' · '+l.label:'')).toUpperCase().slice(0,34);
 $('[data-empty]').classList.toggle('on',!d.layers.length);
 var hs=D.historyState||{};var u=$('[data-do=undo]'),r=$('[data-do=redo]');if(u)u.disabled=!hs.undo;if(r)r.disabled=!hs.redo;
 $$('[data-needhint]').forEach(function(h){h.hidden=!!l});
 $$('[data-prop]').forEach(function(e){e.disabled=!l;if(l&&document.activeElement!==e){var pk=e.dataset.prop,v=l[pk];if(pk==='scale')v=Math.round((Number(v)||1)*100);if(v==null)v='';if(e.type==='color'&&!/^#[0-9a-f]{6}$/i.test(v))v=pk==='stroke'?'#000000':'#ffffff';e.value=v}});
 if(tab==='filters'){thumbs();var il=imgLayer();$$('[data-filter]').forEach(function(b){var f=FILTERS[b.dataset.filter];b.classList.toggle('on',!!il&&num(il.brightness,100)===f[1]&&num(il.contrast,100)===f[2]&&num(il.saturation,100)===f[3]&&num(il.hue,0)===f[4]&&num(il.vignette,0)===f[5])})}
 if(tab==='layers')renderLayers();
}
function fstr(f){return 'brightness('+f[1]+'%) contrast('+f[2]+'%) saturate('+f[3]+'%) hue-rotate('+f[4]+'deg)'}
function thumbs(){
 var box=$('[data-fthumbs]');if(!box)return;var l=imgLayer(),key=l?l.id+'|'+l.src:'none';if(box.dataset.key===key)return;box.dataset.key=key;
 box.innerHTML=FILTERS.map(function(f,i){return '<button type="button" class="tool" data-filter="'+i+'"><canvas width="64" height="64"></canvas><span>'+esc(f[0])+'</span></button>'}).join('');
 var cs=Array.prototype.slice.call(box.querySelectorAll('canvas')),src=l&&D.doc.assets[l.src];
 function paint(im){cs.forEach(function(c,i){var x=c.getContext('2d');x.filter=fstr(FILTERS[i]);if(im){var s=Math.min(im.width,im.height);x.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,64,64)}else{var g=x.createLinearGradient(0,0,64,64);g.addColorStop(0,'#10253a');g.addColorStop(.5,'#20bfd2');g.addColorStop(1,'#dc548e');x.fillStyle=g;x.fillRect(0,0,64,64)}})}
 if(src)D.load(src).then(paint).catch(function(){paint(null)});else paint(null);
}
function applyFilter(i){
 var l=imgLayer(),f=FILTERS[i];if(!l||!f){note('Adicione uma foto para aplicar filtros.');return}
 selected=l.id;l.brightness=l.bri=f[1];l.contrast=l.con=f[2];l.saturation=l.sat=f[3];l.hue=f[4];l.vignette=l.vig=f[5];D.commit();draw();
}
function renderLayers(){
 var box=$('[data-layers]');if(!box)return;var a=D.doc.layers;
 if(!a.length){box.innerHTML='<p class="hint">Nenhuma camada ainda.</p>';return}
 box.innerHTML=a.slice().reverse().map(function(l){var id=esc(l.id);return '<div class="lrow'+(l.id===selected?' on':'')+'"><button type="button" class="lname" data-layer="'+id+'">'+ico(l.type==='image'?'photo':l.type==='text'?'text':'shapes',18)+'<span>'+esc(l.label||l.type)+'</span></button>'
 +'<button type="button" class="sq'+(l.visible?'':' off')+'" data-lact="vis" data-id="'+id+'" aria-label="Mostrar ou ocultar">'+ico('eye',18)+'</button><button type="button" class="sq'+(l.locked?'':' off')+'" data-lact="lock" data-id="'+id+'" aria-label="Travar camada">'+ico('lock',18)+'</button>'
 +'<button type="button" class="sq" data-lact="up" data-id="'+id+'" aria-label="Subir camada">'+ico('up',18)+'</button><button type="button" class="sq" data-lact="down" data-id="'+id+'" aria-label="Descer camada">'+ico('down',18)+'</button></div>'}).join('');
}
function layerAct(a,id){
 var l=D.layerById(id);if(!l)return;
 if(a==='up')return D.reorder(id,1),draw();if(a==='down')return D.reorder(id,-1),draw();
 if(a==='vis'){l.visible=!l.visible;l.hide=!l.visible}if(a==='lock')l.locked=!l.locked;D.commit();draw();
}
function cropTo(r){var W=D.doc.width,H=D.doc.height,nw=W,nh=H;if(W/H>r)nw=Math.round(H*r);else nh=Math.round(W/r);D.crop(Math.round((W-nw)/2),Math.round((H-nh)/2),nw,nh);draw()}
function setAspect(v){
 var a=ASPECT.filter(function(x){return x[0]===v})[0];if(!a)return;var d=D.doc,dx=(a[2]-d.width)/2,dy=(a[3]-d.height)/2;
 d.layers.forEach(function(l){l.x+=dx;l.y+=dy});d.width=d.w=a[2];d.height=d.h=a[3];D.commit();draw();
}
function fit(){
 var l=imgLayer();if(!l){note('Adicione uma foto para ajustar à tela.');return}
 var nw=l.naturalWidth||600,nh=l.naturalHeight||600;l.scale=Math.max(D.doc.width/nw,D.doc.height/nh);l.x=D.doc.width/2;l.y=D.doc.height/2;selected=l.id;D.commit();draw();
}
function dup(){
 var l=current()||D.doc.layers[D.doc.layers.length-1];if(!l){note('Nada para duplicar.');return}
 var c=D.clone(l);delete c.id;c.label=(l.label||l.type)+' cópia';c.x+=28;c.y+=28;var n=D.layer(l.type,c);selected=n.id;draw();
}
function sheet(inner){closeSheet();var s=document.createElement('div');s.className='sheet-bg';s.dataset.sheet='';s.innerHTML='<div class="sheet" role="dialog">'+inner+'</div>';root.appendChild(s);s.addEventListener('click',function(e){if(e.target===s)closeSheet()});return s}
function closeSheet(){var s=$('[data-sheet]');if(s)s.remove()}
function openExport(){
 sheet('<h2>Exportar</h2><label>Formato<select data-export-type><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></select></label><label>Resolução<select data-export-scale><option value="1">100% · original</option><option value=".75">75%</option><option value=".5">50%</option></select></label><p class="hint" data-snote></p><div class="row end"><button type="button" data-do="sheet-close">Fechar</button><button type="button" data-do="share">'+ico('share',18)+'Compartilhar HQ</button><button type="button" class="primary" data-do="download">'+ico('dl',18)+'Baixar</button></div>');
}
function exportOpts(){var t=$('[data-export-type]'),s=$('[data-export-scale]'),type=(t&&t.value)||'image/png';return{type:type,scale:Number(s&&s.value)||1,ext:type==='image/jpeg'?'jpg':type==='image/webp'?'webp':'png'}}
function dataUrl(b){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){no(new Error('Não foi possível preparar o arquivo.'))};r.readAsDataURL(b)})}
function saveBlob(blob,name,type){
 var C=w.Capacitor,native=C&&typeof C.isNativePlatform==='function'&&C.isNativePlatform(),p=native&&C.Plugins&&C.Plugins.DwWallpaper;
 return Promise.resolve(false).then(function(){if(p&&typeof p.saveMedia==='function')return dataUrl(blob).then(function(d){return p.saveMedia({data:d,fileName:name,mimeType:type})}).then(function(){return true},function(){return false});return false}).then(function(done){
  if(done)return 'native';var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},15000);return 'web';
 });
}
function doExport(share){
 var o=exportOpts();note('Preparando imagem…');
 return D.exportBlob({type:o.type,scale:o.scale}).then(async function(blob){
  var name=(D.doc.name||'darkwall')+'.'+o.ext,file=new File([blob],name,{type:o.type});
  if(share&&navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:D.doc.name||'DarkWall Studio'});note('Arte enviada para o menu de compartilhamento ✓');return}
  var how=await saveBlob(blob,name,o.type);
  note(how==='native'?'Salvo em Downloads > DarkWall Studio ✓':share?'Imagem salva em qualidade original. Este navegador não oferece compartilhamento direto de arquivos.':'Exportação '+o.ext.toUpperCase()+' concluída ✓');
 }).catch(function(e){if(e&&e.name==='AbortError'){note('Compartilhamento cancelado.');return}note(e&&e.message||'Falha ao exportar')});
}
function openProjects(){
 var s=sheet('<h2>Projetos neste aparelho</h2><div data-plist><p class="hint">Carregando…</p></div><div class="row end"><button type="button" data-do="new">Novo projeto</button><button type="button" data-do="sheet-close">Fechar</button></div>');
 D.list().then(function(a){
  var box=s.querySelector('[data-plist]');if(!box)return;
  if(!a.length){box.innerHTML='<p class="hint">Nenhum projeto salvo ainda. Use Salvar para guardar este.</p>';return}
  box.innerHTML=a.map(function(p){var dt=p.updatedAt?new Date(p.updatedAt).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
   return '<div class="pcard"><button type="button" class="pthumb" data-open="'+esc(p.id)+'">'+(p.thumbnail?'<img alt="" src="'+esc(p.thumbnail)+'">':'<span class="ph"></span>')+'<span><b>'+esc(p.name)+'</b><small>'+esc(dt)+'</small></span></button><button type="button" class="sq" data-del="'+esc(p.id)+'" aria-label="Excluir projeto">'+ico('trash',18)+'</button></div>'}).join('');
 }).catch(function(e){var box=s.querySelector('[data-plist]');if(box)box.innerHTML='<p class="hint">'+esc(e.message||'Falha ao listar projetos')+'</p>'});
}
function act(k){
 var l=current();
 if(k==='close')return closeStudio();
 if(k==='sheet-close')return closeSheet();
 if(k==='video'){w.dispatchEvent(new CustomEvent('darkwall:studio-video'));return}
 if(k==='photo')return $('[data-file]').click();
 if(k==='text'){l=D.layer('text',{text:'Seu texto',label:'Texto'});selected=l.id;setTab('text');return}
 if(k==='rect'){l=D.layer('rect',{label:'Retângulo',color:'#d4af37'});selected=l.id;return draw()}
 if(k==='circle'){l=D.layer('circle',{label:'Círculo',color:'#d4af37'});selected=l.id;return draw()}
 if(k==='line'){l=D.layer('line',{label:'Linha',color:'#d4af37',width:700,strokeWidth:12});selected=l.id;return draw()}
 if(k==='undo'){D.undo();return draw()}if(k==='redo'){D.redo();return draw()}
 if(k==='save')return D.save().then(function(){note('Projeto salvo neste aparelho ✓')}).catch(function(e){note(e.message)});
 if(k==='rotate'){D.rotateCanvas(90);return draw()}
 if(k==='crop916')return cropTo(9/16);if(k==='crop45')return cropTo(4/5);if(k==='crop11')return cropTo(1);
 if(k==='fit')return fit();if(k==='duplicate')return dup();
 if(k==='flip'){l=l||imgLayer();if(!l){note('Adicione uma foto para espelhar.');return}l.flip=(l.flip||1)*-1;D.commit();return draw()}
 if(k==='delete'&&l){D.doc.layers=D.doc.layers.filter(function(x){return x.id!==l.id});D.commit();selected=null;return draw()}
 if(k==='deselect'){selected=null;return draw()}
 if(k==='export')return openExport();if(k==='download')return doExport(false);if(k==='share')return doExport(true);
 if(k==='projects')return openProjects();
 if(k==='new'){if(confirm('Criar projeto novo? O projeto atual fica salvo neste aparelho.')){if(D.save)D.save().catch(function(){});D.novo();selected=null;closeSheet();draw()}return}
}
function pos(e){var r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*D.doc.width,y:(e.clientY-r.top)/r.height*D.doc.height}}
function hit(p){
 var a=D.doc.layers,c=cv.getContext('2d');
 for(var i=a.length-1;i>=0;i--){var l=a[i];if(!l.visible||l.locked)continue;var b=D.box(c,l),s=Math.abs(l.scale)||1,r=-(l.rot||0)*Math.PI/180,dx=p.x-l.x,dy=p.y-l.y,lx=dx*Math.cos(r)-dy*Math.sin(r),ly=dx*Math.sin(r)+dy*Math.cos(r);
  if(Math.abs(lx)<=b[0]*s/2&&Math.abs(ly)<=b[1]*s/2)return l}
 return null;
}
function bind(){
 root.addEventListener('click',function(e){
  var t=e.target.closest('[data-tab]');if(t)return setTab(t.dataset.tab);
  t=e.target.closest('[data-filter]');if(t)return applyFilter(Number(t.dataset.filter));
  t=e.target.closest('[data-lact]');if(t)return layerAct(t.dataset.lact,t.dataset.id);
  t=e.target.closest('[data-layer]');if(t){selected=t.dataset.layer;return draw()}
  t=e.target.closest('[data-open]');if(t){var id=t.dataset.open;return D.open(id).then(function(){selected=null;closeSheet();draw()}).catch(function(x){note(x.message)})}
  t=e.target.closest('[data-del]');if(t){if(confirm('Excluir este projeto do aparelho?')){D.apagar(t.dataset.del).then(openProjects)}return}
  t=e.target.closest('[data-do]');if(t&&!t.disabled)act(t.dataset.do);
 });
 root.addEventListener('change',function(e){
  var t=e.target;
  if(t.matches('[data-file]')){var f=t.files&&t.files[0];if(f)D.addImage(f).then(function(l){selected=l.id;draw();note('Imagem adicionada ✓')}).catch(function(x){note(x.message)});t.value=''}
  if(t.matches('[data-aspect]'))setAspect(t.value);
 });
 root.addEventListener('input',function(e){
  var t=e.target,k=t.dataset.prop,l=current();
  if(t.matches('[data-bg]')){D.doc.bg=t.value;D.commit();draw();return}
  if(t.matches('[data-name]')){D.doc.name=t.value;return}
  if(k&&l){var v=t.value;if(k==='scale')v=Number(v)/100;else if(!['text','color','stroke','font','align','fontStyle'].includes(k))v=Number(v);l[k]=v;D.commit();draw()}
 });
 cv.addEventListener('pointerdown',function(e){
  var p=pos(e),l=hit(p);
  if(l){selected=l.id;drag={id:l.id,x:p.x,y:p.y,lx:l.x,ly:l.y};try{cv.setPointerCapture(e.pointerId)}catch(x){}}else selected=null;
  draw();
 });
 cv.addEventListener('pointermove',function(e){if(!drag)return;var p=pos(e),l=D.layerById(drag.id);if(l){l.x=drag.lx+p.x-drag.x;l.y=drag.ly+p.y-drag.y;draw()}});
 function end(){if(drag){drag=null;D.commit();draw()}}
 cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
}
/* Editor de vídeo: mesmo visual do Studio e sempre acima dele (antes ficava atrás, z-index 10020 < 10060) */
(function(){
 if(document.getElementById('dw-video-skin'))return;var V='html #dw-video-studio',R=[
 ['','z-index:10070!important;background:#0b0e14;--a:#1fd8ee;--line:#2a3442'],
 [' header','min-height:0;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 8px;gap:8px;background:#10161f;border-bottom:1px solid #2a3442'],
 [' header b','font-size:13px;letter-spacing:.04em'],
 [' header button','min-height:38px;padding:0 12px;font-size:13px;border-radius:11px;white-space:nowrap;flex:0 0 auto'],
 [' button.primary','background:#1fd8ee;border-color:#1fd8ee;color:#04161a;font-weight:800;box-shadow:0 4px 18px #1fd8ee40'],
 [' main','display:flex;flex-direction:column;gap:0;padding:0;overflow:hidden'],
 [' .preview','flex:1 1 auto;min-height:150px;height:auto;max-height:none;border:0;border-radius:0;padding:10px;gap:6px'],
 [' .preview video','flex:1 1 auto;min-height:0;width:auto;max-width:100%;max-height:none;object-fit:contain'],
 [' .track','padding:6px 10px;gap:10px;border-radius:10px'],[' .track label','font-size:12px'],
 [' aside','flex:0 0 auto;min-height:0;max-height:42dvh;overflow:auto;padding:0 12px 10px;border:0;border-top:1px solid #2a3442;border-radius:0;background:#10161f'],
 [' .v-tabs','position:sticky;top:0;z-index:1;margin:0 -12px 8px;padding:0 10px;gap:2px;background:#10161f;border-bottom:1px solid #2a3442'],
 [' .v-tabs button','min-height:42px;padding:0 12px;border:0;border-bottom:2px solid transparent;border-radius:0;background:transparent;color:#9aa6b6;font-weight:600'],
 [' .v-tabs button.active','color:#fff;border-bottom-color:#1fd8ee'],
 [' h3','margin:2px 0 8px'],
 [' .v-tools','display:flex;gap:8px;overflow-x:auto;padding:2px 0'],
 [' .v-tools button','flex:0 0 78px;min-height:70px;padding:6px 4px;font-size:12px;white-space:normal;line-height:1.15'],
 [' .v-tools button[data-vfilter-pick]','min-height:88px'],
 [' .v-section[data-vsection=adjust].active,'+V+' .v-section[data-vsection=text].active','display:grid;grid-template-columns:1fr 1fr;gap:0 14px'],
 [' .v-section[data-vsection=adjust] h3,'+V+' .v-section[data-vsection=text] h3','grid-column:1/-1'],
 [' label','margin:6px 0'],
 [' aside>p.muted','margin:8px 0 0;font-size:11px'],
 [' footer','padding:6px 12px calc(6px + env(safe-area-inset-bottom,0px));background:#0d1219']];
 var css=R.map(function(r){return V+r[0]+'{'+r[1]+'}'}).join('')+'html [data-vexport-dialog]{z-index:10080!important}'
 +'@media(max-width:420px){'+V+' header{gap:6px;padding-left:10px;padding-right:10px}'+V+' header b{font-size:11px;letter-spacing:.02em}'+V+' header>span[style]{font-size:11px}'+V+' header button{padding:0 10px}}'
 +'@media(min-width:900px){'+V+' main{flex-direction:row}'+V+' aside{flex:0 0 360px;max-height:none;border-top:0;border-left:1px solid #2a3442}}';
 var st=document.createElement('style');st.id='dw-video-skin';st.textContent=css;document.head.appendChild(st);
})();
w.addEventListener('darkwall:studio-open',open);w.addEventListener('dwstudio:change',draw);w.addEventListener('dwstudio:error',function(e){note(e.detail&&e.detail.message||'Falha no editor')});
function inject(){var nav=document.getElementById('nav');if(!nav||nav.querySelector('[data-studio-launch]'))return;var b=document.createElement('button');b.type='button';b.className='chip';b.dataset.studioLaunch='1';b.textContent='✦ Studio';b.setAttribute('aria-label','Abrir Studio Criativo');b.title='Abrir Studio Criativo';nav.appendChild(b)}
var navEl=document.getElementById('nav');if(navEl)new MutationObserver(inject).observe(navEl,{childList:true});inject();document.addEventListener('click',function(e){if(e.target.closest('[data-studio-launch]')){e.preventDefault();open()}});
w.addEventListener('dwstudio:select',function(e){if(e.detail&&e.detail.id){selected=e.detail.id;draw()}});
})(window);
