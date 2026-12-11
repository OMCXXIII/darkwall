/* DarkWall Studio · editor de vídeo 3 · prévia em canvas = resultado exportado; arquivo fica no aparelho */
(function(w){
'use strict';
var el,video,cv,url='',name='video',raf=0,busy=false,cancel=false,out=null,o,music=null,ac=null,dest=null;
var $=function(s){return el&&el.querySelector(s)};
var C=function(){var c=w.Capacitor;return c&&c.isNativePlatform&&c.isNativePlatform()?c:null};
var plugin=function(){var c=C();return c&&((c.Plugins&&c.Plugins.DwWallpaper)||(c.registerPlugin&&c.registerPlugin('DwWallpaper')))};
var FILTERS={Original:'',Cinema:'contrast(1.2) saturate(.85) brightness(.92)',Neon:'saturate(1.7) contrast(1.15)','P&B':'grayscale(1) contrast(1.15)',Sépia:'sepia(.65)',Frio:'saturate(.85) hue-rotate(14deg)'};
var RATIOS={Original:0,'9:16':9/16,'4:5':4/5,'1:1':1};
function say(t){var e=$('[role=status]');if(e)e.textContent=t||''}
function fmt(n){return Math.floor(n/60)+':'+(n%60).toFixed(1).padStart(4,'0')}
function reset(){o={ratio:0,pan:50,start:0,end:0,speed:1,volume:1,mute:false,repeat:1,filter:'',brightness:100,contrast:100,saturate:100,text:'',color:'#ffffff',size:6,y:82,hue:0,from:0,to:0,mvol:.8}}
function frame(){if(!video||!video.videoWidth)return;var vw=video.videoWidth,vh=video.videoHeight,r=o.ratio||vw/vh,sw=Math.min(vw,vh*r),sh=Math.min(vh,vw/r),k=Math.min(1,1920/Math.max(sw,sh)),W=Math.round(sw*k/2)*2,H=Math.round(sh*k/2)*2;
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 var c=cv.getContext('2d');c.filter=(o.filter+' brightness('+o.brightness+'%) contrast('+o.contrast+'%) saturate('+o.saturate+'%) hue-rotate('+o.hue+'deg)').trim();c.drawImage(video,(vw-sw)*o.pan/100,(vh-sh)/2,sw,sh,0,0,W,H);c.filter='none';
 var now=video.currentTime;if(!o.text.trim()||now<o.from||now>o.to)return;var z=W*o.size/100,lines=[],line='';c.font='800 '+z+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 o.text.trim().split(/\s+/).forEach(function(t){var n=line?line+' '+t:t;if(line&&c.measureText(n).width>W*.88){lines.push(line);line=t}else line=n});lines.push(line);
 lines.forEach(function(t,i){var y=H*o.y/100+(i-(lines.length-1)/2)*z*1.15;c.lineWidth=z*.18;c.strokeStyle='#000c';c.strokeText(t,W/2,y,W*.94);c.fillStyle=o.color;c.fillText(t,W/2,y,W*.94)})}
function loop(){if(!el)return;frame();if(video&&video.duration){$('[data-seek]').value=video.currentTime;$('[data-time]').textContent=fmt(video.currentTime)+' / '+fmt(video.duration);if(!busy&&!video.paused&&video.currentTime>=o.end){video.currentTime=o.start}}raf=requestAnimationFrame(loop)}
function range(k,n,a,b,s){return'<label>'+n+'<input type="range" data-o="'+k+'" min="'+a+'" max="'+b+'" step="'+(s||1)+'" value="'+o[k]+'"></label>'}
function select(k,n,list){return'<label>'+n+'<select data-o="'+k+'">'+list.map(function(x){return'<option value="'+x[0]+'"'+(String(o[k])===String(x[0])?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></label>'}
function panel(t){var d=video&&video.duration||0,h='';
 if(!d)h='<button class="go" data-a="pick">Escolher vídeo</button>';
 else if(t==='cut')h=num('start','Início (s)')+num('end','Fim (s)')+'<b data-len></b>'+select('speed','Velocidade',[[.5,'0,5×'],[.75,'0,75×'],[1,'1×'],[1.5,'1,5×'],[2,'2×']])+select('repeat','Repetir',[[1,'1 vez'],[2,'2 vezes'],[3,'3 vezes'],[5,'5 vezes']]);
 else if(t==='frame')h='<div class="r">'+Object.keys(RATIOS).map(function(n){return'<button data-a="ratio" data-v="'+n+'"'+(o.ratio===RATIOS[n]?' class="on"':'')+'>'+n+'</button>'}).join('')+'</div>'+range('pan','Posição',0,100);
 else if(t==='look')h='<div class="r">'+Object.keys(FILTERS).map(function(n){return'<button data-a="filter" data-v="'+n+'"'+(o.filter===FILTERS[n]?' class="on"':'')+'>'+n+'</button>'}).join('')+'</div>'+range('brightness','Brilho',50,180)+range('contrast','Contraste',50,180)+range('saturate','Saturação',0,200)+range('hue','Matiz',-180,180);
 else if(t==='text')h='<input data-o="text" maxlength="120" placeholder="Digite a legenda" value="'+o.text.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"><label>Cor<input type="color" data-o="color" value="'+o.color+'"></label>'+range('size','Tamanho',3,14,.5)+range('y','Altura',8,92)+num('from','Entra (s)')+num('to','Sai (s)');
 else h=range('volume','Volume',0,1,.05)+'<label>Sem áudio<input type="checkbox" data-o="mute"'+(o.mute?' checked':'')+'></label><div class="r"><button data-a="music">Escolher música</button><button data-a="nomusic">Sem música</button></div><label>Música<input type="range" data-o="mvol" min="0" max="1" step=".05" value="'+o.mvol+'"></label><div class="r"><button data-a="cover">Salvar capa</button><button data-a="pick">Trocar vídeo</button></div>';
 $('.p').innerHTML=h;el.querySelectorAll('nav button').forEach(function(b){b.classList.toggle('on',b.dataset.v===t)});length()}
function num(k,n){return'<label>'+n+'<input type="number" step=".1" min="0" data-o="'+k+'" value="'+(+o[k]).toFixed(1)+'"></label>'}
function dropMusic(){if(music){music.pause();URL.revokeObjectURL(music.src);music=null}if(ac){ac.close();ac=null}}
async function strip(src){var v=document.createElement('video'),c=$('[data-strip]');v.muted=true;v.preload='auto';v.src=src;await new Promise(function(ok){v.onloadeddata=ok});for(var i=0;i<8&&el&&src===url;i++){await new Promise(function(ok){v.onseeked=ok;v.currentTime=v.duration*(i+.5)/8});var s=Math.max(80/v.videoWidth,60/v.videoHeight);c.getContext('2d').drawImage(v,(v.videoWidth-80/s)/2,(v.videoHeight-60/s)/2,80/s,60/s,i*80,0,80,60)}v.removeAttribute('src');v.load()}
function length(){var e=$('[data-len]');if(e)e.textContent='Trecho: '+fmt(o.start)+' a '+fmt(o.end)+' · final '+fmt((o.end-o.start)/o.speed*o.repeat)}
function close(){cancel=true;dropMusic();cancelAnimationFrame(raf);if(video){video.pause();video.removeAttribute('src');video.load()}if(url.indexOf('blob:')===0)URL.revokeObjectURL(url);url='';out=null;if(el)el.remove();el=video=null;busy=false}
function build(){if(el)return;reset();el=document.createElement('div');el.id='dw-video-studio';var S='#dw-video-studio';
 el.innerHTML='<style>'+S+'{position:fixed;inset:0;z-index:10080;display:flex;flex-direction:column;background:#07090d;color:#f2f5f8;font:14px system-ui,sans-serif;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)}'+S+' *{box-sizing:border-box}'+S+' button,'+S+' input,'+S+' select{font:inherit;color:inherit;background:#171d27;border:1px solid #2d3745;border-radius:10px;min-height:42px;padding:8px 12px}'+S+' .on{border-color:#00d8ff;color:#00d8ff}'+S+' .go{background:#00d8ff;color:#031318;font-weight:700}'+S+' header,'+S+' .t{display:flex;gap:8px;padding:8px;align-items:center}'+S+' header b{flex:1;text-align:center}'+S+' main{flex:1;min-height:0;display:flex;flex-direction:column}'+S+' .v{flex:1;min-height:0;display:flex;flex-direction:column}'+S+' .s{flex:1;min-height:0;position:relative;margin:6px}'+S+' canvas{position:absolute;inset:0;margin:auto;max-width:100%;max-height:100%}'+S+' aside{background:#10141c;max-height:42%;display:flex;flex-direction:column}'+S+' nav,'+S+' .r{display:flex;gap:6px;flex-wrap:wrap}'+S+' nav{padding:6px}'+S+' nav button,'+S+' .r button{flex:1}'+S+' .p{overflow:auto;padding:12px;display:grid;gap:10px}'+S+' label{display:grid;grid-template-columns:88px 1fr;gap:8px;align-items:center}'+S+' input[type=range]{width:100%;padding:0;border:0;background:none;accent-color:#00d8ff}'+S+' .tl{position:relative;height:52px;margin:0 8px}'+S+' .tl canvas{width:100%;height:100%;border-radius:8px}'+S+' .tl input{position:absolute;inset:0;width:100%;pointer-events:none;appearance:none;background:none;border:0;padding:0;margin:0}'+S+' .tl input::-webkit-slider-thumb{appearance:none;pointer-events:auto;width:18px;height:52px;border-radius:6px;background:#00d8ff;border:3px solid #031318}'+S+' .tl input::-moz-range-thumb{pointer-events:auto;width:12px;height:46px;background:#00d8ff}'+S+' button,'+S+' input,'+S+' select{min-height:48px!important}'+S+' :focus-visible{outline:3px solid #fff;outline-offset:2px}'+S+' [role=status]{padding:6px 12px;font-size:12px;color:#9fabba;text-align:center}@media(min-width:800px){'+S+' main{flex-direction:row}'+S+' aside{width:340px;max-height:none}}</style>'
 +'<header><button data-a="close">Voltar</button><b>Editor de vídeo</b><button class="go" data-a="export">Exportar</button></header><main><div class="v"><div class="s"><canvas width="540" height="960"></canvas></div><div class="tl"><canvas data-strip width="640" height="60"></canvas><input type="range" data-o="start" step=".1" min="0" value="0" aria-label="Início do corte"><input type="range" data-o="end" step=".1" min="0" aria-label="Fim do corte"></div><div class="t"><button data-a="play" aria-label="Reproduzir ou pausar">▶ ❚❚</button><input type="range" data-seek min="0" max="1" step=".01" value="0" aria-label="Linha do tempo"><small data-time></small></div></div><aside><nav>'+[['cut','Cortar'],['frame','Formato'],['look','Filtros'],['text','Texto'],['more','Mais']].map(function(t){return'<button data-a="tab" data-v="'+t[0]+'">'+t[1]+'</button>'}).join('')+'</nav><div class="p"></div><div role="status" aria-live="polite">Escolha um vídeo para começar.</div></aside></main><input type="file" accept="video/*,.mp4,.webm,.mov,.3gp" hidden><input type="file" data-music accept="audio/*" hidden>';
 document.body.appendChild(el);cv=$('canvas');video=document.createElement('video');video.playsInline=true;video.preload='auto';panel('cut');
 el.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(b)act(b.dataset.a,b.dataset.v).catch(function(x){say(x.name==='AbortError'?'Cancelado.':x.message)})});
 var onEdit=function(e){var t=e.target,k=t.dataset.o;if(t.hasAttribute('data-seek')){video.currentTime=+t.value;return}if(!k||(t.type==='number'&&(e.type==='input'||t.value==='')))return;o[k]=t.type==='checkbox'?t.checked:(t.type==='range'||t.type==='number'||t.tagName==='SELECT')?+t.value:t.value;
  if(k==='start'){o.start=Math.max(0,Math.min(o.start,o.end-.2));t.value=o.start;video.currentTime=o.start}if(k==='end'){o.end=Math.max(o.end,o.start+.2);t.value=o.end;video.currentTime=o.end}
  video.playbackRate=o.speed;video.volume=o.volume;video.muted=o.mute;if(music)music.volume=o.mvol;if(k==='start'||k==='end'){el.querySelectorAll('[data-o='+k+']').forEach(function(x){if(x!==t)x.value=o[k]})}length()};el.addEventListener('input',onEdit);el.addEventListener('change',function(e){if(e.target.type==='number')onEdit(e)});
 video.onplay=function(){if(!music)return;if(!busy)music.currentTime=Math.max(0,(video.currentTime-o.start)/o.speed)%(music.duration||1);music.play().catch(function(){})};video.onpause=function(){if(music)music.pause()};
 $('[data-music]').onchange=function(e){var f=e.target.files[0];if(!f)return;video.pause();dropMusic();music=new Audio(URL.createObjectURL(f));music.loop=true;music.volume=o.mvol;e.target.value='';say('Música adicionada: '+f.name)};
 $('input[type=file]').onchange=function(e){var f=e.target.files[0];if(f)load(f);e.target.value=''};
 loop()}
function load(f,src){if(!/^video\//.test(f.type||'')&&!/\.(mp4|m4v|mov|webm|3gp|mkv)$/i.test(f.name||''))return say('Esse arquivo não é um vídeo.');if(f.size>500*1048576)return say('O vídeo passa de 500 MB.');
 if(url.indexOf('blob:')===0)URL.revokeObjectURL(url);url=src||URL.createObjectURL(f);name=String(f.name||'video').replace(/\.[^.]+$/,'');reset();say('Abrindo vídeo…');
 video.onloadeddata=function(){if(!isFinite(video.duration))return say('Não foi possível ler a duração. Use um MP4.');video.onloadeddata=null;o.end=o.to=video.duration;el.querySelectorAll('.tl input').forEach(function(x){x.max=video.duration;x.value=o[x.dataset.o]});strip(url).catch(function(){});$('[data-seek]').max=video.duration;panel('cut');say('O que aparece na prévia é o que será exportado.')};
 video.onerror=function(){say('Este aparelho não abre o vídeo. Tente MP4 (H.264).')};video.src=url;video.load()}
function seek(t){return new Promise(function(ok){if(Math.abs(video.currentTime-t)<.03)return ok();video.addEventListener('seeked',ok,{once:true});video.currentTime=t})}
async function save(b,n){var p=plugin();if(p&&p.saveMedia){await p.saveMedia({data:await dataUrl(b),fileName:n,mimeType:b.type});return say('Salvo em Downloads.')}
 var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},15000);say('Arquivo baixado.')}
function dataUrl(b){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=no;r.readAsDataURL(b)})}
async function record(){var mime=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(function(t){return w.MediaRecorder&&MediaRecorder.isTypeSupported(t)});
 if(!mime||!cv.captureStream)throw new Error('Este navegador não exporta vídeo. Use o Chrome atualizado.');
 busy=true;cancel=false;video.pause();var stream,rec,chunks=[],me=video;
 $('.p').innerHTML='<progress max="1" value="0" style="width:100%"></progress><button data-a="cancel">Cancelar exportação</button>';
 try{await seek(o.start);frame();stream=cv.captureStream(30);
  var va=!o.mute&&me.captureStream?me.captureStream().getAudioTracks():[];
  if(music){if(!ac){ac=new AudioContext();dest=ac.createMediaStreamDestination();var ms=ac.createMediaElementSource(music);ms.connect(dest);ms.connect(ac.destination)}await ac.resume();var vs=va.length&&ac.createMediaStreamSource(new MediaStream(va));if(vs)vs.connect(dest);music.currentTime=0;stream.addTrack(dest.stream.getAudioTracks()[0].clone())}else va.forEach(function(t){stream.addTrack(t.clone())});
  rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5e6});rec.onerror=function(){cancel=true;say('Falha na gravação. Tente um trecho menor.')};rec.ondataavailable=function(e){if(e.data.size)chunks.push(e.data)};
  for(var i=0;i<o.repeat&&!cancel;i++){await seek(o.start);me.playbackRate=o.speed;await me.play();if(i)rec.resume();else rec.start(250);
   say('Exportando '+(i+1)+' de '+o.repeat+'. Mantenha esta tela aberta.');
   while(!cancel&&!me.ended&&me.currentTime<o.end-.03){var p=$('progress');if(p)p.value=(i+(me.currentTime-o.start)/(o.end-o.start))/o.repeat;await new Promise(function(r){setTimeout(r,60)})}
   me.pause();rec.pause()}
  if(rec.state!=='inactive')await new Promise(function(ok){rec.onstop=ok;rec.stop()});
  if(cancel){if(el){panel('cut');say('Exportação cancelada.')}return}
  var blob=new Blob(chunks,{type:mime.split(';')[0]}),ext=blob.type==='video/mp4'?'mp4':'webm';out={b:blob,n:name+'-darkwall.'+ext};
  var can=C()&&ext==='mp4'&&blob.size<=40*1048576;
  $('.p').innerHTML='<b>Vídeo pronto · '+(blob.size/1048576).toFixed(1)+' MB · '+ext.toUpperCase()+'</b><button class="go" data-a="save">Salvar vídeo</button><button data-a="share">Compartilhar</button>'+(can?'<button data-a="apply">Aplicar como plano de fundo</button>':'')+'<button data-a="tab" data-v="cut">Continuar editando</button>';say('')
 }catch(e){if(el)panel('cut');throw e}finally{busy=false;if(vs)vs.disconnect();if(stream)stream.getTracks().forEach(function(t){t.stop()})}}
