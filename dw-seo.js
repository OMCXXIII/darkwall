/* DarkWall · SEO individual (w.seo) + eventos GA4. Carregar por último. */
(function(){
if([typeof mgRefresh,typeof commit,typeof loadFresh,typeof bump].indexOf('undefined')>-1)return;
var F=[['h1','Título editorial'],['text','Descrição editorial',1],['kw','Palavra-chave principal'],['kw2','Palavras-chave secundárias'],['title','Título SEO (vazio = automático)'],['meta','Meta description',1],['slug','Slug personalizado'],['alt','Texto ALT (descreva a imagem)'],['social','Descrição social'],['og','Imagem Open Graph (https://)'],['pin','Texto para Pinterest',1],['cat','Categoria principal'],['sub','Subcategorias'],['tags','Tags'],['res','Resolução'],['fmt','Formato'],['canonical','URL canonical']];
function abrir(id){var w=items.find(function(x){return x.id===id});if(!w)return;var s=w.seo||{},d=document.createElement('div');
 d.style.cssText='position:fixed;inset:0;z-index:9999;overflow:auto;background:#000c;padding:16px';
 d.innerHTML='<div class="panel" style="max-width:620px;margin:auto"><b>🔎 SEO e publicação individual · '+esc(w.title)+'</b>'+F.map(function(f){var v=esc(s[f[0]]||''),a=' data-k="'+f[0]+'" style="width:100%;box-sizing:border-box"';return '<label style="display:block;margin-top:8px">'+f[1]+(f[2]?'<textarea rows="3"'+a+'>'+v+'</textarea>':'<input'+a+' value="'+v+'">')+'</label>'}).join('')
 +'<p><label><input type="checkbox" data-ni'+(s.noindex?' checked':'')+'> Não indexar no Google</label></p><button class="btn gold" data-ok>Salvar SEO</button> <button class="btn" data-x>Fechar</button> <span class="sub" role="status"></span></div>';
 document.body.appendChild(d);
 d.querySelector('[data-x]').onclick=function(){d.remove()};
 d.querySelector('[data-ok]').onclick=async function(){var m=d.querySelector('[role=status]'),n={};
  d.querySelectorAll('[data-k]').forEach(function(i){var v=i.value.trim();if(v)n[i.dataset.k]=v});if(d.querySelector('[data-ni]').checked)n.noindex=true;
  m.textContent='Salvando…';try{await loadFresh();var x=items.find(function(i){return i.id===id});if(!x)throw {message:'Wallpaper não encontrado'};
   if(n.slug&&items.some(function(i){return i.id!==id&&i.seo&&i.seo.slug===n.slug}))throw {message:'Slug já usado em outra imagem'};
   x.seo=n;await commit();m.textContent='✓ Salvo. A página é atualizada na próxima execução do Actions.'}catch(e){m.textContent='Erro: '+(e.message||e)}}}
var _mg=mgRefresh;mgRefresh=function(){_mg.apply(this,arguments);document.querySelectorAll('#mgl [data-a="edit"]').forEach(function(b){if(b.parentNode.querySelector('[data-seo]'))return;var n=document.createElement('button');n.className='btn';n.type='button';n.dataset.seo=b.dataset.id;n.textContent='🔎 SEO';b.insertAdjacentElement('afterend',n)})};

/* GA4: só dispara se GA_ID estiver preenchido (admin não carrega o gtag) */
function ev(n,p){if(window.gtag)gtag('event',n,p||{})}
function it(w){return {items:[{item_id:w.id,item_name:w.title}]}}
var _o=open;open=function(id){var r=_o.apply(this,arguments),w=all().find(function(x){return x.id===id});if(w)ev('view_wallpaper',it(w));return r};
var _b=bump;bump=function(w,k,n){var r=_b.apply(this,arguments),e={downloads:'download_wallpaper',shares:'share_wallpaper'}[k];if(e&&w)ev(e,it(w));return r};
var _by=buyOpen;buyOpen=function(w){if(w)ev('begin_checkout',Object.assign({currency:'BRL',value:+price(w)},it(w)));return _by.apply(this,arguments)};
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-seo],[data-pk]');if(!t)return;
 if(t.dataset.seo)return abrir(t.dataset.seo);ev('select_package',{item_list_id:t.dataset.pk})},true);

