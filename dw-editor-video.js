/* DarkWall Studio · dw-editor-video.js · ADAPTADOR DE COMPATIBILIDADE (v3)
 * Mantém window.DWVideoEditor (usado por dw-midia.js em darkwall:open-media-studio) encaminhando para o Studio unificado.
 * Não existe mais editor de vídeo separado.
 */
(function(root){
'use strict';
var S=root.DWStudio;
if(!S||!S.Studio){console.error('[DWVideoEditor] Studio indisponível');return}
root.DWVideoEditor={
 open:function(){return S.Studio.open()},
 close:function(){return S.Studio.requestClose()},
 openFromBlob:function(blob,name){return S.Studio.openMedia(blob,name)}
};
root.addEventListener('darkwall:studio-video',function(){});
})(window);
