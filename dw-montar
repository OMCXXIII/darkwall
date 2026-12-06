/* DarkWall · Monte seu pacote (pacote personalizado com desconto progressivo)
   Módulo aditivo, carregado DEPOIS de dw-pacotes.js:  <script src="dw-montar.js"></script>
   - O cliente escolhe de 3 a 30 wallpapers premium; o desconto sobe com a quantidade.
   - Faixas padrão: 3→10% · 4→15% · 5→20% · 6→25% · 7→30% · (8 e 9 ficam em 30%) · 10 ou mais→50%.
     Para mudar sem mexer no código, grave D.tiers no catálogo: [{n:3,pct:10},...].
   - O que aparece aqui é só prévia. O servidor (create-payment, wid "custom") recalcula preço e desconto
     a partir do catálogo e grava os wallpapers no pedido (coluna items), igual aos pacotes fixos. */
(function(){
var REQ=[typeof $,typeof esc,typeof all,typeof price,typeof brl,typeof fn,typeof buyOpen,typeof renderMain,typeof bg,typeof D,typeof owned,typeof ls];
if(REQ.indexOf('undefined')>-1){console.warn('[DarkWall] montar: módulos base não encontrados');return}

var MIN=3,MAX=30,KEY='dw_custom';
var T0=[{n:3,pct:10},{n:4,pct:15},{n:5,pct:20},{n:6,pct:25},{n:7,pct:30},{n:10,pct:50}];
var SEL=[],CUR=null,fq='',fc='Todas',box=null;

/* ───────── faixas e cálculo (mesma conta do servidor: centavos inteiros) ───────── */
function tiers(){var t=D&&D.tiers;if(Array.isArray(t)){var ok=t.filter(function(x){return x&&x.n>=MIN&&x.n<=MAX&&+x.pct>0&&+x.pct<=90}).map(function(x){return{n:Math.floor(x.n),pct:Math.round(+x.pct)}}).sort(function(a,b){return a.n-b.n});if(ok.length)return ok}return T0}
function pctFor(n){return tiers().reduce(function(p,t){return n>=t.n?t.pct:p},0)}
function nextTier(n){var t=tiers().filter(function(x){return x.n>n})[0];return t?{n:t.n,pct:t.pct,need:t.n-n}:null}
function byId(id){return all().find(function(w){return w.id===id})}
function pool(){return all().filter(function(w){return w.premium&&owned.indexOf(w.id)<0})}
function calc(ids){var s=0,n=0;ids.forEach(function(id){var w=byId(id);if(w&&w.premium){n++;s+=Math.round(price(w)*100)}});var p=pctFor(n),t=Math.round(s*(100-p)/100);return{n:n,pct:p,sum:s/100,total:t/100,save:(s-t)/100,next:nextTier(n)}}
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16)}
function save(){try{sessionStorage.setItem(KEY,JSON.stringify(SEL))}catch(e){}}
function load(){try{var a=JSON.parse(sessionStorage.getItem(KEY)||'[]');if(Array.isArray(a))SEL=a.filter(function(i){return typeof i==='string'}).slice(0,MAX)}catch(e){}}
function clean(){var ok={};pool().forEach(function(w){ok[w.id]=1});SEL=SEL.filter(function(i){return ok[i]})}

