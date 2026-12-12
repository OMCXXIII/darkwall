/* DarkWall Studio · dw-editor.js · ADAPTADOR DE COMPATIBILIDADE (v3)
 * A interface antiga (editor de imagem) foi substituída pelo Studio unificado (dw-studio.js + dw-studio-ui.js).
 * Este arquivo permanece apenas para que referências antigas não quebrem e NÃO cria interface concorrente:
 * os eventos darkwall:studio-open, dwstudio:select e o botão do menu ("✦ Studio") são tratados por dw-studio.js.
 */
(function(root){
'use strict';
if(!root.DWStudio||!root.DWStudio.Studio){console.error('[Studio] dw-studio.js não carregou; o editor não abrirá.');return}
root.DWStudioLegacy=root.DWStudioLegacy||{};
root.DWStudioLegacy.editor='forwarded-to-dw-studio';
})(window);
