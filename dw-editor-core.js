/* DarkWall Studio · dw-editor-core.js · ADAPTADOR DE COMPATIBILIDADE (v3)
 * Mantém a API window.DWS usada por index.html (#mstudio) e dw-midia.js, agora sobre o núcleo universal (dw-studio-*.js).
 * NÃO cria interface nem banco próprio. Substitui o antigo núcleo de imagem (que abria o IndexedDB dw-studio na versão 2).
 * Depende de: dw-studio-project/history/media/canvas/render.
 */
(function(root){
'use strict';
var S=root.DWStudio;
if(!S||!S.Project||!S.Cmd||!S.Media||!S.Render){console.error('[DWS] núcleo do Studio indisponível: carregue dw-studio-*.js antes de dw-editor-core.js');return}
var P=S.Project,C=S.Cmd;
root.DWS={
 get doc(){return P.current},
 get historyState(){return S.History.state},
 novo:function(){return P.blank({width:1080,height:2400})},
 addImage:function(file){return S.Media.importFile(file).then(function(a){return S.Media.addToProject(a)})},
 layer:function(type,o){o=o||{};var t=type==='text'?'text':type==='image'?'image':'shape';var k=type==='circle'||type==='ellipse'?'ellipse':type==='line'?'line':'rect';
  var spec=Object.assign({type:t,x:P.current.width/2,y:P.current.height/2},o);if(t==='shape')spec.shape=Object.assign({kind:k},spec.shape||{});return C.addClip(spec)},
 commit:function(){},
 undo:function(){return C.undo()},redo:function(){return C.redo()},step:function(n){return n<0?C.undo():C.redo()},
 render:function(canvas,k,original){var p=P.current;k=Number(k)||1;canvas.width=Math.max(1,Math.round(p.width*k));canvas.height=Math.max(1,Math.round(p.height*k));S.Canvas.paint(canvas.getContext('2d'),p,S.Timeline.t,k,{original:!!original});return canvas},
 box:function(ctx,l){return S.Canvas.box(l)},
 salvar:function(){return P.save()},save:function(){return P.save()},
 listar:function(){return P.list()},list:function(){return P.list()},
 apagar:function(id){return P.remove(id)},
 abrir:function(id){return P.open(id)},open:function(id){return P.open(id)},
 exportBlob:function(o){o=o||{};return S.Render.exportImage({type:o.type,quality:o.quality,width:P.current.width*(Number(o.scale)||1),height:P.current.height*(Number(o.scale)||1)}).then(function(r){return r.blob})},
 prepareAssets:function(){return S.Media.preload()},
 crop:function(x,y,w,h){return C.cropProject(x,y,w,h)},
 rotateCanvas:function(deg){if(Math.abs(Number(deg))%360===90)C.rotate90()},
 layerById:function(id){var f=P.findClip(id);return f&&f.clip},
 reorder:function(id,d){return C.reorder(id,d>0?'up':'down')},
 clone:P.clone,
 load:function(src){return new Promise(function(ok,no){var im=new Image();im.onload=function(){ok(im)};im.onerror=function(){no(new Error('Não foi possível abrir esta imagem.'))};im.src=src})}
};
})(window);
