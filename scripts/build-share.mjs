// Gera as tags de compartilhamento (Open Graph) do DarkWall.
//  1) injeta og:image/og:title/og:description/twitter no index.html (home)
//  2) cria i/<id>.html para cada wallpaper, com a imagem dele nas tags, e redireciona para o site só por JavaScript
//     (sem <meta refresh>: alguns robôs de prévia seguem o refresh e acabam lendo as tags da home, que mostra a imagem mais recente)
//  3) faz o botão Compartilhar do site apontar para essas páginas
//  4) injeta no admin a área editável de redes sociais (Desempenho > Tráfego do site)
// Roda pelo GitHub Actions (.github/workflows/share-pages.yml). Idempotente: pode rodar quantas vezes quiser.
import fs from 'node:fs';
import path from 'node:path';

const html = fs.readFileSync('index.html', 'utf8');
const pick = (re, label) => {
  const m = html.match(re);
  if (!m) throw new Error('Nao achei ' + label + ' no index.html');
  return m[1];
};
const SB_URL = pick(/SB_URL='([^']+)'/, 'SB_URL');
const SB_KEY = pick(/SB_KEY='([^']+)'/, 'SB_KEY'); // chave publicavel (publica por design)

function siteBase() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/*$/, '/');
  if (fs.existsSync('CNAME')) {
    const d = fs.readFileSync('CNAME', 'utf8').trim();
    if (d) return `https://${d}/`;
  }
  const [owner, repo] = (process.env.GITHUB_REPOSITORY || '').split('/');
  const host = `${owner}.github.io`.toLowerCase();
  return repo.toLowerCase() === host ? `https://${host}/` : `https://${host}/${repo}/`;
}
const BASE = siteBase();

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeId = (id) => String(id).replace(/[^A-Za-z0-9_-]/g, '_');
const absUrl = (u) => {
  try {
    const x = new URL(u);
    return /^https?:$/.test(x.protocol) ? x.href : '';
  } catch {
    return '';
  }
};
const brl = (n) => 'R$ ' + Number(n || 1.99).toFixed(2).replace('.', ',');

const res = await fetch(`${SB_URL}/rest/v1/catalog?id=eq.1&select=data`, {
  headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
});
if (!res.ok) throw new Error('Supabase respondeu ' + res.status);
const data = (await res.json())[0]?.data;
const items = (data?.items || []).filter((w) => w && w.id);
if (!items.length) throw new Error('Catalogo vazio: nada a gerar');

// Premium: usa a miniatura (nunca o arquivo grande). Grátis: usa a imagem completa.
const imgOf = (w) => absUrl(w.premium ? w.thumb || w.url : w.url || w.thumb);

// ---------- 1) páginas por wallpaper ----------
fs.mkdirSync('i', { recursive: true });
const keep = new Set();
for (const w of items) {
  const sid = safeId(w.id);
  const file = `${sid}.html`;
  keep.add(file);
  const pageUrl = `${BASE}i/${file}`;
  const target = `${BASE}#img=${encodeURIComponent(w.id)}`;
  const img = imgOf(w);
  const cats = (w.cats && w.cats.length ? w.cats : [w.cat]).filter(Boolean).join(' · ');
  const title = `${w.title || 'Wallpaper'}${w.premium ? ' (Premium)' : ''} · DarkWall`;
  const desc = w.premium
    ? `Wallpaper premium para celular${cats ? ' · ' + cats : ''} · ${brl(w.price)}. Veja no DarkWall.`
    : `Wallpaper grátis para celular${cats ? ' · ' + cats : ''}. Baixe no DarkWall.`;
  const page = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="robots" content="noindex">
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(pageUrl)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="DarkWall">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(pageUrl)}">
${img ? `<meta property="og:image" content="${esc(img)}">\n<meta property="og:image:alt" content="${esc(w.title || 'Wallpaper')}">\n<meta name="twitter:image" content="${esc(img)}">\n` : ''}<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<script>location.replace(${JSON.stringify(target)})</script>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#08090D;color:#F5F5F7;font:16px system-ui,sans-serif}a{color:#00D8FF}</style>
</head><body><p>Abrindo no DarkWall… <a href="${esc(target)}">Toque aqui se não abrir</a></p></body></html>
`;
  const p = path.join('i', file);
  if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== page) fs.writeFileSync(p, page);
}
for (const f of fs.readdirSync('i')) {
  if (f.endsWith('.html') && !keep.has(f)) fs.unlinkSync(path.join('i', f));
}

// ---------- 2) index.html: og tags da home + botão Compartilhar ----------
const hero = items.find((w) => w.id === data.hero) || items.find((w) => w.featured) || items.find((w) => !w.premium) || items[0];
const heroImg = imgOf(hero);
const homeDesc = 'Wallpapers gratuitos e premium para o seu celular. Baixe grátis ou compre a partir de R$ 1,99.';
const block = `<!--dw-og-->
<link rel="canonical" href="${esc(BASE)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="DarkWall">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="DarkWall — Wallpapers gratuitos e premium">
<meta property="og:description" content="${esc(homeDesc)}">
<meta property="og:url" content="${esc(BASE)}">
${heroImg ? `<meta property="og:image" content="${esc(heroImg)}">\n<meta property="og:image:alt" content="DarkWall — wallpapers para celular">\n<meta name="twitter:image" content="${esc(heroImg)}">\n` : ''}<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="DarkWall — Wallpapers gratuitos e premium">
<meta name="twitter:description" content="${esc(homeDesc)}">
<!--/dw-og-->`;

let out = html;
out = out.replace(/<!--dw-og-->[\s\S]*?<!--\/dw-og-->/g, '');
out = out.replace(/<meta property="og:(title|description)"[^>]*>/g, '');
out = out.replace('</head>', () => block + '</head>');

const OLD = "const shareUrl=w=>location.origin+location.pathname+'#img='+encodeURIComponent(w.id);";
const NEW = "const shareUrl=w=>location.origin+location.pathname.replace(/[^/]*$/,'')+'i/'+encodeURIComponent(w.id)+'.html';";
if (out.includes(OLD)) out = out.replace(OLD, () => NEW);
else if (!out.includes(NEW)) console.warn('AVISO: nao achei a linha shareUrl; o botao Compartilhar nao foi alterado.');

// ---------- 2b) originais premium em alta resolucao ----------
const patch = (label, from, to) => {
  if (out.includes(to)) return;
  if (out.includes(from)) out = out.replace(from, () => to);
  else console.warn('AVISO: nao achei "' + label + '" no index.html; nada alterado.');
};
patch('shrink',
  "async function shrink(file,max,q,wm){const bmp=await createImageBitmap(file),k=Math.min(1,max/bmp.width),",
  "async function shrink(file,max,q,wm,lg){const bmp=await createImageBitmap(file),k=Math.min(1,max/(lg?Math.max(bmp.width,bmp.height):bmp.width)),");
patch('original privado',
  "await up(P,await shrink(fs[i],1440,.88),PRIV)",
  "await up(P,await shrink(fs[i],3840,.9,false,true),PRIV)");

// ---------- 3) admin: redes sociais editaveis (Desempenho > Trafego) ----------
const SOCIAL_JS = String.raw`/* DarkWall · redes sociais editaveis no admin (Desempenho > Trafego do site) */
(function(){
if(typeof SOC==='undefined'||typeof socHtml==='undefined'||typeof D==='undefined'||typeof trafHtml!=='function'||typeof admin!=='function')return;
var NETS=[['instagram','Instagram'],['tiktok','TikTok'],['facebook','Facebook'],['youtube','YouTube'],['pinterest','Pinterest'],['kwai','Kwai'],['x','X (Twitter)'],['telegram','Telegram'],['whatsapp','WhatsApp'],['threads','Threads']];
var H0='@omc.darkwall.ai',ICON={},DEF={};
SOC.forEach(function(a){var k=String(a[0]).toLowerCase();ICON[k]=a[2];DEF[k]=a[1]});
function letter(l){return '<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17.5" text-anchor="middle" font-size="15" font-weight="700" font-family="system-ui,sans-serif">'+l+'</text></svg>'}
function hdl(){var h=D.social&&D.social.handle;if(h)return '@'+String(h).replace(/^@+/,'');return D.social?'nossas redes':''}
function fixHandle(el){var h=hdl();if(el&&h)el.innerHTML=el.innerHTML.split(H0).join(esc(h))}
function applySocial(){var s=D.social;if(!s||typeof s!=='object'||!s.links)return;
 SOC.length=0;NETS.forEach(function(n){var u=safeUrl(s.links[n[0]]);if(u)SOC.push([n[1],u,ICON[n[0]]||letter(n[1].charAt(0))])})}
function paintSocial(){var a=$('soch');if(a){a.innerHTML=SOC.length?socHtml('mini'):'';fixHandle(a)}
 var f=document.querySelector('#ft .soc');if(f){f.innerHTML=SOC.length?socHtml('full'):'';fixHandle(f)}}
var _ap=applyData;applyData=function(d){_ap(d);try{applySocial();paintSocial()}catch(e){console.warn('[DarkWall] redes',e)}};
var _op=open;open=function(id){_op(id);try{fixHandle($('msoc'))}catch(e){}};
function socAdmin(){
 var L=(D.social&&D.social.links)||DEF,base=location.origin+location.pathname,h=(D.social&&D.social.handle!=null)?D.social.handle:H0;
 return '<b>🔗 Redes sociais e links para as bios</b>'
 +'<p class="sub">Cole o link do seu perfil em cada rede (em branco = não aparece). Eles aparecem no topo e no rodapé do site. “Copiar link da bio” gera o link do site para colocar na bio daquela rede, com rastreio de origem.</p>'
 +'<div class="row" style="flex-wrap:wrap"><span style="flex:0 0 100px"><b>Nome exibido</b></span><input id="dwsh" placeholder="@seuusuario" value="'+esc(h)+'" style="flex:1 1 200px;min-width:0"></div>'
 +NETS.map(function(n){return '<div class="row" style="flex-wrap:wrap"><span style="flex:0 0 100px"><b>'+esc(n[1])+'</b></span><input type="url" inputmode="url" data-sn="'+n[0]+'" placeholder="https://…" value="'+esc(L[n[0]]||'')+'" style="flex:1 1 200px;min-width:0"><button class="btn" data-sc="'+n[0]+'">Copiar link da bio</button></div>'}).join('')
 +'<p><button class="btn gold" id="dwss">Salvar redes</button></p><p class="sub" id="dwsm" role="status"></p>'}
var _tr=trafHtml;trafHtml=function(){var h=_tr(),i=h.indexOf('<b>🔗 Links para as bios'),j=h.indexOf('<p><button class="btn" data-m="r">');
 return (i>-1&&j>i)?h.slice(0,i)+socAdmin()+h.slice(j):h+socAdmin()};
function bindSocial(v){var sv=v.querySelector('#dwss');if(!sv)return;
 var base=location.origin+location.pathname;
 v.querySelectorAll('[data-sc]').forEach(function(b){b.onclick=async function(){var u=base+'?utm_source='+b.dataset.sc;
  try{await navigator.clipboard.writeText(u);b.textContent='✓ Copiado';setTimeout(function(){b.textContent='Copiar link da bio'},1600)}catch(e){prompt('Copie o link:',u)}}});
 sv.onclick=async function(){var m=$('dwsm'),old=D.social;if(m)m.textContent='Salvando…';
  try{need();var links={};
   for(var k=0;k<NETS.length;k++){var n=NETS[k],i=v.querySelector('[data-sn="'+n[0]+'"]'),val=((i&&i.value)||'').trim();if(!val)continue;
    if(!/^https:\/\//i.test(val))throw {message:'O link de '+n[1]+' precisa começar com https://'};
    var u=safeUrl(val);if(!u)throw {message:'Link inválido em '+n[1]+'.'};links[n[0]]=u}
   var h=((v.querySelector('#dwsh')||{}).value||'').trim().replace(/\s+/g,'').replace(/^@+/,'').replace(/[^\w.\-]/g,'').slice(0,40);
   D.social={handle:h,links:links};
   try{await commit()}catch(e){D.social=old;throw e}
   applySocial();paintSocial();if(m)m.textContent='Redes salvas ✓ Já aparecem no site.'}
  catch(x){if(m)m.textContent='Erro: '+((x&&x.message)||'falha')}}}
var _ad=admin;admin=function(v){_ad(v);try{bindSocial(v)}catch(e){console.warn('[DarkWall] redes',e)}};
try{applySocial();paintSocial()}catch(e){}
})();
`;
out = out.replace(/<!--dw-social-->[\s\S]*?<!--\/dw-social-->\n?/g, '');
{
  const blk = '<!--dw-social-->\n<script id="dw-social">\n' + SOCIAL_JS + '\n</script>\n<!--/dw-social-->\n';
  const k = out.lastIndexOf('</body>');
  out = k > -1 ? out.slice(0, k) + blk + out.slice(k) : out + blk;
}

if (out !== html) fs.writeFileSync('index.html', out);
console.log(`OK: ${items.length} paginas em i/, base ${BASE}, imagem da home: ${heroImg || '(nenhuma)'}`);