/* ───────── estilo ───────── */
var st=document.createElement('style');st.id='dwmk-css';
st.textContent='.dwmk-card{background:var(--dw-surface,var(--card));border:1px solid var(--dw-premium,var(--gold));border-radius:18px;padding:14px 16px;display:flex;flex-direction:column;gap:8px}.dwmk-card b{font-size:16px}'
+'.dwmk-l{display:flex;flex-wrap:wrap;gap:6px}.dwmk-l span{font-size:11px;font-weight:700;padding:3px 9px;border-radius:99px;border:1px solid var(--line);color:var(--mut)}.dwmk-l span.on{background:var(--dw-premium,var(--gold));border-color:var(--dw-premium,var(--gold));color:#111}'
+'#dwmk{position:fixed;inset:0;z-index:41;background:rgba(4,5,8,.92);display:flex;justify-content:center;padding:0;box-sizing:border-box}'
+'#dwmk .dwmkp{width:min(100%,760px);height:100%;margin:0 auto;display:flex;flex-direction:column;background:var(--dw-surface,var(--card));padding:14px 14px 0;box-sizing:border-box;overflow:hidden}'
+'.dwmk-h{display:flex;align-items:center;justify-content:space-between;gap:8px}.dwmk-h b{font-size:17px}'
+'#dwmk input[type=search]{display:block;width:100%;box-sizing:border-box;min-height:44px;font-size:16px;margin:8px 0 4px}'
+'.dwmk-c{display:flex;gap:6px;overflow-x:auto;padding:4px 0;scrollbar-width:none}.dwmk-c::-webkit-scrollbar{display:none}.dwmk-c button{flex:none;border:1px solid var(--line);background:transparent;color:var(--tx);border-radius:99px;padding:6px 12px;font-size:13px}.dwmk-c button.on{background:var(--dw-accent,var(--gold));border-color:var(--dw-accent,var(--gold));color:#111}'
+'.dwmk-g{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-content:start;padding:8px 0}@media(min-width:560px){.dwmk-g{grid-template-columns:repeat(4,1fr)}}'
+'.dwmk-g button{position:relative;aspect-ratio:9/16;border:2px solid var(--line);border-radius:12px;background:var(--bg) center/cover no-repeat;padding:0;overflow:hidden;cursor:pointer}'
+'.dwmk-g button span{position:absolute;left:4px;right:4px;bottom:4px;font-size:11px;font-weight:700;text-align:center;background:rgba(8,9,13,.78);border-radius:99px;padding:2px 0;color:#fff}'
+'.dwmk-g button i{position:absolute;top:6px;right:6px;width:24px;height:24px;border-radius:50%;background:rgba(8,9,13,.6);border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:14px;font-weight:800;color:#111}'
+'.dwmk-g button.on{border-color:var(--dw-premium,var(--gold));box-shadow:0 0 0 2px var(--dw-premium,var(--gold)) inset}.dwmk-g button.on i{background:var(--dw-premium,var(--gold));border-color:var(--dw-premium,var(--gold))}'
+'.dwmk-f{padding:10px 0 calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);display:flex;flex-direction:column;gap:6px;background:var(--dw-surface,var(--card))}'
+'.dwmk-f .r{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}.dwmk-f s{color:var(--mut);font-size:13px}.dwmk-f strong{font-size:22px;color:var(--dw-premium,var(--gold));font-weight:650}'
+'.dwmk-f em{font-style:normal;font-size:12px;font-weight:800;color:#0a1a10;background:var(--dw-ok,#38c98a);border-radius:99px;padding:2px 9px;margin-left:6px}'
+'.dwmk-f .go{display:flex;gap:8px}.dwmk-f .go .btn{min-height:46px}.dwmk-f .go .gold{flex:1}.dwmk-f .go .btn[disabled]{opacity:.45;cursor:not-allowed}.dwmk-f .hint{font-size:12px;color:var(--mut);margin:0}.dwmk-f .hint b{color:var(--dw-ok,#38c98a)}';
document.head.appendChild(st);

/* ───────── servidor: manda a lista de wallpapers escolhidos (o preço NÃO vai) ───────── */
var _fn=fn;
fn=async function(name,body,jwt){
 if(name==='create-payment'&&body&&!body.ping&&CUR&&body.wid===CUR.id)body=Object.assign({},body,{wid:'custom',wids:CUR.wids.slice()});
 return _fn(name,body,jwt)};

/* ───────── vitrine: cartão "Monte seu pacote" ───────── */
var _rm=renderMain;
renderMain=function(){_rm();try{decor()}catch(e){console.warn('[DarkWall] montar',e)}};
function ladder(n){return tiers().map(function(t,i,a){var on=n>=t.n&&(i===a.length-1||n<a[i+1].n);return'<span class="'+(on?'on':'')+'">'+t.n+(i===a.length-1?'+':'')+' → −'+t.pct+'%</span>'}).join('')}
function decor(){var v=$('view');if(!v)return;
 if(tab==='home'&&cat==='Todas'&&!q&&(lib==='all'||lib==='pro')&&pool().length>=MIN&&!v.querySelector('#dwmks')){
  var top=tiers()[tiers().length-1],h='<div class="sec" id="dwmks"><div class="eyebrow">🎛️ Monte o seu</div><div class="dwmk-card"><b>Escolha os wallpapers e ganhe até '+top.pct+'% de desconto</b><div class="dwmk-l">'+ladder(0)+'</div><button class="btn gold" type="button" data-mk="open">Montar meu pacote</button></div></div>',
   p=v.querySelector('#dwpks'),f=v.querySelector('.sec');
  if(p)p.insertAdjacentHTML('afterend',h);else if(lib==='pro'||!f)v.insertAdjacentHTML('afterbegin',h);else f.insertAdjacentHTML('afterend',h)}
 if(tab==='pro'&&user){var m=ls.get('dw_orders',{});
  v.querySelectorAll('.dwo').forEach(function(r){var bt=r.querySelector('b'),code=bt?bt.textContent.trim():'',o=m[code];
   if(o&&/^c_/.test(String(o.wid))){var sp=r.querySelector('span');if(sp)sp.innerHTML='<b>'+esc(code)+'</b> · 📦 Pacote personalizado<br><small class="sub">'+(o.at?esc(fmt(o.at)):'')+'</small>'}})}}

