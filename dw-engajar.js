/* DarkWall · curtida separada da lista de desejos + grátis liberado ao compartilhar.
   Carregar DEPOIS de dw-midia.js. */
(function(){
if([typeof card,typeof toggleFav,typeof bump,typeof nav,typeof render,typeof favs].indexOf('undefined')>-1)return;
var likes=ls.get('dw_likes',[]),shared=ls.get('dw_shared',[]);
var tem=function(l,id){return l.indexOf(id)>-1};

/* coração = curtida: só soma na contagem da imagem */
toggleFav=function(id){var w=all().find(function(x){return x.id===id});if(!w)return;
 var on=!tem(likes,id);likes=on?likes.concat(id):likes.filter(function(i){return i!==id});
 ls.set('dw_likes',likes);bump(w,'favs',on?1:-1);render()};
var _card=card;
card=function(w){var on=tem(likes,w.id);
 return _card(w).replace(/<button class="hf [^>]*>[^<]*<\/button>/,'<button class="hf '+(on?'on':'')+'" data-f="'+esc(w.id)+'" aria-label="Curtir" aria-pressed="'+on+'">'+(on?'♥':'♡')+'</button>')};
var _nav=nav;
nav=function(){var r=_nav.apply(this,arguments);
 document.querySelectorAll('button').forEach(function(b){if(/Favoritos/.test(b.textContent)&&!b.children.length)b.textContent=b.textContent.replace('♡ Favoritos','☆ Desejos').replace('Favoritos','Desejos')});return r};

/* compartilhar libera o download grátis */
var travado=function(){return cur&&!cur.premium&&!isAdmin&&!tem(shared,cur.id)};
var md=$('md'),mf=$('mf'),_dl=md.onclick;
function libera(w){if(!tem(shared,w.id)){shared=shared.concat(w.id);ls.set('dw_shared',shared)}bump(w,'shares');pinta()}
/* só as redes do DarkWall liberam o download */
function redes(){var w=cur,p=$('shp'),u=shareUrl(w),e=encodeURIComponent;p.onclick=null;p.innerHTML='';
 [['Facebook','https://www.facebook.com/sharer/sharer.php?u='+e(u)],
  ['Pinterest','https://www.pinterest.com/pin/create/button/?url='+e(u)+'&description='+e(w.title)+(w.url?'&media='+e(new URL(w.url,location.href).href):'')],
  ['Instagram','https://www.instagram.com/',1],['TikTok','https://www.tiktok.com/',1]].forEach(function(r){
  var a=document.createElement('a');a.className='btn';a.target='_blank';a.rel='noopener';a.style.textDecoration='none';a.href=r[1];
  a.textContent=r[2]?r[0]+' (copia o link)':r[0];
  a.onclick=function(){if(r[2]){try{navigator.clipboard.writeText(u).catch(function(){prompt('Copie o link:',u)})}catch(x){prompt('Copie o link:',u)}}libera(w)};
  p.appendChild(a)});
 p.style.display='flex'}
md.onclick=function(ev){if(!travado())return _dl.call(this,ev);redes()};

var ml=document.createElement('button');ml.className='btn';mf.insertAdjacentElement('afterend',ml);
ml.onclick=function(){var id=cur.id;favs=tem(favs,id)?favs.filter(function(i){return i!==id}):favs.concat(id);ls.set('dw_favs',favs);render();pinta()};
function txt(el,t){if(el.textContent!==t)el.textContent=t}
function pinta(){if(!cur)return;
 txt(mf,tem(likes,cur.id)?'♥ Gostei':'♡ Gostei');
 txt(ml,tem(favs,cur.id)?'★ Na lista de desejos':'☆ Lista de desejos');
 if(travado())txt(md,'Compartilhe para liberar');else if(md.textContent==='Compartilhe para liberar')txt(md,'Baixar')}
new MutationObserver(pinta).observe($('modal'),{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});
render();
})();
