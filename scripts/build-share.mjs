// Gera as tags de compartilhamento (Open Graph) do DarkWall.
//  1) injeta og:image/og:title/og:description/twitter no index.html (home)
//  2) cria i/<id>.html para cada wallpaper, com a imagem dele nas tags, e redireciona para o site só por JavaScript
//     (sem <meta refresh>: alguns robôs de prévia seguem o refresh e acabam lendo as tags da home, que mostra a imagem mais recente)
//  3) faz o botão Compartilhar do site apontar para essas páginas
//  4) injeta no admin a área editável de redes sociais (Desempenho > Tráfego do site)
//  5) gera paginas indexaveis w/ (wallpapers) e c/ (categorias) e o sitemap.xml (SEO)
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
const ogImageTags = (img, alt) => {
  if (!img) return '';
  const ext = new URL(img).pathname.toLowerCase().split('.').pop();
  const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  return `<meta property="og:image" content="${esc(img)}">
<meta property="og:image:secure_url" content="${esc(img)}">
<meta property="og:image:type" content="${type}">
<meta property="og:image:alt" content="${esc(alt || 'DarkWall — wallpaper para celular')}">
<meta name="twitter:image" content="${esc(img)}">
`;
};

// ---------- 1) páginas por wallpaper ----------
fs.mkdirSync('i', { recursive: true });
const keep = new Set();
for (const w of items) {
  const sid = safeId(w.id);
  const file = `${sid}.html`;
  keep.add(file);
  const pageUrl = `${BASE}i/${file}`;
  const target = `${BASE}#img=${encodeURIComponent(w.id)}`;
  const img = absUrl(w.seo?.og) || imgOf(w);
  const cats = (w.cats && w.cats.length ? w.cats : [w.cat]).filter(Boolean).join(' · ');
  const title = `${w.title || 'Wallpaper'}${w.premium ? ' (Premium)' : ''} · DarkWall`;
  const desc = w.seo?.social || (w.premium
    ? `Wallpaper premium para celular${cats ? ' · ' + cats : ''} · ${brl(w.price)}. Veja no DarkWall.`
    : `Wallpaper grátis para celular${cats ? ' · ' + cats : ''}. Baixe no DarkWall.`);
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
${ogImageTags(img, w.title || 'Wallpaper')}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<script>document.addEventListener("DOMContentLoaded",()=>{const n=${JSON.stringify(BASE)}+location.search+${JSON.stringify("#img="+encodeURIComponent(w.id))};const a=document.getElementById("dw-open");if(a)a.href=n;location.replace(n)})</script>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#08090D;color:#F5F5F7;font:16px system-ui,sans-serif}a{color:#00D8FF}</style>
</head><body><p>Abrindo no DarkWall… <a id="dw-open" href="${esc(target)}">Toque aqui se não abrir</a></p></body></html>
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
const homeDesc = 'Encontre wallpapers grátis e premium para celular, em alta resolução e animados. Explore coleções de anime, games, natureza, abstratos e muito mais no DarkWall.';
const block = `<!--dw-og-->
<link rel="canonical" href="${esc(BASE)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="DarkWall">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="Wallpapers para Celular Grátis e Premium em Alta Resolução | DarkWall">
<meta property="og:description" content="${esc(homeDesc)}">
<meta property="og:url" content="${esc(BASE)}">
${ogImageTags(heroImg, 'DarkWall — wallpapers para celular')}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Wallpapers para Celular Grátis e Premium em Alta Resolução | DarkWall">
<meta name="twitter:description" content="${esc(homeDesc)}">
<!--/dw-og-->`;

let out = html;
out = out.replace(/<!--dw-og-->[\s\S]*?<!--\/dw-og-->/g, '');
out = out.replace(/<meta property="og:(title|description)"[^>]*>/g, '');
out = out.replace('</head>', () => block + '</head>');

const OLD = "const shareUrl=w=>location.origin+location.pathname+'#img='+encodeURIComponent(w.id);";
const CURRENT = "const shareUrl=w=>location.origin+location.pathname.replace(/[^/]*$/,'')+'i/'+encodeURIComponent(w.id)+'.html';";
const NEW = "const shareUrl=w=>{const b=location.origin+location.pathname.replace(/[^/]*$/,'')+'i/'+encodeURIComponent(w.id)+'.html',c=localStorage.getItem('dw_partner_code');return c?b+'?imgref='+encodeURIComponent(c):b};";
if (out.includes(OLD)) out = out.replace(OLD, () => NEW);
else if (out.includes(CURRENT)) out = out.replace(CURRENT, () => NEW);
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

// ---------- 4) paginas indexaveis (SEO): w/<slug>.html por wallpaper, c/<slug>.html por categoria, sitemap.xml ----------
// As paginas i/ continuam noindex (so servem de link de compartilhamento, com redirect imediato).
// Estas aqui tem conteudo proprio, canonical proprio e SEM redirect automatico; o botao leva ao app (#img=).
// Premium: so usa a miniatura (imgOf), nunca o original privado.
const slug = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const catsOf = (w) => [...new Set((w.cats && w.cats.length ? w.cats : [w.cat]).filter(Boolean).map(String))];

const catLabel = (c) => (/^\d+k$/i.test(c) ? c.toUpperCase() : c);

// Textos editoriais locais: enriquecem as páginas de categoria sem chamadas de IA ou créditos.
const CAT_COPY = {
  'Abstratos': 'Composições abstratas, formas, texturas e combinações de cor para transformar a tela do celular em uma peça visual única.',
  'Natureza': 'Wallpapers inspirados em paisagens naturais, vegetação, luz e detalhes do mundo natural para personalizar o celular.',
  'Paisagens': 'Cenários e paisagens para levar novos horizontes à tela do celular, de ambientes tranquilos a composições cinematográficas.',
  'Arquitetura': 'Linhas, estruturas, edifícios e espaços arquitetônicos em imagens verticais pensadas para a tela do celular.',
  'Dark': 'Fundos escuros, contrastes marcantes e atmosferas noturnas para quem prefere uma identidade visual mais discreta no celular.',
  'Minimalistas': 'Wallpapers minimalistas com composição limpa, poucos elementos e espaço visual para manter a tela organizada.',
  'Cidades': 'Cenas urbanas, skylines e detalhes de cidades em wallpapers para quem gosta da energia e da estética metropolitana.',
  'Espaço': 'Imagens inspiradas no universo, planetas, estrelas e fenômenos cósmicos para levar o espaço à tela do celular.',
  'Oceano': 'Mares, ondas e ambientes subaquáticos em wallpapers que exploram as cores e as formas do oceano.',
  'Montanhas': 'Montanhas, picos e grandes panoramas em imagens para celular que destacam escala, profundidade e natureza.',
  'Anime': 'Wallpapers de anime para celular, com personagens, cenas e artes inspiradas no universo da animação japonesa.',
  'Neon': 'Luzes neon, cores intensas e atmosferas luminosas para uma tela de celular com visual vibrante.',
  'Arte': 'Ilustrações e composições artísticas selecionadas para quem procura uma imagem expressiva como papel de parede.',
  'Cores': 'Wallpapers organizados por impacto cromático, com paletas e combinações de cores para personalizar a tela.',
  'Artista': 'Artes e criações associadas a artistas e estilos visuais presentes na coleção DarkWall.',
  'Filmes': 'Wallpapers inspirados no universo do cinema, com cenas, personagens e referências visuais para a tela do celular.',
  'Samurai': 'Artes de samurais, ronins e referências à cultura japonesa em wallpapers de atmosfera marcante.',
  'Roblox': 'Wallpapers relacionados a Roblox para personalizar o celular com referências ao universo do jogo.',
  '4k': 'Wallpapers em alta resolução identificados como 4K, preparados para valorizar detalhes na tela do celular.',
  '8k': 'Wallpapers identificados como 8K, com foco em imagens de alta resolução e riqueza de detalhes.',
  'Animado': 'Wallpapers animados para dar movimento à tela do celular, quando o dispositivo e o formato forem compatíveis.',
  'Minecraft': 'Wallpapers inspirados no universo de Minecraft, com cenários e referências visuais do jogo.',
  'Estética': 'Wallpapers com identidade estética definida, combinações visuais e atmosferas para personalizar o celular.',
  'Gelo': 'Imagens com gelo, neve e atmosferas frias em wallpapers de tons gelados para a tela do celular.',
  'Cyber': 'Estética cyber, tecnologia e cenários futuristas em wallpapers para quem prefere um visual digital e urbano.',
  'País': 'Wallpapers relacionados a países e referências nacionais para personalizar a tela do celular.',
  'Máfia': 'Wallpapers com estética de máfia, personagens e atmosferas de suspense inspiradas no cinema e na ficção.',
  'PS1': 'Wallpapers inspirados na estética dos jogos da primeira PlayStation, com nostalgia visual e referências retrô.',
  'Natal Sombrio': 'Wallpapers natalinos com atmosfera sombria, contrastes dramáticos e uma interpretação alternativa do Natal.',
  'Grátis': 'Explore wallpapers gratuitos para celular disponíveis na coleção DarkWall, sem confundir esta seleção com os conteúdos premium.',
  'Premium': 'Explore wallpapers premium do DarkWall, com opções especiais para quem procura artes exclusivas para personalizar o celular.'
};
const categoryIntro = (label, list) => {
  const custom = CAT_COPY[label];
  const free = list.filter((x) => !x.premium).length;
  const premium = list.length - free;
  const types = [free ? `${free} grátis` : '', premium ? `${premium} premium` : ''].filter(Boolean).join(' e ');
  return `${custom || `Explore wallpapers de ${label} para celular na coleção DarkWall, com imagens selecionadas para personalizar a tela do seu aparelho.`} A seleção reúne ${list.length} ${list.length === 1 ? 'imagem' : 'imagens'}${types ? `, incluindo ${types}` : ''}. Novas opções podem ser adicionadas à coleção ao longo do tempo.`;
};
const relatedCats = (cs, current) => [...byCat.entries()]
  .filter(([key]) => key !== cs && key !== 'gratis' && key !== 'premium')
  .map(([key, value]) => ({ key, value, overlap: value.items.filter((item) => current.items.some((x) => x.id === item.id)).length }))
  .filter((x) => x.overlap > 0)
  .sort((a, b) => b.overlap - a.overlap || a.value.label.localeCompare(b.value.label))
  .slice(0, 6);

const jsonLd = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

// slug unico por wallpaper (titulo + id) e por categoria
// slugs persistidos: renomear nao quebra URL ja indexada
const HIST = 'scripts/slugs.json';
const hist = fs.existsSync(HIST) ? JSON.parse(fs.readFileSync(HIST, 'utf8')) : {};
const wSlug = new Map();
const usedW = new Set();
for (const w of items) for (const s of hist[w.id] || []) usedW.add(s);
for (const w of items) {
  const old = hist[w.id] || [];
  const custom = slug(w.seo?.slug);
  let s = custom || old[0] || `${slug(w.title) || 'wallpaper'}-${slug(safeId(w.id))}`;
  if (!old.includes(s)) { while (usedW.has(s)) s += '-x'; }
  usedW.add(s);
  wSlug.set(w.id, s);
  hist[w.id] = [s, ...old.filter((x) => x !== s)];
}
const indexable = (w) => w.seo?.noindex !== true && (!w.seo?.canonical || absUrl(w.seo.canonical) === `${BASE}w/${wSlug.get(w.id)}.html`);
const byCat = new Map(); // slug -> { label, items[] }
for (const w of items) {
  for (const c of catsOf(w)) {
    const cs = slug(c);
    if (!cs) continue;
    if (!byCat.has(cs)) byCat.set(cs, { label: catLabel(c), items: [] });
    byCat.get(cs).items.push(w);
  }
}
const wUrl = (w) => `${BASE}w/${wSlug.get(w.id)}.html`;
const cUrl = (cs) => `${BASE}c/${cs}.html`;
const byNew = (a, b) => (b.created || 0) - (a.created || 0) || String(a.id).localeCompare(String(b.id));

const SEO_CSS = `<style>:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#08090D;color:#F5F5F7;font:16px/1.55 system-ui,sans-serif}a{color:#00D8FF}main{max-width:960px;margin:0 auto;padding:20px 16px 48px}header.t{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid #1d2030}header.t a{font-weight:800;letter-spacing:.04em;text-decoration:none;color:#F5F5F7}h1{font-size:1.6rem;line-height:1.2;margin:.3em 0}h2{font-size:1.15rem;margin:1.6em 0 .6em}.cta{display:inline-block;background:#00D8FF;color:#08090D;font-weight:700;padding:12px 20px;border-radius:12px;text-decoration:none}.muted{color:#a4a8b8}nav.bc{font-size:.85rem;color:#a4a8b8}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;list-style:none;padding:0;margin:0}.grid a{display:block;text-decoration:none;color:inherit}.grid img{width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:12px;background:#12141c}.grid span{display:block;font-size:.85rem;margin-top:6px}.chips a{display:inline-block;margin:0 6px 8px 0;padding:6px 12px;border:1px solid #2a2f45;border-radius:999px;text-decoration:none;font-size:.9rem}.hero{display:grid;gap:20px}@media(min-width:720px){.hero{grid-template-columns:minmax(0,360px) 1fr;align-items:start}}.hero img{width:100%;max-height:78vh;object-fit:contain;border-radius:16px;background:#12141c}</style>`;

const seoHead = ({ title, desc, url, img, ld, canonical, noindex, social }) => `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
<link rel="canonical" href="${esc(canonical || url)}">
<meta name="theme-color" content="#08090D">
<meta property="og:type" content="website">
<meta property="og:site_name" content="DarkWall">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(social || desc)}">
<meta property="og:url" content="${esc(url)}">
${img ? `<meta property="og:image" content="${esc(img)}">\n<meta name="twitter:image" content="${esc(img)}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(social || desc)}">
${ld || ''}
${SEO_CSS}
</head><body>
<header class="t"><a href="${esc(BASE)}">DARKWALL</a><a href="${esc(BASE)}" class="muted" style="font-weight:400">Ver todos os wallpapers</a></header>
<main>`;
const seoFoot = `</main><script>try{var u=new URLSearchParams(location.search).get('utm_source'),r=document.referrer&&new URL(document.referrer).hostname,s=u||(r&&r!==location.hostname?(/google\\./.test(r)?'google':/pinterest|pin\\.it/.test(r)?'pinterest':r.replace(/^(www|m|l)\\./,'')):'');if(s)sessionStorage.setItem('dw_src',s.toLowerCase().slice(0,30))}catch(e){}</script></body></html>
`;

const gridOf = (list) =>
  `<ul class="grid">${list
    .map((x) => {
      const t = imgOf({ ...x, premium: true }) || imgOf(x); // lista: prefere miniatura
      return `<li><a href="${esc(wUrl(x))}">${t ? `<img src="${esc(t)}" alt="${esc((x.title || 'Wallpaper') + ' — wallpaper para celular')}" loading="lazy" decoding="async">` : ''}<span>${esc(x.title || 'Wallpaper')}${x.premium ? ' · ' + esc(brl(x.price)) : ' · grátis'}</span></a></li>`;
    })
    .join('')}</ul>`;
const chipsOf = (cs) =>
  `<p class="chips">${cs.map((c) => `<a href="${esc(cUrl(slug(c)))}">${esc(catLabel(c))}</a>`).join('')}</p>`;

fs.mkdirSync('w', { recursive: true });
const videos = [];
fs.mkdirSync('c', { recursive: true });
const keepW = new Set();
const keepC = new Set();
const writeIfChanged = (p, content) => {
  if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== content) fs.writeFileSync(p, content);
};

for (const w of items) {
  const file = `${wSlug.get(w.id)}.html`;
  keepW.add(file);
  const url = wUrl(w);
  const e = w.seo || {};
  const img = imgOf(w);
  const cats = catsOf(w);
  const name = e.h1 || w.title || 'Wallpaper';
  const alt = e.alt || name + ' — wallpaper para celular';
  const kind = w.premium ? 'premium' : 'grátis';
  const title = e.title || `${name} — wallpaper ${kind} para celular | DarkWall`;
  const catTxt = cats.map(catLabel).join(', ');
  const desc = e.meta || (w.premium
    ? `Wallpaper premium "${name}" para celular${catTxt ? ' · ' + catTxt : ''} por ${brl(w.price)}. Veja e compre no DarkWall.`
    : `Baixe grátis o wallpaper "${name}" para celular${catTxt ? ' · ' + catTxt : ''}. Mais wallpapers no DarkWall.`);
  const app = `${BASE}#img=${encodeURIComponent(w.id)}`;
  const ld = w.premium
    ? jsonLd({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name,
        description: desc,
        url,
        ...(img ? { image: [img] } : {}),
        ...(cats[0] ? { category: catLabel(cats[0]) } : {}),
        offers: { '@type': 'Offer', priceCurrency: 'BRL', price: Number(w.price || 1.99).toFixed(2), availability: 'https://schema.org/InStock', url: app },
      })
    : jsonLd({
        '@context': 'https://schema.org',
        '@type': 'ImageObject',
        name,
        description: desc,
        url,
        inLanguage: 'pt-BR',
        ...(img ? { contentUrl: img, thumbnailUrl: absUrl(w.thumb) || img } : {}),
      });
  const rel = [...new Set(cats.flatMap((c) => (byCat.get(slug(c))?.items || [])))].filter((x) => x.id !== w.id).sort(byNew).slice(0, 8);
  const main = cats.includes(e.cat) ? e.cat : cats[0];
  const firstCat = main && byCat.has(slug(main)) ? main : null;
  const tags = [e.kw, e.kw2, e.sub, e.tags].filter(Boolean).join(', ');
  const imgLd = w.premium && img ? jsonLd({ '@context': 'https://schema.org', '@type': 'ImageObject', name, description: alt, contentUrl: img, ...(tags ? { keywords: tags } : {}) }) : '';
  const page =
    seoHead({ title, desc, url, img: absUrl(e.og) || img, ld: ld + imgLd, canonical: absUrl(e.canonical), noindex: e.noindex === true, social: e.social }) +
    `<nav class="bc"><a href="${esc(BASE)}">Início</a>${firstCat ? ` › <a href="${esc(cUrl(slug(firstCat)))}">${esc(catLabel(firstCat))}</a>` : ''} › ${esc(name)}</nav>
<div class="hero">
${img ? `<img src="${esc(img)}" alt="${esc(alt)}" decoding="async">` : ''}
<div>
<h1>${esc(name)}</h1>
<p class="muted">Wallpaper ${kind} para celular${catTxt ? ' · ' + esc(catTxt) : ''}${w.premium ? ' · ' + esc(brl(w.price)) : ''}</p>
${cats.length ? chipsOf(cats) : ''}
${e.text ? `<p>${esc(e.text).replace(/\n/g, '<br>')}</p>` : ''}
${e.res || e.fmt ? `<p class="muted">${esc([e.res, e.fmt].filter(Boolean).join(' · '))}</p>` : ''}
${tags ? `<p class="muted">${esc(tags)}</p>` : ''}
<p><a class="cta" id="dw-cta" href="${esc(app)}">${w.premium ? 'Ver e comprar no DarkWall' : 'Baixar grátis no DarkWall'}</a></p>
${img ? `<p><a target="_blank" rel="noopener" href="${esc('https://www.pinterest.com/pin/create/button/?url=' + encodeURIComponent(url + '?utm_source=pinterest') + '&media=' + encodeURIComponent(img) + '&description=' + encodeURIComponent(e.pin || desc))}">Salvar no Pinterest</a></p>` : ''}
<script>if(location.search){const c=document.getElementById('dw-cta');c.href=c.href.replace('#',location.search+'#')}</script>
</div>
</div>
${rel.length ? `<h2>Mais wallpapers parecidos</h2>\n${gridOf(rel)}` : ''}
` +
    seoFoot;
  const vid = absUrl(w.premium ? w.animPrev : w.anim);
  let out2 = page;
  if (vid && /\.(mp4|webm)$/i.test(new URL(vid).pathname) && img) {
    const up = new Date(Number(w.created) || Date.now()).toISOString();
    out2 = page
      .replace('<div class="hero">', () => `<video src="${esc(vid)}" poster="${esc(img)}" controls muted loop playsinline preload="metadata" style="display:block;max-width:min(100%,360px);margin:0 auto 16px"></video>\n<div class="hero">`)
      .replace('</head>', () => jsonLd({ '@context': 'https://schema.org', '@type': 'VideoObject', name, description: desc, thumbnailUrl: img, uploadDate: up, contentUrl: vid }) + '</head>');
    if (indexable(w)) videos.push(`<url><loc>${esc(url)}</loc><video:video><video:thumbnail_loc>${esc(img)}</video:thumbnail_loc><video:title>${esc(name)}</video:title><video:description>${esc(desc)}</video:description><video:content_loc>${esc(vid)}</video:content_loc><video:publication_date>${up}</video:publication_date></video:video></url>`);
  }
  writeIfChanged(path.join('w', file), out2);
}

