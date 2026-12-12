/* DarkWall Studio · dw-studio-timeline.js · v1
 * Motor temporal: playhead, reprodução, sincronização de <video>/<audio> com o relógio do projeto, fades de áudio.
 * Widget: escala de tempo, trilhas, clipes (mover, aparar, selecionar), playhead arrastável, zoom e snap.
 * Depende de: project, history. Namespace: window.DWStudio.Timeline
 * Todos os elementos de mídia criados aqui são liberados por dispose() (fechar projeto/Studio).
 */
(function(root){
'use strict';
var S=root.DWStudio;
if(!S||!S.Project||!S.Cmd)throw new Error('dw-studio-timeline.js exige project e history antes.');
if(S.Timeline&&S.Timeline._v)return;
var P=S.Project,C=S.Cmd,clamp=P.clamp;
var st={t:0,playing:false,loop:false},raf=0,last=0,els=new Map(),MAXEL=6;

function dur(){var p=P.current;return p?p.duration:1}
function emitTime(){P.emit('time',{t:st.t,playing:st.playing})}
function emitTransport(){P.emit('transport',{playing:st.playing,loop:st.loop})}

/* ---------- mídia sincronizada ---------- */
function gainAt(c,t){
 var a=c.audio,v=a.volume,end=c.start+c.duration;
 if(a.fadeIn>0)v*=clamp((t-c.start)/a.fadeIn,0,1);
 if(a.fadeOut>0)v*=clamp((end-t)/a.fadeOut,0,1);
 return clamp(v,0,1);
}
function disposeEl(id){
 var m=els.get(id);if(!m)return;
 var el=m.el;el.onseeked=el.onloadeddata=el.onerror=null;
 try{el.pause();el.removeAttribute('src');el.load()}catch(e){}
 els.delete(id);
}
function elFor(c){
 var m=els.get(c.id);
 if(m&&m.asset===c.asset)return m;
 if(m)disposeEl(c.id);
 if(c.type!=='video'&&c.type!=='audio')return null;
 if(els.size>=MAXEL){
  var old=null;els.forEach(function(x,k){if(!x.active&&(!old||x.used<old.used))old={k:k,used:x.used}});
  if(old)disposeEl(old.k);
 }
 var el=document.createElement(c.type==='video'?'video':'audio');
 el.preload='auto';el.playsInline=true;
 m={el:el,asset:c.asset,seeking:false,active:false,used:performance.now()};
 els.set(c.id,m);
 el.onseeked=function(){m.seeking=false;if(!st.playing)syncMedia();P.emit('mediaready',{})};
 el.onloadeddata=function(){if(!st.playing)syncMedia();P.emit('mediaready',{})};
 el.onerror=function(){P.emit('warn',{message:'Não foi possível reproduzir "'+c.name+'" neste aparelho.'})};
 S.Media.url(c.asset).then(function(u){if(els.get(c.id)===m){el.src=u;el.load()}},function(e){P.emit('warn',{message:e.message})});
 return m;
}
function syncMedia(){
 var p=P.current;if(!p)return;
 var now=performance.now();
 P.clips(p).forEach(function(c){
  if(c.type!=='video'&&c.type!=='audio')return;
  var active=st.t>=c.start&&st.t<c.start+c.duration;
  var m=active?elFor(c):els.get(c.id);
  if(!m)return;
  var el=m.el;m.active=active;
  if(!active){if(!el.paused)el.pause();return}
  m.used=now;
  var exp=c.in+(st.t-c.start)*c.speed;
  el.playbackRate=clamp(c.speed,.25,4);
  el.muted=!!c.audio.muted;el.volume=gainAt(c,st.t);
  if(st.playing){
   if(Math.abs(el.currentTime-exp)>.35&&el.readyState>0)el.currentTime=exp;
   if(el.paused&&el.readyState>=2)el.play().catch(function(){});
  }else{
   if(!el.paused)el.pause();
   if(el.readyState>0&&Math.abs(el.currentTime-exp)>.04&&!m.seeking){m.seeking=true;try{el.currentTime=exp}catch(e){m.seeking=false}}
  }
 });
}
function mediaFor(c){
 if(c.type!=='video')return null;
 var m=elFor(c);if(!m)return null;
 return m.el.readyState>=2?m.el:null;
}
function dispose(){
 pauseInternal();
 Array.from(els.keys()).forEach(disposeEl);
}

/* ---------- transporte ---------- */
function seek(t){st.t=clamp(Number(t)||0,0,dur());if(!st.playing)syncMedia();emitTime()}
function tick(now){
 if(!st.playing)return;
 var dt=Math.min(.25,(now-last)/1000);last=now;
 var d=dur();st.t+=dt;
 if(st.t>=d){if(st.loop){st.t=st.t%d}else{st.t=d;pauseInternal();emitTime();return}}
 syncMedia();emitTime();raf=requestAnimationFrame(tick);
}
function play(){
 var p=P.current;if(!p||st.playing)return;
 if(st.t>=p.duration-.01)st.t=0;
 st.playing=true;last=performance.now();
 syncMedia();raf=requestAnimationFrame(tick);emitTransport();emitTime();
}
function pauseInternal(){
 var was=st.playing;st.playing=false;
 if(raf){cancelAnimationFrame(raf);raf=0}
 els.forEach(function(m){try{if(!m.el.paused)m.el.pause()}catch(e){}});
 if(was)emitTransport();
}
function pause(){pauseInternal();emitTime()}
function toggle(){st.playing?pause():play()}
function step(frames){var p=P.current;seek(st.t+frames/(p?p.fps:30))}
function setLoop(v){st.loop=!!v;emitTransport()}

root.addEventListener('dwstudio:project',function(){dispose();st.t=0;emitTime()});
root.addEventListener('dwstudio:change',function(e){
 var d=dur();if(st.t>d){st.t=d;emitTime()}
 if(!st.playing&&e.detail&&e.detail.structure)syncMedia();
});
root.addEventListener('dwstudio:media-release',function(){dispose()});
document.addEventListener('visibilitychange',function(){if(document.hidden&&st.playing)pause()});

/* ---------- widget ---------- */
var LABEL_W=54,ROW=30,W=null;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmt(t){t=Math.max(0,t);var m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1)}
function assignRows(list){
 var sorted=list.slice().sort(function(a,b){return a.start-b.start}),ends=[],map={};
 sorted.forEach(function(c){
  var r=0;while(r<ends.length&&ends[r]>c.start+1e-6)r++;
  ends[r]=c.start+c.duration;map[c.id]=r;
 });
 return{map:map,n:Math.max(1,ends.length)};
}
function mount(host){
 if(W)unmount();
 var pps=60,drag=null,tap=null,drawQ=0,off=[];
 host.innerHTML='<div class="tl-bar">'
  +'<button type="button" data-tl="start" aria-label="Ir ao início" title="Ir ao início">⏮</button>'
  +'<button type="button" data-tl="play" class="pri" aria-label="Reproduzir ou pausar" title="Reproduzir / pausar (espaço)">▶</button>'
  +'<button type="button" data-tl="split" aria-label="Dividir no playhead" title="Dividir no playhead">✂</button>'
  +'<button type="button" data-tl="dup" aria-label="Duplicar clipe" title="Duplicar">⧉</button>'
  +'<button type="button" data-tl="del" aria-label="Excluir clipe" title="Excluir">🗑</button>'
  +'<button type="button" data-tl="snap" aria-pressed="true" title="Alinhamento (snap)">🧲</button>'
  +'<span class="tl-time" data-tl-time>0:00.0 / 0:00.0</span>'
  +'<span class="tl-sp"></span>'
  +'<button type="button" data-tl="zout" aria-label="Diminuir zoom" title="Zoom −">−</button>'
  +'<button type="button" data-tl="zin" aria-label="Aumentar zoom" title="Zoom +">+</button>'
  +'<button type="button" data-tl="zfit" aria-label="Ajustar timeline" title="Ajustar">⤢</button></div>'
  +'<div class="tl-scroll" data-tl-scroll><div class="tl-body" data-tl-body><div class="tl-ruler" data-tl-ruler></div><div class="tl-lanes" data-tl-lanes></div><i class="tl-ph" data-tl-ph></i><i class="tl-snapline" data-tl-snapline hidden></i></div></div>';
 var scroll=host.querySelector('[data-tl-scroll]'),body=host.querySelector('[data-tl-body]'),ruler=host.querySelector('[data-tl-ruler]'),lanes=host.querySelector('[data-tl-lanes]'),ph=host.querySelector('[data-tl-ph]'),sl=host.querySelector('[data-tl-snapline]'),tm=host.querySelector('[data-tl-time]'),pb=host.querySelector('[data-tl="play"]'),sb=host.querySelector('[data-tl="snap"]');

 function on(t,ev,fn,o){t.addEventListener(ev,fn,o);off.push(function(){t.removeEventListener(ev,fn,o)})}
 function xToT(e){return(e.clientX-body.getBoundingClientRect().left-LABEL_W)/pps}
 function requestDraw(){if(drawQ)return;drawQ=requestAnimationFrame(function(){drawQ=0;draw()})}
 function updateTime(){
  var d=dur();ph.style.left=(LABEL_W+st.t*pps)+'px';tm.textContent=fmt(st.t)+' / '+fmt(d);
  pb.textContent=st.playing?'⏸':'▶';
  if(st.playing){var x=LABEL_W+st.t*pps,v=scroll.clientWidth;if(x>scroll.scrollLeft+v-30||x<scroll.scrollLeft+LABEL_W)scroll.scrollLeft=Math.max(0,x-LABEL_W-40)}
 }
 function draw(){
  var p=P.current;if(!p)return;
  var d=p.duration,wpx=Math.max(scroll.clientWidth,LABEL_W+(d+3)*pps);
  body.style.width=wpx+'px';
  var steps=[.1,.2,.5,1,2,5,10,15,30,60,120,300],step=steps[steps.length-1];
  for(var i=0;i<steps.length;i++)if(steps[i]*pps>=64){step=steps[i];break}
  var h='';for(var t=0;t<=d+3;t+=step)h+='<span class="tk" style="left:'+(LABEL_W+t*pps)+'px">'+(step<1?t.toFixed(1):fmt(t).replace(/\.0$/,''))+'</span>';
  ruler.innerHTML=h;
  var sel=S.Sel.get(),lh='',any=false;
  p.tracks.forEach(function(tr){
   if(!tr.clips.length)return;any=true;
   var ar=assignRows(tr.clips);
   lh+='<div class="tl-lane" style="height:'+(ar.n*ROW+6)+'px"><span class="tl-lbl">'+esc(tr.name)+'</span>';
   tr.clips.forEach(function(c){
    lh+='<div class="tl-clip t-'+c.type+(c.id===sel?' on':'')+(c.locked?' lk':'')+(c.visible===false?' hid':'')+'" data-id="'+esc(c.id)+'" style="left:'+(LABEL_W+c.start*pps)+'px;width:'+Math.max(8,c.duration*pps)+'px;top:'+(3+ar.map[c.id]*ROW)+'px">'
     +(c.locked?'':'<i class="h l" data-h="l"></i><i class="h r" data-h="r"></i>')+'<b>'+esc(c.name)+'</b></div>';
   });
   lh+='</div>';
  });
  if(!any)lh='<div class="tl-empty">Adicione mídia, texto ou elementos para montar a timeline.</div>';
  lanes.innerHTML=lh;sb.setAttribute('aria-pressed',p.settings.snap?'true':'false');sb.classList.toggle('on',!!p.settings.snap);
  updateTime();
 }
 function points(ex){
  var a=[0,st.t];P.clips().forEach(function(c){if(c.id!==ex){a.push(c.start,c.start+c.duration)}});return a;
 }
 function snapEdges(edges,ex){
  if(!P.current.settings.snap){sl.hidden=true;return 0}
  var th=8/pps,best=null,bd=th,pts=points(ex);
  edges.forEach(function(e){pts.forEach(function(q){var dd=Math.abs(e-q);if(dd<bd){bd=dd;best={shift:q-e,at:q}}})});
  if(best){sl.hidden=false;sl.style.left=(LABEL_W+best.at*pps)+'px';return best.shift}
  sl.hidden=true;return 0;
 }
 function action(a){
  var id=S.Sel.get();
  if(a==='play')return toggle();
  if(a==='start')return seek(0);
  if(a==='split'){
   var tgt=id;
   if(!tgt){var top=P.clips().filter(function(c){return st.t>c.start+.05&&st.t<c.start+c.duration-.05}).sort(function(x,y){return y.z-x.z})[0];tgt=top&&top.id}
   if(!tgt){P.emit('warn',{message:'Posicione o playhead dentro de um clipe para dividir.'});return}
   var b=C.split(tgt,st.t);if(!b)P.emit('warn',{message:'Posicione o playhead dentro do clipe selecionado para dividir.'});else S.Sel.set(b.id);return;
  }
  if(a==='dup'){if(!id)return P.emit('warn',{message:'Selecione um clipe para duplicar.'});var n=C.duplicate(id);if(n)S.Sel.set(n.id);return}
  if(a==='del'){if(!id)return P.emit('warn',{message:'Selecione um clipe para excluir.'});C.remove(id);return}
  if(a==='snap'){C.setProject({'settings.snap':!P.current.settings.snap},{label:'Snap'});return}
  if(a==='zin'){pps=clamp(pps*1.4,6,400);return draw()}
  if(a==='zout'){pps=clamp(pps/1.4,6,400);return draw()}
  if(a==='zfit'){pps=clamp((scroll.clientWidth-LABEL_W-24)/Math.max(1,dur()),6,400);scroll.scrollLeft=0;return draw()}
 }
 on(host,'click',function(e){var b=e.target.closest('[data-tl]');if(b&&host.contains(b))action(b.dataset.tl)});
 on(body,'pointerdown',function(e){
  if(e.button>0)return;
  var hd=e.target.closest('[data-h]'),cl=e.target.closest('.tl-clip');
  if(e.target.closest('[data-tl-ruler]')){
   drag={k:'scrub'};try{body.setPointerCapture(e.pointerId)}catch(x){}
   seek(clamp(xToT(e),0,dur()));e.preventDefault();return;
  }
  if(cl){
   var id=cl.dataset.id,f=P.findClip(id);if(!f)return;
   S.Sel.set(id);
   if(f.clip.locked)return;
   var c=f.clip;
   drag={k:hd?'trim':'move',edge:hd?hd.dataset.h:'',id:id,x0:e.clientX,s0:c.start,moved:false};
   try{body.setPointerCapture(e.pointerId)}catch(x){}
   e.preventDefault();return;
  }
  if(e.target.closest('[data-tl-lanes]')||e.target===body){tap={x:e.clientX,y:e.clientY,t:xToT(e)}}
 });
 on(body,'pointermove',function(e){
  if(!drag)return;
  if(drag.k==='scrub'){seek(clamp(xToT(e),0,dur()));return}
  if(!drag.moved&&Math.abs(e.clientX-drag.x0)<3)return;
  drag.moved=true;
  var f=P.findClip(drag.id);if(!f)return;var c=f.clip;
  if(drag.k==='move'){
   var ns=Math.max(0,drag.s0+(e.clientX-drag.x0)/pps);
   ns+=snapEdges([ns,ns+c.duration],c.id);C.move(c.id,Math.max(0,ns));
  }else{
   var t=xToT(e);t+=snapEdges([t],c.id);C.trim(c.id,drag.edge,t);
  }
 });
 function up(e){
  if(drag){drag=null;sl.hidden=true;try{body.releasePointerCapture(e.pointerId)}catch(x){}}
  if(tap&&e.type==='pointerup'&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<6){seek(clamp(tap.t,0,dur()));S.Sel.clear()}
  tap=null;
 }
 on(body,'pointerup',up);on(body,'pointercancel',function(e){tap=null;up(e)});
 on(root,'dwstudio:time',updateTime);
 ['change','selection','project'].forEach(function(n){on(root,'dwstudio:'+n,requestDraw)});
 on(root,'dwstudio:transport',updateTime);
 var ro=null;if(root.ResizeObserver){ro=new ResizeObserver(requestDraw);ro.observe(scroll);off.push(function(){ro.disconnect()})}
 W={host:host,destroy:function(){off.forEach(function(f){f()});off=[];if(drawQ)cancelAnimationFrame(drawQ);host.innerHTML=''}};
 draw();
 return W;
}
function unmount(){if(W){W.destroy();W=null}}

S.Timeline={_v:1,get t(){return st.t},get playing(){return st.playing},get loop(){return st.loop},
 seek:seek,play:play,pause:pause,toggle:toggle,step:step,setLoop:setLoop,mediaFor:mediaFor,gainAt:gainAt,syncMedia:syncMedia,dispose:dispose,mount:mount,unmount:unmount};
})(window);
