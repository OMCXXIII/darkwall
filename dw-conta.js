/* DarkWall · app Android: login e compras dentro do app
   O login abre no navegador, volta ao app por darkwall://auth e a sessão fica no app.
   Ao voltar do pagamento, as compras são atualizadas. Carregado depois dos scripts do site. */
(function(){
var C=window.Capacitor;
if(!C||!C.isNativePlatform||!C.isNativePlatform()||typeof sb==='undefined'||!sb)return;
var App=C.Plugins.App||C.registerPlugin('App'),Browser=C.Plugins.Browser||C.registerPlugin('Browser');
var RET='darkwall://auth',A=sb.auth;

/* login: o endereço de retorno passa a ser o do app e o navegador abre fora do WebView */
var oauth0=A.signInWithOAuth.bind(A),otp0=A.signInWithOtp.bind(A);
A.signInWithOAuth=async function(args){
 var o=Object.assign({},args.options||{},{redirectTo:RET,skipBrowserRedirect:true});
 var r=await oauth0(Object.assign({},args,{options:o}));
 if(r&&r.data&&r.data.url)await Browser.open({url:r.data.url});
 return r};
A.signInWithOtp=function(args){
 var o=Object.assign({},args.options||{},{emailRedirectTo:RET});
 return otp0(Object.assign({},args,{options:o}))};

/* volta do navegador: troca o código recebido pela sessão do usuário */
App.addListener('appUrlOpen',async function(e){
 var u=(e&&e.url)||'';if(u.indexOf('darkwall://')!==0)return;
 try{var p=Browser.close();if(p&&p.catch)p.catch(function(){})}catch(x){}
 var s=u.indexOf('?')>-1?u.slice(u.indexOf('?')+1).split('#')[0]:'',q=new URLSearchParams(s),
 err=q.get('error_description');
 if(err){alert('Login falhou: '+err.replace(/\+/g,' '));return}
 var code=q.get('code');if(!code)return;
 var r=await sb.auth.exchangeCodeForSession(code);
 if(r.error){alert('Não foi possível entrar: '+r.error.message);return}
 var px=document.getElementById('pix');if(px)px.classList.remove('on')});

/* volta do pagamento (ou de qualquer outro app): atualiza as compras da conta */
var busy=false,last='';
async function refresh(){
 if(busy||typeof user==='undefined'||!user)return;busy=true;
 try{
  var r=await fn('order-access',{action:'my_orders'}),L=r.orders||[],
  rel=L.filter(function(o){return o.status==='released'}).map(function(o){return o.wid}),
  ref=L.filter(function(o){return o.status==='refunded'}).map(function(o){return o.wid});
  owned=Array.from(new Set(owned.concat(rel))).filter(function(i){return rel.indexOf(i)>-1||ref.indexOf(i)<0});
  ls.set('dw_owned',owned);
  var sig=owned.slice().sort().join(',');
  if(sig!==last){last=sig;render()}
 }catch(x){}
 busy=false}
App.addListener('appStateChange',function(s){
 if(s&&s.isActive){refresh();setTimeout(refresh,5000);setTimeout(refresh,15000)}});
})();
