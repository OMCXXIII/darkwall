/* DarkWall · Pacotes + identificação de quem pediu (admin)
   Módulo aditivo, carregado DEPOIS dos demais (carregado por <script src="dw-pacotes.js"></script> antes de </body> no index.html).
   Só encadeia funções globais que já existem; nenhuma linha original é removida.
   - Pacote: vários wallpapers com preço próprio (D.bundles, salvo no catálogo). Cada wallpaper mantém seu preço avulso.
   - Servidor: preço, conteúdo e liberação do pacote são validados nas funções create-payment / order-access.
   - Admin: aba "📦 Pacotes", pedido com comprador identificado, vínculo de pedido antigo a uma conta, WhatsApp opcional. */
(function(){
var REQ=[typeof $,typeof esc,typeof safeUrl,typeof all,typeof price,typeof brl,typeof fn,typeof render,typeof renderMain,typeof run,typeof commit,typeof buyOpen,typeof ordRow,typeof ordHtml,typeof admin,typeof mgRefresh,typeof open,typeof bg,typeof catsOf,typeof ls,typeof fmt,typeof D];
if(REQ.indexOf('undefined')>-1){console.warn('[DarkWall] pacotes: módulos base não encontrados');return}

var DWB={buyers:[]},bEd=null,bDel=null;
var num=function(v){var n=parseFloat(String(v==null?'':v).replace(',','.'));return isFinite(n)?n:0};
var r2=function(n){return Math.round(n*100)/100};
var byId=function(id){return all().find(function(w){return w.id===id})};

/* ───────── dados do pacote ───────── */
function bl(inc){var L=Array.isArray(D.bundles)?D.bundles:[];return L.filter(function(b){return b&&typeof b.id==='string'&&/^b_/.test(b.id)&&Array.isArray(b.wids)&&(inc||b.on!==false)})}
function bget(id){return bl(true).find(function(b){return b.id===id})}
function bcalc(b){var m={};all().forEach(function(w){m[w.id]=w});var ws=[],miss=0;b.wids.forEach(function(id){m[id]?ws.push(m[id]):miss++});
 var sum=0,prem=0,have=0;ws.forEach(function(w){if(w.premium){prem++;sum+=price(w);if(owned.indexOf(w.id)>-1)have++}});var p=num(b.price);
 return{ws:ws,miss:miss,sum:r2(sum),prem:prem,have:have,price:p,pct:(sum>p&&sum>0)?Math.round((1-p/sum)*100):0,all:prem>0&&have>=prem,mine:owned.indexOf(b.id)>-1}}
var pseudo=function(b){return{id:b.id,title:b.title,price:r2(num(b.price)),premium:true}};

/* ───────── estilo ───────── */
var st=document.createElement('style');st.id='dwpk-css';
st.textContent='.dwpkr{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px;scrollbar-width:none}.dwpkr::-webkit-scrollbar{display:none}'
+'.dwpk{flex:0 0 250px;scroll-snap-align:start;background:var(--dw-surface,var(--card));border:1px solid var(--dw-line,var(--line));border-radius:18px;overflow:hidden;cursor:pointer;transition:transform .2s,border-color .2s}.dwpk:hover{transform:translateY(-3px);border-color:var(--dw-premium,#c9a96e)}'
+'.dwpk-c{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:92px;gap:2px;background:var(--dw-line,#252c3a)}.dwpk-c i{display:block;background:var(--dw-bg2,#0e1118) center/cover no-repeat}.dwpk-c.n2 i,.dwpk-c.n3 i:first-child{grid-column:span 2}'
+'.dwpk-b{padding:10px 12px 12px;display:flex;flex-direction:column;gap:2px}.dwpk-b b{font-size:15px}.dwpk-b small{color:var(--dw-muted,var(--mut));font-size:12px}'
+'.dwpk-p{display:flex;align-items:baseline;gap:8px;margin-top:6px}.dwpk-p s{color:var(--dw-muted,var(--mut));font-size:12px}.dwpk-p strong{font-size:18px;color:var(--dw-premium,var(--gold));font-weight:650}.dwpk-p em{font-style:normal;font-size:11px;font-weight:700;color:#0a1a10;background:var(--dw-ok,#38c98a);border-radius:99px;padding:2px 8px}'
+'.dwpk-ok{color:var(--dw-ok,#38c98a);font-size:13px;font-weight:600;margin:6px 0}'
+'.dwpkm{max-width:420px;width:100%;max-height:88vh;overflow:auto}.dwpkg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}'
+'.dwpkg button{position:relative;aspect-ratio:9/16;border:1px solid var(--dw-line,var(--line));border-radius:12px;background:var(--dw-surface,var(--card)) center/cover no-repeat;cursor:pointer;padding:0;overflow:hidden}'
+'.dwpkg button span{position:absolute;left:4px;right:4px;bottom:4px;font-size:10px;font-weight:700;text-align:center;background:rgba(8,9,13,.72);border-radius:99px;padding:2px 0;color:#fff}.dwpkg button span.f{color:#7be0a0}.dwpkg button span.o{color:var(--dw-accent,#00d8ff)}'
+'.dwpkh{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:var(--dw-surface,var(--card));border:1px solid var(--dw-premium,#c9a96e);border-radius:12px;padding:8px 12px;font-size:13px}.dwpkh span{flex:1 1 180px}'
+'.dwpkrow{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 0;border-top:1px solid var(--line)}.dwpkth{display:flex;gap:2px}.dwpkth i{display:block;width:34px;height:60px;border-radius:6px;background:var(--line) center/cover no-repeat}'
+'.dwpe{display:flex;align-items:center;gap:10px;padding:6px 8px;border:1px solid var(--line);border-radius:12px;margin:6px 0;cursor:pointer}.dwpe.on{border-color:var(--dw-accent,var(--gold));background:color-mix(in srgb,var(--dw-accent,var(--gold)) 8%,transparent)}'
+'.dwpe i.t{flex:none;width:38px;height:68px;border-radius:8px;background:var(--line) center/cover no-repeat}.dwpe .m{flex:1;min-width:0}.dwpe .m small{display:block;color:var(--mut)}.dwpe input[type=checkbox]{width:20px;height:20px;flex:none;margin:0}.dwpe input.pr{width:76px;margin:0;flex:none}'
+'.dwbd{flex:none;font-size:10px;font-weight:800;letter-spacing:.5px;padding:2px 8px;border-radius:99px;border:1px solid var(--line)}.dwbd.p{color:var(--dw-premium,var(--gold));border-color:var(--dw-premium,var(--gold))}.dwbd.f{color:#7be0a0;border-color:#2e7d4f}.dwbd.w{color:#ffb0b0;border-color:#7a3030}'
+'.dwpl{max-height:52vh;overflow:auto}'
+'.dwoc{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:12px;color:var(--mut);margin:4px 0}.dwoc .btn{padding:3px 10px;font-size:12px;min-height:0}'
+'.dwby{display:inline-flex;align-items:center;gap:8px;color:var(--tx);min-width:0}.dwby img,.dwby>i{width:28px;height:28px;border-radius:50%;object-fit:cover;background:var(--line);display:inline-flex;align-items:center;justify-content:center;font-style:normal;flex:none}'
+'.dwby>span{display:flex;flex-direction:column;min-width:0}.dwby small{color:var(--mut);font-size:11px;overflow-wrap:anywhere}.dwby.warn{color:#ffd7d7}.dwby.warn>i{background:#3a1d1d}'
+'#dwlk{position:fixed;inset:0;z-index:41;background:rgba(4,5,8,.9);display:flex;justify-content:center;overflow:auto;padding:16px;box-sizing:border-box}#dwlk .panel{width:min(100%,460px);margin:auto;background:var(--dw-surface,var(--card));border-radius:20px;padding:18px}'
+'#dwlk .lst{max-height:40vh;overflow:auto;margin:8px 0}#dwlk label.a{display:flex;gap:10px;align-items:center;padding:8px;border:1px solid var(--line);border-radius:10px;margin:4px 0;cursor:pointer}#dwlk input[type=radio]{width:18px;height:18px;margin:0}'
+'#dwlk input[type=search],#dwlk input[type=text]{display:block;width:100%;box-sizing:border-box;min-height:44px;font-size:16px;margin:6px 0}#dwlk .edb{display:flex;gap:8px;margin-top:12px}#dwlk .edb .btn{flex:1;min-height:44px}';
document.head.appendChild(st);

/* ───────── servidor: WhatsApp opcional no pedido e liberação do conteúdo do pacote ───────── */
var _fn=fn;
fn=async function(name,body,jwt){
 if(name==='create-payment'&&body&&!body.ping){try{var ph=$('bph'),v=ph?String(ph.value||'').replace(/\D/g,''):'';if(v.length>=10&&v.length<=15){body=Object.assign({},body,{buyer_phone:v});try{localStorage.setItem('dw_phone',v)}catch(e){}}}catch(e){}}
 var r=await _fn(name,body,jwt);
 try{
  if(name==='order-access'&&body&&r){
   if(body.action==='my_orders'&&Array.isArray(r.orders)){
    /* pedido de pacote vira também uma linha por wallpaper, com o mesmo status: assim "comprado" e "estornado" valem para cada item */
    var ex=[];r.orders.forEach(function(o){ex.push(o);if(Array.isArray(o.items))o.items.forEach(function(i){ex.push(Object.assign({},o,{wid:i,items:undefined,via_bundle:o.wid}))})});r.orders=ex}
   else if(body.action==='status'&&r.status==='released'&&Array.isArray(r.items)){
    var add=r.items.filter(function(i){return owned.indexOf(i)<0});if(add.length){owned=owned.concat(add);ls.set('dw_owned',owned)}}}
  if(name==='admin-order'&&body&&body.action==='list'&&r&&Array.isArray(r.buyers))DWB.buyers=r.buyers;
 }catch(e){console.warn('[DarkWall] pacotes',e)}
 return r};

/* ───────── compra: campo de WhatsApp e textos de pacote ───────── */
var _bo=buyOpen;
buyOpen=function(w){_bo(w);try{
 var el=$('pix'),btn=$('bmp');if(!el||!btn)return;
 if(w&&/^b_/.test(String(w.id))){var b=bget(w.id);if(b){var n=bcalc(b).ws.length,ey=el.querySelector('.eyebrow');if(ey)ey.textContent='Pacote · '+n+' wallpapers';
  var sb2=el.querySelectorAll('.sub');for(var i=0;i<sb2.length;i++)if(/Acesso individual/.test(sb2[i].textContent))sb2[i].textContent='Todos os '+n+' wallpapers · Pagamento único'}}
 if(!$('bph')){var inp=document.createElement('input');inp.id='bph';inp.type='tel';inp.setAttribute('inputmode','tel');inp.setAttribute('autocomplete','tel');inp.placeholder='WhatsApp com DDD (opcional, para suporte)';
  inp.style.cssText='width:100%;box-sizing:border-box;padding:8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);margin:4px 0';try{inp.value=localStorage.getItem('dw_phone')||''}catch(e){}
  btn.parentNode.insertBefore(inp,btn)}
}catch(e){console.warn('[DarkWall] pacotes',e)}};

/* ───────── vitrine ───────── */
function pkCard(b){var c=bcalc(b),th=c.ws.slice(0,4),own=c.mine||c.all;
 return '<div class="dwpk" data-pk="'+esc(b.id)+'" role="button" tabindex="0" aria-label="Pacote '+esc(b.title)+'"><div class="dwpk-c n'+th.length+'">'+th.map(function(w){return '<i style="'+bg(w.thumb?{url:w.thumb}:w)+'"></i>'}).join('')+'</div>'
 +'<div class="dwpk-b"><b>'+esc(b.title)+'</b><small>'+c.ws.length+' wallpapers'+(b.desc?' · '+esc(b.desc):'')+'</small>'
 +'<div class="dwpk-p">'+(own?'<span class="dwpk-ok">✓ Seu pacote</span>':(c.sum>c.price?'<s>'+esc(brl(c.sum))+'</s>':'')+'<strong>'+esc(brl(c.price))+'</strong>'+(c.pct?'<em>−'+c.pct+'%</em>':''))+'</div></div></div>'}

function pkOpen(id){var b=bget(id),el=$('pix');if(!b||!el)return;var c=bcalc(b),own=c.mine||c.all,bonus=c.ws.filter(function(w){return !w.premium}).length;
 var cells=c.ws.map(function(w){var t=w.premium?((own||owned.indexOf(w.id)>-1)?'<span class="o">✓ SEU</span>':'<span>'+esc(brl(price(w)))+'</span>'):'<span class="f">GRÁTIS</span>';
  return '<button type="button" data-pkw="'+esc(w.id)+'" aria-label="'+esc(w.title)+'" style="'+bg(w.thumb?{url:w.thumb}:w)+'">'+t+'</button>'}).join('');
 var pr=own?'<p class="dwpk-ok">✓ Você já tem todos os wallpapers deste pacote</p>':'<div class="dwpk-p" style="justify-content:center">'+(c.sum>c.price?'<s>'+esc(brl(c.sum))+' separados</s>':'')+'<strong>'+esc(brl(c.price))+'</strong>'+(c.pct?'<em>−'+c.pct+'%</em>':'')+'</div>';
 var note=(!own&&c.have>0)?'<p class="sub">Você já tem '+c.have+' de '+c.prem+' wallpapers pagos deste pacote. O preço do pacote é fixo.</p>':'';
 el.innerHTML='<div class="panel dwpkm" style="text-align:center"><small class="eyebrow">Pacote · '+c.ws.length+' wallpapers'+(bonus?' ('+bonus+' grátis de bônus)':'')+'</small><h3 style="margin:4px 0">'+esc(b.title)+'</h3>'+(b.desc?'<p class="sub">'+esc(b.desc)+'</p>':'')
  +'<div class="dwpkg">'+cells+'</div>'+pr+note+(own?'':'<button class="btn gold" id="pkbuy" style="width:100%;margin:4px 0">Comprar pacote · '+esc(brl(c.price))+'</button>')
  +'<p class="sub">Toque em um wallpaper para ver ou comprar separado.</p><button class="btn" id="pkcp">↗ Copiar link do pacote</button> <button class="btn" id="pkx">Fechar</button></div>';
 el.classList.add('on');
 $('pkx').onclick=function(){el.classList.remove('on')};
 if($('pkbuy'))$('pkbuy').onclick=function(){buyOpen(pseudo(b))};
 $('pkcp').onclick=async function(){var u=location.origin+location.pathname+'#pacote='+b.id;try{await navigator.clipboard.writeText(u);$('pkcp').textContent='✓ Copiado'}catch(e){prompt('Copie o link:',u)}};
 var f=$('pkbuy')||$('pkx');if(f&&f.focus)f.focus()}

var _rm=renderMain;
renderMain=function(){_rm();try{pkDecor()}catch(e){console.warn('[DarkWall] pacotes',e)}};
function pkDecor(){var v=$('view');if(!v)return;
 if(tab==='home'&&cat==='Todas'&&!q&&(lib==='all'||lib==='pro')){
  var L=bl().filter(function(b){return bcalc(b).ws.length>=2});
  if(L.length){var h='<div class="sec" id="dwpks"><div class="eyebrow">📦 Pacotes</div><div class="dwpkr">'+L.map(pkCard).join('')+'</div></div>',f=v.querySelector('.sec');
   if(lib==='pro'||!f)v.insertAdjacentHTML('afterbegin',h);else f.insertAdjacentHTML('afterend',h)}}
 if(tab==='pro'&&user){
  var m=ls.get('dw_orders',{});
  v.querySelectorAll('.dwo').forEach(function(r){var bt=r.querySelector('b'),code=bt?bt.textContent.trim():'',o=m[code];
   if(o&&/^b_/.test(String(o.wid))){var pk=bget(o.wid),sp=r.querySelector('span');if(sp)sp.innerHTML='<b>'+esc(code)+'</b> · 📦 '+esc(pk?pk.title:'Pacote')+'<br><small class="sub">'+(pk?bcalc(pk).ws.length+' wallpapers · ':'')+(o.at?esc(fmt(o.at)):'')+'</small>'}});
  var mine=bl(true).filter(function(b){return owned.indexOf(b.id)>-1});
  if(mine.length&&!v.querySelector('#dwmypk')){var tb=v.querySelector('.dwtabs');
   if(tb)tb.insertAdjacentHTML('afterend','<div class="panel" id="dwmypk"><b>📦 Meus pacotes</b>'+mine.map(function(b){return '<div class="row"><span>'+esc(b.title)+' · '+bcalc(b).ws.length+' wallpapers</span><button class="btn" data-pkopen="'+esc(b.id)+'">Abrir</button></div>'}).join('')+'</div>')}}}

/* dica "também no pacote" na tela do wallpaper */
var _o=open;
open=function(id){_o(id);try{pkHint(id)}catch(e){console.warn('[DarkWall] pacotes',e)}};
function pkHint(id){var box=$('dwdet');if(!box)return;var old=box.querySelector('.dwpkh');if(old)old.remove();
 var L=bl().filter(function(b){return b.wids.indexOf(id)>-1}).map(function(b){return{b:b,c:bcalc(b)}}).filter(function(x){return x.c.ws.length>=2&&!x.c.mine&&!x.c.all});
 if(!L.length)return;var x=L.sort(function(a,b){return b.c.pct-a.c.pct})[0],ch=box.querySelector('.dwch'),
 h='<div class="dwpkh">📦 <span>Também no pacote <b>'+esc(x.b.title)+'</b> · '+x.c.ws.length+' wallpapers por <b>'+esc(brl(x.c.price))+'</b>'+(x.c.pct?' ('+x.c.pct+'% menos)':'')+'</span><button class="btn" data-pkopen="'+esc(x.b.id)+'">Ver pacote</button></div>';
 if(ch)ch.insertAdjacentHTML('afterend',h);else box.insertAdjacentHTML('afterbegin',h)}

/* ───────── admin: quem pediu ───────── */
var waLink=function(ph){var d=String(ph||'').replace(/\D/g,'');if(d.length<10)return'';if(!/^55/.test(d)||d.length<12)d='55'+d;return'https://wa.me/'+d};
function buyerHtml(o){var s=stOf(o),mp=o.provider==='mercado_pago',av=o.buyer_avatar?safeUrl(o.buyer_avatar):'',nm=o.buyer_name,em=o.buyer_email,anon=!o.user_id&&!em&&!nm,
 who=anon?'<span class="dwby warn"><i>⚠</i><span><b>Sem identificação</b><small>pedido anterior ao login</small></span></span>'
  :'<span class="dwby">'+(av?'<img src="'+esc(av)+'" alt="">':'<i>👤</i>')+'<span><b>'+esc(nm||em||'Conta sem nome')+'</b>'+((nm&&em)?'<small>'+esc(em)+'</small>':'')+(!o.user_id?'<small>sem conta vinculada</small>':'')+'</span></span>',
 meta=(mp?'Mercado Pago':'Pix manual')+' · '+esc(fmt(ms(o.at)))+(s==='pending'?' · ⏱ há '+esc(ago(ms(o.at))):''),wa=o.buyer_phone?waLink(o.buyer_phone):'';
 return '<div class="oc-m dwoc">'+who+'<span>'+meta+'</span>'
  +(!o.user_id?'<button class="btn" type="button" data-dwl="link" data-c="'+esc(o.code)+'">🔗 Vincular a uma conta</button>':'')
  +(em?'<button class="btn" type="button" data-dwl="buyer" data-e="'+esc(em)+'">👥 Pedidos desta pessoa</button>':'')
  +(wa?'<a class="btn" target="_blank" rel="noopener" href="'+esc(wa)+'" style="text-decoration:none">💬 WhatsApp</a>':'')+'</div>'}

var _or=ordRow;
ordRow=function(o){var h=_or(o);try{
 h=h.replace(/<div class="oc-m">[\s\S]*?<\/div>/,function(){return buyerHtml(o)});
 if(Array.isArray(o.items)||/^b_/.test(String(o.wid))){var names=(o.items||[]).map(function(id){var w=byId(id);return w?w.title:id});
  h=h.replace(/<div class="oc-t">[\s\S]*?<\/div>/,function(){return '<div class="oc-t">📦 '+esc(o.title||'Pacote')+' <span class="bdg">'+((o.items||[]).length||'?')+' wallpapers</span>'+(names.length?'<br><small class="sub">'+esc(names.slice(0,4).join(', '))+(names.length>4?' +'+(names.length-4):'')+'</small>':'')+'</div>'})}
}catch(e){console.warn('[DarkWall] pedido',e)}return h};

function buyersHtml(){var B=(DWB.buyers||[]).slice().sort(function(a,b){return (+b.total||0)-(+a.total||0)||(+b.ultima||0)-(+a.ultima||0)}),buy=B.filter(function(b){return +b.pedidos>0}),oth=B.filter(function(b){return !(+b.pedidos>0)}),
 row=function(b){return '<div class="row"><span><b>'+esc(b.name||'—')+'</b> · '+esc(b.email||'sem e-mail')+' <span class="bdg">'+esc(b.provider||'')+'</span></span><span class="sub">'+(+b.pedidos>0?b.pedidos+' pedido(s) · '+esc(brl(+b.total||0)):'sem compra')+' '+(b.email?'<button class="btn" type="button" data-dwl="buyer" data-e="'+esc(b.email)+'" style="padding:2px 10px;font-size:12px;min-height:0">Ver pedidos</button>':'')+'</span></div>'};
 return '<details class="fold"><summary>👥 Quem comprou e quem pediu ('+buy.length+' com compra · '+B.length+' contas)</summary>'+(buy.length?buy.slice(0,30).map(row).join(''):'<p class="sub">Nenhum comprador com pagamento ainda.</p>')
  +(oth.length?'<details class="fold"><summary>Contas sem compra paga ('+oth.length+')</summary>'+oth.slice(0,40).map(row).join('')+'</details>':'')+'</details>'}

var _oh=ordHtml;
ordHtml=function(){var h=_oh();try{
 var un=(typeof orders!=='undefined'&&Array.isArray(orders)?orders:[]).filter(function(o){return !o.user_id&&!o.buyer_email&&!o.buyer_name});
 if(un.length){var al='<div class="banner">⚠ <b>'+un.length+'</b> pedido(s) sem identificação (feitos antes do login): '+un.slice(0,8).map(function(o){return '<button class="btn" type="button" data-dwl="link" data-c="'+esc(o.code)+'" style="padding:2px 10px;font-size:12px;min-height:0">'+esc(o.code)+' · 🔗 Vincular</button>'}).join(' ')+'</div>';
  h=h.replace('<div id="ordl">',function(){return al+'<div id="ordl">'})}
 h=h.replace(/<details class="fold"><summary>👥 Compradores[\s\S]*?<\/details>/,function(){return buyersHtml()});
}catch(e){console.warn('[DarkWall] pedidos',e)}return h};

if(typeof rankHtml==='function'){var _rk=rankHtml;rankHtml=function(){var h=_rk();try{bl(true).forEach(function(b){h=h.split('<span>'+esc(b.id)+'</span>').join('<span>📦 '+esc(b.title)+'</span>')})}catch(e){}return h}}
try{if(typeof AI==='object'&&AI){if(!AI.order_edited)AI.order_edited=['✏','Pedido editado'];AI.bundle_saved=['📦','Pacote salvo']}}catch(e){}

async function jwtOf(){try{var g=await sb.auth.getSession();return g.data.session&&g.data.session.access_token}catch(e){return null}}
async function linkOpen(code){var o=(typeof orders!=='undefined'?orders:[]).find(function(x){return x.code===code});if(!o)return;
 var old=$('dwlk');if(old)old.remove();
 var d=document.createElement('div');d.id='dwlk';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
 d.innerHTML='<div class="panel"><h3 style="margin:0 0 4px">🔗 Vincular pedido '+esc(code)+'</h3><p class="sub">'+esc(o.title||'')+' · '+esc(brl(Number(o.price)||0))+'. Escolha a conta de quem fez este pedido. A conta passa a ser dona do pedido (e do acesso, se já estiver liberado). Fica registrado na Atividade.</p>'
  +'<input id="lks" type="search" placeholder="🔍 Buscar por nome ou e-mail" autocomplete="off"><div class="lst" id="lkl"><p class="sub">Carregando contas…</p></div>'
  +'<input id="lkr" type="text" value="Identificado pelo vendedor" placeholder="Motivo (obrigatório)" autocomplete="off"><p class="sub" id="lkm" role="status"></p><div class="edb"><button class="btn gold" id="lkok">Vincular</button><button class="btn" id="lkx">Cancelar</button></div></div>';
 document.body.appendChild(d);
 var accts=[],pick=null,paint=function(){var s=($('lks').value||'').trim().toLowerCase(),L=accts.filter(function(a){return !s||((a.name||'')+' '+(a.email||'')).toLowerCase().indexOf(s)>-1}).slice(0,60);
  $('lkl').innerHTML=L.length?L.map(function(a){return '<label class="a"><input type="radio" name="lka" value="'+esc(a.id)+'"'+(pick===a.id?' checked':'')+'><span><b>'+esc(a.name||'—')+'</b><br><small class="sub">'+esc(a.email||'sem e-mail')+' · '+esc(a.provider||'')+'</small></span></label>'}).join(''):'<p class="sub">Nenhuma conta encontrada.</p>'};
 $('lks').oninput=paint;$('lkl').onchange=function(e){if(e.target&&e.target.name==='lka')pick=e.target.value};$('lkx').onclick=function(){d.remove()};
 $('lkok').onclick=async function(){var m=$('lkm'),rs=($('lkr').value||'').trim();if(!pick){m.textContent='Escolha uma conta.';return}if(rs.length<3){m.textContent='Informe o motivo (mín. 3 caracteres).';return}
  var b=$('lkok');b.disabled=true;b.textContent='Vinculando…';
  try{await fn('admin-order',{action:'link',code:code,user_id:pick,reason:rs},await jwtOf());try{await loadOrders();await loadActivity()}catch(e){}d.remove();render();say('Pedido '+code+' vinculado ✓')}
  catch(e){b.disabled=false;b.textContent='Vincular';m.textContent='Erro: '+((e&&e.message)||'falha')}};
 try{var r=await fn('admin-order',{action:'accounts'},await jwtOf());accts=r.accounts||[];paint()}catch(e){$('lkl').innerHTML='<p class="sub">Erro ao carregar contas: '+esc((e&&e.message)||'falha')+'</p>'}}

/* ───────── admin: pacotes ───────── */
function edNew(ids,b){return{id:b?b.id:null,title:b?b.title:'',desc:b?(b.desc||''):'',price:b?String(b.price):'',on:b?b.on!==false:true,wids:(ids||[]).slice(),pr:{},f:'all',q:'',c:'Todas',n:60}}
function edCalc(){var sum=0,np=0,nf=0;bEd.wids.forEach(function(id){var w=byId(id);if(!w)return;if(w.premium){np++;var v=num(bEd.pr[id]!=null?bEd.pr[id]:price(w));sum+=v>0?v:price(w)}else nf++});return{sum:r2(sum),np:np,nf:nf,p:num(bEd.price)}}
function edSumHtml(){var c=edCalc(),pct=(c.sum>c.p&&c.sum>0&&c.p>0)?Math.round((1-c.p/c.sum)*100):0;
 return '<b>'+bEd.wids.length+'</b> selecionado(s) · '+c.np+' pago(s) · '+c.nf+' grátis (bônus)<br>Soma avulsa <b>'+esc(brl(c.sum))+'</b> · Pacote <b>'+esc(c.p?brl(c.p):'—')+'</b> · '
 +(pct?'<b style="color:var(--dw-ok,#7be0a0)">economia de '+pct+'% ('+esc(brl(c.sum-c.p))+')</b>':(c.p&&c.sum?'<b style="color:var(--dw-warn,#e8a64b)">⚠ sem desconto: o pacote não sai mais barato que comprar separado</b>':''))}
function edListHtml(){var s=bEd.q.trim().toLowerCase(),sel=bEd.wids,
 L=all().filter(function(w){if(bEd.c!=='Todas'&&catsOf(w).indexOf(bEd.c)<0)return false;if(bEd.f==='pro'&&!w.premium)return false;if(bEd.f==='free'&&w.premium)return false;if(bEd.f==='pub'&&!(w.premium&&!w.priv))return false;if(bEd.f==='sel'&&sel.indexOf(w.id)<0)return false;return !s||(w.title+' '+catsOf(w).join(' ')).toLowerCase().indexOf(s)>-1});
 if(!L.length)return '<p class="sub">Nenhum wallpaper neste filtro.</p>';var show=L.slice(0,bEd.n);
 return show.map(function(w){var on=sel.indexOf(w.id)>-1,
  bd=w.premium?'<span class="dwbd p">PAGO '+esc(brl(price(w)))+'</span>'+(w.priv?'':'<span class="dwbd w" title="O arquivo original está no bucket público">⚠ ORIGINAL PÚBLICO</span>'):'<span class="dwbd f">GRÁTIS</span>',
  pr=(w.premium&&on)?'<input class="pr" data-pp="'+esc(w.id)+'" inputmode="decimal" aria-label="Preço avulso de '+esc(w.title)+'" value="'+esc(bEd.pr[w.id]!=null?bEd.pr[w.id]:price(w).toFixed(2))+'">':'';
  return '<label class="dwpe'+(on?' on':'')+'"><input type="checkbox" data-pe="'+esc(w.id)+'"'+(on?' checked':'')+'><i class="t" style="'+bg(w.thumb?{url:w.thumb}:w)+'"></i><span class="m"><b>'+esc(w.title)+'</b><small>'+esc(catsOf(w).join(', '))+'</small></span>'+bd+pr+'</label>'}).join('')
  +(L.length>show.length?'<p><button class="btn" type="button" data-pk-a="more">Mostrar mais ('+(L.length-show.length)+')</button></p>':'')}
function edHtml(){var cs=['Todas'].concat(typeof CATS!=='undefined'&&Array.isArray(CATS)?CATS:[]);
 return '<b>'+(bEd.id?'✏ Editar pacote':'📦 Novo pacote')+'</b><p class="sub">Marque os wallpapers do pacote. Cada um mantém o preço avulso (editável aqui) e o pacote tem preço próprio. Wallpapers grátis entram como bônus.</p>'
 +'<input id="pkt" placeholder="Título do pacote (ex.: Coleção Chuva)" value="'+esc(bEd.title)+'" maxlength="80" style="width:100%;box-sizing:border-box"><input id="pkd" placeholder="Descrição curta (opcional)" value="'+esc(bEd.desc)+'" maxlength="200" style="width:100%;box-sizing:border-box">'
 +'<div class="row" style="flex-wrap:wrap;border:0">R$ <input id="pkp" inputmode="decimal" placeholder="Preço do pacote" value="'+esc(bEd.price)+'" style="width:110px"> <span class="sub">Sugerir:</span>'+[10,20,30,40].map(function(d){return '<button class="chip" type="button" data-pk-d="'+d+'">−'+d+'%</button>'}).join('')+'<label><input type="checkbox" id="pko"'+(bEd.on?' checked':'')+'> Visível no site</label></div>'
 +'<div id="pksum" class="panel" style="margin:6px 0">'+edSumHtml()+'</div>'
 +'<input id="pkq" type="search" placeholder="🔍 Buscar wallpaper…" value="'+esc(bEd.q)+'" style="width:100%;box-sizing:border-box">'
 +'<div class="chk">'+[['all','Todos'],['pro','Pagos'],['free','Grátis'],['pub','⚠ Original público'],['sel','Selecionados']].map(function(x){return '<button type="button" class="chip '+(bEd.f===x[0]?'on':'')+'" data-pk-f="'+x[0]+'">'+x[1]+'</button>'}).join('')
 +'<select id="pkc" aria-label="Categoria">'+cs.map(function(x){return '<option'+(x===bEd.c?' selected':'')+'>'+esc(x)+'</option>'}).join('')+'</select></div>'
 +'<div id="pkl" class="dwpl">'+edListHtml()+'</div>'
 +'<p><button class="btn gold" type="button" data-pk-a="save">Salvar pacote</button> <button class="btn" type="button" data-pk-a="cancel">Cancelar</button></p>'}
function rowPk(b){var c=bcalc(b),id=esc(b.id);
 return '<div class="dwpkrow"><span class="dwpkth">'+c.ws.slice(0,4).map(function(w){return '<i style="'+bg(w.thumb?{url:w.thumb}:w)+'"></i>'}).join('')+'</span><span style="flex:1 1 180px;min-width:0"><b>'+esc(b.title)+'</b> '+(b.on===false?'<span class="bdg">OCULTO</span>':'<span class="bdg paid">NO SITE</span>')
 +'<br><small class="sub">'+c.ws.length+' wallpapers · soma avulsa '+esc(brl(c.sum))+' · pacote <b>'+esc(brl(c.price))+'</b>'+(c.pct?' · −'+c.pct+'%':'')+(c.miss?' · <b style="color:#ffb0b0">'+c.miss+' removido(s) do catálogo</b>':'')+'</small></span><span class="ma">'
 +(bDel===b.id?'<button class="btn gold" type="button" data-pk-a="delok" data-id="'+id+'">Confirmar exclusão</button> <button class="btn" type="button" data-pk-a="delno">Não</button>'
  :'<button class="btn" type="button" data-pk-a="edit" data-id="'+id+'">Editar</button> <button class="btn" type="button" data-pk-a="toggle" data-id="'+id+'">'+(b.on===false?'Mostrar':'Ocultar')+'</button> <button class="btn" type="button" data-pk-a="del" data-id="'+id+'">Excluir</button>')+'</span></div>'}
function listHtml(){var L=bl(true);return '<b>📦 Pacotes</b><p class="sub">Junte vários wallpapers num pacote com preço próprio. Cada wallpaper continua com o preço avulso: a pessoa compra separado ou o pacote inteiro. Quem já comprou um pacote mantém o acesso mesmo se você editar ou excluir ele depois.</p><p><button class="btn gold" type="button" data-pk-a="new">+ Novo pacote</button></p>'
 +(L.length?L.map(rowPk).join(''):'<p class="sub">Nenhum pacote criado ainda. Dica: em “Conteúdo”, marque vários wallpapers na lista e toque em “📦 Criar pacote”.</p>')}
function pkPaint(p){p.innerHTML=bEd?edHtml():listHtml()}
function edRefresh(p,w){if(!bEd)return;if(w!=='sum'){var l=p.querySelector('#pkl');if(l)l.innerHTML=edListHtml();p.querySelectorAll('[data-pk-f]').forEach(function(b){b.classList.toggle('on',b.dataset.pkF===bEd.f)})}
 if(w!=='list'){var s=p.querySelector('#pksum');if(s)s.innerHTML=edSumHtml()}}
function pkMutate(f,msg){run(async function(){need();var old=D.bundles,L=bl(true).map(function(b){return Object.assign({},b)}),r=f(L);D.bundles=r||L;try{await commit()}catch(e){D.bundles=old;throw e}},msg)}
function edSave(){run(async function(){need();
 var t=String(bEd.title||'').replace(/[<>]/g,'').trim();if(t.length<2)throw {message:'Dê um título ao pacote.'};
 var ids=bEd.wids.filter(function(i){return !!byId(i)});if(ids.length<2)throw {message:'Escolha ao menos 2 wallpapers.'};
 var prem=ids.filter(function(i){return byId(i).premium});if(!prem.length)throw {message:'Inclua ao menos 1 wallpaper pago (os grátis entram como bônus).'};
 var p=num(bEd.price);if(!(p>=0.99)||p>500)throw {message:'Preço do pacote inválido (mínimo R$ 0,99).'};
 var np={};prem.forEach(function(i){var raw=bEd.pr[i];if(raw==null)return;var v=num(raw);if(!(v>=0.99)||v>500)throw {message:'Preço avulso inválido em "'+byId(i).title+'" (mínimo R$ 0,99).'};np[i]=r2(v)});
 var oldB=D.bundles,oldP={};Object.keys(np).forEach(function(i){oldP[i]=byId(i).price;byId(i).price=np[i]});
 var L=bl(true).map(function(b){return Object.assign({},b)}),ex=false,
 nb={id:bEd.id||('b_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)),title:t.slice(0,80),desc:String(bEd.desc||'').replace(/[<>]/g,'').trim().slice(0,200),price:r2(p),wids:ids,on:!!bEd.on,created:Date.now()};
 L.forEach(function(b,i){if(b.id===nb.id){nb.created=b.created||nb.created;L[i]=nb;ex=true}});if(!ex)L.unshift(nb);
 D.bundles=L;
 try{await commit()}catch(e){D.bundles=oldB;Object.keys(oldP).forEach(function(i){byId(i).price=oldP[i]});throw e}
 try{logAct('bundle_saved',(ex?'Pacote atualizado: ':'Pacote criado: ')+nb.title,nb.id)}catch(e){}
 bEd=null},'Pacote salvo ✓ Já aparece no site.')}

function bindPk(p){
 p.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-pk-a],[data-pk-f],[data-pk-d]');if(!t)return;
  if(t.dataset.pkF!==undefined){if(bEd){bEd.f=t.dataset.pkF;edRefresh(p,'list')}return}
  if(t.dataset.pkD!==undefined){if(bEd){var s=edCalc().sum;if(s>0){bEd.price=String(Math.max(0.99,r2(s*(1-num(t.dataset.pkD)/100))));var pi=p.querySelector('#pkp');if(pi)pi.value=bEd.price;edRefresh(p,'sum')}}return}
  var a=t.dataset.pkA,id=t.dataset.id;
  if(a==='new'){bEd=edNew([]);bDel=null;pkPaint(p)}
  else if(a==='edit'){var b=bget(id);if(b){bEd=edNew(b.wids.filter(function(i){return !!byId(i)}),b);pkPaint(p)}}
  else if(a==='cancel'){bEd=null;pkPaint(p)}
  else if(a==='del'){bDel=id;pkPaint(p)}
  else if(a==='delno'){bDel=null;pkPaint(p)}
  else if(a==='delok'){bDel=null;pkMutate(function(L){return L.filter(function(x){return x.id!==id})},'Pacote excluído ✓ Quem já comprou continua com acesso.')}
  else if(a==='toggle'){pkMutate(function(L){L.forEach(function(x){if(x.id===id)x.on=(x.on===false)})},'Pronto ✓')}
  else if(a==='more'){if(bEd){bEd.n+=60;edRefresh(p,'list')}}
  else if(a==='save'){if(bEd)edSave()}});
 p.addEventListener('input',function(e){var t=e.target;if(!bEd||!t)return;
  if(t.id==='pkt')bEd.title=t.value;else if(t.id==='pkd')bEd.desc=t.value;else if(t.id==='pkp'){bEd.price=t.value;edRefresh(p,'sum')}
  else if(t.id==='pkq'){bEd.q=t.value;edRefresh(p,'list')}else if(t.dataset&&t.dataset.pp!==undefined){bEd.pr[t.dataset.pp]=t.value;edRefresh(p,'sum')}});
 p.addEventListener('change',function(e){var t=e.target;if(!bEd||!t)return;
  if(t.id==='pko')bEd.on=t.checked;else if(t.id==='pkc'){bEd.c=t.value;edRefresh(p,'list')}
  else if(t.dataset&&t.dataset.pe!==undefined){var id=t.dataset.pe,i=bEd.wids.indexOf(id);if(t.checked&&i<0)bEd.wids.push(id);else if(!t.checked&&i>-1)bEd.wids.splice(i,1);edRefresh(p,'both');var nb=p.querySelector('[data-pe="'+id+'"]');if(nb&&nb.focus)nb.focus()}})}

var _ad=admin;
admin=function(v){_ad(v);try{pkAdmin(v)}catch(e){console.warn('[DarkWall] pacotes admin',e)}};
function pkAdmin(v){if(!user||!isAdmin)return;var rail=v.querySelector(':scope>.chk');
 if(rail&&!rail.querySelector('[data-v="p"]'))rail.insertAdjacentHTML('beforeend','<button class="chip '+(admT==='p'?'on':'')+'" data-m="t" data-v="p">📦 Pacotes</button>');
 var p=document.createElement('div');p.className='panel';p.id='dwpkp';p.style.display=admT==='p'?'':'none';v.appendChild(p);pkPaint(p);bindPk(p)}

var _mg=mgRefresh;
mgRefresh=function(){_mg();try{var bar=$('dwbk');if(bar&&!bar.querySelector('[data-pk-fs]'))bar.insertAdjacentHTML('beforeend','<button class="chip" type="button" data-pk-fs="1">📦 Criar pacote</button>')}catch(e){}};

/* ───────── cliques globais (vitrine, modal, admin) ───────── */
document.addEventListener('click',function(e){var t=e.target;if(!t||!t.closest)return;
 var c=t.closest('[data-pk]');if(c){pkOpen(c.dataset.pk);return}
 var w=t.closest('[data-pkw]');if(w){var pxe=$('pix');if(pxe)pxe.classList.remove('on');open(w.dataset.pkw);return}
 var o=t.closest('[data-pkopen]');if(o){try{closeModal()}catch(x){}pkOpen(o.dataset.pkopen);return}
 var fs=t.closest('[data-pk-fs]');if(fs){var ids=[].slice.call(document.querySelectorAll('.dwsel:checked')).map(function(x){return x.dataset.id});
  if(ids.length<2){say('Marque ao menos 2 wallpapers na lista para criar um pacote.');return}bEd=edNew(ids);bDel=null;admT='p';render();return}
 var d=t.closest('[data-dwl]');if(d){var k=d.dataset.dwl;
  if(k==='buyer'){var inp=$('oq');if(inp){inp.value=d.dataset.e||'';inp.dispatchEvent(new Event('input',{bubbles:true}));if(inp.scrollIntoView)inp.scrollIntoView({block:'center',behavior:'smooth'})}}
  else if(k==='link')linkOpen(d.dataset.c)}});
document.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.classList&&e.target.classList.contains('dwpk')){e.preventDefault();pkOpen(e.target.dataset.pk)}});

/* ───────── retomar compra de pacote após o login e abrir link #pacote=ID ───────── */
function resumeB(n){n=n||0;var a='';try{a=sessionStorage.getItem('dw_after')||''}catch(e){}if(!/^b_/.test(a)||!user)return;
 if(!bget(a)){if(n<20)setTimeout(function(){resumeB(n+1)},500);return}try{sessionStorage.removeItem('dw_after')}catch(e){}pkOpen(a)}
function hashB(n){n=n||0;var m=(location.hash||'').match(/^#pacote=([A-Za-z0-9_]+)$/);if(!m)return;if(!bget(m[1])){if(n<20)setTimeout(function(){hashB(n+1)},500);return}pkOpen(m[1])}
try{if(typeof sb!=='undefined'&&sb&&sb.auth)sb.auth.onAuthStateChange(function(ev,s){if((ev==='SIGNED_IN'||ev==='INITIAL_SESSION')&&s&&s.user)setTimeout(function(){resumeB(0)},900)})}catch(e){}
setTimeout(function(){hashB(0);resumeB(0)},800);
try{if(items&&items.length)render()}catch(e){}
})();
