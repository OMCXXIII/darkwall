/* DarkWall Studio · dw-studio-render.js · v1
 * Exportação de imagem (PNG/JPEG/WebP) e vídeo (MP4 quando o aparelho codifica; WebM como alternativa).
 * Usa Canvas.paint — a MESMA cadeia da prévia — e valida o que o aparelho realmente consegue codificar antes de prometer um formato.
 * Motor de vídeo atual: MediaRecorder + canvas.captureStream() + WebAudio (tempo real). É a base inicial descrita na especificação (§15);
 * a lógica do projeto é independente do renderizador, então outro motor pode ser plugado em S.Render.engines sem alterar o documento.
 * Contrato nativo validado no DwPlugin.java (branch app-android): saveMedia aceita só video/mp4, video/webm e image/png, ≤ 40 MB;
 * apply aceita só data:video/mp4;base64, ≤ 40 MB. Por isso o MIME é normalizado (sem ";codecs=").
 * Depende de: project, effects, media, timeline, canvas. Namespace: window.DWStudio.Render
 */
(function(root){
'use strict';
var S=root.DWStudio;
if(!S||!S.Project||!S.Canvas||!S.Media||!S.Timeline)throw new Error('dw-studio-render.js exige project, effects, media, timeline e canvas antes.');
if(S.Render&&S.Render._v)return;
var P=S.Project,clamp=P.clamp;

var PRESETS=[
 {id:'story',name:'Instagram Story / Reels',w:1080,h:1920,use:'Vertical'},
 {id:'feed',name:'Instagram Feed 4:5',w:1080,h:1350,use:'Retrato 4:5'},
 {id:'square',name:'Instagram quadrado',w:1080,h:1080,use:'Quadrado'},
 {id:'wall',name:'Wallpaper celular',w:1440,h:2560,use:'Celular'},
 {id:'wall4k',name:'Wallpaper 4K',w:2160,h:3840,use:'Alta resolução'},
 {id:'land',name:'Paisagem 16:9',w:1920,h:1080,use:'Horizontal'}
];
var MAX_IMG_SIDE=8192,MAX_IMG_PX=24000000,MAX_VID_PX=2160*3840,NATIVE_MAX=40*1048576,NATIVE_IMG=['image/png'],NATIVE_VID=['video/mp4','video/webm'];

function baseMime(m){return String(m||'').split(';')[0].trim().toLowerCase()}
function isNative(){var C=root.Capacitor;return!!(C&&typeof C.isNativePlatform==='function'&&C.isNativePlatform())}
function plugin(){var C=root.Capacitor;return isNative()&&C.Plugins&&C.Plugins.DwWallpaper||null}

/* ---------- capacidades ---------- */
var capCache=null;
function capabilities(){
 if(capCache)return capCache;
 var c={filter:S.Effects.supportsFilter(),mediaRecorder:typeof root.MediaRecorder==='function',captureStream:!!(root.HTMLCanvasElement&&HTMLCanvasElement.prototype.captureStream),audioGraph:!!(root.AudioContext||root.webkitAudioContext),mp4:null,webm:null,webp:false,native:isNative(),nativeSave:false};
 var tests={
  mp4:['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1.42E01E','video/mp4'],
  webm:['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm']
 };
 if(c.mediaRecorder&&c.captureStream)Object.keys(tests).forEach(function(k){
  for(var i=0;i<tests[k].length;i++){try{if(MediaRecorder.isTypeSupported(tests[k][i])){c[k]=tests[k][i];break}}catch(e){}}
 });
 try{var t=document.createElement('canvas');t.width=t.height=2;c.webp=t.toDataURL('image/webp').indexOf('data:image/webp')===0}catch(e){}
 var pl=plugin();c.nativeSave=!!(pl&&typeof pl.saveMedia==='function');
 capCache=c;return c;
}
/* mede o custo real de um quadro neste aparelho para liberar 24/30/60 fps */
function benchmark(p,w,h){
 var cv=document.createElement('canvas');cv.width=w;cv.height=h;
 var x=cv.getContext('2d'),k=w/p.width,t0=performance.now(),n=3;
 try{for(var i=0;i<n;i++)S.Canvas.paint(x,p,S.Timeline.t,k,{})}catch(e){}
 var ms=(performance.now()-t0)/n;cv.width=cv.height=1;
 return{ms:ms,fps:[24,30,60].filter(function(f){return ms<=1000/f*.6})};
}

/* ---------- validação ---------- */
function validate(o){
 var p=P.current,cap=capabilities(),errors=[],warns=[];
 if(!p)return{ok:false,errors:['Nenhum projeto aberto.'],warns:[]};
 var w=Math.round(o.width),h=Math.round(o.height);
 if(!(w>=16&&h>=16))errors.push('Informe largura e altura válidas.');
 if(o.kind==='image'){
  if(w>MAX_IMG_SIDE||h>MAX_IMG_SIDE||w*h>MAX_IMG_PX)errors.push('A resolução é pesada demais para este aparelho (máximo '+MAX_IMG_SIDE+' px por lado e 24 megapixels).');
  if(o.type==='image/webp'&&!cap.webp)errors.push('Este navegador não codifica WebP. Use PNG ou JPEG.');
 }else{
  if(!cap.mediaRecorder||!cap.captureStream)errors.push('Este aparelho/navegador não oferece gravação de vídeo (MediaRecorder + captureStream).');
  else if(!cap.mp4&&!cap.webm)errors.push('Nenhum codificador de vídeo disponível neste aparelho.');
  if(o.format==='mp4'&&!cap.mp4)errors.push('MP4 não está disponível neste aparelho. Escolha WebM.');
  if(o.format==='webm'&&!cap.webm)errors.push('WebM não está disponível neste aparelho. Escolha MP4.');
  if(w%2||h%2)errors.push('Para vídeo, largura e altura precisam ser números pares.');
  if(w*h>MAX_VID_PX)errors.push('A resolução do vídeo excede 4K (2160×3840) e pode esgotar a memória do aparelho.');
  if(!(o.to-o.from>=.2))errors.push('O trecho exportado precisa ter pelo menos 0,2 s.');
  if(o.to-o.from>180)warns.push('Vídeos longos são gravados em tempo real e mantêm a tela aberta durante toda a exportação.');
  if(o.audio&&!cap.audioGraph)errors.push('Este navegador não consegue misturar áudio na exportação. Desative o áudio.');
  if(!cap.filter&&P.clips().some(function(c){return!S.Effects.isDefault(c.fx)}))warns.push('Este navegador não renderiza filtros de cor; eles ficarão de fora da prévia e da exportação.');
  if(isNative()&&o.format==='mp4'&&o.estimateBytes&&o.estimateBytes>NATIVE_MAX)warns.push('O arquivo estimado passa de 40 MB: o Android não salva nem aplica como wallpaper acima disso pelo app. Reduza resolução, duração ou qualidade.');
 }
 return{ok:!errors.length,errors:errors,warns:warns};
}

/* ---------- imagem ---------- */
function frameMedia(p,t){
 /* elementos <video> temporários, posicionados no instante t, para exportar um quadro sem tocar na prévia */
 var items=[],vids=P.clips(p).filter(function(c){return c.type==='video'&&c.visible&&t>=c.start&&t<=c.start+c.duration});
 return Promise.all(vids.map(function(c){
  return S.Media.url(c.asset).then(function(u){return new Promise(function(ok){
   var v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
   var to=setTimeout(function(){ok()},6000);
   v.onloadeddata=function(){v.onseeked=function(){clearTimeout(to);ok()};try{v.currentTime=Math.max(0,c.in+(t-c.start)*c.speed)}catch(e){clearTimeout(to);ok()}};
   v.onerror=function(){clearTimeout(to);ok()};v.src=u;items.push({id:c.id,el:v});
  })});
 })).then(function(){
  return{provider:function(c){if(c.type==='image')return S.Media.image(c.asset);var it=items.filter(function(x){return x.id===c.id})[0];return it&&it.el.readyState>=2?it.el:null},
   dispose:function(){items.forEach(function(i){try{i.el.pause();i.el.removeAttribute('src');i.el.load()}catch(e){}});items=[]}};
 });
}
function exportImage(o){
 var p=P.current;if(!p)return Promise.reject(new Error('Nenhum projeto aberto.'));
 var w=Math.round(o.width||p.width),h=Math.round(o.height||p.height),t=o.t!=null?o.t:S.Timeline.t;
 var type=['image/png','image/jpeg','image/webp'].indexOf(o.type)>=0?o.type:'image/png';
 var v=validate({kind:'image',width:w,height:h,type:type});
 if(!v.ok)return Promise.reject(new Error(v.errors[0]));
 var cv=document.createElement('canvas'),fm=null;
 return S.Media.preload().then(function(){return frameMedia(p,t)}).then(function(f){
  fm=f;cv.width=w;cv.height=h;
  var x=cv.getContext('2d'),transparent=!!o.transparent&&type!=='image/jpeg';
  S.Canvas.paint(x,p,t,w/p.width,{media:f.provider,transparent:transparent,original:false});
  return new Promise(function(ok,no){cv.toBlob(function(b){b?ok(b):no(new Error('Falha ao gerar a imagem. Tente uma resolução menor.'))},type,clamp(Number(o.quality)||.92,.1,1))});
 }).then(function(b){return{blob:b,mime:type,ext:type==='image/jpeg'?'jpg':type==='image/webp'?'webp':'png',width:w,height:h}})
 .then(function(r){cleanup();return r},function(e){cleanup();throw e});
 function cleanup(){if(fm)fm.dispose();cv.width=cv.height=1}
}

/* ---------- vídeo ---------- */
function exportVideo(o,h){
 h=h||{};
 var p=P.current,cap=capabilities(),state={cancelled:false,paused:false,done:false};
 var fail=function(m){return{promise:Promise.reject(new Error(m)),cancel:function(){}}};
 if(!p)return fail('Nenhum projeto aberto.');
 var from=o.from||0,to=o.to||p.duration,fps=[24,30,60].indexOf(o.fps)>=0?o.fps:30,w=Math.round(o.width||p.width),ht=Math.round(o.height||p.height);
 var mime=o.format==='mp4'?cap.mp4:cap.webm;
 var v=validate({kind:'video',width:w,height:ht,format:o.format,from:from,to:to,audio:!!o.audio});
 if(!v.ok)return fail(v.errors[0]);
 var cv=document.createElement('canvas');cv.width=w;cv.height=ht;
 var ctx=cv.getContext('2d'),k=w/p.width,rec=null,stream=null,actx=null,dest=null,chunks=[],items=[],raf=0,clock={t:from,last:0};
 var wantAudio=!!o.audio&&cap.audioGraph,onVis=null,tsStart=0;

 function release(){
  state.done=true;if(raf){cancelAnimationFrame(raf);raf=0}
  if(onVis){document.removeEventListener('visibilitychange',onVis);onVis=null}
  try{if(rec&&rec.state!=='inactive')rec.stop()}catch(e){}
  rec=null;
  if(stream){stream.getTracks().forEach(function(t){try{t.stop()}catch(e){}});stream=null}
  items.forEach(function(i){try{i.el.pause();i.el.removeAttribute('src');i.el.load()}catch(e){}});items=[];
  if(actx){try{actx.close()}catch(e){}actx=null}
  cv.width=cv.height=1;chunks=[];
 }
 function prep(){
  var clips=P.clips(p).filter(function(c){return(c.type==='video'||c.type==='audio')&&c.start<to&&c.start+c.duration>from});
  return Promise.all(clips.map(function(c){
   return S.Media.url(c.asset).then(function(u){return new Promise(function(ok,no){
    var el=document.createElement(c.type==='video'?'video':'audio');el.preload='auto';el.playsInline=true;
    var to2=setTimeout(function(){no(new Error('Tempo esgotado ao preparar "'+c.name+'".'))},20000);
    el.onloadeddata=function(){clearTimeout(to2);ok({clip:c,el:el,gain:null})};
    el.onerror=function(){clearTimeout(to2);no(new Error('O aparelho não conseguiu decodificar "'+c.name+'".'))};
    el.src=u;
   })});
  })).then(function(its){
   items=its;
   if(wantAudio){
    var AC=root.AudioContext||root.webkitAudioContext;actx=new AC();dest=actx.createMediaStreamDestination();
    items.forEach(function(it){
     try{var src=actx.createMediaElementSource(it.el),g=actx.createGain();src.connect(g);g.connect(dest);it.gain=g}catch(e){it.gain=null}
    });
   }
  });
 }
 function sync(t){
  items.forEach(function(it){
   var c=it.clip,active=t>=c.start&&t<c.start+c.duration,el=it.el;
   if(!active){if(!el.paused)el.pause();return}
   var exp=c.in+(t-c.start)*c.speed;
   el.playbackRate=clamp(c.speed,.25,4);
   if(it.gain)it.gain.gain.value=c.audio.muted?0:S.Timeline.gainAt(c,t);
   if(!wantAudio||!it.gain)el.muted=true;
   if(Math.abs(el.currentTime-exp)>.3)try{el.currentTime=exp}catch(e){}
   if(el.paused)el.play().catch(function(){});
  });
 }
 function media(c){
  if(c.type==='image')return S.Media.image(c.asset);
  var it=items.filter(function(x){return x.clip.id===c.id})[0];
  return it&&it.el.readyState>=2?it.el:null;
 }
 var rejectRef=null;
 var promise=new Promise(function(resolve,reject){
  rejectRef=reject;
  function abort(err){if(state.done)return;release();reject(err)}
  Promise.resolve().then(function(){return S.Media.preload()}).then(prep).then(function(){
   if(state.cancelled){release();reject(Object.assign(new Error('Exportação cancelada.'),{cancelled:true}));return}
   stream=cv.captureStream(fps);
   if(wantAudio&&dest)dest.stream.getAudioTracks().forEach(function(t){stream.addTrack(t)});
   var opts={mimeType:mime,videoBitsPerSecond:Math.round((o.bitrate||5)*1e6)};
   if(wantAudio)opts.audioBitsPerSecond=128000;
   try{rec=new MediaRecorder(stream,opts)}catch(e){abort(new Error('Não foi possível iniciar o gravador de vídeo: '+(e.message||'erro')));return}
   rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data)};
   rec.onerror=function(){abort(new Error('Falha durante a gravação. Tente um trecho menor ou uma resolução menor.'))};
   rec.onstop=function(){
    if(state.cancelled||state.done&&!chunks.length){return}
    var type=baseMime(mime),blob=new Blob(chunks,{type:type}),res={blob:blob,mime:type,ext:type==='video/mp4'?'mp4':'webm',width:w,height:ht,fps:fps,duration:to-from};
    release();resolve(res);
   };
   onVis=function(){
    if(document.hidden){state.paused=true;try{if(rec&&rec.state==='recording')rec.pause()}catch(e){}items.forEach(function(i){try{i.el.pause()}catch(e){}});if(actx&&actx.state==='running')actx.suspend().catch(function(){})}
    else if(state.paused){state.paused=false;clock.last=0;try{if(rec&&rec.state==='paused')rec.resume()}catch(e){}if(actx&&actx.state==='suspended')actx.resume().catch(function(){})}
   };
   document.addEventListener('visibilitychange',onVis);
   items.forEach(function(it){var c=it.clip;if(from>=c.start&&from<c.start+c.duration)try{it.el.currentTime=c.in+(from-c.start)*c.speed}catch(e){}});
   rec.start(250);tsStart=performance.now();clock.t=from;clock.last=0;
   (function frame(now){
    if(state.done)return;
    if(state.cancelled){release();reject(Object.assign(new Error('Exportação cancelada.'),{cancelled:true}));return}
    if(state.paused){raf=requestAnimationFrame(frame);return}
    if(clock.last)clock.t+=Math.min(.25,(now-clock.last)/1000);clock.last=now;
    var t=Math.min(clock.t,to);
    try{sync(t);S.Canvas.paint(ctx,p,t,k,{media:media})}catch(e){abort(new Error('Falha ao compor um quadro: '+(e.message||'erro')));return}
    if(h.onProgress)try{h.onProgress(clamp((t-from)/(to-from),0,1))}catch(e){}
    if(clock.t>=to){
     items.forEach(function(i){try{i.el.pause()}catch(e){}});
     raf=0;try{if(rec&&rec.state!=='inactive')rec.stop()}catch(e){abort(new Error('Falha ao finalizar o vídeo.'))}return;
    }
    raf=requestAnimationFrame(frame);
   })(performance.now());
  }).catch(function(e){abort(e)});
 });
 return{promise:promise,cancel:function(){state.cancelled=true;if(state.paused&&!state.done){release();if(rejectRef)rejectRef(Object.assign(new Error('Exportação cancelada.'),{cancelled:true}))}}};
}

