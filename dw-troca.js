/* DarkWall · troca Pago <-> Grátis: recria capa e miniatura (com ou sem marca-d'água).
   Carregar DEPOIS de dw-midia.js. Age ao salvar o catálogo no admin. */
(function(){
if([typeof commit,typeof shrink,typeof up,typeof sb,typeof items,typeof PRIV,typeof BUCKET].indexOf('undefined')>-1)return;
var MARCA=/_p(_[a-z0-9]+)?\.jpg/i;
async function blobPriv(p){var r=await sb.storage.from(PRIV).download(p);if(r.error)throw r.error;return r.data}
async function blobUrl(u){var r=await fetch(u,{cache:'reload'});if(!r.ok)throw new Error('HTTP '+r.status);return r.blob()}
async function ajusta(w){
 if(!w.url)return;
 var marcada=MARCA.test(w.url),ts=Date.now().toString(36);
 if(!w.premium&&marcada&&w.priv){           /* virou grátis: tira a marca */
  say('Removendo marca: '+w.title);var o=await blobPriv(w.priv);
  var t=await up('img/'+w.id+'_t_'+ts+'.jpg',await shrink(o,400,.8));
  var u=await up('img/'+w.id+'_'+ts+'.jpg',await shrink(o,1440,.88));
  w.thumb=t;w.url=u                         /* o original privado é mantido */
 }else if(w.premium&&!marcada){             /* virou pago: protege o original */
  say('Protegendo: '+w.title);var f=await blobUrl(w.url),p='orig/'+w.id+'_'+ts+'.jpg';
  await up(p,await shrink(f,3840,.9,false,true),PRIV);
  var t2=await up('img/'+w.id+'_t_'+ts+'.jpg',await shrink(f,400,.8,true));
  var u2=await up('img/'+w.id+'_p_'+ts+'.jpg',await shrink(f,1080,.7,true));
  w.priv=p;w.thumb=t2;w.url=u2}
}
var _c=commit;
commit=async function(){
 for(var i=0;i<items.length;i++){
  try{await ajusta(items[i])}catch(e){alert('Não foi possível ajustar "'+items[i].title+'": '+(e.message||e))}}
 return _c()};
})();