/* ───────── construtor ───────── */
function cats(){var s={};pool().forEach(function(w){catsOf(w).forEach(function(c){if(c)s[c]=1})});return['Todas'].concat(Object.keys(s))}
function gridHtml(){var s=fq.trim().toLowerCase(),L=pool().filter(function(w){return(fc==='Todas'||catsOf(w).indexOf(fc)>-1)&&(!s||String(w.title||'').toLowerCase().indexOf(s)>-1)});
 if(!L.length)return'<p class="sub" style="grid-column:1/-1">Nenhum wallpaper encontrado.</p>';
 return L.map(function(w){var on=SEL.indexOf(w.id)>-1;return'<button type="button" class="'+(on?'on':'')+'" data-mkw="'+esc(w.id)+'" aria-pressed="'+on+'" aria-label="'+esc(w.title)+' '+esc(brl(price(w)))+'" style="'+bg(w.thumb?{url:w.thumb}:w)+'"><i>'+(on?'✓':'')+'</i><span>'+esc(brl(price(w)))+'</span></button>'}).join('')}
function footHtml(){var c=calc(SEL),ok=c.n>=MIN,hint;
 if(!c.n)hint='Toque nos wallpapers para escolher. Mínimo de '+MIN+'.';
 else if(!ok)hint='Escolha mais <b>'+(MIN-c.n)+'</b> para ganhar <b>'+pctFor(MIN)+'%</b> de desconto.';
 else if(c.next)hint='Adicione mais <b>'+c.next.need+'</b> e o desconto sobe para <b>'+c.next.pct+'%</b>.';
 else hint='Desconto máximo aplicado ✓';
 if(c.n>=MAX)hint='Limite de '+MAX+' wallpapers por pacote.';
 return'<div class="r"><span>'+c.n+(c.n===1?' escolhido':' escolhidos')+'</span><span>'+(c.pct?'<s>'+esc(brl(c.sum))+'</s> ':'')+'<strong>'+esc(brl(ok?c.total:c.sum))+'</strong>'+(c.pct?'<em>−'+c.pct+'%</em>':'')+'</span></div><div class="dwmk-l">'+ladder(c.n)+'</div><p class="hint">'+hint+'</p><div class="go"><button class="btn" type="button" data-mk="clear"'+(c.n?'':' disabled')+'>Limpar</button><button class="btn gold" type="button" data-mk="buy"'+(ok?'':' disabled')+'>'+(ok?'Comprar pacote · '+esc(brl(c.total)):'Escolha ao menos '+MIN)+'</button></div>'}
function paintFoot(){var f=$('mkf');if(f)f.innerHTML=footHtml()}
function paintGrid(){var g=$('mkg');if(g)g.innerHTML=gridHtml()}
function openB(){load();clean();closeB();fq='';fc='Todas';
 box=document.createElement('div');box.id='dwmk';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Monte seu pacote');
 box.innerHTML='<div class="panel dwmkp"><div class="dwmk-h"><b>🎛️ Monte seu pacote</b><button class="btn" type="button" data-mk="x" aria-label="Fechar">✕</button></div><p class="sub" style="margin:4px 0">Escolha de '+MIN+' a '+MAX+' wallpapers premium. Quanto mais, maior o desconto, e cada um vale para sempre na sua conta.</p><input id="mkq" type="search" placeholder="Buscar wallpaper" autocomplete="off"><div class="dwmk-c" id="mkc">'+cats().map(function(c){return'<button type="button" data-mkc="'+esc(c)+'" class="'+(c===fc?'on':'')+'">'+esc(c)+'</button>'}).join('')+'</div><div class="dwmk-g" id="mkg">'+gridHtml()+'</div><div class="dwmk-f" id="mkf">'+footHtml()+'</div></div>';
 document.body.appendChild(box);document.documentElement.style.overflow='hidden';
 $('mkq').addEventListener('input',function(e){fq=e.target.value;paintGrid()});
 box.addEventListener('click',onBox)}
