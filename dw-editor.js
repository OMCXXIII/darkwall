/* DarkWall Studio UI 3 · editor de imagem (usa a API DWS de dw-editor-core.js) */
(function(w){
'use strict';var D=w.DWS;if(!D)return;
var root,cv,sel=null,tab='add',ptr=new Map(),g=null,phone=false,safe=false,guide={},projects=[];
var $=function(s){return root&&root.querySelector(s)},cur=function(){return sel&&D.layerById(sel)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})};
var btn=function(a,t,v,on){return'<button type="button" data-a="'+a+'"'+(v!=null?' data-v="'+esc(v)+'"':'')+(on?' class="on" aria-pressed="true"':'')+({'↶':' aria-label="Desfazer"','↷':' aria-label="Refazer"','↑':' aria-label="Subir camada"','↓':' aria-label="Descer camada"'}[t]||'')+'>'+t+'</button>'};
var row=function(h){return'<div class="r">'+h+'</div>'};
var CSS='#dw-studio button,#dw-studio input,#dw-studio select{min-height:48px!important}#dw-studio :focus-visible{outline:3px solid #fff;outline-offset:2px}#dw-studio output{font-size:12px;text-align:right}#dw-studio label:has(output){grid-template-columns:88px 1fr 44px}#dw-studio .r img{flex:0 0 40px;height:48px;object-fit:cover;border-radius:6px}#dw-studio{position:fixed;inset:0;z-index:10060;display:flex;flex-direction:column;background:#07090d;color:#f2f5f8;font:14px system-ui,sans-serif;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)}#dw-studio *{box-sizing:border-box}#dw-studio button,#dw-studio input,#dw-studio select,#dw-studio textarea{font:inherit;color:inherit;background:#171d27;border:1px solid #2d3745;border-radius:10px;min-height:42px;padding:8px 12px}#dw-studio .on,#dw-studio .go{border-color:var(--dw-accent,#00d8ff);color:var(--dw-accent,#00d8ff)}#dw-studio .go{background:var(--dw-accent,#00d8ff);color:#031318;font-weight:700}#dw-studio header{display:flex;gap:6px;padding:8px;align-items:center}#dw-studio header input{flex:1;min-width:0}#dw-studio main{flex:1;min-height:0;display:flex;flex-direction:column}#dw-studio .stage{flex:1;min-height:0;position:relative;margin:8px}#dw-studio canvas{position:absolute;inset:0;margin:auto;max-width:100%;max-height:100%;touch-action:none}#dw-studio aside{display:flex;flex-direction:column;background:#10141c;max-height:44%}#dw-studio .p{overflow:auto;padding:12px;display:grid;gap:10px;align-content:start}#dw-studio nav{display:flex;gap:4px;padding:6px;order:2;border-top:1px solid #2d3745}#dw-studio nav button{flex:1;padding:6px 2px;font-size:12px}#dw-studio .r{display:flex;gap:6px;flex-wrap:wrap}#dw-studio .r>*{flex:1}#dw-studio label{display:grid;grid-template-columns:88px 1fr;align-items:center;gap:8px}#dw-studio input[type=range]{padding:0;border:0;background:none;width:100%;accent-color:var(--dw-accent,#00d8ff)}#dw-studio [role=status]{font-size:12px;text-align:center;color:#9fabba;min-height:18px}#dw-studio .pj{display:grid;grid-template-columns:48px 1fr auto;gap:8px;align-items:center}#dw-studio .pj img{width:48px;height:80px;object-fit:cover;border-radius:6px}@media(min-width:800px){#dw-studio main{flex-direction:row}#dw-studio aside{width:340px;max-height:none}#dw-studio nav{order:0;border:0}#dw-studio .p{flex:1}}';
var LOOKS={Original:[100,100,100,0,0],Cinema:[92,125,85,-8,45],Neon:[105,120,170,0,25],'P&B':[100,125,0,0,30],Frio:[100,108,90,18,15],Quente:[106,105,120,-14,10]};
var SIZES={'Celular 20:9':[1080,2400],'Story 9:16':[1080,1920],'Post 4:5':[1080,1350],'Quadrado':[1080,1080]};
function note(s){var e=$('[role=status]');if(e)e.textContent=s||''}
function sz(l){var b=D.box(cv.getContext('2d'),l),s=l.scale||1;return[b[0]*s,b[1]*s]}
function paint(){if(!root)return;var d=D.doc,k=Math.min(1,720/d.width,1280/d.height);D.render(cv,k);var c=cv.getContext('2d'),l=cur(),px=d.width/(cv.clientWidth||d.width);
 if(phone){c.fillStyle='#fff';c.textAlign='center';c.textBaseline='alphabetic';c.font='300 '+d.width*.22+'px system-ui';c.fillText('09:41',d.width/2,d.height*.2);c.font=d.width*.04+'px system-ui';c.fillText('sexta-feira, 11 de dezembro',d.width/2,d.height*.23);return}
 c.strokeStyle='#00d8ff';c.lineWidth=2*px;
 if(safe){c.setLineDash([8*px,8*px]);c.strokeRect(d.width*.06,d.height*.25,d.width*.88,d.height*.62);c.setLineDash([])}
 if(guide.x){c.beginPath();c.moveTo(d.width/2,0);c.lineTo(d.width/2,d.height);c.stroke()}
 if(guide.y){c.beginPath();c.moveTo(0,d.height/2);c.lineTo(d.width,d.height/2);c.stroke()}
 if(l&&l.visible){var s=sz(l);c.save();c.translate(l.x,l.y);c.rotate(l.rot*Math.PI/180);c.strokeRect(-s[0]/2,-s[1]/2,s[0],s[1]);if(!l.locked){c.fillStyle='#00d8ff';c.beginPath();c.arc(s[0]/2,s[1]/2,11*px,0,7);c.fill()}c.restore()}}
