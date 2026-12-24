
/* =========================================================
   DARKWALL — ANALYTICS ADMIN V3
   Complementa o painel existente usando site_visit_events.
   Não cria tabelas e não altera registros.
   ========================================================= */
(function () {
  'use strict';

  if (window.__DW_ANALYTICS_ADMIN_V3__) return;
  window.__DW_ANALYTICS_ADMIN_V3__ = true;

  var LIMITE = 1000;
  var BUSCANDO = false;
  var ULTIMA = null;

  function adminAtivo() {
    try {
      return typeof isAdmin !== 'undefined' && isAdmin === true;
    } catch (e) {
      return false;
    }
  }

  function escapar(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[c];
    });
  }

  function numero(v) {
    return (Number(v) || 0).toLocaleString('pt-BR');
  }

  function dataHora(v) {
    if (!v) return '—';
    var d = new Date(v);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function inicio(dias) {
    var d = new Date();
    d.setDate(d.getDate() - dias);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  function dentro(row, ms) {
    var t = new Date(row.created_at).getTime();
    return Number.isFinite(t) &&
       t >= ms &&
       t <= Date.now();
  }

  function unicos(rows) {
    var ids = {};
    rows.forEach(function (r) {
      if (r.visitor_id) ids[r.visitor_id] = true;
    });
    return Object.keys(ids).length;
  }

  function agrupar(rows, campo) {
    var mapa = {};

    rows.forEach(function (r) {
      var chave = String(r[campo] || '').trim() || 'não identificado';
      mapa[chave] = (mapa[chave] || 0) + 1;
    });

    return Object.keys(mapa)
      .map(function (k) {
        return { nome: k, total: mapa[k] };
      })
      .sort(function (a, b) {
        return b.total - a.total;
      })
      .slice(0, 8);
  }

  function lista(titulo, dados) {
    var html = '<div class="dwav-list"><b>' + escapar(titulo) + '</b>';

    if (!dados.length) {
      return html + '<p class="sub">Ainda sem registros.</p></div>';
    }

    html += dados.map(function (x) {
      return '<div class="row"><span>' +
        escapar(x.nome) +
        '</span><b>' + numero(x.total) + '</b></div>';
    }).join('');

    return html + '</div>';
  }

  function montar(rows) {
    var agora = Date.now();
    var ult24 = rows.filter(function (r) {
      var tempo = new Date(r.created_at).getTime();
return Number.isFinite(tempo) &&
       tempo <= agora &&
       tempo >= agora - 86400000;
    });
    var ult7 = rows.filter(function (r) {
      return dentro(r, inicio(7));
    });
    var ult30 = rows.filter(function (r) {
      return dentro(r, inicio(30));
    });

    var fontes = agrupar(ult30, 'source');
    var campanhas = agrupar(
      ult30.filter(function (r) { return r.campaign; }),
      'campaign'
    );
    var referencias = agrupar(
      ult30.filter(function (r) { return r.referrer_host; }),
      'referrer_host'
    );
    var paginas = agrupar(ult30, 'landing_path');

    var recentes = rows.slice(0, 12).map(function (r) {
      return '<div class="dwav-recent">' +
        '<div><b>' + escapar(r.source || 'direto') + '</b>' +
        '<small>' + escapar(r.referrer_host || 'Acesso direto') + '</small></div>' +
        '<div><span>' + escapar(r.landing_path || '/') + '</span>' +
        '<small>' + dataHora(r.created_at) + '</small></div>' +
        '</div>';
    }).join('');

    return '' +
      '<div class="dwav-head">' +
        '<div><b>📍 Origem das visitas</b>' +
        '<p class="sub">Dados detalhados de site_visit_events · últimos 30 dias</p></div>' +
        '<button type="button" class="btn" data-dwav-refresh>↻ Atualizar</button>' +
      '</div>' +

      '<div class="dwav-kpis">' +
        '<div><b>' + numero(ult24.length) + '</b><small>Visitas · 24 horas</small>' +
          '<span>' + numero(unicos(ult24)) + ' únicos</span></div>' +
        '<div><b>' + numero(ult7.length) + '</b><small>Visitas · 7 dias</small>' +
          '<span>' + numero(unicos(ult7)) + ' únicos</span></div>' +
        '<div><b>' + numero(ult30.length) + '</b><small>Visitas · 30 dias</small>' +
          '<span>' + numero(unicos(ult30)) + ' únicos</span></div>' +
      '</div>' +

      '<div class="dwav-grid">' +
        lista('🌐 Origem', fontes) +
        lista('🎯 Campanhas', campanhas) +
        lista('↗ Sites de referência', referencias) +
        lista('📄 Páginas de entrada', paginas) +
      '</div>' +

      '<div class="dwav-recent-wrap"><b>🕒 Visitas recentes</b>' +
        (recentes || '<p class="sub">Nenhuma visita registrada.</p>') +
      '</div>' +

      '<p class="sub">Visitantes únicos são identificados pelo ID anônimo do navegador. ' +
      'O relatório considera no máximo ' + LIMITE +
      ' registros por consulta.</p>';
  }

  function painelTrafego() {
    var view = document.getElementById('view');
    if (!view) return null;

    // Procura somente os cartões principais do admin.
    var paineis = view.querySelectorAll(':scope > .panel');

    for (var i = 0; i < paineis.length; i++) {
      var titulo = paineis[i].querySelector(':scope > b');

      if (
        titulo &&
        titulo.textContent.indexOf('Tráfego do site') !== -1
      ) {
        return paineis[i];
      }
    }

    return null;
  }

  function criarArea() {
    var painel = painelTrafego();
    if (!painel) return null;

    var area = document.getElementById('dw-analytics-events');

    if (!area) {
      // Cria um cartão independente para o rastreador.
      var novoPainel = document.createElement('div');

      novoPainel.id = 'dw-analytics-panel';
      novoPainel.className = 'panel dwav-panel';

      area = document.createElement('section');
      area.id = 'dw-analytics-events';
      area.className = 'dw-origem';

      novoPainel.appendChild(area);

      // Insere o rastreador abaixo do cartão de tráfego.
      painel.insertAdjacentElement('afterend', novoPainel);
    }

    return area;
  }

  function estilo() {
    if (document.getElementById('dw-analytics-admin-style')) return;

    var s = document.createElement('style');
    s.id = 'dw-analytics-admin-style';
    s.textContent = `
      #dw-analytics-panel{
        display:block!important;
        position:relative;
        width:100%;
        max-width:100%;
        min-width:0;
        box-sizing:border-box;
        clear:both;
        margin:12px 0;
      }

      #dw-analytics-events{
        display:block;
        position:relative;
        width:100%;
        min-width:0;
        box-sizing:border-box;
        margin:0;
        padding:0;
      }

      .dwav-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
      .dwav-head p{margin:4px 0}
      .dwav-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}
      .dwav-kpis>div{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center;min-width:0}
      .dwav-kpis b{display:block;color:var(--gold);font-size:22px}
      .dwav-kpis small,.dwav-kpis span{display:block;color:var(--mut);font-size:11px}
      .dwav-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:14px}
      .dwav-list{min-width:0}
      .dwav-list .row{gap:8px;overflow-wrap:anywhere}
      .dwav-list .row span{min-width:0}
      .dwav-list .row b{white-space:nowrap;color:var(--gold)}
      .dwav-recent-wrap{margin-top:16px}
      .dwav-recent{display:grid;grid-template-columns:1fr 1.5fr;gap:8px;padding:8px 0;border-top:1px solid var(--line);font-size:12px}
      .dwav-recent>div{min-width:0;overflow-wrap:anywhere}
      .dwav-recent small{display:block;color:var(--mut);font-size:11px}

      @media(max-width:560px){
        .dwav-grid{grid-template-columns:1fr}
        .dwav-kpis{gap:5px}
        .dwav-kpis b{font-size:18px}
        .dwav-recent{grid-template-columns:1fr}
      }
    `;
    document.head.appendChild(s);
  }

  async function carregar(forcar) {
    if (BUSCANDO) return;
    if (!adminAtivo()) return;

    var area = criarArea();
    if (!area) return;

    if (!forcar && area.dataset.loaded === '1') return;

    if (typeof sb === 'undefined' || !sb) {
      area.textContent = 'Supabase ainda não está disponível.';
      return;
    }

    BUSCANDO = true;
    area.textContent = 'Carregando visitas detalhadas…';

    try {
      var desde = new Date();
      desde.setDate(desde.getDate() - 30);

      var resposta = await sb
        .from('site_visit_events')
        .select('visitor_id,session_id,source,medium,campaign,content,referrer_host,landing_path,created_at')
        .gte('created_at', desde.toISOString())
        .order('created_at', { ascending: false })
        .limit(LIMITE);

      if (resposta.error) throw resposta.error;

      ULTIMA = resposta.data || [];
      area.innerHTML = montar(ULTIMA);
      area.dataset.loaded = '1';

    } catch (erro) {
      area.innerHTML =
        '<b>Não foi possível carregar as visitas detalhadas.</b>' +
        '<p class="sub">' + escapar(erro.message || erro) + '</p>' +
        '<button type="button" class="btn" data-dwav-refresh>↻ Tentar novamente</button>';
      area.dataset.loaded = '1';
    } finally {
      BUSCANDO = false;
      // o admin foi redesenhado durante a consulta: preenche o quadro novo
      if (!area.isConnected) carregar(false);
    }
  }

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest
      ? e.target.closest('[data-dwav-refresh]')
      : null;

    if (!b) return;
    e.preventDefault();
    carregar(true);
  });

  function observar() {
    var view = document.getElementById('view');
    if (!view || !window.MutationObserver) return;

    var observer = new MutationObserver(function () {
      if (painelTrafego()) carregar(false);
    });

    observer.observe(view, { childList: true, subtree: true });
    if (painelTrafego()) carregar(false);
  }

  estilo();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', observar, { once: true });
  } else {
    observar();
  }

  console.info('[DarkWall] Analytics Admin V3 carregado.');
  })();