function closeB(){if(box){box.remove();box=null}document.documentElement.style.overflow=''}
function onBox(e){var t=e.target&&e.target.closest?e.target:null;if(!t)return;
 var w=t.closest('[data-mkw]');if(w){var id=w.dataset.mkw,i=SEL.indexOf(id);
  if(i>-1)SEL.splice(i,1);else if(SEL.length<MAX)SEL.push(id);else{paintFoot();return}
  var on=SEL.indexOf(id)>-1;w.classList.toggle('on',on);w.setAttribute('aria-pressed',on);w.querySelector('i').textContent=on?'✓':'';save();paintFoot();return}
 var c=t.closest('[data-mkc]');if(c){fc=c.dataset.mkc;[].forEach.call(box.querySelectorAll('[data-mkc]'),function(b){b.classList.toggle('on',b.dataset.mkc===fc)});paintGrid();return}
 var a=t.closest('[data-mk]');if(!a)return;var k=a.dataset.mk;
 if(k==='x')closeB();
 else if(k==='clear'){SEL=[];save();paintGrid();paintFoot()}
 else if(k==='buy')buy()}

/* ───────── compra ───────── */
function buy(){clean();var c=calc(SEL);if(c.n<MIN){paintGrid();paintFoot();return}
 var id='c_'+hash(SEL.slice().sort().join(',')),
  w={id:id,title:'Pacote personalizado · '+c.n+' wallpapers'+(c.pct?' (−'+c.pct+'%)':''),price:c.total,premium:true,custom:true,n:c.n,pct:c.pct,sum:c.sum};
 CUR={id:id,wids:SEL.slice()};save();
 if(!user){try{sessionStorage.setItem('dw_custom_back','1')}catch(e){}closeB();if(window.dwLogin)window.dwLogin(w);return}
 closeB();buyOpen(w)}
var _bo=buyOpen;
buyOpen=function(w){_bo(w);try{
 if(!w||!w.custom)return;var el=$('pix');if(!el)return;
 var ey=el.querySelector('.eyebrow');if(ey)ey.textContent='Pacote personalizado · '+w.n+' wallpapers';
 var sb2=el.querySelectorAll('.sub');for(var i=0;i<sb2.length;i++)if(/Acesso individual/.test(sb2[i].textContent))sb2[i].textContent='Todos os '+w.n+' wallpapers'+(w.pct?' · '+w.pct+'% de desconto (você economiza '+brl(w.sum-w.price)+')':'')+' · Pagamento único';
 var re=document.createElement('button');re.type='button';re.className='btn';re.style.cssText='width:100%;margin:4px 0';re.textContent='← Editar escolha';
 re.onclick=function(){el.classList.remove('on');openB()};var x=$('bx');if(x&&x.parentNode)x.parentNode.insertBefore(re,x)
}catch(e){console.warn('[DarkWall] montar',e)}};

/* ───────── cliques, teclado e retomada após o login ───────── */
document.addEventListener('click',function(e){var t=e.target;if(!t||!t.closest)return;var o=t.closest('[data-mk="open"]');if(o)openB()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&box)closeB()});
function back(n){n=n||0;var f='';try{f=sessionStorage.getItem('dw_custom_back')||''}catch(e){}if(!f||!user)return;
 if(!all().length){if(n<20)setTimeout(function(){back(n+1)},500);return}
 try{sessionStorage.removeItem('dw_custom_back');var a=sessionStorage.getItem('dw_after');if(/^c_/.test(a||''))sessionStorage.removeItem('dw_after')}catch(e){}
 openB()}
try{if(typeof sb!=='undefined'&&sb&&sb.auth)sb.auth.onAuthStateChange(function(ev,s){if((ev==='SIGNED_IN'||ev==='INITIAL_SESSION')&&s&&s.user)setTimeout(function(){back(0)},1100)})}catch(e){}
setTimeout(function(){back(0)},900);
try{if(items&&items.length)render()}catch(e){}
})();