function slider(k,n,a,b,step){var l=cur(),v=k==='scale'?Math.round(l.scale*100):l[k];return'<label>'+n+'<input type="range" data-p="'+k+'" min="'+a+'" max="'+b+'" step="'+(step||1)+'" value="'+(v||0)+'"><output>'+Math.round((v||0)*100)/100+'</output></label>'}
function panel(){var f=document.activeElement,key=f&&root.contains(f)&&f.dataset.a?'[data-a="'+f.dataset.a+'"]'+(f.dataset.v?'[data-v="'+f.dataset.v+'"]':''):'';var l=cur(),h='',d=D.doc;
 if(tab==='add')h=row(btn('photo','Foto')+btn('add','Texto','text'))+row(btn('add','Retângulo','rect')+btn('add','Círculo','circle')+btn('add','Linha','line'))+row(btn('video','Editor de vídeo')+btn('projects','Meus projetos')+btn('new','Novo'));
 else if(tab==='layers')h=d.layers.slice().reverse().map(function(x){return row((x.type==='image'?'<img alt="" src="'+esc(d.assets[x.src])+'">':'')+btn('pick',esc(x.type==='text'?x.text.slice(0,18):x.label||x.type),x.id,x.id===sel)+btn('up','↑',x.id)+btn('down','↓',x.id)+btn('eye',x.visible?'Ocultar':'Mostrar',x.id)+btn('lock',x.locked?'Destravar':'Travar',x.id))}).join('')||'Nenhuma camada. Adicione uma foto ou um texto.';
 else if(tab==='canvas')h=row(Object.keys(SIZES).map(function(n){return btn('size',n,n,d.width===SIZES[n][0]&&d.height===SIZES[n][1])}).join(''))+'<label>Fundo<input type="color" data-bg value="'+esc(d.bg)+'"></label>'+row(btn('rotate','Girar 90°')+btn('phone','Ver no celular',null,phone)+btn('safe','Margem segura',null,safe));
 else if(tab==='export')h='<label>Formato<select data-fmt><option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WebP</option></select></label><label>Resolução<select data-res><option value="1">100%</option><option value=".75">75%</option><option value=".5">50%</option></select></label>'+row(btn('download','Baixar imagem')+btn('share','Compartilhar')+btn('save','Salvar projeto'));
 else if(tab==='projects')h=projects.map(function(p){return'<div class="pj"><img alt="" src="'+esc(p.thumbnail||'')+'">'+btn('open',esc(p.name),p.id)+btn('rm','Excluir',p.id)+'</div>'}).join('')||'Nenhum projeto salvo neste aparelho.';
 else if(!l)h='Toque em um elemento da arte para editar.';
 else if(tab==='adjust')h=row(Object.keys(LOOKS).map(function(n){return btn('look',n,n)}).join(''))+slider('brightness','Brilho',0,200)+slider('contrast','Contraste',0,200)+slider('saturation','Saturação',0,200)+slider('hue','Matiz',-180,180)+slider('blur','Desfoque',0,40)+slider('vignette','Vinheta',0,100);
 else{if(l.type==='text')h='<textarea rows="2" data-p="text" aria-label="Texto">'+esc(l.text)+'</textarea><label>Fonte<select data-p="font">'+['Arial','Georgia','Times New Roman','Impact','Verdana','monospace','cursive'].map(function(f){return'<option'+(f===l.font?' selected':'')+'>'+f+'</option>'}).join('')+'</select></label>'+slider('fontSize','Tamanho',18,320)+slider('lineHeight','Entrelinha',.8,2.2,.05)+slider('spacing','Espaçamento',-5,40)+'<label>Alinhar<select data-p="align">'+[['left','Esquerda'],['center','Centro'],['right','Direita']].map(function(a){return'<option value="'+a[0]+'"'+(l.align===a[0]?' selected':'')+'>'+a[1]+'</option>'}).join('')+'</select></label>'+row(btn('bold','Negrito',null,l.fontWeight>=700)+btn('italic','Itálico',null,l.fontStyle==='italic'));
  if(l.type!=='image')h+='<label>Cor<input type="color" data-p="color" value="'+esc(l.color)+'"></label><label>Cor contorno<input type="color" data-p="stroke" value="'+esc(l.stroke||'#000000')+'"></label>'+slider('strokeWidth','Contorno',0,30);
  else h+=row(btn('fit','Preencher tela','cover')+btn('fit','Caber inteira','contain'));
  h+=slider('scale','Escala',5,400)+slider('rot','Giro',-180,180)+slider('opacity','Opacidade',0,100)+slider('shadow','Sombra',0,80)+['x','y'].map(function(k){return'<label>Posição '+k.toUpperCase()+'<input type="number" data-p="'+k+'" value="'+Math.round(l[k])+'"></label>'}).join('')+row([['l','Esquerda'],['r','Direita'],['t','Topo'],['b','Base']].map(function(a){return btn('edge',a[1],a[0])}).join(''))+row(btn('center','Centralizar')+btn('flip','Espelhar')+btn('dup','Duplicar')+btn('del','Excluir'))}
 $('.p').innerHTML=h;root.querySelectorAll('nav button').forEach(function(b){b.classList.toggle('on',b.dataset.v===tab)});if(key&&$(key))$(key).focus()}