/* Eventos adicionais GA4 (somente adição; não alteram fluxo de compra) */
/* lista de desejos: o botão já mudou o texto quando o clique chega ao document */
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('button');if(t&&cur&&t.textContent==='★ Na lista de desejos')ev('add_to_favorites',it(cur))});
/* pkOpen é interno do dw-pacotes.js: mede pelo clique que abre o pacote */
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-pk],[data-pkopen]');if(t)ev('view_package',{item_list_id:t.dataset.pk||t.dataset.pkopen})},true);
document.addEventListener('click',function(e){var c=e.target.closest&&e.target.closest('#cats [data-c]');if(c&&c.dataset.c&&c.dataset.c!=='Todas')ev('view_category',{item_list_name:c.dataset.c})},true);
/* purchase: só após status confirmado (paid/released) pelo servidor; 1 vez por pedido (dedupe em localStorage) */
if(typeof fn==='function'){var _fn=fn;fn=async function(name,body){var r=await _fn.apply(this,arguments);
 try{if(name==='order-access'&&body&&body.action==='status'&&r&&['paid','released'].indexOf(r.status)>-1&&body.code&&+r.price>0){
  var k='dw_ga_purch',m=JSON.parse(localStorage.getItem(k)||'{}');
  if(!m[body.code]){m[body.code]=1;localStorage.setItem(k,JSON.stringify(m));
   ev('purchase',{transaction_id:body.code,currency:'BRL',value:+r.price,items:[{item_id:r.wid,item_name:r.title}]})}}}catch(e){}
 return r}}
/* Desempenho: conversão (30 dias) com dados do Supabase; não altera o banco */
var ALIAS={ig:'instagram','com.pinterest':'pinterest','com.instagram.android':'instagram',fb:'facebook'};
function painel(){var de=Date.now()-30*864e5,O=orders.filter(function(o){return +new Date(isNaN(o.at)?o.at:+o.at)>=de}),
 ok=O.filter(function(o){return o.status==='released'||o.status==='paid'}),rec=ok.reduce(function(s,o){return s+(+o.price||0)},0),
 uni=visits.reduce(function(s,r){return s+(+r.uniques||0)},0),cats={};
 items.forEach(function(w){var t=stats[w.id];if(!t)return;(w.cats&&w.cats.length?w.cats:[w.cat]).forEach(function(c){if(!c)return;var x=cats[c]||(cats[c]=[0,0]);x[0]+=+t.views||0;x[1]+=+t.downloads||0})});
 var box=function(v,l){return '<div><b>'+v+'</b>'+l+'</div>'},
 lin=function(a,b){return '<div class="row"><span>'+esc(a)+'</span><span class="sub">'+b+'</span></div>'};
 return '<b>🎯 Conversão · 30 dias (Supabase)</b><div class="stats" style="margin:8px 0">'+box(O.length,'Pedidos iniciados')+box(ok.length,'Compras confirmadas')+box(brl(rec),'Receita')+box(ok.length?brl(rec/ok.length):'—','Ticket médio')
 +box(uni?(ok.length/uni*100).toFixed(1).replace('.',',')+'%':'—','Compras por visitante')+box(ok.filter(function(o){return Array.isArray(o.items)&&o.items.length}).length,'Pacotes vendidos')+'</div>'
 +'<p class="sub">Visitantes são estimados por dia. Pedidos de teste entram na conta.</p><b>Categorias mais populares (acumulado)</b>'
 +Object.keys(cats).sort(function(a,b){return cats[b][0]-cats[a][0]}).slice(0,6).map(function(c){return lin(c,'👁 '+cats[c][0]+' · ⬇ '+cats[c][1])}).join('')}
