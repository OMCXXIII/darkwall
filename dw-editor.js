/* DarkWall Studio · interface do editor de imagem */
(function(){
/* no app Android o download da arte ainda não funciona: o Studio fica só no site */
if(!window.DWS||(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()))return;
var S=window.DWS,el,cv,sel=null,orig=false;
var css='#dws{position:fixed;inset:0;z-index:9000;background:#121316;color:#f4f4f6;display:none;flex-direction:column;font:14px system-ui,sans-serif}#dws.on{display:flex}#dws button,#dws select,#dws input,#dws textarea{font:inherit;color:inherit;background:#23262d;border:1px solid #333742;border-radius:8px;padding:7px 10px}#dws .bar{display:flex;gap:6px;padding:8px;overflow-x:auto;flex:none;background:#1b1d22;align-items:center}#dws .bar button{white-space:nowrap}#dws main{flex:1;min-height:0;display:flex;flex-direction:column}#dws .st{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:12px}#dws canvas{max-width:100%;max-height:100%;touch-action:none;box-shadow:0 0 0 1px #333742}#dws aside{background:#1b1d22;padding:10px;overflow:auto;max-height:36vh}#dws label{display:grid;grid-template-columns:92px 1fr;align-items:center;gap:8px;margin:5px 0}#dws .ly{display:flex;gap:4px;margin:4px 0}#dws .ly span{flex:1;padding:7px;cursor:pointer}#dws .sel{color:#00D8FF}@media(min-width:800px){#dws main{flex-direction:row}#dws aside{width:300px;max-height:none}}';
var NOMES={image:'Foto',text:'Texto',rect:'Quadrado',circle:'Círculo'};
function q(s){return el.querySelector(s)}
function cur(){return S.doc.layers.find(function(l){return l.id===sel})}
function draw(){S.render(cv,.4,orig)}
function msg(t){q('[data-msg]').textContent=t}
function painel(){var l=cur(),h='';
 if(l){var r=function(k,n,a,b,s){return '<label>'+n+'<input type="range" data-p="'+k+'" min="'+a+'" max="'+b+'" step="'+(s||1)+'" value="'+l[k]+'"></label>'};
  if(l.type==='text')h+='<label>Texto<textarea data-p="text">'+esc(l.text)+'</textarea></label><label>Fonte<select data-p="font">'+['system-ui','serif','monospace','cursive','Impact'].map(function(f){return '<option'+(f===l.font?' selected':'')+'>'+f+'</option>'}).join('')+'</select></label>'+r('size','Tamanho',24,320);
  if(l.type!=='image')h+='<label>Cor<input type="color" data-p="color" value="'+l.color+'"></label>'+r('shadow','Sombra',0,60);
  h+=r('scale','Escala',.05,4,.01)+r('rot','Giro',-180,180)+r('op','Opacidade',0,100)+r('bri','Brilho',0,200)+r('con','Contraste',0,200)+r('sat','Saturação',0,200)+r('hue','Matiz',-180,180)+r('blur','Desfoque',0,40)+r('vig','Vinheta',0,100)+'<button data-a="flip">Espelhar</button> <button data-a="dup">Duplicar</button>'}
 else h='<p>Adicione uma foto ou toque numa camada para editar.</p>';
 h+='<p>Camadas</p>'+S.doc.layers.slice().reverse().map(function(x){return '<div class="ly"><span data-sel="'+x.id+'" class="'+(x.id===sel?'sel':'')+'">'+NOMES[x.type]+(x.type==='text'?': '+esc(x.text.slice(0,16)):'')+'</span><button data-a="up" data-id="'+x.id+'" aria-label="Subir">↑</button><button data-a="hide" data-id="'+x.id+'">'+(x.hide?'Mostrar':'Ocultar')+'</button><button data-a="del" data-id="'+x.id+'">Excluir</button></div>'}).join('');
 q('aside').innerHTML=h}
function tudo(){q('[data-name]').value=S.doc.name;draw();painel()}
function foto(file){if(!/^image\/(png|jpeg|webp)$/.test(file.type))return msg('Use JPG, PNG ou WebP.');if(file.size>20e6)return msg('A foto passa de 20 MB.');
 var r=new FileReader();r.onload=async function(){try{var i=await S.load(r.result),D=S.doc,k='a'+Date.now();D.assets[k]=r.result;sel=S.layer('image',{src:k,scale:Math.max(D.w/i.width,D.h/i.height)}).id;tudo();msg('')}catch(e){msg('Não foi possível abrir a foto.')}};r.readAsDataURL(file)}
function exportar(){var f=q('[data-fmt]').value,c=document.createElement('canvas');S.render(c,1);c.toBlob(function(b){if(!b)return msg('Falha ao exportar.');var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=S.doc.name.replace(/[^\w-]+/g,'_')+'.'+b.type.split('/')[1];a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},4000);msg('Imagem exportada.')},f,.92)}
async function projetos(){var L=await S.listar();q('aside').innerHTML='<p>Meus projetos</p>'+(L.sort(function(a,b){return b.at-a.at}).map(function(p){return '<div class="ly"><span data-open="'+p.id+'">'+esc(p.name)+'</span><button data-rm="'+p.id+'">Excluir</button></div>'}).join('')||'<p>Nenhum projeto salvo.</p>')}
var A={fechar:function(){el.classList.remove('on')},undo:function(){S.step(-1);tudo()},redo:function(){S.step(1);tudo()},
 foto:function(){q('[data-file]').click()},texto:function(){sel=S.layer('text',{}).id;tudo()},rect:function(){sel=S.layer('rect',{}).id;tudo()},circle:function(){sel=S.layer('circle',{}).id;tudo()},
 novo:function(){S.novo();sel=null;tudo()},projetos:projetos,exportar:exportar,
 salvar:async function(){await S.salvar();msg('Projeto salvo neste aparelho.')},
 flip:function(){cur().flip*=-1},dup:function(){var c=Object.assign({},cur());delete c.id;c.x+=40;c.y+=40;sel=S.layer(c.type,c).id}};