function refresh(){if(!root)return;if(!cur())sel=null;$('[data-name]').value=D.doc.name;panel();paint()}
function pick(id){sel=id;if(tab!=='adjust')tab='edit';refresh()}
function addFile(f){note('Abrindo foto…');D.addImage(f).then(function(l){var d=D.doc;l.scale=Math.max(d.width/l.naturalWidth,d.height/l.naturalHeight);D.commit();pick(l.id);note('Arraste para posicionar. Use dois dedos para ampliar.')}).catch(function(e){note(e.message)})}
async function output(share){var t=$('[data-fmt]').value,type='image/'+t;note('Gerando imagem…');
 var b=await D.exportBlob({type:type,scale:+$('[data-res]').value}),name=D.doc.name.replace(/[^\wÀ-ú-]+/g,'_')+'.'+(t==='jpeg'?'jpg':t),f=new File([b],name,{type:type});
 var C=w.Capacitor,native=C&&C.isNativePlatform&&C.isNativePlatform(),p=native&&C.Plugins&&C.Plugins.DwWallpaper;
 if(share&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return note('Arte compartilhada.')}
 if(p&&p.saveMedia){var data=await new Promise(function(ok){var r=new FileReader();r.onload=function(){ok(r.result)};r.readAsDataURL(b)});await p.saveMedia({data:data,fileName:name,mimeType:type});return note('Salva em Downloads.')}
 var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},15000);note('Imagem baixada.')}