function cleanText(v){return String(v||'').replace(/\s+/g,' ').trim()}
function seoDefaults(w){
 var name=cleanText(w.title)||'Wallpaper',cats=(w.cats&&w.cats.length?w.cats:[w.cat]).filter(Boolean).map(cleanText),cat=cats[0]||'Wallpapers',kind=w.premium?'premium':'grátis';
 var low=name.toLocaleLowerCase('pt-BR'),cl=cat.toLocaleLowerCase('pt-BR'),extra=cats.slice(1).join(', ');
 var base='wallpaper '+low+' para celular',kw=base,kw2=[kind+' para celular','papel de parede para celular',cl+' para celular',extra].filter(Boolean).join(', ');
 var h1=name,ttl=(name+' — wallpaper '+kind+' para celular | DarkWall');
 var desc=w.premium
  ? 'Conheça '+name+': wallpaper premium para celular'+(cats.length?' da categoria '+cats.join(', '):'')+'. Confira no DarkWall.'
  : 'Baixe grátis '+name+', wallpaper para celular'+(cats.length?' nas categorias '+cats.join(', '):'')+'. Explore mais wallpapers no DarkWall.';
 desc=desc.slice(0,158).replace(/[ ,;:.]+$/,'')+'.';
 var editorial='Wallpaper '+name+' para celular, '+kind+'. '+(cats.length?'Categoria: '+cats.join(', ')+'. ':'')+'Explore esta imagem no DarkWall e encontre mais opções para personalizar seu aparelho.';
 var tags=[name,'wallpaper para celular','papel de parede',kind,...cats].filter(Boolean).join(', ');
 var social=(name+' — wallpaper '+kind+' para celular. '+(cats.length?cats.join(' · ')+' · ':'')+'Confira no DarkWall.').slice(0,200);
 var pin=(name+' | Wallpaper '+kind+' para celular'+(cats.length?' · '+cats.join(', '):'')+' | DarkWall');
 return {h1:h1,text:editorial,kw:kw,kw2:kw2,title:ttl,meta:desc,alt:name+' — wallpaper '+kind+' para celular'+(cats.length?' · '+cats.join(', '):''),social:social,pin:pin,cat:cat,sub:extra,tags:tags};
}
function fillMissingSeo(w){
 var old=w.seo&&typeof w.seo==='object'?w.seo:{},gen=seoDefaults(w),next=Object.assign({},old);var added=0;
 Object.keys(gen).forEach(function(k){if(!cleanText(next[k])){next[k]=gen[k];added++}});
 if(added)w.seo=next;return added;
}
function seoBulkPanel(v){
 if(!v||!user||!isAdmin||v.querySelector('#dwseo-bulk'))return;
 var total=items.length,withSeo=items.filter(function(w){return w.seo&&Object.keys(w.seo).some(function(k){return cleanText(w.seo[k])})}).length;
 var missing=items.filter(function(w){return !w.seo||['h1','text','kw','kw2','title','meta','alt','social','pin','cat','tags'].some(function(k){return !cleanText(w.seo[k])})}).length;
 var p=document.createElement('div');p.className='panel';p.id='dwseo-bulk';
 p.innerHTML='<b>🔎 SEO inteligente · preenchimento em lote</b><p class="sub">O DarkWall pode criar automaticamente títulos, descrições, palavras-chave, ALT e texto para Pinterest usando o título e as categorias já cadastrados. Os campos que você já preencheu manualmente serão preservados.</p><div class="stats" style="margin:8px 0"><div><b>'+total+'</b>Wallpapers</div><div><b>'+withSeo+'</b>Com SEO salvo</div><div><b>'+missing+'</b>Com campos vazios</div></div><button class="btn gold" id="dwseo-fill">Completar SEO de todos os wallpapers</button> <span class="sub" id="dwseo-status" role="status"></span><p class="sub">A ação preenche apenas campos vazios. Não altera slug, URL, canonical, preço, imagens, categorias, pagamentos ou dados de acesso.</p>';
 v.insertBefore(p,v.firstChild);
 p.querySelector('#dwseo-fill').onclick=async function(){
  var b=this,m=p.querySelector('#dwseo-status');b.disabled=true;m.textContent='Analisando catálogo…';
  try{await loadFresh();var count=0,changed=0;items.forEach(function(w){var n=fillMissingSeo(w);if(n){count++;changed+=n}});
   if(count){await commit();m.textContent='✓ SEO automático salvo em '+count+' wallpapers ('+changed+' campos preenchidos). O gerador publicará as páginas na próxima execução do GitHub Actions.'}
   else m.textContent='✓ Nenhum campo vazio encontrado. Seu SEO atual foi preservado.';
   var old=p;p.remove();seoBulkPanel(v);
  }catch(e){m.textContent='Erro: '+(e.message||'falha');b.disabled=false}
 };
}

