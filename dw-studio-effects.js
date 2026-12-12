/* DarkWall Studio · dw-studio-effects.js · v1
 * Definição central de filtros e ajustes. Prévia e exportação usam ESTA cadeia, com os mesmos parâmetros e a mesma ordem:
 *   1) ctx.filter  → exposição, brilho, contraste, saturação, matiz, desfoque
 *   2) sobreposições (source-atop, no espaço local do clipe) → temperatura, vinheta, granulação
 * Depende de: dw-studio-project.js. Namespace: window.DWStudio.Effects
 */
(function(root){
'use strict';
var S=root.DWStudio;
if(!S||!S.Project)throw new Error('dw-studio-effects.js exige dw-studio-project.js antes.');
if(S.Effects&&S.Effects._v)return;
var P=S.Project,R=P.FX_RANGE,D=P.FX_DEF;

var PARAMS=[
 {key:'exposure',label:'Exposição',min:-100,max:100,step:1,group:'Luz'},
 {key:'brightness',label:'Brilho',min:0,max:200,step:1,group:'Luz'},
 {key:'contrast',label:'Contraste',min:0,max:200,step:1,group:'Luz'},
 {key:'saturation',label:'Saturação',min:0,max:200,step:1,group:'Cor'},
 {key:'temperature',label:'Temperatura',min:-100,max:100,step:1,group:'Cor'},
 {key:'hue',label:'Matiz',min:-180,max:180,step:1,group:'Cor'},
 {key:'blur',label:'Desfoque',min:0,max:40,step:1,group:'Efeitos'},
 {key:'vignette',label:'Vinheta',min:0,max:100,step:1,group:'Efeitos'},
 {key:'grain',label:'Granulação',min:0,max:100,step:1,group:'Efeitos'}
];
PARAMS.forEach(function(x){x.def=D[x.key]});

/* valores base idênticos aos filtros do editor anterior (projetos migrados mantêm o mesmo visual) */
var PRESETS=[
 {id:'original',name:'Original',fx:{}},
 {id:'cinematic',name:'Cinematic',fx:{brightness:95,contrast:120,saturation:110,hue:-8,vignette:28}},
 {id:'vintage',name:'Vintage',fx:{brightness:105,contrast:88,saturation:70,hue:14,vignette:18}},
 {id:'bw',name:'Preto e branco',fx:{brightness:100,contrast:118,saturation:0}},
 {id:'cyber',name:'Cyber',fx:{brightness:105,contrast:115,saturation:145,hue:-35}},
 {id:'warm',name:'Quente',fx:{brightness:108,contrast:105,saturation:112,hue:-12}},
 {id:'cold',name:'Frio',fx:{brightness:100,contrast:105,saturation:85,hue:14}},
 {id:'vivid',name:'Vivo',fx:{brightness:102,contrast:115,saturation:135}}
];
var UNAVAILABLE=[
 {label:'Realces',reason:'Exige processamento por pixel ainda não validado em aparelhos reais.'},
 {label:'Sombras',reason:'Exige processamento por pixel ainda não validado em aparelhos reais.'},
 {label:'Nitidez',reason:'Exige convolução por pixel ainda não validada em aparelhos reais.'},
 {label:'Curvas',reason:'Depende de LUT por pixel; fora do motor atual.'},
 {label:'Remover fundo',reason:'Exige suporte nativo no Android; não há função validada.'},
 {label:'Perspectiva',reason:'Transformação 3D não implementada neste motor.'},
 {label:'Velocidade variável',reason:'Apenas velocidade constante por clipe está disponível.'}
];

var filterOk=null;
function supportsFilter(){
 if(filterOk!==null)return filterOk;
 try{var c=document.createElement('canvas').getContext('2d');c.filter='blur(1px)';filterOk=c.filter==='blur(1px)'}catch(e){filterOk=false}
 return filterOk;
}
function full(fx){return Object.assign({},D,fx||{})}
function preset(id){for(var i=0;i<PRESETS.length;i++)if(PRESETS[i].id===id)return PRESETS[i];return null}
function applyPreset(fx,id){
 var pr=preset(id);if(!pr)return null;
 var n=Object.assign({},D);
 /* mantém os extras (temperatura, granulação) escolhidos pelo usuário quando o preset não os define */
 ['temperature','grain','blur'].forEach(function(k){n[k]=fx&&fx[k]!=null?fx[k]:D[k]});
 Object.assign(n,pr.fx);n.preset=id;return n;
}
function isDefault(fx){fx=full(fx);return Object.keys(R).every(function(k){return fx[k]===D[k]})}
function matchPreset(fx){
 fx=full(fx);
 for(var i=0;i<PRESETS.length;i++){
  var pr=PRESETS[i],t=Object.assign({},D,pr.fx);
  if(['exposure','brightness','contrast','saturation','hue','vignette'].every(function(k){return fx[k]===t[k]}))return pr.id;
 }
 return '';
}
function filterString(fx,k){
 fx=full(fx);k=k||1;var a=[];
 var b=fx.brightness*Math.pow(2,fx.exposure/100);
 if(Math.abs(b-100)>.01)a.push('brightness('+b.toFixed(2)+'%)');
 if(fx.contrast!==100)a.push('contrast('+fx.contrast+'%)');
 if(fx.saturation!==100)a.push('saturate('+fx.saturation+'%)');
 if(fx.hue!==0)a.push('hue-rotate('+fx.hue+'deg)');
 if(fx.blur>0)a.push('blur('+(fx.blur*k).toFixed(2)+'px)');
 return a.join(' ');
}
function needsOverlay(fx){fx=full(fx);return fx.temperature!==0||fx.vignette>0||fx.grain>0}

var noise=null;
function noiseCanvas(){
 if(noise)return noise;
 var c=document.createElement('canvas');c.width=c.height=128;
 var x=c.getContext('2d'),im=x.createImageData(128,128),s=1234567;
 for(var i=0;i<im.data.length;i+=4){s=(s*1664525+1013904223)>>>0;var v=s>>>24;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}
 x.putImageData(im,0,0);noise=c;return c;
}
/* ctx já está no espaço local do clipe (origem no centro). bw/bh = caixa do clipe. */
function overlay(ctx,fx,bw,bh,k,t,fps){
 fx=full(fx);var BIG=1e5;
 ctx.save();ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=1;ctx.filter='none';ctx.shadowColor='transparent';ctx.shadowBlur=0;
 if(fx.temperature!==0){
  var a=Math.abs(fx.temperature)/100*.32;
  ctx.fillStyle=fx.temperature>0?'rgba(255,150,40,'+a.toFixed(3)+')':'rgba(40,140,255,'+a.toFixed(3)+')';
  ctx.fillRect(-BIG,-BIG,BIG*2,BIG*2);
 }
 if(fx.vignette>0){
  var d=Math.hypot(bw,bh)/2,g=ctx.createRadialGradient(0,0,d*.3,0,0,d);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+(fx.vignette/100*.9).toFixed(3)+')');
  ctx.fillStyle=g;ctx.fillRect(-BIG,-BIG,BIG*2,BIG*2);
 }
 if(fx.grain>0){
  var f=Math.floor((t||0)*(fps||30)/2),pat=ctx.createPattern(noiseCanvas(),'repeat');
  if(pat){ctx.globalAlpha=fx.grain/100*.45;ctx.translate((f*37)%128,(f*91)%128);ctx.fillStyle=pat;ctx.fillRect(-BIG,-BIG,BIG*2,BIG*2)}
 }
 ctx.restore();
}

S.Effects={_v:1,PARAMS:PARAMS,PRESETS:PRESETS,UNAVAILABLE:UNAVAILABLE,supportsFilter:supportsFilter,filterString:filterString,needsOverlay:needsOverlay,overlay:overlay,
 preset:preset,applyPreset:applyPreset,isDefault:isDefault,matchPreset:matchPreset,full:full};
})(window);
