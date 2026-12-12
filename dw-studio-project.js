/* DarkWall Studio · dw-studio-project.js · v1
 * Modelo universal de projeto (esquema 3), seleção, persistência (IndexedDB), autosave, recuperação e migração v2 → v3.
 * Depende de: nada. Namespace: window.DWStudio.Project / .Sel / .DB
 * Banco: "dw-studio" versão 3. A store legada "p" (versão 2) NUNCA é apagada nem alterada pela migração.
 */
(function(root){
'use strict';
var S=root.DWStudio=root.DWStudio||{};
if(S.Project&&S.Project._v)return;

var DB_NAME='dw-studio',DB_VERSION=3,ST_LEGACY='p',ST_PROJ='p2',ST_ASSET='a',ST_VER='v',ST_META='m',SCHEMA=3;
var TRACK_ORDER=['text','shape','image','video','audio'];
var TRACK_NAME={text:'Texto',shape:'Elementos',image:'Imagem',video:'Vídeo',audio:'Áudio'};
var CLIP_TYPES=['image','video','text','shape','audio'];
var MAX_CLIPS=400;
var FX_DEF={preset:'original',exposure:0,brightness:100,contrast:100,saturation:100,temperature:0,hue:0,blur:0,vignette:0,grain:0};
var FX_RANGE={exposure:[-100,100],brightness:[0,250],contrast:[0,250],saturation:[0,250],temperature:[-100,100],hue:[-180,180],blur:[0,40],vignette:[0,100],grain:[0,100]};
var TEXT_DEF={content:'Seu texto',font:'Arial',size:110,weight:700,style:'normal',align:'center',lineHeight:1.2,letter:0,color:'#ffffff',stroke:'',strokeWidth:0,bg:'',bgPad:24,gradient:null};
var SHAPE_DEF={kind:'rect',fill:'#d4af37',stroke:'#000000',strokeWidth:0,radius:0};
var BLENDS=['source-over','multiply','screen','overlay','soft-light','hard-light','lighten','darken','difference'];

function uid(p){return(p||'dw')+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9)}
function clone(v){return v==null?v:JSON.parse(JSON.stringify(v))}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function num(v,d){v=Number(v);return isFinite(v)?v:d}
function isObj(v){return v&&typeof v==='object'&&!Array.isArray(v)}
function emit(n,d){try{root.dispatchEvent(new CustomEvent('dwstudio:'+n,{detail:d||{}}))}catch(e){}}
function safeName(v){return String(v==null||v===''?'Meu projeto':v).replace(/[\\/:*?"<>|]+/g,'_').trim().slice(0,80)||'Meu projeto'}
function even(n){return Math.max(16,Math.round(n/2)*2)}

function deepAssign(t,s){
 Object.keys(s||{}).forEach(function(k){
  var v=s[k];
  if(v==null&&isObj(t[k]))return;
  if(isObj(v)&&isObj(t[k]))deepAssign(t[k],v);
  else t[k]=clone(v);
 });
 return t;
}

/* ---------- clipe ---------- */
function makeClip(type,o){
 o=o||{};
 if(CLIP_TYPES.indexOf(type)<0)type='shape';
 var c={id:o.id||uid('clip'),type:type,name:TRACK_NAME[type]||type,track:'',start:0,duration:type==='text'?4:5,in:0,speed:1,z:0,
  visible:true,locked:false,asset:null,x:0,y:0,w:type==='text'?900:420,h:type==='text'?0:420,scale:1,rot:0,flip:1,opacity:100,
  blend:'source-over',shadow:0,mask:{kind:'none',radius:40},fx:clone(FX_DEF),
  text:type==='text'?clone(TEXT_DEF):null,shape:type==='shape'?clone(SHAPE_DEF):null,
  audio:{volume:1,fadeIn:0,fadeOut:0,muted:false},anim:{in:'none',out:'none',dur:.5},keyframes:[]};
 deepAssign(c,o);
 return c;
}
function normClip(raw){
 var t=CLIP_TYPES.indexOf(raw&&raw.type)>=0?raw.type:'shape';
 var c=makeClip(t,raw||{});
 c.name=String(c.name||t).slice(0,80);
 c.start=Math.max(0,num(c.start,0));c.duration=Math.max(.05,num(c.duration,5));c.in=Math.max(0,num(c.in,0));c.speed=clamp(num(c.speed,1),.25,4);
 c.z=num(c.z,0);c.visible=c.visible!==false;c.locked=!!c.locked;
 c.x=num(c.x,0);c.y=num(c.y,0);c.w=Math.max(1,num(c.w,420));c.h=Math.max(0,num(c.h,420));
 c.scale=clamp(num(c.scale,1),.01,60);c.rot=num(c.rot,0);c.flip=c.flip<0?-1:1;c.opacity=clamp(num(c.opacity,100),0,100);c.shadow=clamp(num(c.shadow,0),0,80);
 if(BLENDS.indexOf(c.blend)<0)c.blend='source-over';
 Object.keys(FX_RANGE).forEach(function(k){c.fx[k]=clamp(num(c.fx[k],FX_DEF[k]),FX_RANGE[k][0],FX_RANGE[k][1])});
 c.fx.preset=String(c.fx.preset||'original');
 c.audio.volume=clamp(num(c.audio.volume,1),0,1);c.audio.fadeIn=Math.max(0,num(c.audio.fadeIn,0));c.audio.fadeOut=Math.max(0,num(c.audio.fadeOut,0));c.audio.muted=!!c.audio.muted;
 c.anim.dur=clamp(num(c.anim.dur,.5),.1,5);
 c.keyframes=(Array.isArray(c.keyframes)?c.keyframes:[]).filter(function(k){return k&&isFinite(Number(k.t))&&isObj(k.props)}).map(function(k){return{t:Math.max(0,Number(k.t)),props:clone(k.props)}}).sort(function(a,b){return a.t-b.t});
 if(t==='text'){c.text.size=clamp(num(c.text.size,110),8,600);c.text.weight=num(c.text.weight,700);c.text.lineHeight=clamp(num(c.text.lineHeight,1.2),.6,3);c.text.strokeWidth=clamp(num(c.text.strokeWidth,0),0,60);c.text.bgPad=clamp(num(c.text.bgPad,24),0,200);c.text.letter=clamp(num(c.text.letter,0),-10,60);c.text.content=String(c.text.content==null?'':c.text.content)}
 if(t==='shape'){c.shape.strokeWidth=clamp(num(c.shape.strokeWidth,0),0,80);c.shape.radius=clamp(num(c.shape.radius,0),0,2000);if(['rect','ellipse','line'].indexOf(c.shape.kind)<0)c.shape.kind='rect'}
 return c;
}

/* ---------- projeto ---------- */
function normalize(d){
 d=d||{};
 if(num(d.version,SCHEMA)>SCHEMA)throw new Error('Este projeto foi criado por uma versão mais nova do Studio.');
 var p={id:d.id||uid('project'),version:SCHEMA,name:safeName(d.name),
  width:clamp(Math.round(num(d.width||d.w,1080)),16,8192),height:clamp(Math.round(num(d.height||d.h,1920)),16,8192),
  fps:[24,30,60].indexOf(Number(d.fps))>=0?Number(d.fps):30,duration:1,
  bg:typeof d.bg==='string'&&d.bg?d.bg:'#08090d',tracks:[],assets:[],
  settings:deepAssign({snap:true,guides:true,autosize:false},isObj(d.settings)?d.settings:{}),
  createdAt:num(d.createdAt,Date.now()),updatedAt:num(d.updatedAt,Date.now()),thumbnail:typeof d.thumbnail==='string'?d.thumbnail:'',legacyId:d.legacyId||''};
 (Array.isArray(d.assets)?d.assets:[]).forEach(function(a){
  if(!a||!a.id)return;
  p.assets.push({id:String(a.id),kind:['image','video','audio'].indexOf(a.kind)>=0?a.kind:'image',name:String(a.name||'Mídia').slice(0,120),mime:String(a.mime||''),size:num(a.size,0),
   width:num(a.width,0),height:num(a.height,0),duration:num(a.duration,0),thumb:typeof a.thumb==='string'?a.thumb:'',origin:a.origin||null,missing:!!a.missing});
 });
 var seen={};
 (Array.isArray(d.tracks)?d.tracks:[]).forEach(function(t){
  if(!t||TRACK_ORDER.indexOf(t.type)<0)return;
  var tr={id:t.id||uid('track'),type:t.type,name:t.name||TRACK_NAME[t.type],clips:[]};
  (Array.isArray(t.clips)?t.clips:[]).forEach(function(cr){
   if(p.tracks.reduce(function(n,x){return n+x.clips.length},0)+tr.clips.length>=MAX_CLIPS)return;
   var c=normClip(cr);if(c.type!==t.type)return;
   if(!c.id||seen[c.id])c.id=uid('clip');seen[c.id]=1;c.track=tr.id;tr.clips.push(c);
  });
  p.tracks.push(tr);
 });
 recalc(p);
 return p;
}
function create(o){o=o||{};return normalize(deepAssign({settings:{autosize:true},width:1080,height:1920},o))}
function recalc(p){
 var m=0;p.tracks.forEach(function(t){t.clips.forEach(function(c){m=Math.max(m,c.start+c.duration)})});
 p.duration=Math.round(Math.max(1,m)*1000)/1000;return p;
}
function ensureTrack(p,type){
 var i,tr=null;for(i=0;i<p.tracks.length;i++)if(p.tracks[i].type===type){tr=p.tracks[i];break}
 if(tr)return tr;
 tr={id:uid('track'),type:type,name:TRACK_NAME[type],clips:[]};
 var rank=TRACK_ORDER.indexOf(type),at=p.tracks.length;
 for(i=0;i<p.tracks.length;i++)if(TRACK_ORDER.indexOf(p.tracks[i].type)>rank){at=i;break}
 p.tracks.splice(at,0,tr);return tr;
}

/* ---------- estado atual + mutações brutas (usadas pelo histórico) ---------- */
var cur=null,pend=null,dirty=false,savedOnce=false,saveState='idle',saveTimer=0,saveChain=Promise.resolve(),lastVerAt=0,lastThumbAt=0,verN=0;
function touch(d){
 if(cur)cur.updatedAt=Date.now();
 if(!pend){pend={type:d.type,ids:[],structure:false};Promise.resolve().then(function(){var x=pend;pend=null;if(x)emit('change',x)})}
 pend.type=d.type;(d.ids||[]).forEach(function(i){if(pend.ids.indexOf(i)<0)pend.ids.push(i)});
 if(d.structure)pend.structure=true;
 if(d.persist!==false)markDirty();
}
function findClip(id,p){
 p=p||cur;if(!p)return null;
 for(var i=0;i<p.tracks.length;i++){var t=p.tracks[i];for(var j=0;j<t.clips.length;j++)if(t.clips[j].id===id)return{clip:t.clips[j],track:t,index:j}}
 return null;
}
function clips(p){p=p||cur;var a=[];if(p)p.tracks.forEach(function(t){t.clips.forEach(function(c){a.push(c)})});return a}
function visualClips(p){return clips(p).filter(function(c){return c.type!=='audio'}).sort(function(a,b){return a.z-b.z})}
function asset(id,p){p=p||cur;if(!p)return null;for(var i=0;i<p.assets.length;i++)if(p.assets[i].id===id)return p.assets[i];return null}
function rawAdd(c,index){
 var p=cur;if(!p)throw new Error('Não há projeto aberto.');
 if(clips(p).length>=MAX_CLIPS)throw new Error('Limite de '+MAX_CLIPS+' elementos por projeto.');
 var tr=ensureTrack(p,c.type);c.track=tr.id;
 var i=index==null||index>tr.clips.length?tr.clips.length:Math.max(0,index);
 tr.clips.splice(i,0,c);recalc(p);touch({type:'add',ids:[c.id],structure:true});return c;
}
function rawRemove(id){
 var f=findClip(id);if(!f)return null;
 f.track.clips.splice(f.index,1);recalc(cur);touch({type:'remove',ids:[id],structure:true});
 if(S.Sel&&S.Sel.get()===id)S.Sel.set(null);
 return f;
}
function rawPatch(id,obj){
 var f=findClip(id);if(!f)return null;
 var c=f.clip,structure=false;
 Object.keys(obj).forEach(function(k){
  if(k==='id'||k==='type'||k==='track')return;
  c[k]=clone(obj[k]);
  if(k==='start'||k==='duration'||k==='z'||k==='visible'||k==='locked'||k==='name'||k==='asset'||k==='speed'||k==='in')structure=true;
 });
 if('start' in obj||'duration' in obj)recalc(cur);
 touch({type:'patch',ids:[id],structure:structure});return c;
}
function rawProj(obj){
 var p=cur;if(!p)return;
 ['width','height','bg','name','fps','settings'].forEach(function(k){
  if(!(k in obj))return;var v=obj[k];
  if(k==='width'||k==='height')v=clamp(Math.round(num(v,p[k])),16,8192);
  else if(k==='name')v=safeName(v);
  else if(k==='fps')v=[24,30,60].indexOf(Number(v))>=0?Number(v):30;
  else if(k==='settings')v=clone(v);
  p[k]=v;
 });
 touch({type:'project',ids:[],structure:true});
}
function rawAsset(op,meta){
 var p=cur;if(!p)return;
 var i;for(i=0;i<p.assets.length;i++)if(p.assets[i].id===meta.id)break;
 if(op==='add'){if(i<p.assets.length)p.assets[i]=meta;else p.assets.push(meta)}
 else if(op==='remove'&&i<p.assets.length)p.assets.splice(i,1);
 else if(op==='set'&&i<p.assets.length)Object.assign(p.assets[i],meta);
 touch({type:'asset',ids:[],structure:true});
}

/* ---------- seleção ---------- */
var sel=null;
S.Sel={
 get:function(){return sel&&findClip(sel)?sel:null},
 set:function(id){if(id&&!findClip(id))id=null;if(id===sel)return;sel=id;emit('selection',{id:sel})},
 clear:function(){S.Sel.set(null)}
};

/* ---------- IndexedDB ---------- */
var dbp=null;
function friendly(e){
 if(e&&(e.name==='QuotaExceededError'||/quota/i.test(e.message||'')))return new Error('Sem espaço de armazenamento no aparelho. Libere espaço ou remova mídias do projeto.');
 return e instanceof Error?e:new Error(String(e&&e.message||e||'Falha no armazenamento local'));
}
function openDB(){
 if(dbp)return dbp;
 dbp=new Promise(function(ok,no){
  if(!root.indexedDB){no(new Error('Este navegador não permite salvar projetos localmente.'));return}
  var r=root.indexedDB.open(DB_NAME,DB_VERSION);
  r.onupgradeneeded=function(){
   var d=r.result;
   if(!d.objectStoreNames.contains(ST_LEGACY))d.createObjectStore(ST_LEGACY,{keyPath:'id'});
   if(!d.objectStoreNames.contains(ST_PROJ))d.createObjectStore(ST_PROJ,{keyPath:'id'});
   if(!d.objectStoreNames.contains(ST_ASSET)){var s=d.createObjectStore(ST_ASSET,{keyPath:'id'});s.createIndex('pid','pid',{unique:false})}
   if(!d.objectStoreNames.contains(ST_VER))d.createObjectStore(ST_VER,{keyPath:'key'});
   if(!d.objectStoreNames.contains(ST_META))d.createObjectStore(ST_META,{keyPath:'key'});
  };
  r.onsuccess=function(){var d=r.result;d.onversionchange=function(){d.close();dbp=null};ok(d)};
  r.onerror=function(){dbp=null;no(friendly(r.error))};
  r.onblocked=function(){dbp=null;no(new Error('Feche outras abas do DarkWall e tente novamente.'))};
 });
 return dbp;
}
function rq(store,mode,fn){
 return openDB().then(function(d){return new Promise(function(ok,no){
  var t=d.transaction(store,mode),q;
  try{q=fn(t.objectStore(store))}catch(e){no(friendly(e));return}
  var v;q.onsuccess=function(){v=q.result};
  t.oncomplete=function(){ok(v)};t.onabort=t.onerror=function(){no(friendly(t.error||q.error))};
 })});
}
S.DB={
 get:function(s,k){return rq(s,'readonly',function(o){return o.get(k)})},
 put:function(s,v){return rq(s,'readwrite',function(o){return o.put(v)})},
 del:function(s,k){return rq(s,'readwrite',function(o){return o.delete(k)})},
 all:function(s){return rq(s,'readonly',function(o){return o.getAll()})},
 allByIndex:function(s,ix,key){return rq(s,'readonly',function(o){return o.index(ix).getAll(key)})},
 ST:{legacy:ST_LEGACY,proj:ST_PROJ,asset:ST_ASSET,ver:ST_VER,meta:ST_META}
};

/* ---------- autosave ---------- */
function setState(s,msg){saveState=s;emit('savestate',{state:s,message:msg||''})}
function persistable(){return !!cur&&(savedOnce||clips().length>0||cur.assets.length>0)}
function markDirty(){
 if(!persistable())return;
 dirty=true;setState('pending');clearTimeout(saveTimer);
 saveTimer=setTimeout(function(){save().catch(function(){})},1500);
}
function serialize(p){var c=clone(p);return c}
function doSave(p,o){
 setState('saving');
 var stamp=p.updatedAt,now=Date.now();
 return Promise.resolve().then(function(){
  if(S.Project.thumbHook&&(o&&o.thumb||now-lastThumbAt>15000)){
   lastThumbAt=now;
   return Promise.resolve(S.Project.thumbHook(p)).then(function(t){if(t)p.thumbnail=t},function(){});
  }
 }).then(function(){
  var snap=serialize(p);snap.savedAt=now;
  return S.DB.put(ST_PROJ,snap).then(function(){
   if(now-lastVerAt>60000){lastVerAt=now;verN=(verN+1)%3;return S.DB.put(ST_VER,{key:p.id+'|'+verN,id:p.id,at:now,data:snap}).catch(function(){})}
  });
 }).then(function(){return S.DB.put(ST_META,{key:'session',id:p.id,clean:false,at:Date.now()})}).then(function(){
  savedOnce=true;
  if(cur===p&&p.updatedAt!==stamp){markDirty();return p.id}
  if(cur===p)dirty=false;setState('saved');
  try{if(root.navigator.storage&&root.navigator.storage.estimate)root.navigator.storage.estimate().then(function(e){if(e&&e.quota&&e.usage/e.quota>.9)emit('warn',{message:'O armazenamento do aparelho está quase cheio.'})})}catch(x){}
  emit('saved',{id:p.id,name:p.name});
  return p.id;
 }).catch(function(e){var er=friendly(e);setState('error',er.message);emit('error',{message:er.message});throw er});
}
function save(o){
 clearTimeout(saveTimer);
 var p=cur;if(!p)return Promise.reject(new Error('Não há projeto aberto.'));
 var run=saveChain.then(function(){return doSave(p,o)},function(){return doSave(p,o)});
 saveChain=run.catch(function(){});return run;
}
function isDirty(){return dirty||saveState==='saving'||saveState==='error'}

/* ---------- ciclo de vida ---------- */
function setCurrent(p,o){
 clearTimeout(saveTimer);cur=p;dirty=false;savedOnce=!!(o&&o.saved);saveState='idle';sel=null;
 emit('project',{id:p.id});
 touch({type:'open',structure:true,persist:false});
 return p;
}
function blank(o){return setCurrent(create(o))}
function closeSession(){
 clearTimeout(saveTimer);
 return S.DB.put(ST_META,{key:'session',id:cur?cur.id:'',clean:true,at:Date.now()}).catch(function(){});
}
function recoverable(){
 return S.DB.get(ST_META,'session').then(function(m){
  if(!m||m.clean||!m.id)return null;
  return S.DB.get(ST_PROJ,m.id).then(function(r){return r?{id:m.id,name:r.name}:null});
 }).catch(function(){return null});
}
function recoverVersion(id){
 var a=[0,1,2].map(function(i){return S.DB.get(ST_VER,id+'|'+i).catch(function(){return null})});
 return Promise.all(a).then(function(rs){
  rs=rs.filter(function(r){return r&&r.data}).sort(function(x,y){return y.at-x.at});
  for(var i=0;i<rs.length;i++){try{return normalize(rs[i].data)}catch(e){}}
  return null;
 });
}
function open(id){
 return S.DB.get(ST_PROJ,id).then(function(rec){
  var p=null;if(rec){try{p=normalize(rec)}catch(e){p=null}}
  if(p)return{p:p,rec:true};
  return recoverVersion(id).then(function(v){return v?{p:v,rec:true}:null});
 }).then(function(r){
  if(r)return r;
  return S.DB.get(ST_LEGACY,id).then(function(leg){if(!leg)return null;return migrateOne(leg).then(function(p){return{p:p,rec:true}})});
 }).then(function(r){
  if(!r)throw new Error('Projeto não encontrado neste aparelho.');
  return setCurrent(r.p,{saved:true});
 });
}
function list(){
 return Promise.all([S.DB.all(ST_PROJ),S.DB.all(ST_LEGACY)]).then(function(r){
  var ids={},out=[];
  r[0].forEach(function(x){ids[x.id]=1;out.push({id:x.id,name:x.name||'Projeto',updatedAt:x.updatedAt||x.savedAt||0,thumbnail:x.thumbnail||'',legacy:false})});
  r[1].forEach(function(x){if(!ids[x.id])out.push({id:x.id,name:x.name||'Projeto',updatedAt:x.updatedAt||x.at||0,thumbnail:x.thumbnail||'',legacy:true})});
  return out.sort(function(a,b){return b.updatedAt-a.updatedAt});
 });
}
function remove(id){
 return S.DB.allByIndex(ST_ASSET,'pid',id).then(function(as){return Promise.all(as.map(function(a){return S.DB.del(ST_ASSET,a.id)}))}).then(function(){
  return Promise.all([S.DB.del(ST_PROJ,id),S.DB.del(ST_LEGACY,id),S.DB.del(ST_VER,id+'|0'),S.DB.del(ST_VER,id+'|1'),S.DB.del(ST_VER,id+'|2')]);
 }).then(function(){emit('projects',{type:'delete',id:id})});
}

/* ---------- migração v2 → v3 ---------- */
function dataUrlToBlob(u){
 var i=u.indexOf(','),head=u.slice(5,i),mime=head.split(';')[0]||'application/octet-stream',bin=atob(u.slice(i+1)),n=bin.length,a=new Uint8Array(n);
 for(var k=0;k<n;k++)a[k]=bin.charCodeAt(k);
 return new Blob([a],{type:mime});
}
function imgSize(blob){
 return new Promise(function(ok){
  var u=URL.createObjectURL(blob),im=new Image();
  im.onload=function(){var r={w:im.naturalWidth,h:im.naturalHeight};URL.revokeObjectURL(u);ok(r)};
  im.onerror=function(){URL.revokeObjectURL(u);ok({w:0,h:0})};im.src=u;
 });
}
function legacyShape(l){
 var k=l.type==='circle'||l.type==='ellipse'?'ellipse':l.type==='line'?'line':'rect';
 return{kind:k,fill:k==='line'?'':(l.color||'#d4af37'),stroke:k==='line'?(l.color||'#ffffff'):(l.stroke||'#000000'),strokeWidth:num(l.strokeWidth,k==='line'?12:0),radius:0};
}
function migrateOne(rec){
 var p=create({id:rec.id,name:rec.name,width:rec.width||rec.w||1080,height:rec.height||rec.h||2400,bg:rec.bg,createdAt:rec.createdAt||rec.at,updatedAt:rec.updatedAt||rec.at,thumbnail:rec.thumbnail,legacyId:rec.id,settings:{autosize:false}});
 var layers=Array.isArray(rec.layers)?rec.layers:[],amap={},chain=Promise.resolve(),made=0;
 layers.forEach(function(l,i){chain=chain.then(function(){
  var vis=l.visible==null?!l.hide:!!l.visible;
  var common={id:l.id,name:l.label||l.type||'Camada',start:0,duration:5,z:i+1,visible:vis,locked:!!l.locked,x:num(l.x,p.width/2),y:num(l.y,p.height/2),
   scale:num(l.scale,1)||1,rot:num(l.rot,0),flip:num(l.flip,1)<0?-1:1,opacity:num(l.opacity==null?l.op:l.opacity,100),shadow:num(l.shadow,0),
   fx:{brightness:num(l.brightness==null?l.bri:l.brightness,100),contrast:num(l.contrast==null?l.con:l.contrast,100),saturation:num(l.saturation==null?l.sat:l.saturation,100),hue:num(l.hue,0),blur:num(l.blur,0),vignette:num(l.vignette==null?l.vig:l.vignette,0)}};
  if(l.type==='image'){
   var key=l.src,du=rec.assets&&rec.assets[key];
   if(!du||typeof du!=='string'||du.indexOf('data:')!==0){var m=makeClip('image',Object.assign(common,{w:num(l.naturalWidth,600),h:num(l.naturalHeight,600)}));m.name+=' (mídia ausente)';pushClip(p,normClip(m));made++;return}
   var pr=amap[key]||(amap[key]=Promise.resolve().then(function(){
    var blob=dataUrlToBlob(du),aid=uid('asset');
    return imgSize(blob).then(function(sz){
     var meta={id:aid,kind:'image',name:String(l.label||'Foto').slice(0,120),mime:blob.type,size:blob.size,width:sz.w||num(l.naturalWidth,600),height:sz.h||num(l.naturalHeight,600),duration:0,thumb:'',origin:null};
     return S.DB.put(ST_ASSET,{id:aid,pid:p.id,blob:blob,name:meta.name,mime:meta.mime,size:meta.size}).then(function(){p.assets.push(meta);return meta});
    });
   }));
   return pr.then(function(meta){pushClip(p,normClip(makeClip('image',Object.assign(common,{asset:meta.id,w:meta.width,h:meta.height}))));made++});
  }
  if(l.type==='text'){
   var t={content:String(l.text==null?'':l.text),font:l.font||'Arial',size:num(l.fontSize||l.size,110),weight:num(l.fontWeight,700),style:l.fontStyle||'normal',align:l.align||'center',lineHeight:num(l.lineHeight,1.2),color:l.color||'#ffffff',stroke:l.stroke||'',strokeWidth:num(l.strokeWidth,0)};
   pushClip(p,normClip(makeClip('text',Object.assign(common,{w:Math.max(200,num(l.width,640)),text:t}))));made++;return;
  }
  pushClip(p,normClip(makeClip('shape',Object.assign(common,{w:num(l.width,420),h:num(l.height,420),shape:legacyShape(l)}))));made++;
 })});
 return chain.then(function(){
  recalc(p);
  var snap=serialize(p);snap.savedAt=Date.now();
  return S.DB.put(ST_PROJ,snap).then(function(){return S.DB.get(ST_PROJ,p.id)}).then(function(back){
   var n=0;(back&&back.tracks||[]).forEach(function(t){n+=t.clips.length});
   if(!back||n!==made){return S.DB.del(ST_PROJ,p.id).then(function(){throw new Error('A migração do projeto "'+p.name+'" não passou na validação; o original foi preservado.')})}
   return S.DB.get(ST_META,'migrated').then(function(m){var ids=(m&&m.ids)||[];if(ids.indexOf(p.id)<0)ids.push(p.id);return S.DB.put(ST_META,{key:'migrated',ids:ids})});
  }).then(function(){return p});
 });
}
function pushClip(p,c){var tr=ensureTrack(p,c.type);c.track=tr.id;tr.clips.push(c)}
function migrateLegacy(){
 return Promise.all([S.DB.all(ST_PROJ),S.DB.all(ST_LEGACY)]).then(function(r){
  var have={};r[0].forEach(function(x){have[x.id]=1});
  var todo=r[1].filter(function(x){return !have[x.id]}),res={total:todo.length,ok:0,failed:[]},chain=Promise.resolve();
  todo.forEach(function(rec){chain=chain.then(function(){return migrateOne(rec).then(function(){res.ok++},function(e){res.failed.push({id:rec.id,name:rec.name,message:e.message})})})});
  return chain.then(function(){if(res.total)emit('migrated',res);return res});
 });
}

S.Project={_v:1,SCHEMA:SCHEMA,MAX_CLIPS:MAX_CLIPS,TRACK_ORDER:TRACK_ORDER,TRACK_NAME:TRACK_NAME,CLIP_TYPES:CLIP_TYPES,FX_DEF:FX_DEF,FX_RANGE:FX_RANGE,TEXT_DEF:TEXT_DEF,SHAPE_DEF:SHAPE_DEF,BLENDS:BLENDS,
 get current(){return cur},uid:uid,clone:clone,clamp:clamp,num:num,emit:emit,even:even,
 create:create,normalize:normalize,makeClip:makeClip,normClip:normClip,recalc:recalc,blank:blank,set:setCurrent,
 findClip:findClip,clips:clips,visualClips:visualClips,asset:asset,
 rawAdd:rawAdd,rawRemove:rawRemove,rawPatch:rawPatch,rawProj:rawProj,rawAsset:rawAsset,
 save:save,open:open,list:list,remove:remove,isDirty:isDirty,markDirty:markDirty,get state(){return saveState},
 recoverable:recoverable,closeSession:closeSession,migrateLegacy:migrateLegacy,migrateOne:migrateOne,thumbHook:null};
})(window);