function seoVisionPanel(v){
 if(!v||!user||!isAdmin||v.querySelector('#dwseo-vision'))return;
 var done=items.filter(function(w){return w.seo&&w.seo.visionVersion===1}).length;
 var pending=items.length-done,p=document.createElement('div');p.className='panel';p.id='dwseo-vision';
 p.innerHTML='<b>🧠 SEO visual com IA</b><p class="sub">A IA analisa a imagem real e cria descrições, ALT, palavras-chave e textos sociais específicos. Campos preenchidos manualmente serão preservados. Cada análise consome créditos da API OpenAI.</p><div class="stats" style="margin:8px 0"><div><b>'+done+'</b>Imagens analisadas</div><div><b>'+pending+'</b>Pendentes</div></div><button class="btn" id="dwseo-vision-test" '+(pending?'':'disabled')+'>Testar em 1 wallpaper</button> <button class="btn gold" id="dwseo-vision-run" '+(pending?'':'disabled')+'>Analisar todas as pendentes</button> <span class="sub" id="dwseo-vision-status" role="status"></span><p class="sub">Processamento individual e sequencial. O progresso é salvo a cada 5 imagens. Não altera imagens, preços, categorias, slugs, pagamentos ou acesso.</p>';
 var base=v.querySelector('#dwseo-bulk');if(base)base.insertAdjacentElement('afterend',p);else v.insertBefore(p,v.firstChild);
 async function runVision(limit,b){
  var count=limit?Math.min(1,pending):pending;
  if(!count)return;
  if(!confirm('A IA analisará '+count+' wallpaper'+(count===1?'':'s')+'. Isso utiliza sua cota/créditos da API OpenAI. Deseja continuar?'))return;
  var m=p.querySelector('#dwseo-vision-status');b.disabled=true;
  p.querySelector('#dwseo-vision-test').disabled=true;p.querySelector('#dwseo-vision-run').disabled=true;
  var analyzed=0,changed=0,batch=0,completed=false;
  try{
   await loadFresh();
   var todo=items.filter(function(w){return !(w.seo&&w.seo.visionVersion===1)});
   if(limit)todo=todo.slice(0,1);
   for(var i=0;i<todo.length;i++){
    var w=todo[i];m.textContent='Analisando '+(i+1)+' de '+todo.length+': '+(w.title||w.id);
    var result=await fn('dw-seo-vision',{wid:w.id});
    var data=result&&result.seo;if(!data)throw {message:'A IA não retornou dados para '+(w.title||w.id)};
    var old=w.seo&&typeof w.seo==='object'?w.seo:{},defaults=seoDefaults(w),next=Object.assign({},old);
    ['h1','text','kw','kw2','title','meta','alt','social','pin','tags'].forEach(function(k){
     var current=cleanText(next[k]),generated=cleanText(defaults[k]);
     if(!current||current===generated){var val=cleanText(data[k]);if(val&&val!==current){next[k]=val;changed++}}
    });
    next.visionVersion=1;next.visionAt=new Date().toISOString();w.seo=next;analyzed++;batch++;
    if(batch>=5){await commit();batch=0;m.textContent='Salvo: '+analyzed+' de '+todo.length+' imagens analisadas…'}
   }
   if(batch)await commit();
   m.textContent='✓ Concluído: '+analyzed+' imagens analisadas; '+changed+' campos atualizados. SEO manual preservado.';completed=true;
  }catch(e){
   try{if(batch)await commit()}catch(saveErr){}
   m.textContent='Parou após '+analyzed+' imagens. '+((e&&e.message)||'Verifique a chave da OpenAI e tente novamente.');
  }
  if(completed){p.remove();seoVisionPanel(v)}else{p.querySelector('#dwseo-vision-test').disabled=false;p.querySelector('#dwseo-vision-run').disabled=false}
 }
 p.querySelector('#dwseo-vision-test').onclick=function(){runVision(1,this)};
 p.querySelector('#dwseo-vision-run').onclick=function(){runVision(0,this)};
}

var _ad=admin;admin=function(v){visits.forEach(function(r){if(ALIAS[r.src])r.src=ALIAS[r.src]});_ad.apply(this,arguments);
 if(!user||!isAdmin)return;
 try{seoBulkPanel(v);seoVisionPanel(v)}catch(e){console.warn('[DarkWall] SEO em lote',e)}
 if(v.querySelector('#dwconv'))return;try{var p=document.createElement('div');p.className='panel';p.id='dwconv';p.style.display=admT==='t'?'':'none';p.innerHTML=painel();v.appendChild(p)}catch(e){console.warn('[DarkWall] conversão',e)}};
if(tab==='adm')render();
})();
