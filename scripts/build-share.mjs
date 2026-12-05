// Gera as tags de compartilhamento (Open Graph) do DarkWall.
//  1) injeta og:image/og:title/og:description/twitter no index.html (home)
//  2) cria i/<id>.html para cada wallpaper, com a imagem dele nas tags, e redireciona para o site
//  3) faz o botão Compartilhar do site apontar para essas páginas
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
<meta http-equiv="refresh" content="0;url=${esc(target)}">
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

if (out !== html) fs.writeFileSync('index.html', out);
console.log(`OK: ${items.length} paginas em i/, base ${BASE}, imagem da home: ${heroImg || '(nenhuma)'}`);
