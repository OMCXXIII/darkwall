/* DarkWall · filtro em chips + botões "Baixar app Android" e "Parceiros"
   Carregado por último. Correções de layout feitas aqui (sem mexer no index.html):
   - O filtro (#dwfl) voltou a ser uma fileira de chips, sem miniaturas.
   - Filtro e botões só aparecem na aba Início (antes invadiam Admin e o painel do usuário).
   - Ordem: filtro -> [Baixar app] [Parceiros] -> conteúdo. No app, só "Parceiros" (o app já está instalado).
   - Admin: cada painel agora é ligado à sua aba (Conteúdo/Vendas/Desempenho/Config) pelo TÍTULO, não pela posição.
     Antes, o painel "Partners · Administração" deslocou as posições e o "Gerenciar wallpapers" ficou visível em todas as abas. */
(function(){
var APP=!!window.Capacitor;
var APK='https://github.com/OMCXXIII/darkwall/releases/latest/download/darkwall.apk';
var view=document.getElementById('view');if(!view)return;

/* ───────── estilo ───────── */
var st=document.createElement('style');st.id='dwlay-css';
st.textContent='html.dw-nothome #dwfl,html.dw-nothome #dwapp-wrap{display:none!important}'
+'#dwfl #dwcatfilter.dw-filter-grid{display:flex;flex-wrap:nowrap;gap:8px;overflow-x:auto;overflow-y:hidden;width:100%;padding:2px 2px 8px;box-sizing:border-box;scrollbar-width:none;-webkit-overflow-scrolling:touch}'
+'#dwfl #dwcatfilter.dw-filter-grid::-webkit-scrollbar{display:none}'
+'#dwfl .dw-filter-tile{flex:0 0 auto;flex-direction:row;align-items:center;justify-content:center;gap:6px;min-width:0;min-height:40px;padding:8px 14px;border:1px solid var(--dw-line,#252c3a);border-radius:99px;background:var(--dw-surface,#10141b)!important;background-image:none!important;color:var(--dw-text,#fff);white-space:nowrap;box-shadow:none}'
+'#dwfl .dw-filter-tile::before{display:none}'
+'#dwfl .dw-filter-tile span{font-size:13px;font-weight:650;color:inherit;text-shadow:none}'
+'#dwfl .dw-filter-tile small{font-size:11px;font-weight:500;color:var(--dw-muted,#9aa3b2);text-shadow:none}'
+'#dwfl .dw-filter-tile.on{border:1px solid var(--dw-accent,#00d8ff);background:color-mix(in srgb,var(--dw-accent,#00d8ff) 14%,var(--dw-surface,#10141b))!important;box-shadow:none}'
+'#dwfl .dw-filter-tile.on span{color:var(--dw-accent,#00d8ff)}';
document.head.appendChild(st);

/* ───────── botões ───────── */
var wrap=document.createElement('div');
wrap.id='dwapp-wrap';
wrap.innerHTML=(APP?'':'<button type="button" class="chip" id="dwapp-open" aria-haspopup="dialog">📱 Baixar app Android</button>')
+'<button type="button" class="chip" id="dwpartner-entry" aria-label="Parceiros">◈ Parceiros</button>'
+'<div id="dwpartner-note" role="note">Ganhe até 30% de comissão por venda de wallpaper</div>';
wrap.querySelector('#dwpartner-entry').addEventListener('click',function(){window.dispatchEvent(new CustomEvent('dw:partners'))});

/* posição e visibilidade: logo abaixo do filtro, só no Início */
function place(){
 var ref=document.getElementById('dwfl')||document.getElementById('cats');
 if(ref&&ref.parentNode){if(ref.nextElementSibling!==wrap)ref.insertAdjacentElement('afterend',wrap)}
 else if(wrap.nextElementSibling!==view)view.parentNode.insertBefore(wrap,view);
 var home=(typeof tab==='undefined')||tab==='home';
 document.documentElement.classList.toggle('dw-nothome',!home)}
if(typeof renderMain==='function'){var _rm=renderMain;renderMain=function(){var r=_rm.apply(this,arguments);try{place()}catch(e){console.warn('[DarkWall] layout',e)}return r}}
place();

/* ───────── diálogo do app (só no site) ───────── */
if(!APP){
 var bg=document.createElement('div');
 bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-labelledby','dwapt');
 bg.style.cssText='position:fixed;inset:0;z-index:60;display:none;overflow:auto;padding:16px;background:rgba(4,5,8,.9)';
 bg.innerHTML='<div class="panel" style="max-width:360px;margin:8vh auto 0">'
 +'<b id="dwapt">App DarkWall para Android</b>'
 +'<p class="sub" style="margin:10px 0">Para o wallpaper animado continuar se mexendo no fundo do celular, use o nosso app. O site sozinho não consegue aplicar esse fundo animado.</p>'
 +'<p class="sub">O app está em fase de teste e ainda não é oficial: é distribuído fora da Play Store, só funciona em Android e pode ter falhas. O Android vai pedir permissão para instalar.</p>'
 +'<p class="sub">Depois de baixar, abra o arquivo darkwall.apk e siga a confirmação de instalação do Android.</p>'
 +'<label style="display:flex;gap:8px;align-items:flex-start;margin:12px 0"><input type="checkbox" id="dwapok" style="width:20px;height:20px;margin:0;flex:none"> <span>Li e concordo em instalar um app em fase de teste.</span></label>'
 +'<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn gold" id="dwapgo" disabled>Baixar</button><button type="button" class="btn" id="dwapx">Fechar</button></div></div>';
 document.body.appendChild(bg);
 var abre=wrap.querySelector('#dwapp-open'),ok=bg.querySelector('#dwapok'),go=bg.querySelector('#dwapgo'),x=bg.querySelector('#dwapx');
 function marca(){go.disabled=!ok.checked;go.style.opacity=ok.checked?'1':'.45'}
 function fecha(){bg.style.display='none';abre.focus()}
 abre.onclick=function(){ok.checked=false;marca();bg.style.display='block';x.focus()};
 ok.onchange=marca;
 x.onclick=fecha;
 bg.onclick=function(e){if(e.target===bg)fecha()};
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&bg.style.display==='block')fecha()});
 go.onclick=function(){if(!ok.checked)return;location.href=APK;fecha()};
 marca();
}
})();