/* ---------- entrega ---------- */
function dataUrl(b){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){no(new Error('Não foi possível preparar o arquivo.'))};r.readAsDataURL(b)})}
function webDownload(blob,name){
 var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();
 setTimeout(function(){URL.revokeObjectURL(u)},15000);
}
/* salvar: nativo (se o contrato permitir) → compartilhar HQ (opcional) → download */
function save(blob,name,o){
 o=o||{};var mime=baseMime(blob.type),pl=plugin(),allowed=NATIVE_IMG.indexOf(mime)>=0||NATIVE_VID.indexOf(mime)>=0;
 var clean=blob.type===mime?blob:new Blob([blob],{type:mime});
 return Promise.resolve().then(function(){
  if(pl&&typeof pl.saveMedia==='function'&&allowed&&clean.size<=NATIVE_MAX){
   return dataUrl(clean).then(function(d){return pl.saveMedia({data:d,fileName:name,mimeType:mime})}).then(function(){return'native'},function(){return''});
  }
  return'';
 }).then(function(how){
  if(how)return how;
  var f=null;try{f=new File([clean],name,{type:mime})}catch(e){}
  if(o.share&&f&&root.navigator.share&&root.navigator.canShare&&root.navigator.canShare({files:[f]})){
   return root.navigator.share({files:[f],title:'DarkWall Studio'}).then(function(){return'share'});
  }
  webDownload(clean,name);return'web';
 });
}
function applyWallpaper(blob){
 var pl=plugin(),mime=baseMime(blob.type);
 if(!isNative())return Promise.reject(new Error('Aplicar como plano de fundo está disponível no aplicativo Android.'));
 if(mime!=='video/mp4')return Promise.reject(new Error('O Android do DarkWall só aplica MP4 como wallpaper animado. Exporte em MP4 (quando o aparelho permitir).'));
 if(!pl||typeof pl.apply!=='function')return Promise.reject(new Error('Integração de wallpaper indisponível nesta versão do Android.'));
 if(blob.size>NATIVE_MAX)return Promise.reject(new Error('O vídeo ultrapassa 40 MB. Exporte em resolução, duração ou qualidade menor.'));
 var clean=blob.type===mime?blob:new Blob([blob],{type:mime});
 return dataUrl(clean).then(function(d){
  if(d.indexOf('data:video/mp4;base64,')!==0)throw new Error('Arquivo MP4 inválido para o Android.');
  return pl.apply({url:d,type:'mp4'});
 });
}
function thumbnail(p){
 var h=Math.max(1,Math.round(160*p.height/p.width)),cv=document.createElement('canvas');cv.width=160;cv.height=h;
 try{
  S.Canvas.paint(cv.getContext('2d'),p,Math.min(S.Timeline.t,p.duration),160/p.width,{});
  var u=cv.toDataURL('image/jpeg',.6);cv.width=cv.height=1;return u;
 }catch(e){cv.width=cv.height=1;return''}
}
P.thumbHook=thumbnail;

S.Render={_v:1,PRESETS:PRESETS,capabilities:capabilities,benchmark:benchmark,validate:validate,exportImage:exportImage,exportVideo:exportVideo,save:save,applyWallpaper:applyWallpaper,baseMime:baseMime,isNative:isNative,
 engines:{mediarecorder:{id:'mediarecorder',export:exportVideo}},NATIVE_MAX:NATIVE_MAX};
})(window);
