/* DarkWall Studio · dw-studio-history.js · v1
 * Histórico único (imagem, vídeo, texto, áudio, camadas, timeline) baseado em operações reversíveis — sem cópias integrais do projeto.
 * Depende de: dw-studio-project.js. Namespace: window.DWStudio.Cmd / .History
 */
(function(root){
'use strict';
var S=root.DWStudio;
if(!S||!S.Project)throw new Error('dw-studio-history.js exige dw-studio-project.js antes.');
if(S.Cmd&&S.Cmd._v)return;
var P=S.Project,clone=P.clone,clamp=P.clamp;
var stack=[],idx=-1,limit=200,open=null;

function sig(){P.emit('history',{undo:idx>=0,redo:idx<stack.length-1,label:idx>=0?stack[idx].label:'',size:stack.length})}
function reset(){stack=[];idx=-1;open=null;sig()}
root.addEventListener('dwstudio:project',reset);

function push(e){
 stack.length=idx+1;stack.push(e);
 while(stack.length>limit)stack.shift();
 idx=stack.length-1;sig();
}
function mergePatch(a,b){
 Object.keys(b.after).forEach(function(k){if(!(k in a.before))a.before[k]=b.before[k];a.after[k]=b.after[k]});
}
function record(op,label,key){
 if(open){open.ops.push(op);return}
 var now=Date.now(),last=stack[idx];
 if(key&&last&&idx===stack.length-1&&last.key===key&&now-last.at<700&&last.ops.length===1&&last.ops[0].k==='patch'&&op.k==='patch'&&last.ops[0].id===op.id){
  mergePatch(last.ops[0],op);last.at=now;sig();return;
 }
 push({label:label||op.k,ops:[op],at:now,key:key||''});
}
function apply(op,dir){
 switch(op.k){
  case 'add':if(dir>0)P.rawAdd(clone(op.clip),op.index);else P.rawRemove(op.clip.id);break;
  case 'rm':if(dir>0)P.rawRemove(op.clip.id);else P.rawAdd(clone(op.clip),op.index);break;
  case 'patch':P.rawPatch(op.id,clone(dir>0?op.after:op.before));break;
  case 'proj':P.rawProj(clone(dir>0?op.after:op.before));break;
 }
}
function undo(){
 if(idx<0)return false;
 var e=stack[idx];for(var i=e.ops.length-1;i>=0;i--)apply(e.ops[i],-1);
 idx--;sig();return true;
}
function redo(){
 if(idx>=stack.length-1)return false;
 idx++;var e=stack[idx];e.ops.forEach(function(o){apply(o,1)});sig();return true;
}
function batch(label,fn){
 if(open)return fn();
 var e=open={label:label||'Alterar',ops:[],at:Date.now(),key:''},r;
 try{r=fn()}finally{open=null;if(e.ops.length)push(e)}
 return r;
}
function setPath(o,path,v){
 var a=path.split('.'),t=o;
 for(var i=0;i<a.length-1;i++){if(t[a[i]]==null||typeof t[a[i]]!=='object')t[a[i]]={};t=t[a[i]]}
 t[a[a.length-1]]=v;
}
function nextZ(){var m=0;P.visualClips().forEach(function(c){m=Math.max(m,c.z)});return m+1}
function isMedia(c){return c.type==='video'||c.type==='audio'}

/* ---- comandos ---- */
function addClip(spec,o){
 o=o||{};
 var c=P.normClip(P.makeClip(spec.type,spec));
 if(!spec.z&&c.type!=='audio')c.z=nextZ();
 P.rawAdd(c);
 var f=P.findClip(c.id);
 record({k:'add',clip:clone(c),index:f?f.index:0},o.label||'Adicionar '+c.name);
 return c;
}
function patch(id,obj,o){
 o=o||{};
 var f=P.findClip(id);if(!f)return null;
 var c=f.clip,next=clone(c);
 Object.keys(obj).forEach(function(path){var top=path.split('.')[0];if(top==='id'||top==='type'||top==='track')return;setPath(next,path,obj[path])});
 var n=P.normClip(next),b={},a={},changed=false;
 Object.keys(n).forEach(function(k){
  if(k==='id'||k==='type'||k==='track')return;
  if(JSON.stringify(n[k])!==JSON.stringify(c[k])){b[k]=clone(c[k]);a[k]=clone(n[k]);changed=true}
 });
 if(!changed)return c;
 P.rawPatch(id,clone(a));
 record({k:'patch',id:id,before:b,after:a},o.label||'Alterar',o.key);
 return P.findClip(id).clip;
}
function remove(id,o){
 var f=P.findClip(id);if(!f)return false;
 var snap=clone(f.clip),index=f.index;
 P.rawRemove(id);
 record({k:'rm',clip:snap,index:index},(o&&o.label)||'Excluir '+snap.name);
 return true;
}
function setProject(obj,o){
 var p=P.current;if(!p)return;
 var next={width:p.width,height:p.height,bg:p.bg,name:p.name,fps:p.fps,settings:clone(p.settings)};
 Object.keys(obj).forEach(function(path){setPath(next,path,obj[path])});
 var b={},a={},changed=false;
 Object.keys(next).forEach(function(k){if(JSON.stringify(next[k])!==JSON.stringify(k==='settings'?p.settings:p[k])){b[k]=clone(k==='settings'?p.settings:p[k]);a[k]=clone(next[k]);changed=true}});
 if(!changed)return;
 P.rawProj(clone(a));
 record({k:'proj',before:b,after:a},(o&&o.label)||'Projeto',o&&o.key);
}
function split(id,t){
 var f=P.findClip(id);if(!f)return null;
 var c=f.clip,end=c.start+c.duration;
 if(!(t>c.start+.05&&t<end-.05))return null;
 return batch('Dividir '+c.name,function(){
  var d=t-c.start,B=clone(c);
  B.id=P.uid('clip');B.start=t;B.duration=end-t;B.in=isMedia(c)?c.in+d*c.speed:c.in;B.anim.in='none';B.audio.fadeIn=0;
  patch(id,{duration:d,'anim.out':'none','audio.fadeOut':0});
  return addClip(B,{label:'Dividir'});
 });
}
function duplicate(id){
 var f=P.findClip(id);if(!f)return null;
 var c=f.clip;
 return batch('Duplicar '+c.name,function(){
  var B=clone(c);B.id=P.uid('clip');B.name=c.name+' cópia';B.z=0;
  if(c.type==='audio'||c.type==='video'){B.start=c.start+c.duration}else{B.x+=30;B.y+=30}
  return addClip(B,{label:'Duplicar'});
 });
}
function repeat(id,times){
 var f=P.findClip(id);if(!f)return [];
 var c=f.clip,out=[];times=clamp(Math.round(times),2,20);
 batch('Repetir '+c.name,function(){
  for(var k=1;k<times;k++){var B=clone(c);B.id=P.uid('clip');B.z=0;B.start=c.start+k*c.duration;out.push(addClip(B,{label:'Repetir'}))}
 });
 return out;
}
function reorder(id,mode){
 var list=P.visualClips(),i=-1;
 list.forEach(function(c,k){if(c.id===id)i=k});
 if(i<0)return false;
 var c=list.splice(i,1)[0],j=mode==='top'?list.length:mode==='bottom'?0:clamp(i+(mode==='up'?1:-1),0,list.length);
 list.splice(j,0,c);
 batch('Ordem das camadas',function(){list.forEach(function(x,k){if(x.z!==k+1)patch(x.id,{z:k+1})})});
 return true;
}
function trim(id,edge,t){
 var f=P.findClip(id);if(!f)return null;
 var c=f.clip,end=c.start+c.duration,media=isMedia(c),a=P.asset(c.asset),ad=a&&a.duration||Infinity;
 if(edge==='l'){
  var minS=media?Math.max(0,c.start-c.in/c.speed):0,ns=clamp(t,minS,end-.1),d=ns-c.start;
  return patch(id,{start:ns,duration:end-ns,in:media?Math.max(0,c.in+d*c.speed):c.in},{key:'trim:'+id,label:'Aparar'});
 }
 var maxD=media?Math.max(.1,(ad-c.in)/c.speed):Infinity;
 return patch(id,{duration:clamp(t-c.start,.1,maxD)},{key:'trim:'+id,label:'Aparar'});
}
function move(id,start){return patch(id,{start:Math.max(0,start)},{key:'move:'+id,label:'Mover'})}
function resize(w,h){
 var p=P.current;if(!p)return;
 var dx=(w-p.width)/2,dy=(h-p.height)/2;
 batch('Tamanho do projeto',function(){
  setProject({width:w,height:h,'settings.autosize':false});
  P.visualClips().forEach(function(c){patch(c.id,{x:c.x+dx,y:c.y+dy})});
 });
}
function cropProject(x,y,w,h){
 var p=P.current;if(!p)return;
 x=clamp(Math.round(x),0,p.width-16);y=clamp(Math.round(y),0,p.height-16);
 w=clamp(Math.round(w),16,p.width-x);h=clamp(Math.round(h),16,p.height-y);
 batch('Recortar',function(){
  setProject({width:w,height:h,'settings.autosize':false});
  P.visualClips().forEach(function(c){patch(c.id,{x:c.x-x,y:c.y-y})});
 });
}
function rotate90(){
 var p=P.current;if(!p)return;
 var ow=p.width,oh=p.height;
 batch('Girar 90°',function(){
  setProject({width:oh,height:ow,'settings.autosize':false});
  P.visualClips().forEach(function(c){var x=c.x-ow/2,y=c.y-oh/2;patch(c.id,{x:oh/2-y,y:ow/2+x,rot:c.rot+90})});
 });
}
function freeze(id,t,assetId,dur){
 var f=P.findClip(id);if(!f||f.clip.type!=='video')return null;
 var c=f.clip,end=c.start+c.duration;
 if(!(t>c.start+.1&&t<end-.1))return null;
 dur=clamp(dur||2,.2,30);
 return batch('Congelar quadro',function(){
  var B=split(id,t);if(!B)return null;
  patch(B.id,{start:B.start+dur});
  var F=addClip({type:'image',name:'Quadro congelado',asset:assetId,start:t,duration:dur,x:c.x,y:c.y,w:c.w,h:c.h,scale:c.scale,rot:c.rot,flip:c.flip,opacity:c.opacity,blend:c.blend,fx:clone(c.fx),z:c.z},{label:'Congelar quadro'});
  return F;
 });
}
function setLimit(n){limit=clamp(Math.round(n)||200,10,1000);while(stack.length>limit)stack.shift();idx=Math.min(idx,stack.length-1);sig()}

S.Cmd={_v:1,addClip:addClip,patch:patch,remove:remove,setProject:setProject,split:split,duplicate:duplicate,repeat:repeat,reorder:reorder,trim:trim,move:move,
 resize:resize,cropProject:cropProject,rotate90:rotate90,freeze:freeze,batch:batch,undo:undo,redo:redo,nextZ:nextZ};
S.History={get state(){return{undo:idx>=0,redo:idx<stack.length-1}},get size(){return stack.length},setLimit:setLimit,reset:reset};
})(window);
