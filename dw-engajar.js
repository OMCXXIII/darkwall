/* DarkWall · curtida separada da lista de desejos + grátis liberado ao compartilhar.
   Carregar DEPOIS de dw-midia.js. */
(function(){
if([typeof card,typeof bump,typeof nav,typeof render,typeof favs].indexOf('undefined')>-1)return;
var LBL='🔒 Compartilhe para baixar',likes=ls.get('dw_likes',[]),shared=ls.get('dw_shared',[]);
var tem=function(l,id){return l.indexOf(id)>-1};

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
var ESPERA=20000,PREPARO=20000,wait=ls.get('dw_wait',{}),pending=ls.get('dw_share_pending',{}),travei=false,hiddenAt=0;
if(!ls.get('dw_share_gate_v2',false)){wait={};ls.set('dw_wait',wait);ls.set('dw_share_gate_v2',true)}
function falta(id){return wait[id]?Math.max(1,Math.ceil((wait[id]-Date.now())/1000)):0}
function registraTentativa(w){pending[w.id]={at:Date.now()};ls.set('dw_share_pending',pending);pintaShare()}
function libera(w){if(tem(shared,w.id)||wait[w.id])return;
 delete pending[w.id];ls.set('dw_share_pending',pending);
 wait[w.id]=Date.now()+ESPERA;ls.set('dw_wait',wait);bump(w,'shares');$('shp').style.display='none';pinta()}
function confirmaCompartilhamento(){var w=cur,p=w&&pending[w.id];if(!w||!p||Date.now()-p.at<PREPARO)return;libera(w)}
/* Só escreve quando algo muda: o MutationObserver do modal chama pinta() -> pintaShare() a cada mutação, e regravar o
   mesmo texto gera nova mutação (ciclo infinito que congelava a página ao abrir o painel de compartilhar). */
function pintaShare(){var b=$('dw-confirm-share');if(!b)return;var p=cur&&pending[cur.id],ok=!!(p&&Date.now()-p.at>=PREPARO),
 t=ok?'✓ Já compartilhei — iniciar liberação':'Aguarde para confirmar · '+(p?Math.max(1,Math.ceil((PREPARO-(Date.now()-p.at))/1000)):20)+' s',o=ok?'1':'.45';
 if(b.disabled!==!ok)b.disabled=!ok;
 if(b.style.opacity!==o)b.style.opacity=o;
 if(b.textContent!==t)b.textContent=t}
document.addEventListener('visibilitychange',function(){
 if(document.hidden){hiddenAt=Date.now();return}
 if(hiddenAt){var pausa=Date.now()-hiddenAt;Object.keys(wait).forEach(function(id){wait[id]+=pausa});ls.set('dw_wait',wait);hiddenAt=0}
 pintaShare();pinta()
});
/* O primeiro intervalo só habilita a confirmação; a contagem de liberação começa
   depois do retorno e do toque consciente em "Já compartilhei". */
setInterval(function(){if(document.hidden)return;
 Object.keys(wait).forEach(function(id){
  if(Date.now()<wait[id])return;
  delete wait[id];ls.set('dw_wait',wait);
  if(!tem(shared,id)){shared=shared.concat(id);ls.set('dw_shared',shared)}
  pinta();
  if(cur&&cur.id===id&&!cur.premium&&$('modal').classList.contains('on'))download(cur)});
 pintaShare()
},500);
function redes(){var w=cur,p=$('shp'),u=shareUrl(w),e=encodeURIComponent,msg='Olha esse wallpaper no DarkWall: '+w.title;
 p.onclick=null;p.innerHTML='';
 var av=document.createElement('div');av.style.cssText='grid-column:1/-1;text-align:center;color:#fff';
 av.textContent=w.premium&&pct()?'Compartilhe e ganhe '+pct()+'% de desconto':'Compartilhe para liberar a imagem';p.appendChild(av);
 [['WhatsApp','#128C4A','https://wa.me/?text='+e(msg+' '+u)],
  ['Instagram Direct','#C13584','https://www.instagram.com/direct/inbox/',1],
  ['Facebook','#1877F2','https://www.facebook.com/sharer/sharer.php?u='+e(u)],
  ['TikTok mensagens','#222','https://www.tiktok.com/messages',1],
  ['Pinterest','#BD081C','https://www.pinterest.com/pin/create/button/?url='+e(u)+'&description='+e((w.seo&&w.seo.pin)||w.title)+(w.url?'&media='+e(new URL(w.url,location.href).href):'')]
 ].forEach(function(r){var a=document.createElement('a');a.target='_blank';a.rel='noopener';a.href=r[2];
  a.textContent=r[0]+(r[3]?' · cole o link':'');
  a.style.cssText='display:flex;align-items:center;justify-content:center;min-height:46px;padding:6px 10px;border-radius:12px;color:#fff;font-weight:600;text-align:center;text-decoration:none;background:'+r[1];
  a.onclick=function(){registraTentativa(w);if(r[3]){var f=function(){prompt('Copie o link:',u)};try{navigator.clipboard.writeText(u).catch(f)}catch(x){f()}}};
  p.appendChild(a)});
 var ok=document.createElement('button');ok.type='button';ok.id='dw-confirm-share';ok.className='btn gold';
 ok.style.cssText='grid-column:1/-1;min-height:46px;width:100%';ok.onclick=confirmaCompartilhamento;
 ok.textContent='Aguarde para confirmar · 20 s';p.appendChild(ok);

function redes(liberar){
 var w=cur,p=$('shp');
 if(!w||!p)return;

 var u=shareUrl(w),e=encodeURIComponent;
 var msg='Olha este conteúdo no DarkWall: '+w.title+' ';
 p.onclick=null;
 p.innerHTML='';

 function botao(texto,acao){
  var b=document.createElement('button');
  b.type='button';
  b.className='btn';
  b.textContent=texto;
  b.style.cssText='grid-column:1/-1;width:100%;min-height:46px';
  b.onclick=acao;
  p.appendChild(b);
  return b;
 }

 var titulo=document.createElement('div');
 titulo.style.cssText='grid-column:1/-1;text-align:center;color:#fff;font-weight:700';
 titulo.textContent=liberar
  ?'🔓 Compartilhe para liberar o download'
  :'🔗 Compartilhe este conteúdo e divulgue seu link individual';
 p.appendChild(titulo);

 // Copiar link individual: não inicia o temporizador.
 botao('📋 Copiar link individual',async function(){
  try{
   await navigator.clipboard.writeText(u);
   this.textContent='✓ Link copiado!';
  }catch(x){
   prompt('Copie seu link individual:',u);
  }
 });

 // Compartilhamento nativo do celular: também não inicia o desbloqueio.
 if(navigator.share){
  botao('↗ Compartilhar em outros aplicativos',async function(){
   try{
    await navigator.share({
     title:w.title||'DarkWall',
     text:msg,
     url:u
    });
   }catch(x){
    if(x&&x.name!=='AbortError')console.warn('Compartilhamento:',x);
   }
  });
 }

 var subtitulo=document.createElement('div');
 subtitulo.style.cssText='grid-column:1/-1;color:#bbb;font-size:12px;text-align:center';
 subtitulo.textContent=liberar
  ?'Escolha uma rede e depois confirme para iniciar a liberação.'
  :'O link já contém seu código de parceiro, quando disponível.';
 p.appendChild(subtitulo);

 [
  ['WhatsApp','#128C4A','https://wa.me/?text='+e(msg+u)],
  ['Instagram Direct','#C13584','https://www.instagram.com/direct/inbox/',1],
  ['Facebook','#1877F2','https://www.facebook.com/sharer/sharer.php?u='+e(u)],
  ['TikTok mensagens','#222','https://www.tiktok.com/messages',1],
  ['Pinterest','#BD081C','https://www.pinterest.com/pin/create/button/?url='+e(u)+'&description='+e((w.seo&&w.seo.pin)||w.title)+(w.url?'&media='+e(new URL(w.url,location.href).href):'')]
 ].forEach(function(r){
  var a=document.createElement('a');
  a.target='_blank';
  a.rel='noopener';
  a.href=r[2];
  a.textContent=r[0]+(r[3]?' · cole o link':'');
  a.style.cssText='display:flex;align-items:center;justify-content:center;min-height:46px;padding:6px 10px;border-radius:12px;color:#fff;font-weight:600;text-align:center;text-decoration:none;background:'+r[1];

  a.onclick=function(){
   // Só o fluxo de desbloqueio inicia a contagem.
   if(liberar)registraTentativa(w);

   if(r[3]){
    var f=function(){prompt('Copie o link individual:',u)};
    try{
     navigator.clipboard.writeText(u).catch(f);
    }catch(x){f()}
   }
  };

  p.appendChild(a);
 });

 // Confirmação e temporizador só aparecem no fluxo de desbloqueio.
 if(liberar){
  var ok=document.createElement('button');
  ok.type='button';
  ok.id='dw-confirm-share';
  ok.className='btn gold';
  ok.style.cssText='grid-column:1/-1;min-height:46px;width:100%';
  ok.onclick=confirmaCompartilhamento;
  ok.textContent='Aguarde para confirmar · 20 s';
  p.appendChild(ok);
  pintaShare();
 }

 p.style.display='grid';
 p.style.gridTemplateColumns='1fr 1fr';
 p.style.gap='8px';
 setTimeout(mostraPainel,60);
}

/* O painel nasce depois do conteúdo e a barra de botões é fixa no rodapé: sem rolar, ele abria fora da tela. */
function mostraPainel(){var p=$('shp'),m=$('modal'),bar=$('mact');if(!p||!m||p.style.display==='none')return;
 var r=p.getBoundingClientRect(),bt=bar?bar.getBoundingClientRect().top:innerHeight,d=Math.min(r.bottom-bt+10,r.top-10);
 if(d>1)m.scrollBy({top:d,behavior:'smooth'})}
$('msh').onclick=function(){
 var p=$('shp');
 if(p.style.display==='grid'){p.style.display='none';return}
 redes(false);
};
md.onclick=function(ev){
 if(!travado())return _dl.call(this,ev);
 redes(true);
};
var studio=$('mstudio'),studioHandler=studio&&studio.onclick;
if(studio)studio.onclick=function(ev){
 if(!cur||!unl(cur)){if(cur&&cur.premium)buyOpen(cur);return}
 if(travado()){redes(true);return}
 if(typeof studioHandler==='function')return studioHandler.call(this,ev)
};

/* Trava definitiva do Studio: captura antes do onclick atribuído pelo index.html.
   O handler inline pode ser reatribuído depois deste módulo; a captura no document
   permanece ativa e impede qualquer abertura enquanto o item estiver bloqueado. */
document.addEventListener('click',function(ev){
 var t=ev.target&&ev.target.closest?ev.target.closest('#mstudio'):null;
 if(!t)return;
 if(!cur||!unl(cur)){
  ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();
  if(cur&&cur.premium)buyOpen(cur);
  return;
 }
 if(travado()){
  ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();
  redes(true);
 }
},true);

var ml=document.createElement('button');ml.className='btn';mf.insertAdjacentElement('afterend',ml);
ml.onclick=function(){var id=cur.id;favs=tem(favs,id)?favs.filter(function(i){return i!==id}):favs.concat(id);ls.set('dw_favs',favs);render();pinta()};
function txt(el,t){if(el.textContent!==t)el.textContent=t}
function pinta(){if(!cur)return;
 pintaOff();pintaShare();
 /* O Studio só aparece depois da liberação real: compartilhamento concluído no grátis ou compra/liberação no premium. */
 var studio=$('mstudio'),studioOk=!!(studio&&unl(cur)&&!travado());
 if(studio){studio.style.display=studioOk?'inline-flex':'none';studio.disabled=!studioOk}
 txt(mf,tem(likes,cur.id)?'♥ Gostei':'♡ Gostei');
 txt(ml,tem(favs,cur.id)?'★ Na lista de desejos':'☆ Lista de desejos');
 var n=falta(cur.id);
 if(n&&!cur.premium&&!isAdmin){md.disabled=travei=true;txt(md,'⏳ Liberando em '+n+' s');return}
 if(travei){md.disabled=travei=false;if(!cur.premium&&!travado())txt(md,'Baixar')}
 if(travado())txt(md,LBL);else if(md.textContent===LBL)txt(md,'Baixar');
 if(n&&cur.premium&&pct())txt(md2,'⏳ Desconto em '+n+' s')}
/* desconto por compartilhar (arte paga avulsa). A porcentagem é definida no admin. */
function pct(){var p=Math.round(+(D.set&&D.set.shareOff)||0);return p>0&&p<=90?p:0}
function comOff(w){return Math.round(Math.round(price(w)*100)*(100-pct())/100)/100}
function vale(id){var w=all().find(function(x){return x.id===id});return !!(w&&w.premium&&pct()&&tem(shared,id))}
var md2=document.createElement('button');md2.className='btn gold';md.insertAdjacentElement('afterend',md2);
md2.onclick=function(){var w=cur;if(wait[w.id])return;if(!tem(shared,w.id)){var m=ls.get('dw_orders',{});Object.keys(m).forEach(function(k){if(m[k].wid===w.id&&(m[k].st||'pending')==='pending')m[k].sup=1});ls.set('dw_orders',m);redes(true)}else buyOpen(w)};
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
 if(user&&isAdmin&&v&&!v.querySelector('#dwoff')){var d=document.createElement('div');d.className='panel';d.style.display=admT==='c'?'':'none';
  d.innerHTML='<b>🏷 Desconto ao compartilhar</b><p class="sub">Vale para arte paga avulsa. 0 desliga.</p><input id="dwoff" type="number" min="0" max="90" step="1" style="width:90px" value="'+pct()+'"> % <button class="btn gold" id="dwofs">Salvar desconto</button> <span class="sub" id="dwofm" role="status"></span>';
  v.appendChild(d);
  d.querySelector('#dwofs').onclick=async function(){var i=d.querySelector('#dwoff'),m=d.querySelector('#dwofm'),n=Number(i.value);
   if(i.value===''||!Number.isInteger(n)||n<0||n>90){m.textContent='Use um número de 0 a 90.';return}
   m.textContent='Salvando…';try{await loadFresh();D.set.shareOff=n;await commit();m.textContent='✓ Salvo'}catch(e){m.textContent='Erro: '+(e.message||e)}}}
 return r};
if(tab==='adm')render();
new MutationObserver(pinta).observe($('modal'),{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});
render();
})();
