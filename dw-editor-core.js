/* DarkWall Studio — núcleo do editor de imagem
 * Mantém a API DWS anterior. Projetos locais em IndexedDB; nenhuma imagem é enviada ao Supabase.
 */
(function(root){
'use strict';
var DB='dw-studio',VERSION=2,STORE='p',MAX_HISTORY=80,cache=new Map(),dbp=null,doc=null,history=[],hi=-1,dirty=false,autosave=0;
function uid(p){return(p||'dw')+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9)}
function clone(v){return JSON.parse(JSON.stringify(v))}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function safeName(v){return String(v||'Meu projeto').replace(/[\\/:*?"<>|]+/g,'_').trim().slice(0,80)||'Meu projeto'}
function signal(n,d){try{root.dispatchEvent(new CustomEvent('dwstudio:'+n,{detail:d||{}}))}catch(e){}}
function database(){
 if(dbp)return dbp;
 dbp=new Promise(function(ok,no){
  if(!root.indexedDB){no(new Error('Este navegador não permite salvar projetos localmente.'));return}
  var r=indexedDB.open(DB,VERSION);
  r.onupgradeneeded=function(){var d=r.result;if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE,{keyPath:'id'})};
  r.onsuccess=function(){ok(r.result)};r.onerror=function(){dbp=null;no(r.error||new Error('Falha ao abrir os projetos'))};
  r.onblocked=function(){no(new Error('Feche outras abas do DarkWall e tente novamente.'))};
 });return dbp;
}
async function request(mode,fn){
 var d=await database();return new Promise(function(ok,no){
  var tx=d.transaction(STORE,mode),q;
  try{q=fn(tx.objectStore(STORE))}catch(e){no(e);return}
  var value;q.onsuccess=function(){value=q.result};q.onerror=function(){no(q.error)};
  tx.oncomplete=function(){ok(value)};tx.onerror=tx.onabort=function(){no(tx.error||new Error('Falha ao salvar projeto'))};
 });
}
function snapshot(){
 return {id:doc.id,name:doc.name,width:doc.width,height:doc.height,bg:doc.bg,
  layers:clone(doc.layers),createdAt:doc.createdAt,updatedAt:doc.updatedAt};
}
function checkpoint(force){
 if(!doc)return;var s=JSON.stringify(snapshot());
 if(!force&&hi>=0&&history[hi]===s)return;
 history=history.slice(0,hi+1);history.push(s);if(history.length>MAX_HISTORY)history.shift();
 hi=history.length-1;signal('history',{undo:hi>0,redo:false});
}
function normalize(d){
 d=d||{};var w=Number(d.width||d.w)||1080,h=Number(d.height||d.h)||2400;
 d.id=d.id||uid('project');d.name=safeName(d.name);d.width=d.w=w;d.height=d.h=h;
 d.bg=d.bg||'#08090d';d.assets=d.assets||{};d.layers=Array.isArray(d.layers)?d.layers:[];
 d.layers.forEach(function(l){
  l.id=l.id||uid('layer');l.x=(l.x==null||l.x==='')?w/2:(Number.isFinite(Number(l.x))?Number(l.x):w/2);l.y=(l.y==null||l.y==='')?h/2:(Number.isFinite(Number(l.y))?Number(l.y):h/2);
  l.scale=Number(l.scale)||1;l.rot=Number(l.rot)||0;l.flip=Number(l.flip)||1;
  l.opacity=l.opacity==null?(l.op==null?100:l.op):l.opacity;l.op=l.opacity;
  l.visible=l.visible==null?!l.hide:l.visible;l.hide=!l.visible;l.locked=!!l.locked;
  l.brightness=l.brightness==null?(l.bri==null?100:l.bri):l.brightness;l.bri=l.brightness;
  l.contrast=l.contrast==null?(l.con==null?100:l.con):l.contrast;l.con=l.contrast;
  l.saturation=l.saturation==null?(l.sat==null?100:l.sat):l.saturation;l.sat=l.saturation;
  l.vignette=l.vignette==null?(l.vig||0):l.vignette;l.vig=l.vignette;
  l.fontSize=l.fontSize||l.size||110;l.size=l.fontSize;l.width=l.width||420;l.height=l.height||420;
 });
 d.createdAt=d.createdAt||d.at||Date.now();d.updatedAt=d.updatedAt||d.at||Date.now();d.version=2;return d;
}
function blank(){
 doc=normalize({id:uid('project'),name:'Meu projeto',width:1080,height:2400,bg:'#08090d',assets:{},layers:[],createdAt:Date.now()});
 history=[];hi=-1;checkpoint(true);dirty=false;signal('change',{type:'new'});return doc;
}
function load(src){
 if(!src)return Promise.reject(new Error('Imagem sem endereço.'));
 if(cache.has(src))return cache.get(src);
 var p=new Promise(function(ok,no){var im=new Image();im.onload=function(){ok(im)};im.onerror=function(){cache.delete(src);no(new Error('Não foi possível abrir esta imagem.'))};im.src=src});
 p.then(function(im){p.value=im});cache.set(src,p);return p;
}
function commit(){
 if(!doc)return;doc.updatedAt=Date.now();checkpoint(false);dirty=true;
 clearTimeout(autosave);autosave=setTimeout(function(){if(dirty)save().catch(function(e){signal('error',{message:e.message})})},1800);
 signal('change',{type:'edit'});
}
function restore(i){
 if(i<0||i>=history.length)return false;var s=JSON.parse(history[i]);hi=i;
 doc=normalize(Object.assign({},doc,s,{assets:doc.assets||{}}));
 signal('history',{undo:hi>0,redo:hi<history.length-1});signal('change',{type:'history'});return true;
}
function step(n){return restore(hi+n)}function undo(){return step(-1)}function redo(){return step(1)}
function addLayer(type,o){
 if(!doc)blank();o=o||{};
 var l=Object.assign({id:uid('layer'),type:type||'rect',label:type==='text'?'Texto':type==='image'?'Foto':'Forma',
 x:doc.width/2,y:doc.height/2,width:type==='text'?640:420,height:type==='text'?160:420,
 scale:1,rot:0,flip:1,opacity:100,op:100,visible:true,hide:false,locked:false,
 color:'#ffffff',font:'Arial',fontWeight:700,fontStyle:'normal',fontSize:110,size:110,
 text:'Seu texto',align:'center',lineHeight:1.2,stroke:'',strokeWidth:0,shadow:0,
 brightness:100,bri:100,contrast:100,con:100,saturation:100,sat:100,hue:0,blur:0,vignette:0,vig:0},o);
 doc.layers.push(l);commit();return l;
}
async function addImage(file){
 if(!file||!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type))throw new Error('Escolha uma foto JPG, PNG, WebP, GIF ou AVIF.');
 if(file.size>35*1024*1024)throw new Error('A imagem ultrapassa 35 MB.');
 var src=await new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){no(new Error('Não foi possível ler a foto.'))};r.readAsDataURL(file)});
 var im=await load(src),key=uid('asset');doc.assets[key]=src;
 return addLayer('image',{src:key,label:file.name||'Foto',naturalWidth:im.width,naturalHeight:im.height,
 x:doc.width/2,y:doc.height/2,scale:Math.min(doc.width/im.width,doc.height/im.height),fit:'contain'});
}
function getLayer(id){return doc&&doc.layers.find(function(l){return l.id===id})}
function box(ctx,l){
 if(l.type==='image'){var src=doc.assets[l.src],p=src&&cache.get(src),im=p&&p.value;return im?[im.width,im.height]:[l.naturalWidth||600,l.naturalHeight||600]}
 if(l.type==='text'){ctx.save();ctx.font=(l.fontStyle||'normal')+' '+(l.fontWeight||700)+' '+(l.fontSize||l.size||110)+'px '+(l.font||'Arial');
  var lines=String(l.text||'').split('\n'),w=Math.max(1,...lines.map(function(t){return ctx.measureText(t||' ').width}));ctx.restore();
  return [Math.max(w,l.width||0),Math.max(lines.length*(l.fontSize||l.size||110)*(l.lineHeight||1.2),l.height||0)]}
 return [Number(l.width)||420,Number(l.height)||420];
}
function drawLayer(c,l,k,original){
 if(!l.visible||l.hide)return;var b=box(c,l);
 c.save();c.globalAlpha=clamp(Number(l.opacity==null?l.op:l.opacity)||0,0,100)/100;
 c.translate(l.x,l.y);c.rotate((Number(l.rot)||0)*Math.PI/180);c.scale((Number(l.scale)||1)*(l.flip||1),Number(l.scale)||1);
 if(!original){var bright=Number(l.brightness==null?l.bri:l.brightness),contrast=Number(l.contrast==null?l.con:l.contrast),saturation=Number(l.saturation==null?l.sat:l.saturation),hue=Number(l.hue),blur=Number(l.blur);if(!Number.isFinite(bright))bright=100;if(!Number.isFinite(contrast))contrast=100;if(!Number.isFinite(saturation))saturation=100;if(!Number.isFinite(hue))hue=0;if(!Number.isFinite(blur))blur=0;c.filter='brightness('+clamp(bright,0,250)+'%) contrast('+clamp(contrast,0,250)+'%) saturate('+clamp(saturation,0,250)+'%) hue-rotate('+clamp(hue,-180,180)+'deg) blur('+clamp(blur,0,40)*k+'px)';}
 if(l.shadow){c.shadowColor='rgba(0,0,0,.75)';c.shadowBlur=l.shadow*k;c.shadowOffsetY=l.shadow*k*.35}
 c.fillStyle=l.color||'#fff';c.strokeStyle=l.stroke||'#fff';c.lineWidth=(Number(l.strokeWidth)||0)*2;
 if(l.type==='image'){var src=doc.assets[l.src],p=src&&cache.get(src),im=p&&p.value;if(im)c.drawImage(im,-b[0]/2,-b[1]/2,b[0],b[1])}
 else if(l.type==='text'){
  var z=Number(l.fontSize||l.size)||110,lines=String(l.text||'').split('\n');
  c.font=(l.fontStyle||'normal')+' '+(l.fontWeight||700)+' '+z+'px '+(l.font||'Arial');c.textAlign=l.align||'center';c.textBaseline='middle';
  lines.forEach(function(t,i){var y=(i-(lines.length-1)/2)*z*(l.lineHeight||1.2);if(l.stroke&&l.strokeWidth){c.lineJoin='round';c.lineWidth=l.strokeWidth*2;c.strokeStyle=l.stroke;c.strokeText(t,0,y)}c.fillStyle=l.color||'#fff';c.fillText(t,0,y)});
 }else if(l.type==='circle'||l.type==='ellipse'){c.beginPath();c.ellipse(0,0,b[0]/2,b[1]/2,0,0,Math.PI*2);c.fill();if(l.strokeWidth){c.lineWidth=l.strokeWidth;c.strokeStyle=l.stroke||'#fff';c.stroke()}}
 else if(l.type==='line'){c.beginPath();c.moveTo(-b[0]/2,0);c.lineTo(b[0]/2,0);c.lineWidth=Math.max(1,l.strokeWidth||12);c.strokeStyle=l.color||'#fff';c.stroke()}
 else{c.fillRect(-b[0]/2,-b[1]/2,b[0],b[1]);if(l.strokeWidth){c.lineWidth=l.strokeWidth;c.strokeStyle=l.stroke||'#fff';c.strokeRect(-b[0]/2,-b[1]/2,b[0],b[1])}}
 c.restore();
 var vig=Number(l.vignette==null?l.vig:l.vignette)||0;
 if(vig&&!original){var g=c.createRadialGradient(doc.width/2,doc.height/2,doc.width*.2,doc.width/2,doc.height/2,doc.height*.72);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+clamp(vig,0,100)/100+')');c.save();c.fillStyle=g;c.fillRect(0,0,doc.width,doc.height);c.restore()}
}
function render(canvas,k,original){
 if(!doc)blank();k=Number(k)||1;var targetW=Math.max(1,Math.round(doc.width*k)),targetH=Math.max(1,Math.round(doc.height*k));if(canvas.width!==targetW)canvas.width=targetW;if(canvas.height!==targetH)canvas.height=targetH;
 var c=canvas.getContext('2d');c.setTransform(k,0,0,k,0,0);c.fillStyle=doc.bg||'#08090d';c.fillRect(0,0,doc.width,doc.height);
 doc.layers.forEach(function(l){drawLayer(c,l,k,!!original)});return canvas;
}
async function prepareAssets(){if(!doc)return;await Promise.all(Object.keys(doc.assets).map(function(k){return load(doc.assets[k])}))}
function blobOf(c,type,q){return new Promise(function(ok,no){c.toBlob(function(b){b?ok(b):no(new Error('Falha ao criar imagem.'))},type,q)})}
async function exportBlob(o){
 o=o||{};await prepareAssets();
 var k=clamp(Number(o.scale)||1,.1,2),w=Math.max(1,Math.round(doc.width*k)),h=Math.max(1,Math.round(doc.height*k));
 if(w>8192||h>8192||w*h>24000000)throw new Error('A resolução escolhida é muito pesada para este aparelho. Selecione a resolução original ou 75%.');
 var c=document.createElement('canvas');render(c,k,false);
 var type=['image/png','image/jpeg','image/webp'].includes(o.type)?o.type:'image/png';
 try{
  if(type==='image/jpeg'&&o.background){var x=c.getContext('2d');x.globalCompositeOperation='destination-over';x.fillStyle=o.background;x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='source-over'}
  return await blobOf(c,type,clamp(Number(o.quality)||.92,.1,1));
 }finally{c.width=1;c.height=1}
}
async function save(){
 if(!doc)throw new Error('Não há projeto aberto.');doc.updatedAt=Date.now();doc.at=doc.updatedAt;
 try{var thumb=document.createElement('canvas');render(thumb,.1,false);doc.thumbnail=thumb.toDataURL('image/jpeg',.58)}catch(e){}
 await request('readwrite',function(os){return os.put(clone(doc))});dirty=false;signal('saved',{id:doc.id,name:doc.name});return doc.id;
}
async function list(){var a=await request('readonly',function(os){return os.getAll()});return(a||[]).map(normalize).sort(function(x,y){return(y.updatedAt||y.at||0)-(x.updatedAt||x.at||0)})}
async function openProject(id){
 var p=await request('readonly',function(os){return os.get(id)});if(!p)throw new Error('Projeto não encontrado neste aparelho.');
 doc=normalize(p);history=[];hi=-1;checkpoint(true);await prepareAssets();signal('change',{type:'open'});return doc;
}
async function removeProject(id){await request('readwrite',function(os){return os.delete(id)});signal('projects',{type:'delete',id:id})}
function reorder(id,delta){var i=doc.layers.findIndex(function(l){return l.id===id}),j=clamp(i+delta,0,doc.layers.length-1);if(i<0||i===j)return;doc.layers.splice(j,0,doc.layers.splice(i,1)[0]);commit()}
function crop(x,y,w,h){
 x=clamp(Math.round(x),0,doc.width-1);y=clamp(Math.round(y),0,doc.height-1);w=clamp(Math.round(w),1,doc.width-x);h=clamp(Math.round(h),1,doc.height-y);
 doc.layers.forEach(function(l){l.x-=x;l.y-=y});doc.width=doc.w=w;doc.height=doc.h=h;commit();
}
function rotateCanvas(deg){
 deg=Number(deg)||0;if(!deg)return;
 var ow=doc.width,oh=doc.height,rad=deg*Math.PI/180,co=Math.cos(rad),si=Math.sin(rad);
 if(Math.abs(co)<1e-10)co=0;if(Math.abs(si)<1e-10)si=0;
 var swap=co===0,nw=swap?oh:ow,nh=swap?ow:oh;
 doc.layers.forEach(function(l){var x=l.x-ow/2,y=l.y-oh/2;l.x=nw/2+x*co-y*si;l.y=nh/2+x*si+y*co;l.rot=(l.rot||0)+deg});
 doc.width=doc.w=nw;doc.height=doc.h=nh;commit();
}
if(!doc)blank();
root.DWS={get doc(){return doc},get historyState(){return{undo:hi>0,redo:hi<history.length-1}},
 novo:blank,load:load,layer:addLayer,addImage:addImage,commit:commit,step:step,undo:undo,redo:redo,render:render,box:box,
 salvar:save,save:save,listar:list,list:list,apagar:removeProject,abrir:openProject,open:openProject,
 exportBlob:exportBlob,prepareAssets:prepareAssets,crop:crop,rotateCanvas:rotateCanvas,layerById:getLayer,reorder:reorder,clone:clone};
})(window);