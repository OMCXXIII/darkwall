/* DarkWall Studio · dw-studio-media.js · v1
 * Importação (foto, GIF, vídeo, áudio), biblioteca por projeto, substituição sem perder efeitos, duplicar/remover.
 * Mídia fica em Blob no IndexedDB (store "a"); nenhuma URL assinada/premium é guardada: a mídia chega ao Studio já autorizada
 * pelos fluxos existentes (index.html / dw-midia.js) como File/Blob.
 * Depende de: dw-studio-project.js, dw-studio-history.js. Namespace: window.DWStudio.Media
 */
(function(root){
'use strict';
var S=root.DWStudio;
if(!S||!S.Project||!S.Cmd)throw new Error('dw-studio-media.js exige project e history antes.');
if(S.Media&&S.Media._v)return;
var P=S.Project,C=S.Cmd,DB=S.DB,clamp=P.clamp;

var LIMIT={image:35*1048576,video:500*1048576,audio:100*1048576};
var IMG_EXT=/\.(png|jpe?g|webp|gif|avif)$/i,VID_EXT=/\.(mp4|m4v|mov|webm|3gp|mkv)$/i,AUD_EXT=/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac)$/i;
var FORMATS='JPG, PNG, WebP, GIF, AVIF, MP4, MOV, WebM, MP3, M4A, WAV ou OGG';
var blobs=new Map(),urls=new Map(),imgs=new Map(),loading=new Map();

function classify(f){
 var t=f&&f.type||'',n=f&&f.name||'';
 if(/^image\/(png|jpeg|webp|gif|avif)$/.test(t)||(!t&&IMG_EXT.test(n)))return'image';
 if(/^video\//.test(t)||VID_EXT.test(n))return'video';
 if(/^audio\//.test(t)||AUD_EXT.test(n))return'audio';
 return null;
}
function baseName(n){return String(n||'Mídia').replace(/\.[^.]+$/,'')||'Mídia'}
function fmtMB(n){return (n/1048576).toFixed(0)+' MB'}

function probeImage(blob){
 return new Promise(function(ok,no){
  var u=URL.createObjectURL(blob),im=new Image();
  im.onload=function(){ok({url:u,el:im,width:im.naturalWidth,height:im.naturalHeight})};
  im.onerror=function(){URL.revokeObjectURL(u);no(new Error('Não foi possível abrir esta imagem. O arquivo pode estar corrompido ou usar um formato que este aparelho não decodifica.'))};
  im.src=u;
 });
}
function probeEl(kind,blob){
 return new Promise(function(ok,no){
  var u=URL.createObjectURL(blob),el=document.createElement(kind==='video'?'video':'audio'),done=false,to=0;
  function fin(fn,v){if(done)return;done=true;clearTimeout(to);fn(v)}
  function fail(msg){fin(no,new Error(msg));URL.revokeObjectURL(u);try{el.removeAttribute('src');el.load()}catch(e){}}
  el.preload='metadata';el.muted=true;el.playsInline=true;
  el.onerror=function(){fail('Este aparelho não consegue decodificar este '+(kind==='video'?'vídeo':'áudio')+'. Tente '+(kind==='video'?'MP4 (H.264/AAC)':'MP3 ou M4A')+'.')};
  el.onloadedmetadata=function(){
   function finish(){
    var d=el.duration,r={url:u,duration:d,width:el.videoWidth||0,height:el.videoHeight||0,thumb:''};
    if(!isFinite(d)||d<=0){fail('Não foi possível identificar a duração deste arquivo.');return}
    if(kind!=='video'){clean(el);fin(ok,r);return}
    var seeked=false;
    el.onseeked=function(){
     if(seeked)return;seeked=true;
     try{var w=96,h=Math.max(1,Math.round(96*(el.videoHeight||1)/(el.videoWidth||1))),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(el,0,0,w,h);r.thumb=c.toDataURL('image/jpeg',.6)}catch(e){}
     clean(el);fin(ok,r);
    };
    try{el.currentTime=Math.min(.1,d/2)}catch(e){clean(el);fin(ok,r)}
    setTimeout(function(){if(!seeked){seeked=true;clean(el);fin(ok,r)}},3500);
   }
   if(!isFinite(el.duration)){ /* WebM gravado pelo navegador chega sem duração até um seek ao fim */
    el.ontimeupdate=function(){el.ontimeupdate=null;el.currentTime=0;finish()};
    try{el.currentTime=1e7}catch(e){finish()}
   }else finish();
  };
  to=setTimeout(function(){fail('Tempo esgotado ao ler este arquivo.')},20000);
  el.src=u;
 });
}
function clean(el){try{el.pause();el.removeAttribute('src');el.load()}catch(e){}}

function importFile(file,o){
 o=o||{};
 var p=P.current;if(!p)return Promise.reject(new Error('Abra ou crie um projeto antes de importar mídia.'));
 var kind=classify(file);
 if(!kind)return Promise.reject(new Error('Formato não suportado: '+(file&&file.name||'arquivo')+'. O Studio aceita '+FORMATS+'.'));
 if(file.size>LIMIT[kind])return Promise.reject(new Error('O arquivo ultrapassa '+fmtMB(LIMIT[kind])+' (limite para '+(kind==='image'?'imagens':kind==='video'?'vídeos':'áudios')+').'));
 var id=P.uid('asset'),pid=p.id,probe=kind==='image'?probeImage(file):probeEl(kind,file);
 return probe.then(function(r){
  var meta={id:id,kind:kind,name:String(file.name||'Mídia').slice(0,120),mime:file.type||'',size:file.size,width:r.width||0,height:r.height||0,duration:kind==='image'?0:r.duration,thumb:r.thumb||'',origin:o.origin||null};
  return DB.put(DB.ST.asset,{id:id,pid:pid,blob:file,name:meta.name,mime:meta.mime,size:meta.size}).then(function(){
   blobs.set(id,file);urls.set(id,r.url);if(r.el)imgs.set(id,r.el);
   P.rawAsset('add',meta);return meta;
  },function(e){URL.revokeObjectURL(r.url);throw e});
 });
}
function importFiles(list){
 var arr=Array.prototype.slice.call(list||[]),out={assets:[],errors:[]},chain=Promise.resolve();
 arr.forEach(function(f){chain=chain.then(function(){return importFile(f).then(function(a){out.assets.push(a)},function(e){out.errors.push({name:f.name,message:e.message})})})});
 return chain.then(function(){return out});
}
function getBlob(id){
 if(blobs.has(id))return Promise.resolve(blobs.get(id));
 return DB.get(DB.ST.asset,id).then(function(r){
  if(!r||!r.blob)throw new Error('Arquivo de mídia não encontrado neste aparelho.');
  blobs.set(id,r.blob);return r.blob;
 });
}
function getUrl(id){
 if(urls.has(id))return Promise.resolve(urls.get(id));
 return getBlob(id).then(function(b){if(urls.has(id))return urls.get(id);var u=URL.createObjectURL(b);urls.set(id,u);return u});
}
/* retorna o elemento <img> se já decodificado; senão agenda o carregamento e avisa por dwstudio:mediaready */
function image(id){
 if(!id)return null;
 var im=imgs.get(id);if(im&&im.complete&&im.naturalWidth)return im;
 if(loading.has(id))return null;
 loading.set(id,1);
 getUrl(id).then(function(u){
  var el=new Image();
  el.onload=function(){imgs.set(id,el);loading.delete(id);P.emit('mediaready',{id:id})};
  el.onerror=function(){loading.delete(id);P.emit('warn',{message:'Não foi possível exibir uma das imagens do projeto.'})};
  el.src=u;
 }).catch(function(e){loading.delete(id);P.emit('warn',{message:e.message})});
 return null;
}
function usedBy(id){return P.clips().filter(function(c){return c.asset===id})}

function fitSize(w,h){
 var ar=w/h;
 if(ar>=1){var W=1920;return{w:W,h:P.even(W/ar)}}
 var W2=1080;return{w:W2,h:Math.min(4096,P.even(W2/ar))};
}
function addToProject(a,o){
 o=o||{};
 var p=P.current;if(!p)throw new Error('Nenhum projeto aberto.');
 var T=S.Timeline,visual=a.kind!=='audio',empty=P.clips().length===0;
 return C.batch('Adicionar '+a.name,function(){
  if(visual&&empty&&p.settings.autosize&&a.width&&a.height){var s=fitSize(a.width,a.height);C.setProject({width:s.w,height:s.h,'settings.autosize':false})}
  var W=p.width,H=p.height;
  var start=o.start!=null?o.start:(empty?0:(T?T.t:0));
  var spec={type:a.kind,name:baseName(a.name),asset:a.id,start:start,x:W/2,y:H/2};
  if(visual){
   spec.w=a.width||W;spec.h=a.height||H;
   spec.scale=(o.fit==='cover'?Math.max(W/spec.w,H/spec.h):Math.min(W/spec.w,H/spec.h))||1;
   spec.duration=a.kind==='video'?Math.max(.1,a.duration):5;
  }else{spec.duration=Math.max(.1,a.duration);spec.w=1;spec.h=1}
  var c=C.addClip(spec,{label:'Adicionar '+a.name});
  return c;
 });
}
function replace(clipId,file){
 var f=P.findClip(clipId);if(!f)return Promise.reject(new Error('Elemento não encontrado.'));
 var c=f.clip,want=c.type;
 if(want!=='image'&&want!=='video'&&want!=='audio')return Promise.reject(new Error('Este elemento não usa mídia importada.'));
 if(classify(file)!==want)return Promise.reject(new Error('Escolha um arquivo do mesmo tipo ('+(want==='image'?'foto':want==='video'?'vídeo':'áudio')+').'));
 return importFile(file).then(function(a){
  var patch={asset:a.id,name:baseName(a.name),in:0};
  if(want!=='audio'){var vw=c.w*c.scale;patch.w=a.width;patch.h=a.height;patch.scale=a.width?vw/a.width:c.scale}
  if(want==='video'||want==='audio')patch.duration=Math.min(c.duration,a.duration/c.speed);
  C.patch(clipId,patch,{label:'Substituir mídia'});return a;
 });
}
function duplicateAsset(id){
 var a=P.asset(id);if(!a)return Promise.reject(new Error('Mídia não encontrada.'));
 return getBlob(id).then(function(b){
  var nid=P.uid('asset'),meta=P.clone(a);meta.id=nid;meta.name=a.name.replace(/(\.[^.]+)?$/,' cópia$1');
  return DB.put(DB.ST.asset,{id:nid,pid:P.current.id,blob:b,name:meta.name,mime:meta.mime,size:meta.size}).then(function(){blobs.set(nid,b);P.rawAsset('add',meta);return meta});
 });
}
function removeAsset(id){
 if(usedBy(id).length)return Promise.resolve(false);
 var u=urls.get(id);if(u){URL.revokeObjectURL(u);urls.delete(id)}
 blobs.delete(id);imgs.delete(id);
 P.rawAsset('remove',{id:id});
 return DB.del(DB.ST.asset,id).then(function(){return true},function(){return true});
}
function preload(){
 var ids={};P.clips().forEach(function(c){if(c.type==='image'&&c.asset)ids[c.asset]=1});
 return Promise.all(Object.keys(ids).map(function(id){return new Promise(function(ok){
  if(image(id))return ok();
  var n=0,iv=setInterval(function(){if(image(id)||++n>100){clearInterval(iv);ok()}},60);
 })}));
}
function release(){
 urls.forEach(function(u){try{URL.revokeObjectURL(u)}catch(e){}});
 urls.clear();blobs.clear();imgs.clear();loading.clear();
}
root.addEventListener('dwstudio:project',release);

S.Media={_v:1,LIMIT:LIMIT,FORMATS:FORMATS,classify:classify,importFile:importFile,importFiles:importFiles,blob:getBlob,url:getUrl,image:image,usedBy:usedBy,
 addToProject:addToProject,replace:replace,duplicateAsset:duplicateAsset,removeAsset:removeAsset,preload:preload,release:release,baseName:baseName};
})(window);