for (const w of items) {
  for (const old of hist[w.id].slice(1)) {
    keepW.add(`${old}.html`);
    writeIfChanged(path.join('w', `${old}.html`), `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${esc(wUrl(w))}"><link rel="canonical" href="${esc(wUrl(w))}"><a href="${esc(wUrl(w))}">Abrir</a>\n`);
  }
}
writeIfChanged(HIST, JSON.stringify(hist, null, 1) + '\n');

for (const [cs, c] of [...byCat.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const file = `${cs}.html`;
  keepC.add(file);
  const list = [...c.items].sort(byNew);
  const free = list.filter((x) => !x.premium).length;
  const prem = list.length - free;
  const url = cUrl(cs);
  const img = imgOf(list[0]);
  const title = `Wallpapers ${c.label} para celular | DarkWall`;
  const desc = categoryIntro(c.label, list);
  const related = relatedCats(cs, c);
  const ld = jsonLd({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    description: desc,
    url,
    inLanguage: 'pt-BR',
    mainEntity: { '@type': 'ItemList', itemListElement: list.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: wUrl(x), name: x.title || 'Wallpaper' })) },
  });
  const page =
    seoHead({ title, desc, url, img, ld }) +
    `<nav class="bc"><a href="${esc(BASE)}">Início</a> › ${esc(c.label)}</nav>
<h1>Wallpapers ${esc(c.label)} para celular</h1>
<p>${esc(desc)}</p>
<p class="muted">${free} wallpapers grátis · ${prem} wallpapers premium · ${list.length} no total</p>
<p><a class="cta" href="${esc(BASE)}">Explorar wallpapers no DarkWall</a></p>
${gridOf(list)}
${related.length ? `<h2>Categorias relacionadas</h2>\n<p class="chips">${related.map((x) => `<a href="${esc(cUrl(x.key))}">${esc(x.value.label)}</a>`).join('')}</p>` : ''}
` +
    seoFoot;
  writeIfChanged(path.join('c', file), page);
}

writeIfChanged('video-sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n${videos.join('\n')}\n</urlset>\n`);
for (const [dir, keepSet] of [['w', keepW], ['c', keepC]]) {
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.html') && !keepSet.has(f)) fs.unlinkSync(path.join(dir, f));
}

// sitemap.xml (sem <lastmod> de proposito: manteria o arquivo mudando a cada hora e geraria commit toda vez)
const smUrls = [BASE, ...[...byCat.keys()].sort().map(cUrl), ...items.filter(indexable).map(wUrl).sort()];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${smUrls.map((u) => `  <url><loc>${esc(u)}</loc></url>`).join('\n')}
</urlset>
`;
writeIfChanged('sitemap.xml', sitemap);
console.log(`SEO: ${items.length} paginas em w/, ${byCat.size} em c/, sitemap com ${smUrls.length} URLs`);


if (out !== html) fs.writeFileSync('index.html', out);
console.log(`OK: ${items.length} paginas em i/, base ${BASE}, imagem da home: ${heroImg || '(nenhuma)'}`);
