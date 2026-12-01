/* DarkWall · módulo de contas (login social + compras na conta + compradores no admin)
   Carregar DEPOIS do script principal do index.html. Não altera nenhuma linha dele. */
(function(){
function dwErr(m){const d=document.createElement('div');d.style.cssText='position:fixed;left:8px;right:8px;top:8px;z-index:99;background:#3a1d1d;border:1px solid #7a3030;color:#ffd7d7;border-radius:12px;padding:10px 12px;font:13px system-ui,sans-serif';d.textContent='Módulo de contas: '+m;document.body.appendChild(d);console.warn('[DarkWall]',m)}
function start(){
if(typeof sb==='undefined'||!sb){dwErr('Supabase não iniciou (confira SB_URL e SB_KEY no index).');return}
console.info('[DarkWall] módulo de contas ativo');
const tok=async()=>{try{const g=await sb.auth.getSession();return g.data.session&&g.data.session.access_token}catch(e){return null}};
let buyers=[],ordQ='';

/* 1) Toda chamada às funções do servidor leva o JWT da conta quando há login */
const _fn=fn;
fn=async function(name,body,jwt){if(!jwt&&user)jwt=await tok();return _fn(name,body,jwt)};

/* 2) Compras vêm do banco (por conta), não do aparelho */
async function syncOwned(){
  if(!user)return;
  const r=await sb.from('orders').select('wid').eq('user_id',user.id).eq('status','released');
  if(r.error)return;
  owned=[...new Set(r.data.map(o=>o.wid))];ls.set('dw_owned',owned)}
async function claimLocal(){
  const m=ls.get('dw_orders',{});let ch=false;
  for(const c of Object.keys(m)){
    if(m[c].cl||!m[c].tok)continue;
    try{await fn('order-access',{action:'claim',code:c,token:m[c].tok});m[c].cl=1;ch=true}catch(e){}}
  if(ch)ls.set('dw_orders',m)}
async function afterLogin(){
  try{await claimLocal();await syncOwned()}catch(e){}
  if(items.length)render()}
function resume(n){
  n=n||0;let a='';try{a=sessionStorage.getItem('dw_after')||''}catch(e){}
  if(!a)return;
  const w=all().find(x=>x.id===a);
  if(!w){if(n<20)setTimeout(()=>resume(n+1),500);return}
  try{sessionStorage.removeItem('dw_after')}catch(e){}
  if(!unl(w))buyOpen(w)}

const _ca=checkAdmin;
checkAdmin=async function(){await _ca();if(user){try{await claimLocal();await syncOwned()}catch(e){}}};

sb.auth.onAuthStateChange((ev,s)=>{
  if(ev==='SIGNED_IN'&&s&&s.user){setTimeout(async()=>{user=s.user;await afterLogin();resume()},0)}
  if(ev==='SIGNED_OUT'){setTimeout(()=>{owned=[];ls.set('dw_owned',[])},0)}});

/* 3) Login (Google, Facebook, link por e-mail) */
async function oauth(p,wid){
  try{sessionStorage.setItem('dw_after',wid||'')}catch(e){}
  const r=await sb.auth.signInWithOAuth({provider:p,options:{redirectTo:location.origin+location.pathname}});
  if(r.error)alert('Não foi possível entrar: '+r.error.message)}
function loginOpen(w){
  const el=$('pix'),close=()=>el.classList.remove('on');
  el.innerHTML=`<div class='panel' style='max-width:340px;width:100%;text-align:center'><b>Entre para continuar</b><p class='sub'>Sua conta guarda suas compras: troque de celular e elas continuam aqui.</p><button class='btn gold' id='lg' style='width:100%;margin:4px 0'>Continuar com Google</button><button class='btn' id='lf' style='width:100%;margin:4px 0'>Continuar com Facebook</button><input id='le' type='email' autocomplete='email' placeholder='ou receba um link por e-mail' style='width:100%;box-sizing:border-box'><button class='btn' id='lm' style='width:100%;margin:4px 0'>Enviar link</button><p class='sub' id='ls2' role='status'></p><button class='btn' id='lx'>Fechar</button></div>`;
  el.classList.add('on');
  $('lx').onclick=close;
  $('lg').onclick=()=>oauth('google',w&&w.id);
  $('lf').onclick=()=>oauth('facebook',w&&w.id);
  $('lm').onclick=async()=>{
    const e=$('le').value.trim();
    if(!/^\S+@\S+\.\S+$/.test(e)){$('ls2').textContent='E-mail inválido.';return}
    try{sessionStorage.setItem('dw_after',w?w.id:'')}catch(x){}
    const r=await sb.auth.signInWithOtp({email:e,options:{emailRedirectTo:location.origin+location.pathname}});
    $('ls2').textContent=r.error?('Erro: '+r.error.message):'Link enviado ✓ Abra o e-mail neste aparelho.'}}

/* 3b) Botão fixo no topo: Entrar / Minha conta */
function acct(){
  let b=$('dwacc');
  if(!b){b=document.createElement('button');b.id='dwacc';b.className='chip';
    b.style.cssText='position:fixed;top:calc(8px + env(safe-area-inset-top,0px));right:12px;z-index:16';
    document.body.appendChild(b)}
  b.textContent=user?'👤 Minha conta':'Entrar';
  b.onclick=()=>{if(user){tab='pro';render()}else loginOpen()}}
const _nav=nav;
nav=function(){_nav();acct()};
acct();
window.dwLogin=loginOpen;

/* 4) Exigir login antes de pagar */
$('md').onclick=()=>{if(!unl(cur)){user?buyOpen(cur):loginOpen(cur)}else download(cur)};
const _px=pixOpen;
pixOpen=function(w){if(!user)return loginOpen(w);return _px(w)};
const _bo=buyOpen;
buyOpen=function(w){
  if(!user)return loginOpen(w);
  _bo(w);
  const e=$('be');if(e){e.value=user.email||'';e.style.display='none'}};

/* 5) Download pela conta */
dlUrl=async function(w){
  if(!w.premium||!w.priv)return w.url;
  if(!user)throw {message:'Entre na sua conta para baixar.'};
  return (await fn('order-access',{action:'download',wid:w.id})).url};

/* 6) Retorno do Mercado Pago em outro navegador/aparelho */
const _ro=retOpen;
retOpen=function(code){
  const m=ls.get('dw_orders',{});
  if(user&&!m[code]){
    fn('order-access',{action:'status',code})
      .then(r=>{m[code]={wid:r.wid,tok:'',at:Date.now(),st:r.status,cl:1};ls.set('dw_orders',m)})
      .catch(()=>{}).finally(()=>_ro(code))
  }else _ro(code)};

/* 7) Aba Compras: conta, entrar e sair */
const _shop=shop;
shop=function(v){
  _shop(v);
  const a=document.createElement('div');a.className='panel';
  a.innerHTML=user
    ?`<span class="sub">Conectado como <b>${esc(user.email||'conta')}</b></span> <button class="btn" id="dwo">Sair</button>`
    :`<b>Entre para guardar e recuperar suas compras</b><p class="sub">Troque de celular ou rede sem perder nada.</p><button class="btn gold" id="dwi">Entrar</button>`;
  v.insertBefore(a,v.firstChild);
  if($('dwi'))$('dwi').onclick=()=>loginOpen();
  if($('dwo'))$('dwo').onclick=async()=>{
    try{await sb.auth.signOut()}catch(e){}
    user=null;isAdmin=false;owner=location.hash==='#admin';orders=[];
    owned=[];ls.set('dw_owned',[]);ls.set('dw_orders',{});
    render()}};

/* 8) Admin: quem comprou */
const _lo=loadOrders;
loadOrders=async function(){
  await _lo();
  try{const b=await sb.from('buyers').select('*').order('total',{ascending:false}).limit(300);buyers=b.error?[]:(b.data||[])}catch(e){buyers=[]}};
const _or=ordRow;
ordRow=function(o){
  if(ordQ&&!((o.code+' '+(o.title||'')+' '+(o.buyer_email||'')+' '+(o.buyer_name||'')).toLowerCase().includes(ordQ)))return '';
  const who=o.buyer_name||o.buyer_email||(o.user_id?'conta':'sem conta (legado)');
  return _or(o).replace('<small class="sub">','<small class="sub">👤 '+esc(who)+' · ')};
const _oh=ordHtml;
ordHtml=function(){
  const top=buyers.filter(b=>+b.pedidos>0).slice(0,8);
  return `<input id="oq" type="search" placeholder="🔍 Buscar por e-mail, nome ou código do pedido" value="${esc(ordQ)}" style="width:100%;box-sizing:border-box;margin:4px 0">
  <b>👥 Compradores</b><p class="sub">${buyers.length} conta(s) cadastrada(s) · ${buyers.filter(b=>+b.pedidos>0).length} com compra</p>
  ${top.length?top.map(b=>`<div class="row"><span>${esc(b.name||'—')} · ${esc(b.email||'sem e-mail')} <span class="bdg">${esc(b.provider||'')}</span></span><span class="sub">${b.pedidos} pedido(s) · ${brl(+b.total)}</span></div>`).join(''):'<p class="sub">Nenhum comprador com pagamento ainda.</p>'}`+_oh()};
const _ad=admin;
admin=function(v){
  _ad(v);
  v.onchange=e=>{if(e.target&&e.target.id==='oq'){ordQ=e.target.value.trim().toLowerCase();admin(v)}}};
if(user)afterLogin();
}
const go=()=>{try{start()}catch(e){console.error(e);dwErr((e&&e.message)||'erro ao iniciar')}};
if(typeof sb!=='undefined'&&sb)go();
else window.addEventListener('load',()=>setTimeout(()=>{if(typeof sb!=='undefined')go();else dwErr('o script principal do index não foi encontrado. Coloque a tag do darkwall-conta.js DEPOIS do script principal.')},300));
})();
