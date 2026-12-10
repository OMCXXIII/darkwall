/* DarkWall Studio · núcleo: documento, histórico, renderização e projetos (só neste aparelho) */
window.DWS=(function(){
var imgs={},D,hist=[],pos=0;
function uid(){return 'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function novo(){D={id:uid(),name:'Sem título',w:1080,h:2400,bg:'#000000',assets:{},layers:[],at:Date.now()};hist=[JSON.stringify(D.layers)];pos=0;return D}
function load(src){return imgs[src]||(imgs[src]=new Promise(function(ok,no){var i=new Image();i.onload=function(){imgs[src].img=i;ok(i)};i.onerror=no;i.src=src}))}
function layer(type,o){var l=Object.assign({id:uid(),type:type,x:D.w/2,y:D.h/2,scale:1,rot:0,flip:1,op:100,bri:100,con:100,sat:100,hue:0,blur:0,vig:0,color:'#ffffff',size:110,text:'Seu texto',font:'system-ui',shadow:0},o);D.layers.push(l);commit();return l}
function commit(){var s=JSON.stringify(D.layers);if(s===hist[pos])return;hist=hist.slice(0,pos+1);hist.push(s);if(hist.length>60)hist.shift();pos=hist.length-1}
function step(n){var p=pos+n;if(p<0||p>=hist.length)return;pos=p;D.layers=JSON.parse(hist[p])}
function box(c,l){if(l.type==='image'){var i=imgs[D.assets[l.src]];i=i&&i.img;return i?[i.width,i.height]:[0,0]}
 if(l.type==='text'){c.font='700 '+l.size+'px '+l.font;var t=l.text.split('\n');return [Math.max.apply(0,t.map(function(x){return c.measureText(x).width})),t.length*l.size*1.2]}return [400,400]}
function render(cv,k,original){var c=cv.getContext('2d');cv.width=Math.round(D.w*k);cv.height=Math.round(D.h*k);c.scale(k,k);c.fillStyle=D.bg;c.fillRect(0,0,D.w,D.h);
 D.layers.forEach(function(l){if(l.hide)return;var b=box(c,l);c.save();c.globalAlpha=l.op/100;c.translate(l.x,l.y);c.rotate(l.rot*Math.PI/180);c.scale(l.scale*l.flip,l.scale);
  if(!original)c.filter='brightness('+l.bri+'%) contrast('+l.con+'%) saturate('+l.sat+'%) hue-rotate('+l.hue+'deg) blur('+l.blur*k+'px)';
  if(l.shadow){c.shadowColor='#000';c.shadowBlur=l.shadow*k}c.fillStyle=l.color;
  if(l.type==='image'){var i=imgs[D.assets[l.src]];if(i&&i.img)c.drawImage(i.img,-b[0]/2,-b[1]/2)}
  else if(l.type==='text'){c.font='700 '+l.size+'px '+l.font;c.textAlign='center';c.textBaseline='middle';l.text.split('\n').forEach(function(t,n){c.fillText(t,0,-b[1]/2+l.size*1.2*(n+.5))})}
  else if(l.type==='circle'){c.beginPath();c.arc(0,0,200,0,7);c.fill()}else c.fillRect(-200,-200,400,400);
  c.restore();
  if(l.vig&&!original){var g=c.createRadialGradient(D.w/2,D.h/2,D.w*.3,D.w/2,D.h/2,D.h*.65);g.addColorStop(0,'transparent');g.addColorStop(1,'rgba(0,0,0,'+l.vig/100+')');c.fillStyle=g;c.fillRect(0,0,D.w,D.h)}})}
function db(mode,fn){return new Promise(function(ok,no){var r=indexedDB.open('dw-studio',1);r.onupgradeneeded=function(){r.result.createObjectStore('p',{keyPath:'id'})};r.onerror=function(){no(r.error)};
 r.onsuccess=function(){var t=r.result.transaction('p',mode),q=fn(t.objectStore('p'));t.oncomplete=function(){ok(q.result);r.result.close()};t.onerror=t.onabort=function(){no(t.error)}}})}
return {get doc(){return D},novo:novo,load:load,layer:layer,commit:commit,step:step,render:render,box:box,
 salvar:function(){D.at=Date.now();return db('readwrite',function(s){return s.put(D)})},
 listar:function(){return db('readonly',function(s){return s.getAll()})},
 apagar:function(id){return db('readwrite',function(s){return s.delete(id)})},
 abrir:async function(p){D=p;await Promise.all(Object.values(p.assets).map(load));hist=[JSON.stringify(D.layers)];pos=0}};
})();
