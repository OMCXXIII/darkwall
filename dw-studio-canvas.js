/* DarkWall Studio · dw-studio-canvas.js · v1
 * Canvas Engine: pintura única do quadro (usada pela prévia E pela exportação), texto, formas, máscaras, animações,
 * keyframes, hit-test, seleção, transformação (mover/escalar/girar, pinça), guias de centro e modo de recorte.
 * Depende de: project, history, effects, media, timeline. Namespace: window.DWStudio.Canvas
 */
(function(root){
'use strict';
var S=root.DWStudio;
if(!S||!S.Project||!S.Cmd||!S.Effects||!S.Media||!S.Timeline)throw new Error('dw-studio-canvas.js exige project, history, effects, media e timeline antes.');
if(S.Canvas&&S.Canvas._v)return;
var P=S.Project,C=S.Cmd,E=S.Effects,clamp=P.clamp,PI=Math.PI;
var ANIMS=[['none','Nenhuma'],['fade','Fade'],['slide-up','Subir'],['slide-down','Descer'],['slide-left','Da direita'],['slide-right','Da esquerda'],['zoom','Zoom'],['pop','Pop']];
var scratch=null,mctx=null,view=null;

function getScratch(w,h){
 if(!scratch)scratch=document.createElement('canvas');
 if(scratch.width!==w)scratch.width=w;if(scratch.height!==h)scratch.height=h;
 return scratch.getContext('2d');
}
function releaseScratch(){if(scratch){scratch.width=scratch.height=1;scratch=null}}

/* ---------- texto ---------- */
function fam(f){f=String(f||'Arial');return /\s/.test(f)&&!/["',]/.test(f)?'"'+f+'"':f}
function setFont(x,T){x.font=(T.style==='italic'?'italic ':'')+T.weight+' '+T.size+'px '+fam(T.font);if('letterSpacing' in x)x.letterSpacing=(T.letter||0)+'px'}
function wrap(x,text,maxW){
 var out=[];
 String(text).split('\n').forEach(function(par){
  if(par===''){out.push('');return}
  var words=par.split(' '),line='';
  words.forEach(function(w){var test=line?line+' '+w:w;if(!line||x.measureText(test).width<=maxW)line=test;else{out.push(line);line=w}});
  out.push(line);
 });
 return out;
}
function layoutText(c){
 if(!mctx)mctx=document.createElement('canvas').getContext('2d');
 var T=c.text;setFont(mctx,T);
 var pad=T.bg?T.bgPad:0,lines=wrap(mctx,T.content,Math.max(40,c.w-pad*2)),lh=T.size*T.lineHeight;
 return{lines:lines,lh:lh,h:Math.max(lh,lines.length*lh)+pad*2,pad:pad};
}
function box(c){
 if(c.type==='text')return[c.w,layoutText(c).h];
 if(c.type==='shape'&&c.shape.kind==='line')return[c.w,Math.max(1,c.shape.strokeWidth||12)];
 return[c.w,c.h];
}
function rr(g,x,y,w,h,r){
 r=clamp(r||0,0,Math.min(w,h)/2);g.beginPath();
 if(!r){g.rect(x,y,w,h);return}
 g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
}
function drawText(g,c){
 var L=layoutText(c),T=c.text,w=c.w,h=L.h;
 if(T.bg){rr(g,-w/2,-h/2,w,h,Math.min(T.bgPad,h/2));g.fillStyle=T.bg;g.fill()}
 setFont(g,T);g.textBaseline='middle';g.textAlign=T.align;
 var tx=T.align==='left'?-w/2+L.pad:T.align==='right'?w/2-L.pad:0,fill=T.color;
 if(T.gradient&&T.gradient.length===2){var gr=g.createLinearGradient(0,-h/2,0,h/2);gr.addColorStop(0,T.gradient[0]);gr.addColorStop(1,T.gradient[1]);fill=gr}
 var y0=-h/2+L.pad+L.lh/2;
 L.lines.forEach(function(ln,i){
  var y=y0+i*L.lh;
  if(T.stroke&&T.strokeWidth){g.lineJoin='round';g.lineWidth=T.strokeWidth*2;g.strokeStyle=T.stroke;g.strokeText(ln,tx,y)}
  g.fillStyle=fill;g.fillText(ln,tx,y);
 });
}
function drawShape(g,c){
 var s=c.shape,w=c.w,h=c.h;
 if(s.kind==='line'){g.beginPath();g.moveTo(-w/2,0);g.lineTo(w/2,0);g.lineWidth=Math.max(1,s.strokeWidth||12);g.lineCap='round';g.strokeStyle=s.stroke||s.fill||'#fff';g.stroke();return}
 g.beginPath();
 if(s.kind==='ellipse')g.ellipse(0,0,w/2,h/2,0,0,PI*2);else rr(g,-w/2,-h/2,w,h,s.radius);
 if(s.fill){g.fillStyle=s.fill;g.fill()}
 if(s.strokeWidth>0){g.lineWidth=s.strokeWidth;g.strokeStyle=s.stroke||'#fff';g.stroke()}
}

/* ---------- animação / keyframes ---------- */
function ease(x){return 1-Math.pow(1-x,3)}
function backOut(x){var a=1.70158;return 1+(a+1)*Math.pow(x-1,3)+a*Math.pow(x-1,2)}
function anim(r,kind,pr,dir,p){
 var q=1-pr,dy=.12*p.height,dx=.12*p.width;
 switch(kind){
  case 'fade':r.alpha*=pr;break;
  case 'slide-up':r.y+=dir*q*dy;r.alpha*=pr;break;
  case 'slide-down':r.y-=dir*q*dy;r.alpha*=pr;break;
  case 'slide-left':r.x+=dir*q*dx;r.alpha*=pr;break;
  case 'slide-right':r.x-=dir*q*dx;r.alpha*=pr;break;
  case 'zoom':r.scale*=.6+.4*pr;r.alpha*=pr;break;
  case 'pop':r.scale*=dir>0?(pr<1?.6+.4*backOut(pr):1):(.6+.4*pr);r.alpha*=dir>0?Math.min(1,pr*2):pr;break;
 }
}
function resolve(c,t,p){
 p=p||P.current;
 var r={x:c.x,y:c.y,scale:c.scale,rot:c.rot,alpha:c.opacity/100},lt=t-c.start;
 if(c.keyframes&&c.keyframes.length){
  ['x','y','scale','rot','opacity'].forEach(function(k){
   var fr=c.keyframes.filter(function(f){return k in f.props});if(!fr.length)return;
   var v,n=fr.length;
   if(lt<=fr[0].t)v=fr[0].props[k];else if(lt>=fr[n-1].t)v=fr[n-1].props[k];
   else for(var i=0;i<n-1;i++)if(lt<fr[i+1].t){var a=fr[i],b=fr[i+1];v=a.props[k]+(b.props[k]-a.props[k])*(lt-a.t)/(b.t-a.t);break}
   if(k==='opacity')r.alpha=v/100;else r[k]=v;
  });
 }
 var d=Math.min(c.anim.dur,c.duration/2),rem=c.start+c.duration-t;
 if(c.anim.in!=='none'&&lt<d)anim(r,c.anim.in,ease(clamp(lt/d,0,1)),1,p);
 if(c.anim.out!=='none'&&rem<d)anim(r,c.anim.out,ease(clamp(rem/d,0,1)),-1,p);
 r.alpha=clamp(r.alpha,0,1);return r;
}

/* ---------- pintura do quadro ---------- */
function drawClip(ctx,c,t,k,o,p){
 var r=resolve(c,t,p);if(r.alpha<=.001)return;
 var src=null;
 if(c.type==='image'||c.type==='video'){
  src=o.media?o.media(c,t):(c.type==='image'?S.Media.image(c.asset):S.Timeline.mediaFor(c));
  if(!src)return;
 }
 var fx=o.original?null:c.fx,fstr=fx&&E.supportsFilter()?E.filterString(fx,k):'',over=!!fx&&E.needsOverlay(fx);
 var g=ctx;
 if(over){g=getScratch(ctx.canvas.width,ctx.canvas.height);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,g.canvas.width,g.canvas.height)}
 g.save();
 if(!over){g.globalAlpha=r.alpha;g.globalCompositeOperation=c.blend}
 g.setTransform(k,0,0,k,0,0);g.translate(r.x,r.y);g.rotate(r.rot*PI/180);g.scale(r.scale*c.flip,r.scale);
 var b=box(c);
 if(c.mask&&c.mask.kind==='ellipse'){g.beginPath();g.ellipse(0,0,b[0]/2,b[1]/2,0,0,PI*2);g.clip()}
 else if(c.mask&&c.mask.kind==='round'){rr(g,-b[0]/2,-b[1]/2,b[0],b[1],c.mask.radius);g.clip()}
 if(fstr)g.filter=fstr;
 if(c.shadow){g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=c.shadow*k;g.shadowOffsetY=c.shadow*k*.35}
 if(src)g.drawImage(src,-b[0]/2,-b[1]/2,b[0],b[1]);
 else if(c.type==='text')drawText(g,c);
 else if(c.type==='shape')drawShape(g,c);
 g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;
 if(over)E.overlay(g,fx,b[0],b[1],k,t,p.fps);
 g.restore();
 if(over){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=r.alpha;ctx.globalCompositeOperation=c.blend;ctx.drawImage(scratch,0,0);ctx.restore()}
}
/* k = pixels do canvas por unidade do projeto. opts: original (sem efeitos), transparent, media(clip,t) → fonte de imagem */
function paint(ctx,p,t,k,o){
 o=o||{};
 var W=Math.round(p.width*k),H=Math.round(p.height*k);
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.filter='none';
 if(o.transparent)ctx.clearRect(0,0,W,H);else{ctx.fillStyle=p.bg||'#000';ctx.fillRect(0,0,W,H)}
 P.visualClips(p).forEach(function(c){
  if(!c.visible)return;
  if(t<c.start-1e-6||t>c.start+c.duration+1e-6)return;
  drawClip(ctx,c,t,k,o,p);
 });
}
function hit(pt,t){
 var p=P.current,list=P.visualClips(p);
 for(var i=list.length-1;i>=0;i--){
  var c=list[i];if(!c.visible||c.locked||t<c.start||t>c.start+c.duration)continue;
  var r=resolve(c,t,p),b=box(c),a=-r.rot*PI/180,dx=pt.x-r.x,dy=pt.y-r.y,s=r.scale||1;
  var lx=(dx*Math.cos(a)-dy*Math.sin(a))/s,ly=(dx*Math.sin(a)+dy*Math.cos(a))/s;
  var hh=Math.max(b[1],c.type==='shape'&&c.shape.kind==='line'?40/s:0)/2;
  if(Math.abs(lx)<=b[0]/2&&Math.abs(ly)<=hh)return c;
 }
 return null;
}
function corners(c,t){
 var r=resolve(c,t),b=box(c),a=r.rot*PI/180,co=Math.cos(a),si=Math.sin(a),sx=r.scale*c.flip,sy=r.scale;
 function tr(lx,ly){var x=lx*sx,y=ly*sy;return{x:r.x+x*co-y*si,y:r.y+x*si+y*co}}
 var hw=b[0]/2,hh=b[1]/2;
 return{r:r,pts:[tr(-hw,-hh),tr(hw,-hh),tr(hw,hh),tr(-hw,hh)],up:{x:Math.sin(a),y:-Math.cos(a)},top:tr(0,-hh)};
}

/* ---------- viewport interativo ---------- */
function mount(host){
 unmount();
 var wrapEl=document.createElement('div');wrapEl.className='st-vp';
 var cv=document.createElement('canvas'),ov=document.createElement('canvas');ov.className='st-ov';
 wrapEl.appendChild(cv);wrapEl.appendChild(ov);host.appendChild(wrapEl);
 var ctx=cv.getContext('2d'),octx=ov.getContext('2d');
 var zoom=1,compare=false,cssScale=1,k=1,os=1,paintQ=0,off=[],crop=null,pointers=new Map(),drag=null,guides={x:false,y:false},pinch=null;
 function on(t,ev,fn,opt){t.addEventListener(ev,fn,opt);off.push(function(){t.removeEventListener(ev,fn,opt)})}
 function layout(p){
  var cw=Math.max(40,host.clientWidth-20),ch=Math.max(40,host.clientHeight-20),fit=Math.max(.02,Math.min(cw/p.width,ch/p.height));
  cssScale=fit*zoom;
  var wpx=Math.max(1,Math.round(p.width*cssScale)),hpx=Math.max(1,Math.round(p.height*cssScale)),dpr=Math.min(root.devicePixelRatio||1,2);
  wrapEl.style.width=wpx+'px';wrapEl.style.height=hpx+'px';
  k=clamp(cssScale*dpr,.05,1);
  var cwp=Math.max(1,Math.round(p.width*k)),chp=Math.max(1,Math.round(p.height*k));
  if(cv.width!==cwp||cv.height!==chp){cv.width=cwp;cv.height=chp}
  var ow=Math.max(1,Math.round(wpx*dpr)),oh=Math.max(1,Math.round(hpx*dpr));
  if(ov.width!==ow||ov.height!==oh){ov.width=ow;ov.height=oh}
  os=ow/p.width;
 }
 function doPaint(){
  paintQ=0;var p=P.current;if(!p)return;
  layout(p);paint(ctx,p,S.Timeline.t,k,{original:compare});drawOverlay(p);
 }
 function requestPaint(){if(!paintQ)paintQ=requestAnimationFrame(doPaint)}
 function toProj(e){var p=P.current,r=ov.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*p.width,y:(e.clientY-r.top)/r.height*p.height}}
 function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
 function hr(){return 18/cssScale}

 function drawOverlay(p){
  octx.setTransform(1,0,0,1,0,0);octx.clearRect(0,0,ov.width,ov.height);
  var px=function(v){return v*os},hs=5*(ov.width/Math.max(1,parseFloat(wrapEl.style.width)||ov.width));
  if(crop){
   octx.fillStyle='rgba(0,0,0,.55)';octx.beginPath();octx.rect(0,0,ov.width,ov.height);octx.rect(px(crop.x),px(crop.y),px(crop.w),px(crop.h));octx.fill('evenodd');
   octx.strokeStyle='#fff';octx.lineWidth=hs*.4;octx.strokeRect(px(crop.x),px(crop.y),px(crop.w),px(crop.h));
   octx.globalAlpha=.4;octx.lineWidth=hs*.2;octx.beginPath();
   for(var i=1;i<3;i++){octx.moveTo(px(crop.x+crop.w*i/3),px(crop.y));octx.lineTo(px(crop.x+crop.w*i/3),px(crop.y+crop.h));octx.moveTo(px(crop.x),px(crop.y+crop.h*i/3));octx.lineTo(px(crop.x+crop.w),px(crop.y+crop.h*i/3))}
   octx.stroke();octx.globalAlpha=1;octx.fillStyle='#1fd8ee';
   [[crop.x,crop.y],[crop.x+crop.w,crop.y],[crop.x+crop.w,crop.y+crop.h],[crop.x,crop.y+crop.h]].forEach(function(q){octx.fillRect(px(q[0])-hs*1.4,px(q[1])-hs*1.4,hs*2.8,hs*2.8)});
   return;
  }
  if(p.settings.guides&&(guides.x||guides.y)){
   octx.strokeStyle='#ff3df2';octx.lineWidth=hs*.3;octx.beginPath();
   if(guides.x){octx.moveTo(px(p.width/2),0);octx.lineTo(px(p.width/2),ov.height)}
   if(guides.y){octx.moveTo(0,px(p.height/2));octx.lineTo(ov.width,px(p.height/2))}
   octx.stroke();
  }
  var id=S.Sel.get(),f=id&&P.findClip(id);if(!f||!f.clip.visible)return;
  var c=f.clip,t=S.Timeline.t;if(t<c.start||t>c.start+c.duration)return;
  var g=corners(c,t),q=g.pts;
  octx.strokeStyle='#1fd8ee';octx.lineWidth=hs*.4;octx.beginPath();
  octx.moveTo(px(q[0].x),px(q[0].y));for(var j=1;j<4;j++)octx.lineTo(px(q[j].x),px(q[j].y));octx.closePath();octx.stroke();
  if(c.locked)return;
  var rp={x:g.top.x+g.up.x*34/cssScale,y:g.top.y+g.up.y*34/cssScale};
  octx.beginPath();octx.moveTo(px(g.top.x),px(g.top.y));octx.lineTo(px(rp.x),px(rp.y));octx.stroke();
  octx.fillStyle='#1fd8ee';
  q.forEach(function(pt,i){if(i===2){octx.beginPath();octx.arc(px(pt.x),px(pt.y),hs*1.8,0,PI*2);octx.fill()}else octx.fillRect(px(pt.x)-hs,px(pt.y)-hs,hs*2,hs*2)});
  octx.beginPath();octx.arc(px(rp.x),px(rp.y),hs*1.5,0,PI*2);octx.fill();
 }
 function handleHit(c,pt){
  var g=corners(c,S.Timeline.t),rp={x:g.top.x+g.up.x*34/cssScale,y:g.top.y+g.up.y*34/cssScale};
  if(dist(pt,g.pts[2])<=hr())return'scale';
  if(dist(pt,rp)<=hr())return'rot';
  return'';
 }
 /* ---- recorte ---- */
 function cropState(){P.emit('cropstate',{active:!!crop,rect:crop?{x:crop.x,y:crop.y,w:crop.w,h:crop.h}:null,ratio:crop?crop.ratio:0})}
 function cropFit(r){
  var p=P.current;r.w=clamp(r.w,32,p.width);r.h=clamp(r.h,32,p.height);r.x=clamp(r.x,0,p.width-r.w);r.y=clamp(r.y,0,p.height-r.h);return r;
 }
 function cropBegin(ratio){
  var p=P.current;if(!p)return;
  crop={x:0,y:0,w:p.width,h:p.height,ratio:ratio||0};
  if(crop.ratio){if(p.width/p.height>crop.ratio){crop.w=Math.round(p.height*crop.ratio)}else{crop.h=Math.round(p.width/crop.ratio)}crop.x=Math.round((p.width-crop.w)/2);crop.y=Math.round((p.height-crop.h)/2)}
  cropState();requestPaint();
 }
 function cropSet(r){if(!crop)return;Object.assign(crop,r);cropFit(crop);cropState();requestPaint()}
 function cropEnd(){crop=null;cropState();requestPaint()}
 function cropApply(){if(!crop)return;var r=crop;crop=null;C.cropProject(r.x,r.y,r.w,r.h);cropState();requestPaint()}
 function cropDown(e){
  var pt=toProj(e),cs=[[crop.x,crop.y],[crop.x+crop.w,crop.y],[crop.x+crop.w,crop.y+crop.h],[crop.x,crop.y+crop.h]],hi=-1,i;
  for(i=0;i<4;i++)if(dist(pt,{x:cs[i][0],y:cs[i][1]})<=hr()){hi=i;break}
  if(hi>=0){var an=cs[(hi+2)%4];drag={k:'crop',ax:an[0],ay:an[1]};return}
  if(pt.x>=crop.x&&pt.x<=crop.x+crop.w&&pt.y>=crop.y&&pt.y<=crop.y+crop.h)drag={k:'cropmove',px:pt.x,py:pt.y,x0:crop.x,y0:crop.y};
 }
 function cropMove(pt){
  if(drag.k==='cropmove'){crop.x=drag.x0+pt.x-drag.px;crop.y=drag.y0+pt.y-drag.py;cropFit(crop)}
  else{
   var p=P.current,x=clamp(pt.x,0,p.width),y=clamp(pt.y,0,p.height),w=Math.abs(x-drag.ax),h=Math.abs(y-drag.ay);
   if(crop.ratio){h=w/crop.ratio}
   crop.w=Math.max(32,w);crop.h=Math.max(32,h);crop.x=x<drag.ax?drag.ax-crop.w:drag.ax;crop.y=y<drag.ay?drag.ay-crop.h:drag.ay;cropFit(crop);
  }
  cropState();requestPaint();
 }
 /* ---- ponteiro ---- */
 function pinchStart(){
  var a=Array.from(pointers.values());if(a.length<2)return;
  var id=S.Sel.get(),f=id&&P.findClip(id);
  pinch={d0:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1,a0:Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x),zoom0:zoom,id:f&&!f.clip.locked?id:null,s0:f?f.clip.scale:1,r0:f?f.clip.rot:0};
  drag=null;
 }
 on(ov,'pointerdown',function(e){
  var p=P.current;if(!p)return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  try{ov.setPointerCapture(e.pointerId)}catch(x){}
  if(pointers.size===2){pinchStart();return}
  if(crop){cropDown(e);return}
  var pt=toProj(e),id=S.Sel.get(),f=id&&P.findClip(id);
  if(f&&!f.clip.locked&&f.clip.visible){
   var h=handleHit(f.clip,pt);
   if(h==='scale'){drag={k:'scale',id:id,d0:Math.max(1,dist(pt,{x:f.clip.x,y:f.clip.y})),s0:f.clip.scale};return}
   if(h==='rot'){drag={k:'rot',id:id};return}
  }
  var hc=hit(pt,S.Timeline.t);
  if(hc){S.Sel.set(hc.id);drag={k:'move',id:hc.id,px:pt.x,py:pt.y,x0:hc.x,y0:hc.y,moved:false}}
  else{S.Sel.clear();drag=null}
 });
 on(ov,'pointermove',function(e){
  var p=P.current;if(!p||!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&pointers.size>=2){
   var a=Array.from(pointers.values()),d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),ang=Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x);
   if(pinch.id)C.patch(pinch.id,{scale:clamp(pinch.s0*d/pinch.d0,.02,50),rot:pinch.r0+(ang-pinch.a0)*180/PI},{key:'pinch:'+pinch.id,label:'Transformar'});
   else{zoom=clamp(pinch.zoom0*d/pinch.d0,.3,8);requestPaint()}
   return;
  }
  if(!drag)return;
  var pt=toProj(e);
  if(drag.k==='crop'||drag.k==='cropmove'){cropMove(pt);return}
  var f=P.findClip(drag.id);if(!f)return;var c=f.clip;
  if(drag.k==='move'){
   if(!drag.moved&&Math.hypot(pt.x-drag.px,pt.y-drag.py)*cssScale<3)return;
   drag.moved=true;
   var nx=drag.x0+pt.x-drag.px,ny=drag.y0+pt.y-drag.py,th=8/cssScale;
   guides.x=guides.y=false;
   if(p.settings.guides){if(Math.abs(nx-p.width/2)<th){nx=p.width/2;guides.x=true}if(Math.abs(ny-p.height/2)<th){ny=p.height/2;guides.y=true}}
   C.patch(c.id,{x:nx,y:ny},{key:'drag:'+c.id,label:'Mover'});
  }else if(drag.k==='scale'){
   C.patch(c.id,{scale:clamp(drag.s0*dist(pt,{x:c.x,y:c.y})/drag.d0,.02,50)},{key:'scale:'+c.id,label:'Escalar'});
  }else if(drag.k==='rot'){
   var ang2=Math.atan2(pt.y-c.y,pt.x-c.x)*180/PI+90,sn=Math.round(ang2/45)*45;
   if(Math.abs(ang2-sn)<4)ang2=sn;
   C.patch(c.id,{rot:Math.round(ang2*10)/10},{key:'rot:'+c.id,label:'Girar'});
  }
 });
 function up(e){
  pointers.delete(e.pointerId);try{ov.releasePointerCapture(e.pointerId)}catch(x){}
  if(pointers.size<2)pinch=null;
  if(!pointers.size){drag=null;guides.x=guides.y=false;requestPaint()}
 }
 on(ov,'pointerup',up);on(ov,'pointercancel',up);
 on(ov,'dblclick',function(e){var p=P.current;if(!p||crop)return;var c=hit(toProj(e),S.Timeline.t);if(c){S.Sel.set(c.id);P.emit('editrequest',{id:c.id})}});
 on(ov,'wheel',function(e){if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom=clamp(zoom*(e.deltaY<0?1.1:1/1.1),.3,8);requestPaint()},{passive:false});
 ['change','time','selection','mediaready','project','history','cropstate'].forEach(function(n){on(root,'dwstudio:'+n,requestPaint)});
 var ro=null;if(root.ResizeObserver){ro=new ResizeObserver(requestPaint);ro.observe(host);off.push(function(){ro.disconnect()})}
 view={
  requestPaint:requestPaint,
  fit:function(){zoom=1;requestPaint()},
  zoomBy:function(f){zoom=clamp(zoom*f,.3,8);requestPaint()},
  get zoom(){return zoom},
  setCompare:function(v){compare=!!v;requestPaint()},
  cropBegin:cropBegin,cropSet:cropSet,cropApply:cropApply,cropEnd:cropEnd,get cropping(){return!!crop},get cropRect(){return crop},
  snapshot:function(){return cv},
  destroy:function(){
   off.forEach(function(f){f()});off=[];if(paintQ)cancelAnimationFrame(paintQ);paintQ=0;
   pointers.clear();drag=null;crop=null;cv.width=cv.height=1;ov.width=ov.height=1;wrapEl.remove();releaseScratch();
  }
 };
 requestPaint();
 return view;
}
function unmount(){if(view){view.destroy();view=null}}

S.Canvas={_v:1,ANIMS:ANIMS,paint:paint,resolve:resolve,box:box,layoutText:layoutText,hit:hit,corners:corners,mount:mount,unmount:unmount,releaseScratch:releaseScratch,
 get view(){return view}};
})(window);
