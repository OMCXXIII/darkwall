/* DarkWall · botão "Usar como fundo" (só dentro do app Android; itens grátis animados) */
(function(){
var C=window.Capacitor;
if(!C||!C.isNativePlatform||!C.isNativePlatform())return;
var P=C.Plugins.DwWallpaper||C.registerPlugin('DwWallpaper');
var m=document.getElementById('modal');if(!m||!P)return;
var b=document.createElement('button');b.type='button';b.textContent='Usar como fundo';b.hidden=true;
b.style.cssText='position:fixed;left:16px;right:16px;bottom:16px;z-index:99999;padding:14px;border:0;border-radius:12px;background:#fff;color:#000;font-weight:700';
document.body.appendChild(b);
function item(){try{return m.classList.contains('on')&&cur&&cur.anim&&!cur.premium?cur:null}catch(e){return null}}
function paint(){b.hidden=!item()}
new MutationObserver(paint).observe(m,{attributes:true,childList:true,subtree:true});
b.onclick=function(e){
 e.stopPropagation();var w=item();if(!w)return;
 b.disabled=true;b.textContent='Baixando…';
 P.apply({url:w.anim,type:w.animType||'mp4'})
  .catch(function(x){alert(x&&x.message||'Falha ao aplicar.')})
  .then(function(){b.disabled=false;b.textContent='Usar como fundo';paint()});
};
})();