async function act(a,v){
 if(a==='close')return close();if(a==='cancel'){cancel=true;return}if(busy)return;
 if(a==='pick'){var c=C(),p=c&&plugin();if(p&&p.pickVideo){var f=await p.pickVideo();if(f&&!f.cancelled)load({name:f.name||'video.mp4',type:f.mimeType||'video/mp4',size:+f.size||0},c.convertFileSrc(f.path));return}return $('input[type=file]').click()}
 if(!video.duration)return say('Escolha um vídeo primeiro.');
 if(a==='tab')return panel(v);
 if(a==='music')return $('[data-music]').click();
 if(a==='nomusic'){dropMusic();return say('Música removida.')}
 if(a==='ratio'){o.ratio=RATIOS[v];return panel('frame')}
 if(a==='filter'){o.filter=FILTERS[v];return panel('look')}
 if(a==='play'){if(!video.paused)return video.pause();if(video.currentTime<o.start||video.currentTime>=o.end-.05)video.currentTime=o.start;return video.play()}
 if(a==='cover'){frame();return cv.toBlob(function(b){save(b,name+'-capa.png').catch(function(e){say(e.message)})})}
 if(a==='export')return record();
 if(!out)return;
 if(a==='save')return save(out.b,out.n);
 if(a==='share'){var file=new File([out.b],out.n,{type:out.b.type});if(navigator.canShare&&navigator.canShare({files:[file]}))return navigator.share({files:[file]});return say('Compartilhamento indisponível aqui. Use Salvar vídeo.')}
 if(a==='apply'){await plugin().apply({url:await dataUrl(out.b),type:'mp4'});say('Confirme a aplicação na tela do Android.')}}
w.addEventListener('darkwall:studio-video',build);
w.DWVideoEditor={open:build,close:close,openFromBlob:function(blob,n){build();load(new File([blob],n||'darkwall-video.mp4',{type:blob.type||'video/mp4'}))}};
})(window);