async function act(a,v){var l=cur(),d=D.doc,x=v&&D.layerById(v);
 if(a==='tab'){tab=v;phone=false}
 else if(a==='close'){D.save().catch(function(){});root.remove();root=null;return}
 else if(a==='photo')return $('[data-file]').click();
 else if(a==='video')return w.dispatchEvent(new CustomEvent('darkwall:studio-video'));
 else if(a==='add'){var o={text:{text:'Seu texto',label:'Texto',width:1,height:1,shadow:12},rect:{label:'Retângulo',color:'#00d8ff'},circle:{label:'Círculo',color:'#00d8ff'},line:{label:'Linha',height:40,strokeWidth:12}}[v];return pick(D.layer(v,o).id)}
 else if(a==='new'){await D.save().catch(function(){});D.novo();sel=null}
 else if(a==='undo'||a==='redo')D[a]();
 else if(a==='pick')return pick(v);
 else if(a==='up'||a==='down')D.reorder(v,a==='up'?1:-1);
 else if(a==='eye'){x.visible=!x.visible;x.hide=!x.visible;D.commit()}
 else if(a==='lock'){x.locked=!x.locked;D.commit()}
 else if(a==='size'){var s=SIZES[v];d.layers.forEach(function(y){y.x+=(s[0]-d.width)/2;y.y+=(s[1]-d.height)/2});d.width=d.w=s[0];d.height=d.h=s[1];D.commit()}
 else if(a==='rotate')D.rotateCanvas(90);
 else if(a==='phone')phone=!phone;
 else if(a==='safe')safe=!safe;
 else if(a==='download'||a==='share')return output(a==='share');
 else if(a==='save'){await D.save();return note('Projeto salvo neste aparelho.')}
 else if(a==='projects'){await D.save();projects=await D.list();tab='projects'}
 else if(a==='open'){await D.open(v);sel=null;tab='add'}
 else if(a==='rm'){if(!confirm('Excluir este projeto?'))return;await D.apagar(v);projects=await D.list()}
 else if(l){
  if(a==='look'){var k=LOOKS[v];['brightness','contrast','saturation','hue','vignette'].forEach(function(n,i){l[n]=k[i]});l.bri=k[0];l.con=k[1];l.sat=k[2];l.vig=k[4]}
  else if(a==='bold')l.fontWeight=l.fontWeight>=700?400:800;
  else if(a==='italic')l.fontStyle=l.fontStyle==='italic'?'normal':'italic';
  else if(a==='fit')Object.assign(l,{x:d.width/2,y:d.height/2,rot:0,scale:Math[v==='cover'?'max':'min'](d.width/l.naturalWidth,d.height/l.naturalHeight)});
  else if(a==='center'){l.x=d.width/2;l.y=d.height/2}
  else if(a==='flip')l.flip*=-1;
  else if(a==='edge'){var z=sz(l);if(v==='l')l.x=z[0]/2;if(v==='r')l.x=d.width-z[0]/2;if(v==='t')l.y=z[1]/2;if(v==='b')l.y=d.height-z[1]/2}
  else if(a==='del'){d.layers.splice(d.layers.indexOf(l),1);sel=null}
  else if(a==='dup'){var c=D.clone(l);delete c.id;c.x+=40;c.y+=40;return pick(D.layer(c.type,c).id)}
  D.commit()}
 refresh()}
function pt(e){var r=cv.getBoundingClientRect(),k=D.doc.width/r.width;return{x:(e.clientX-r.left)*k,y:(e.clientY-r.top)*k,k:k}}
function local(l,p){var a=-l.rot*Math.PI/180,x=p.x-l.x,y=p.y-l.y;return[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]}
var dist=function(a,b){return Math.hypot(a.x-b.x,a.y-b.y)||1},ang=function(a,b){return Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI};
function down(e){if(phone)return;var p=pt(e),l=cur();cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,p);
 if(ptr.size===2&&l&&!l.locked){var q=[...ptr.values()];g={m:'pinch',d:dist(q[0],q[1]),a:ang(q[0],q[1]),s:l.scale,r:l.rot};return}
 if(l&&!l.locked){var s=sz(l),c=local(l,p);if(Math.hypot(c[0]-s[0]/2,c[1]-s[1]/2)<24*p.k){var o={x:l.x,y:l.y};g={m:'handle',d:dist(o,p),a:ang(o,p),s:l.scale,r:l.rot};return}}
 var hit=D.doc.layers.slice().reverse().find(function(y){if(!y.visible)return false;var s=sz(y),c=local(y,p);return Math.abs(c[0])<=s[0]/2&&Math.abs(c[1])<=s[1]/2});
 g=hit&&!hit.locked?{m:'move',x:p.x-hit.x,y:p.y-hit.y}:null;if(hit&&hit.id!==sel)pick(hit.id);else if(!hit){sel=null;refresh()}}