/* ───────── admin: abas por título do painel (não por posição) ───────── */
(function(){
if(typeof admLayout!=='function'||typeof mgRefresh!=='function'){console.warn('[DarkWall] admin: módulos base não encontrados');return}
var ABAS=[[/^Destaques e novidades/,'w'],[/^Adicionar wallpaper/,'w'],[/Tráfego do site/,'t'],[/Engajamento/,'t'],[/Mais vendidos/,'t'],[/Vendas e hist/,'v'],[/DarkWall Partners/,'c'],[/Mercado Pago/,'c'],[/Categorias/,'w'],[/^Gerenciar wallpapers/,'w']];
function titulo(p){var b=p.querySelector('b');return b?b.textContent.trim():''}
function aba(p){var t=titulo(p);for(var i=0;i<ABAS.length;i++)if(ABAS[i][0].test(t))return ABAS[i][1];return null}
admLayout=function(v){
 var P=[].slice.call(v.querySelectorAll(':scope>.panel')),ger=null,prim=null;
 P.forEach(function(p){var k=aba(p);
  if(k){p.style.display=k===admT?'':'none';if(!prim)prim=p}
  if(/^Gerenciar wallpapers/.test(titulo(p)))ger=p});
 var tb=document.createElement('div');tb.className='chk';
 tb.innerHTML=[['w','🖼 Conteúdo'],['v','💰 Vendas'+(pend()?' ('+pend()+')':'')],['t','📊 Desempenho'],['c','⚙ Config']].map(function(a){return '<button class="chip '+(admT===a[0]?'on':'')+'" data-m="t" data-v="'+a[0]+'">'+a[1]+'</button>'}).join('');
 if(prim){v.insertBefore(tb,prim);if(ger)v.insertBefore(ger,prim)}else v.appendChild(tb);
 var mq=$('mq');if(mq)mq.oninput=function(e){admQ=e.target.value;admN=24;mgRefresh()};
 mgRefresh()};
try{if(tab==='adm'&&typeof render==='function')render()}catch(e){}
})();
