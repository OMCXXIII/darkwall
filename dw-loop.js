/* DarkWall · Feed infinito em loop (categorias e bibliotecas)
   Módulo aditivo, carregado DEPOIS de dw-montar.js:  <script src="dw-loop.js"></script>
   Ao chegar na última imagem da categoria, o feed recomeça da primeira e segue rolando, sem fim.
   Vale para a grade de uma categoria e para as bibliotecas Grátis/Premium. Não mexe na home (Todas),
   nos Favoritos nem em buscas. Se a pessoa favoritar uma imagem lá no fundo, a tela é redesenhada
   com a mesma quantidade de cards, então a rolagem não volta ao topo. */
(function(){
var REQ=[typeof $,typeof all,typeof card,typeof renderMain,typeof tab,typeof cat,typeof lib,typeof q];
if(REQ.indexOf('undefined')>-1||typeof IntersectionObserver==='undefined'){console.warn('[DarkWall] loop: módulos base não encontrados');return}
var BATCH=12,obs=null,st={key:'',n:0};
var _rm=renderMain;
renderMain=function(){_rm();try{loop()}catch(e){console.warn('[DarkWall] loop',e)}};
function target(){var v=$('view');if(!v||tab!=='home'||q)return null;if(cat==='Todas'&&lib==='all')return null;
 var g=v.querySelector(':scope>.grid');return g&&g.querySelector('.w')?g:null}
function loop(){
 if(obs){obs.disconnect();obs=null}
 var old=document.getElementById('dwlp');if(old)old.remove();
 var key=tab+'|'+cat+'|'+lib,g=target();
 if(!g){st={key:key,n:0};return}
 if(st.key!==key)st={key:key,n:0};
 var m={};all().forEach(function(w){m[w.id]=w});
 var L=[].map.call(g.querySelectorAll('.w'),function(n){return m[n.dataset.id]}).filter(Boolean);
 if(L.length<2)return;
 function more(k){var h='';for(var i=0;i<k;i++){h+=card(L[st.n%L.length]);st.n++}g.insertAdjacentHTML('beforeend',h)}
 var prev=st.n;st.n=0;if(prev)more(prev);   /* refaz o que já tinha rolado, para não pular a tela */
 var s=document.createElement('div');s.id='dwlp';s.setAttribute('aria-hidden','true');s.style.cssText='height:1px;width:100%';
 g.insertAdjacentElement('afterend',s);
 obs=new IntersectionObserver(function(es){
  if(!es.some(function(e){return e.isIntersecting}))return;
  more(BATCH);obs.unobserve(s);requestAnimationFrame(function(){if(obs&&s.isConnected)obs.observe(s)})   /* se ainda estiver à vista (lista curta), carrega mais */
 },{rootMargin:'900px 0px'});
 obs.observe(s)}
try{if(all().length)render()}catch(e){}
})();