function move(e){if(!ptr.has(e.pointerId))return;var p=pt(e),l=cur();ptr.set(e.pointerId,p);if(!g||!l)return;
 if(g.m==='move'){var cx=D.doc.width/2,cy=D.doc.height/2;l.x=p.x-g.x;l.y=p.y-g.y;guide={x:Math.abs(l.x-cx)<8*p.k,y:Math.abs(l.y-cy)<8*p.k};if(guide.x)l.x=cx;if(guide.y)l.y=cy}
 else{var q=[...ptr.values()],a=g.m==='pinch'?q[0]:l,b=g.m==='pinch'?q[1]:p;if(!b)return;l.scale=Math.max(.03,g.s*dist(a,b)/g.d);l.rot=Math.round(g.r+ang(a,b)-g.a)}
 g.moved=true;paint()}
function up(e){ptr.delete(e.pointerId);if(ptr.size)return;var m=g&&g.moved;g=null;guide={};if(m){D.commit();panel()}paint()}
function open(){if(root)return refresh();root=document.createElement('div');root.id='dw-studio';
 root.innerHTML='<style>'+CSS+'</style><header>'+btn('close','Voltar')+'<input data-name aria-label="Nome do projeto" maxlength="80">'+btn('undo','↶')+btn('redo','↷')+'<button type="button" class="go" data-a="tab" data-v="export">Exportar</button></header><main><div class="stage"><canvas></canvas></div><aside><nav>'+[['add','Adicionar'],['edit','Editar'],['adjust','Efeitos'],['layers','Camadas'],['canvas','Tela']].map(function(t){return btn('tab',t[1],t[0])}).join('')+'</nav><div class="p"></div><div role="status" aria-live="polite"></div></aside></main><input type="file" data-file accept="image/png,image/jpeg,image/webp,image/gif,image/avif" hidden>';
 document.body.appendChild(root);cv=$('canvas');
 root.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(b)act(b.dataset.a,b.dataset.v).catch(function(x){note(x.name==='AbortError'?'Cancelado.':x.message)})});
 root.addEventListener('input',function(e){var t=e.target,k=t.dataset.p,l=cur();if(t.hasAttribute('data-name'))D.doc.name=t.value;else if(t.hasAttribute('data-bg')){D.doc.bg=t.value;paint()}else if(k&&l){var v=t.type==='range'||t.type==='number'?+t.value:t.value;if(t.type==='range'&&t.nextElementSibling)t.nextElementSibling.value=v;if(k==='scale')v/=100;l[k]=v;if(k==='brightness')l.bri=v;if(k==='contrast')l.con=v;if(k==='saturation')l.sat=v;if(k==='vignette')l.vig=v;if(k==='fontSize')l.size=v;paint()}});
 root.addEventListener('change',function(e){var t=e.target;if(t.hasAttribute('data-file')){if(t.files[0])addFile(t.files[0]);t.value=''}else if(!t.matches('[data-fmt],[data-res]'))D.commit()});
 cv.onpointerdown=down;cv.onpointermove=move;cv.onpointerup=cv.onpointercancel=up;
 D.prepareAssets().then(paint);refresh()}
w.addEventListener('darkwall:studio-open',function(){tab='add';open()});
w.addEventListener('dwstudio:select',function(e){if(root&&e.detail&&e.detail.id){var l=D.layerById(e.detail.id);if(l&&l.type==='image'){l.scale=Math.max(D.doc.width/l.naturalWidth,D.doc.height/l.naturalHeight);D.commit()}pick(e.detail.id)}});
w.addEventListener('dwstudio:error',function(e){note(e.detail&&e.detail.message)});
document.addEventListener('keydown',function(e){if(!root||document.getElementById('dw-video-studio')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();act(e.shiftKey?'redo':'undo')}else if(e.key==='Delete'&&cur())act('del');else if(e.key==='Escape'){sel=null;refresh()}else if(/^Arrow/.test(e.key)&&cur()&&!cur().locked){e.preventDefault();var n=e.shiftKey?10:1,l=cur();l.x+=e.key==='ArrowLeft'?-n:e.key==='ArrowRight'?n:0;l.y+=e.key==='ArrowUp'?-n:e.key==='ArrowDown'?n:0;D.commit();refresh()}});
function inject(){var n=document.getElementById('nav');if(!n||n.querySelector('[data-studio-launch]'))return;var b=document.createElement('button');b.type='button';b.className='chip';b.dataset.studioLaunch='1';b.textContent='✦ Studio';n.appendChild(b)}
var n=document.getElementById('nav');if(n)new MutationObserver(inject).observe(n,{childList:true});inject();
document.addEventListener('click',function(e){if(e.target.closest('[data-studio-launch]')){e.preventDefault();open()}});
})(window);
