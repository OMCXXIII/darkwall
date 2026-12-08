/* DarkWall · curtida separada da lista de desejos + grátis liberado ao compartilhar.
   Carregar DEPOIS de dw-midia.js. */
(function(){
if([typeof card,typeof toggleFav,typeof bump,typeof nav,typeof render,typeof favs].indexOf('undefined')>-1)return;
var LBL='🔒 Compartilhe para baixar',likes=ls.get('dw_likes',[]),shared=ls.get('dw_shared',[]);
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
function libera(w){if(!tem(shared,w.id)){shared=shared.concat(w.id);ls.set('dw_shared',shared)}bump(w,'shares');pinta();
 /* baixa sozinho quando a pessoa volta ao site; o botão Baixar fica como reserva */
 var vai=function(){if(document.hidden)return;document.removeEventListener('visibilitychange',vai);
  if(!w.premium&&cur&&cur.id===w.id){$('shp').style.display='none';download(w)}};
 setTimeout(function(){if(document.hidden)document.addEventListener('visibilitychange',vai);else vai()},1500)}
/* só as redes do DarkWall liberam o download */
function redes(){var w=cur,p=$('shp'),u=shareUrl(w),e=encodeURIComponent;p.onclick=null;p.innerHTML='';
 [['Facebook','https://www.facebook.com/sharer/sharer.php?u='+e(u)],
  ['Pinterest','https://www.pinterest.com/pin/create/button/?url='+e(u)+'&description='+e(w.title)+(w.url?'&media='+e(new URL(w.url,location.href).href):'')],
  ['Instagram','https://www.instagram.com/',1],['TikTok','https://www.tiktok.com/',1]].forEach(function(r){
  var a=document.createElement('a');a.className='btn';a.target='_blank';a.rel='noopener';a.style.textDecoration='none';a.href=r[1];
  a.textContent=r[2]?r[0]+' (copia o link)':r[0];
  a.onclick=function(){if(r[2]){try{navigator.clipboard.writeText(u).catch(function(){prompt('Copie o link:',u)})}catch(x){prompt('Copie o link:',u)}}libera(w)};
  p.appendChild(a)});
 var av=document.createElement('div');av.textContent=w.premium?'Compartilhe em uma destas redes para ganhar '+pct()+'% de desconto:':'Compartilhe em uma destas redes para ter acesso à imagem:';av.style.cssText='width:100%;text-align:center;color:#fff';p.insertBefore(av,p.firstChild);
 p.style.display='flex'}
md.onclick=function(ev){if(!travado())return _dl.call(this,ev);redes()};

var ml=document.createElement('button');ml.className='btn';mf.insertAdjacentElement('afterend',ml);
ml.onclick=function(){var id=cur.id;favs=tem(favs,id)?favs.filter(function(i){return i!==id}):favs.concat(id);ls.set('dw_favs',favs);render();pinta()};
function txt(el,t){if(el.textContent!==t)el.textContent=t}
function pinta(){if(!cur)return;
 pintaOff();
 txt(mf,tem(likes,cur.id)?'♥ Gostei':'♡ Gostei');
 txt(ml,tem(favs,cur.id)?'★ Na lista de desejos':'☆ Lista de desejos');
 if(travado())txt(md,LBL);else if(md.textContent===LBL)txt(md,'Baixar')}
/* desconto por compartilhar (arte paga avulsa). A porcentagem é definida no admin. */
function pct(){var p=Math.round(+(D.set&&D.set.shareOff)||0);return p>0&&p<=90?p:0}
function comOff(w){return Math.round(Math.round(price(w)*100)*(100-pct())/100)/100}
function vale(id){var w=all().find(function(x){return x.id===id});return !!(w&&w.premium&&pct()&&tem(shared,id))}
var md2=document.createElement('button');md2.className='btn gold';md.insertAdjacentElement('afterend',md2);
md2.onclick=function(){var w=cur;if(!tem(shared,w.id)){var m=ls.get('dw_orders',{});Object.keys(m).forEach(function(k){if(m[k].wid===w.id&&(m[k].st||'pending')==='pending')m[k].sup=1});ls.set('dw_orders',m);redes()}else buyOpen(w)};
var _buy=buyOpen;
buyOpen=function(w){return _buy(w&&vale(w.id)?Object.assign({},w,{price:comOff(w)}):w)};
var _fn=fn;
fn=function(name,body,jwt){if(name==='create-payment'&&body&&vale(body.wid))body=Object.assign({},body,{shared:true});return _fn(name,body,jwt)};
function pintaOff(){var on=!!(cur&&cur.premium&&!unl(cur)&&pct()),ja=on&&tem(shared,cur.id),d=on&&!ja?'':'none';
 if(md2.style.display!==d)md2.style.display=d;
 if(ja)txt(md,'Comprar '+brl(comOff(cur))+' ('+pct()+'% OFF)');
 else if(on)txt(md2,'Compartilhe e ganhe '+pct()+'% OFF')}
/* campo no admin: o painel é redesenhado por admin(v), então o gancho é nele */
var _adm=admin;
admin=function(v){var r=_adm.apply(this,arguments);
 if(user&&isAdmin&&v&&!v.querySelector('#dwoff')){var d=document.createElement('div');d.className='panel';
  d.innerHTML='<b>🏷 Desconto ao compartilhar</b><p class="sub">Vale para arte paga avulsa. 0 desliga.</p><input id="dwoff" type="number" min="0" max="90" step="1" style="width:90px" value="'+pct()+'"> % <button class="btn gold" id="dwofs">Salvar desconto</button> <span class="sub" id="dwofm" role="status"></span>';
  v.insertBefore(d,v.firstChild);
  d.querySelector('#dwofs').onclick=async function(){var i=d.querySelector('#dwoff'),m=d.querySelector('#dwofm'),n=Number(i.value);
   if(i.value===''||!Number.isInteger(n)||n<0||n>90){m.textContent='Use um número de 0 a 90.';return}
   m.textContent='Salvando…';try{await loadFresh();D.set.shareOff=n;await commit();m.textContent='✓ Salvo'}catch(e){m.textContent='Erro: '+(e.message||e)}}}
 return r};
if(tab==='adm')render();
new MutationObserver(pinta).observe($('modal'),{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});
render();
})();
