/* DarkWall · conexões Google (Admin > Config)
   IDs de medição/publicação são identificadores públicos, não credenciais secretas.
   Não altera Mercado Pago, Pix, DarkWall Partners nem o fluxo de vendas. */
(function(){
'use strict';
if(typeof admin!=='function'||typeof D==='undefined'||typeof commit!=='function')return;

function settings(){
 D.set=D.set||{};
 // ID fornecido pelo administrador; permanece editável em Admin > Config.
 if(!D.set.dwGaMeasurementId)D.set.dwGaMeasurementId='G-MYSLGRHVPK';
 if(typeof D.set.dwGaEnabled==='undefined')D.set.dwGaEnabled=true;
 return D.set;
}
function escHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function validGA(v){return /^G-[A-Z0-9]{4,}$/i.test(String(v||'').trim())}
function validAds(v){return /^ca-pub-\d{16}$/.test(String(v||'').trim())}

function loadGoogleIntegrations(){
 const s=settings(),ga=String(s.dwGaMeasurementId||'').trim(),ads=String(s.dwAdsensePublisherId||'').trim();
 if(s.dwGaEnabled&&validGA(ga)&&!window.__dwGaLoaded){
  window.__dwGaLoaded=true;
  window.dataLayer=window.dataLayer||[];
  window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
  window.gtag('js',new Date());
  window.gtag('config',ga);
  const g=document.createElement('script');g.async=true;
  g.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(ga);
  g.onerror=()=>{window.__dwGaLoaded=false;console.warn('[DarkWall] Não foi possível carregar Google Analytics')};
  document.head.appendChild(g);
 }
 if(s.dwAdsenseEnabled&&validAds(ads)&&!window.__dwAdsenseLoaded){
  window.__dwAdsenseLoaded=true;
  const a=document.createElement('script');a.async=true;a.crossOrigin='anonymous';
  a.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(ads);
  a.setAttribute('data-ad-client',ads);
  a.onerror=()=>{window.__dwAdsenseLoaded=false;console.warn('[DarkWall] Não foi possível carregar Google AdSense')};
  document.head.appendChild(a);
 }
}
// trackVisit() chama loadAnalytics() depois que o catálogo é carregado.
if(typeof loadAnalytics==='function')loadAnalytics=loadGoogleIntegrations;
const previousLoadFresh=typeof loadFresh==='function'?loadFresh:null;
if(previousLoadFresh){loadFresh=async function(){const result=await previousLoadFresh.apply(this,arguments);loadGoogleIntegrations();return result};}
window.addEventListener('load',function(){loadGoogleIntegrations();setTimeout(loadGoogleIntegrations,1500)},{once:true});

function panelHtml(){
 return '<div class="panel" id="dw-google-integrations" style="display:none">'
 +'<b>🔌 Conexões Google</b>'
 +'<p class="sub">Configure os identificadores públicos dos serviços. Nenhuma senha, Access Token ou chave privada deve ser inserida aqui.</p>'
 +'<hr style="border:0;border-top:1px solid var(--line)">'
 +'<b>Google Analytics 4</b>'
 +'<p class="sub">ID de métricas no formato G-XXXXXXXXXX. A integração registra pageviews quando ativada; o contador interno do DarkWall continua funcionando separadamente.</p>'
 +'<label class="sub"><input type="checkbox" id="dw-ga-enabled"> Ativar Google Analytics</label>'
 +'<input id="dw-ga-id" type="text" inputmode="text" autocomplete="off" placeholder="G-XXXXXXXXXX" style="width:100%;box-sizing:border-box">'
 +'<hr style="border:0;border-top:1px solid var(--line)">'
 +'<b>Google AdSense</b>'
 +'<p class="sub">ID de editor no formato ca-pub-XXXXXXXXXXXXXXXX. O carregamento do script não garante aprovação nem exibição de anúncios: a conta e o site precisam ser aprovados pelo Google e os espaços de anúncio precisam ser configurados.</p>'
 +'<label class="sub"><input type="checkbox" id="dw-ads-enabled"> Ativar Google AdSense</label>'
 +'<input id="dw-ads-id" type="text" inputmode="text" autocomplete="off" placeholder="ca-pub-XXXXXXXXXXXXXXXX" style="width:100%;box-sizing:border-box">'
 +'<p class="sub">Atenção: os IDs são públicos e serão salvos nas configurações públicas do catálogo. Não cole credenciais secretas. Antes de ativar anúncios, revise a política de privacidade, consentimento de cookies e requisitos do AdSense.</p>'
 +'<button class="btn gold" id="dw-google-save">Salvar conexões</button> <span class="sub" id="dw-google-status" role="status"></span>'
 +'</div>';
}
function refreshPanel(){
 const p=document.getElementById('dw-google-integrations');if(!p)return;
 const s=settings(),ga=document.getElementById('dw-ga-id'),ads=document.getElementById('dw-ads-id');
 if(ga&&document.activeElement!==ga)ga.value=s.dwGaMeasurementId||'';
 if(ads&&document.activeElement!==ads)ads.value=s.dwAdsensePublisherId||'';
 const ge=document.getElementById('dw-ga-enabled'),ae=document.getElementById('dw-ads-enabled');
 if(ge)ge.checked=!!s.dwGaEnabled;if(ae)ae.checked=!!s.dwAdsenseEnabled;
 p.style.display=(typeof admT!=='undefined'&&admT==='c')?'':'none';
}
function bindPanel(){
 const p=document.getElementById('dw-google-integrations');if(!p||p.dataset.bound)return;p.dataset.bound='1';
 const save=p.querySelector('#dw-google-save'),status=p.querySelector('#dw-google-status');
 save.onclick=async()=>{
  const ga=p.querySelector('#dw-ga-id').value.trim(),ads=p.querySelector('#dw-ads-id').value.trim();
  const gaOn=p.querySelector('#dw-ga-enabled').checked,adsOn=p.querySelector('#dw-ads-enabled').checked;
  if(gaOn&&!validGA(ga)){status.textContent='Informe um ID válido do Google Analytics (G-...).';return}
  if(adsOn&&!validAds(ads)){status.textContent='Informe um ID válido do AdSense (ca-pub- seguido de 16 dígitos).';return}
  save.disabled=true;status.textContent='Salvando…';
  try{
   const s=settings();
   s.dwGaMeasurementId=ga;s.dwGaEnabled=gaOn;
   s.dwAdsensePublisherId=ads;s.dwAdsenseEnabled=adsOn;
   await commit();
   status.textContent='Configurações salvas. A integração será carregada nas próximas visitas.';
   loadGoogleIntegrations();
  }catch(e){status.textContent='Não foi possível salvar: '+(e&&e.message||'falha')}
  finally{save.disabled=false}
 };
 refreshPanel();
}
const previousAdmin=admin;
admin=function(v){
 previousAdmin.apply(this,arguments);
 if(!v||!user||!isAdmin)return;
 if(!v.querySelector('#dw-google-integrations'))v.insertAdjacentHTML('beforeend',panelHtml());
 bindPanel();refreshPanel();
};
if(!window.__dwGoogleConfigTabListener){
 window.__dwGoogleConfigTabListener=true;
 document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-m="t"]');if(!b)return;
  setTimeout(refreshPanel,0);
 });
}
if(typeof isAdmin!=='undefined'&&isAdmin)loadGoogleIntegrations();
})();