/* DarkWall · tráfego v2: sessões, visitantes únicos e origem. Aditivo: o contador antigo (dw_visit) continua. */
(function(){
if(typeof admin!=='function'){console.warn('[DarkWall] tráfego v2: base não encontrada');return}
function uid(){return crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,function(c){return(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16)})}
function guarda(st,k){try{var v=window[st].getItem(k);if(!v){v=uid();window[st].setItem(k,v)}return v}catch(e){return uid()}}
function registrar(){
 try{if(isAdmin||location.hash==='#admin'||localStorage.getItem('dw_adm_dev')||sessionStorage.getItem('dw_v2'))return}catch(e){}
 if(!sb)return;var q=new URLSearchParams(location.search),h=null;
 try{if(document.referrer)h=new URL(document.referrer).hostname}catch(e){}
 sb.rpc('dw_track_visit_v2',{p_visitor_id:guarda('localStorage','dw_vid'),p_session_id:guarda('sessionStorage','dw_sid'),p_source:srcOf(),p_medium:q.get('utm_medium'),p_campaign:q.get('utm_campaign'),p_content:q.get('utm_content'),p_referrer_host:h,p_landing_path:location.pathname})
 .then(function(r){if(r.error){console.warn('[DarkWall] tráfego v2',r.error.message);return}try{sessionStorage.setItem('dw_v2','1')}catch(e){}},function(){})}
setTimeout(registrar,3000);

var dados=null,quando=0,erro='',lendo=false;
function dia(d){return new Date(d).toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'})}
async function ler(){
 var todos=[],de=new Date(Date.now()-30*864e5).toISOString();
 for(var i=0;i<20;i++){var r=await sb.from('site_visit_events').select('visitor_id,source,campaign,landing_path,created_at').gte('created_at',de).order('created_at',{ascending:false}).range(i*1000,i*1000+999);
  if(r.error)throw r.error;todos=todos.concat(r.data);if(r.data.length<1000)break}
 return todos}
function unicos(L){return new Set(L.map(function(x){return x.visitor_id})).size}
function top(L,campo){var m={};L.forEach(function(x){var k=x[campo];if(k)(m[k]=m[k]||[]).push(x)});
 return Object.keys(m).sort(function(a,b){return m[b].length-m[a].length}).slice(0,8).map(function(k){
  return '<div class="row"><span>'+esc(k)+'</span><span class="sub">'+m[k].length+' sessões · '+unicos(m[k])+' visitantes</span></div>'}).join('')||'<p class="sub">Sem dados.</p>'}
function html(){
 var t='<b>🧭 Visitantes e origens · últimos 30 dias</b>';
 if(erro)return t+'<p class="sub">Não foi possível ler: '+esc(erro)+'</p>';
 if(!dados)return t+'<p class="sub">Carregando…</p>';
 var hoje=dia(Date.now()),ontem=dia(Date.now()-864e5),
 box=function(n,l){var L=dados.filter(function(x){return dia(x.created_at)>=dia(Date.now()-(n-1)*864e5)});return '<div><b>'+L.length+'</b>'+l+'<br><small class="sub">'+unicos(L)+' visitantes</small></div>'},
 O=dados.filter(function(x){return dia(x.created_at)===ontem}),c={};
 dados.forEach(function(x){c[x.visitor_id]=(c[x.visitor_id]||0)+1});
 var v=Object.keys(c),rec=v.filter(function(k){return c[k]>1}).length;
 return t+'<div class="stats dwt2">'+box(1,'Sessões hoje')+'<div><b>'+O.length+'</b>Ontem<br><small class="sub">'+unicos(O)+' visitantes</small></div>'+box(7,'7 dias')+box(30,'30 dias')+'</div>'
 +'<p class="sub">Uma visita só: '+(v.length-rec)+' · Voltaram: '+rec+'. Conta a partir da instalação; o quadro “Tráfego do site” guarda o histórico antigo, com outra contagem.</p>'
 +'<b>Origens</b>'+top(dados,'source')+'<b>Campanhas (utm_campaign)</b>'+top(dados,'campaign')+'<b>Páginas de entrada</b>'+top(dados,'landing_path')}
var _ad=admin;
admin=function(v){var r=_ad.apply(this,arguments);
 if(!user||!isAdmin||!v||v.querySelector('#dwtv2'))return r;
 try{localStorage.setItem('dw_adm_dev','1')}catch(e){}
 var p=document.createElement('div');p.className='panel';p.id='dwtv2';p.style.display=admT==='t'?'':'none';p.innerHTML=html();v.appendChild(p);
 if(admT==='t'&&!lendo&&Date.now()-quando>60000){lendo=true;
  ler().then(function(d){dados=d;erro=''},function(e){erro=e.message||'erro'}).then(function(){lendo=false;quando=Date.now();var el=document.getElementById('dwtv2');if(el)el.innerHTML=html()})}
 return r};
if(tab==='adm')render();
})();