function montar(){var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);el=document.createElement('div');el.id='dws';
 var b=function(a,t){return '<button data-a="'+a+'">'+t+'</button>'};
 el.innerHTML='<div class="bar">'+b('fechar','Voltar')+'<input data-name aria-label="Nome do projeto" style="width:130px">'+b('undo','Desfazer')+b('redo','Refazer')+'<button data-orig>Ver original</button>'+b('salvar','Salvar')+'<select data-fmt aria-label="Formato"><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></select>'+b('exportar','Exportar')+'<span data-msg role="status"></span></div><main><div class="st"><canvas></canvas></div><aside></aside></main><div class="bar">'+b('foto','Foto')+b('texto','Texto')+b('rect','Quadrado')+b('circle','Círculo')+b('projetos','Meus projetos')+b('novo','Novo')+'<input type="file" data-file accept="image/png,image/jpeg,image/webp" hidden></div>';
 document.body.appendChild(el);cv=q('canvas');
 el.addEventListener('click',async function(e){var t=e.target,d=t.dataset;try{
  if(d.sel){sel=d.sel;painel()}else if(d.open){var p=(await S.listar()).find(function(x){return x.id===d.open});await S.abrir(p);sel=null;tudo()}
  else if(d.rm){await S.apagar(d.rm);projetos()}
  else if(d.id){var L=S.doc.layers,i=L.findIndex(function(x){return x.id===d.id});if(d.a==='del')L.splice(i,1);else if(d.a==='hide')L[i].hide=!L[i].hide;else if(i<L.length-1)L.splice(i+1,0,L.splice(i,1)[0]);S.commit();tudo()}
  else if(A[d.a]){await A[d.a]();if(d.a==='flip'){S.commit();tudo()}}}catch(x){msg('Erro: '+(x&&x.message||'falha'))}});
 el.addEventListener('input',function(e){var t=e.target,l=cur();if(t.dataset.name!==undefined)S.doc.name=t.value;else if(t.dataset.p&&l){l[t.dataset.p]=t.type==='range'?+t.value:t.value;draw()}});
 el.addEventListener('change',function(e){var t=e.target;if(t.dataset.p)S.commit();if(t.dataset.file!==undefined&&t.files[0]){foto(t.files[0]);t.value=''}});
 var o=q('[data-orig]');o.onpointerdown=function(){orig=true;draw()};o.onpointerup=o.onpointerleave=function(){if(orig){orig=false;draw()}};
 var ini=null;cv.onpointerdown=function(e){var l=cur();if(!l)return;cv.setPointerCapture(e.pointerId);ini=[e.clientX,e.clientY,l.x,l.y]};
 cv.onpointermove=function(e){var l=cur();if(!ini||!l)return;var k=S.doc.w/cv.getBoundingClientRect().width;l.x=ini[2]+(e.clientX-ini[0])*k;l.y=ini[3]+(e.clientY-ini[1])*k;draw()};
 cv.onpointerup=cv.onpointercancel=function(){ini=null;S.commit()};
 S.novo()}
var go=document.createElement('button');go.type='button';go.textContent='✨ Studio';go.style.cssText='position:fixed;left:14px;bottom:84px;z-index:40;padding:11px 16px;border:0;border-radius:99px;background:#00D8FF;color:#08090D;font-weight:700';
go.onclick=function(){if(!el)montar();el.classList.add('on');tudo()};document.body.appendChild(go);
})();
