
/* =========================================================
   DARKWALL — HOME V2
   Redesign da página inicial usando as funções existentes.
   Não altera catálogo, pedidos, favoritos ou pagamentos.
   ========================================================= */
(function () {
  'use strict';

  if (window.__DW_HOME_V2__) return;
  window.__DW_HOME_V2__ = true;

  if (
    typeof home !== 'function' ||
    typeof all !== 'function' ||
    typeof card !== 'function' ||
    typeof shown !== 'function' ||
    typeof heroSlider !== 'function'
  ) {
    console.warn('[DarkWall Home] Funções originais não encontradas.');
    return;
  }

  function instalarEstilo() {
    if (document.getElementById('dw-home-v2-style')) return;

    var css = document.createElement('style');
    css.id = 'dw-home-v2-style';

    css.textContent = `
      .dwh-intro{margin:14px 0 20px;padding:18px 0 4px}
      .dwh-kicker{font-size:10px;letter-spacing:3px;color:var(--gold);font-weight:800;text-transform:uppercase}
      .dwh-intro h2{font-size:clamp(25px,5vw,40px);line-height:1.08;letter-spacing:-1px;margin:8px 0}
      .dwh-intro p{color:var(--mut);font-size:14px;max-width:620px;margin:8px 0 16px}
      .dwh-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0 20px}
      .dwh-actions .lib{min-height:126px;display:flex;flex-direction:column;justify-content:center;transition:transform .2s,border-color .2s}
      .dwh-actions .lib:hover{transform:translateY(-3px);border-color:var(--gold)}
      .dwh-actions h3{font-size:18px;margin:8px 0 4px}
      .dwh-actions p{font-size:12px;margin:0;color:var(--mut)}
      .dwh-section-head{display:flex;justify-content:space-between;align-items:end;gap:10px;margin-bottom:12px}
      .dwh-section-head .eyebrow{margin:0}
      .dwh-section-head small{font-size:11px;color:var(--mut)}
      .dwh-cats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
      .dwh-cats .ct{min-height:86px;aspect-ratio:unset}
      .dwh-cats .ct span{font-size:12px}
      .dwh-more{display:flex;justify-content:center;margin:14px 0}
      .dwh-more button{min-height:42px}
      .dwh-note{border:1px solid var(--line);background:var(--dw-surface,var(--card));border-radius:16px;padding:14px;margin:18px 0}
      .dwh-note b{display:block;margin-bottom:5px}
      .dwh-note p{margin:0;color:var(--mut);font-size:12px}
      @media(max-width:520px){
        .dwh-actions{gap:8px}
        .dwh-actions .lib{padding:11px;min-height:118px}
        .dwh-actions h3{font-size:16px}
        .dwh-cats{grid-template-columns:repeat(2,minmax(0,1fr))}
      }
    `;

    document.head.appendChild(css);
  }

  var homeOriginal = home;

  home = function (v) {
    var A = all();

    if (!A || !A.length) {
      return homeOriginal.apply(this, arguments);
    }

    var destaques = A.filter(function (w) {
      return !!w.featured;
    });

    var F = (destaques.length ? destaques : A)
      .slice(0, Number(D.set.nFeat) || 8);

    var premium = A.filter(function (w) {
      return !!w.premium;
    }).slice(0, 8);

    var vendidos = A
      .filter(function (w) {
        return (D.sold || {})[w.id];
      })
      .sort(function (a, b) {
        return (D.sold[b.id] || 0) - (D.sold[a.id] || 0);
      })
      .slice(0, 8);

    var categorias = shown().map(function (c) {
      var amostra = A.find(function (w) {
        return catsOf(w).includes(c);
      });

      return {
        nome: c,
        imagem: amostra,
        total: A.filter(function (w) {
          return catsOf(w).includes(c);
        }).length
      };
    }).sort(function (a, b) {
      return b.total - a.total;
    }).slice(0, 8);

    var recentes = A.slice(0, Number(D.set.nNew) || 12);

    function linha(lista) {
      return '<div class="hs">' +
        lista.map(function (w) {
          return card(w);
        }).join('') +
        '</div>';
    }

    function titulo(numero, texto, detalhe) {
      return '<div class="dwh-section-head">' +
        '<div class="eyebrow">' + numero + ' · ' + texto + '</div>' +
        (detalhe ? '<small>' + detalhe + '</small>' : '') +
        '</div>';
    }

    var html = '';

    /* Banner original com seleção e rotação já existentes. */
    html += heroSlider(A, F);

    /* Entrada comercial: dois caminhos claros. */
    html += `
      <section class="dwh-intro">
        <div class="dwh-kicker">DARKWALL · WALLPAPERS</div>
        <h2>Encontre uma imagem que tenha a sua identidade.</h2>
        <p>Explore wallpapers gratuitos, descubra coleções exclusivas e escolha suas imagens favoritas para transformar a tela do celular.</p>
      </section>

      <section class="dwh-actions">
        <div class="lib" data-l="free">
          <span class="pill">ACESSO GRATUITO</span>
          <h3>Comece por aqui</h3>
          <p>Explore imagens grátis e encontre seu próximo wallpaper.</p>
        </div>
        <div class="lib gold" data-l="pro">
          <span class="pill">COLEÇÃO EXCLUSIVA</span>
          <h3>Descubra Premium</h3>
          <p>Imagens exclusivas com compra avulsa, sem assinatura.</p>
        </div>
      </section>
    `;

    /* Destaques. */
    if (F.length) {
      html += '<section class="sec">' +
        titulo('01', 'Escolhas em destaque', 'Selecionados DarkWall') +
        linha(F) +
        '</section>';
    }

    /* Categorias mais preenchidas. */
    if (categorias.length) {
      html += '<section class="sec">' +
        titulo('02', 'Explore por categoria', 'Encontre seu estilo') +
        '<div class="dwh-cats">' +
        categorias.map(function (c) {
          var estilo = '';

          if (c.imagem) {
            estilo = bg(
              c.imagem.thumb
                ? { url: c.imagem.thumb }
                : c.imagem
            );
          }

          return '<div class="ct" data-cat="' +
            esc(c.nome) +
            '" style="' + estilo + '">' +
            '<span>' + esc(c.nome) +
            '<small>' + c.total + ' wallpapers</small></span>' +
            '</div>';
        }).join('') +
        '</div></section>';
    }

    /* Mais vendidos. */
    if (vendidos.length) {
      html += '<section class="sec">' +
        titulo('03', 'Mais procurados', 'Favoritos do público') +
        linha(vendidos) +
        '</section>';
    }

    /* Novidades. */
    if (recentes.length) {
      html += '<section class="sec">' +
        titulo('04', 'Acabaram de chegar', 'Novidades') +
        '<div class="grid">' +
        recentes.map(card).join('') +
        '</div></section>';
    }

    /* Premium. */
    if (premium.length) {
      html += '<section class="sec">' +
        titulo('05', 'Coleções Premium', 'Conteúdo exclusivo') +
        linha(premium) +
        '</section>';
    }

    /* Reforço de navegação no final da home. */
    html += `
      <section class="dwh-note">
        <b>Seu próximo wallpaper está na biblioteca.</b>
        <p>Use a busca, explore as categorias ou abra uma imagem para ver os detalhes, compartilhar o link individual e acessar as opções disponíveis.</p>
      </section>
      <div class="dwh-more">
        <button class="btn gold" type="button" data-dwh-all>
          Explorar todos os wallpapers
        </button>
      </div>
    `;

    v.innerHTML = html;

    instalarEstilo();

    if (typeof startHero === 'function') {
      startHero();
    }
  };

  /*
   * O clique é delegado para #view, preservando os eventos
   * já existentes no index.html.
   */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest
      ? e.target.closest('[data-dwh-all]')
      : null;

    if (!b) return;

    e.preventDefault();

    try {
      if (typeof tab !== 'undefined') tab = 'home';
      if (typeof cat !== 'undefined') cat = 'Todas';
      if (typeof lib !== 'undefined') lib = 'all';
      if (typeof q !== 'undefined') q = '';

      var busca = document.getElementById('q');
      if (busca) busca.value = '';

      if (typeof render === 'function') render();

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (erro) {
      console.warn('[DarkWall Home] Falha ao abrir biblioteca:', erro);
    }
  });

  instalarEstilo();

  console.info('[DarkWall] Home V2 carregada.');

  setTimeout(function () {
    try {
      if (typeof tab !== 'undefined' && tab === 'home' &&
          typeof render === 'function') {
        render();
      }
    } catch (e) {}
  }, 0);

})();
