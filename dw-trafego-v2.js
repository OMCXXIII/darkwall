
/* =========================================================
   DARKWALL — TRÁFEGO V2
   Versão segura: elimina o painel duplicado.
   
   Mantém:
   - Registro de visitantes e sessões em site_visit_events;
   - Origem, campanha, página de entrada e referência;
   - Identificação anônima por navegador;
   - Painel antigo do admin sem alterações;
   - Compatibilidade com o restante do index.html.

   Não altera tabelas, pedidos, pagamentos ou contadores.
   ========================================================= */

(function () {
  'use strict';

  if (window.__DW_TRAFEGO_V2__) return;
  window.__DW_TRAFEGO_V2__ = true;

  var CHAVE_VISITANTE = 'dw_vid';
  var CHAVE_SESSAO = 'dw_sid';
  var CHAVE_REGISTRADA = 'dw_v2';

  function uuid() {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        return window.crypto.randomUUID();
      }

      if (window.crypto && window.crypto.getRandomValues) {
        var a = new Uint8Array(16);
        window.crypto.getRandomValues(a);

        a[6] = (a[6] & 0x0f) | 0x40;
        a[8] = (a[8] & 0x3f) | 0x80;

        return Array.prototype.map.call(a, function (b) {
          return ('0' + b.toString(16)).slice(-2);
        }).join('').replace(
          /^(.{8})(.{4})(.{4})(.{4})(.{12})$/,
          '$1-$2-$3-$4-$5'
        );
      }
    } catch (e) {}

    return 'dw-' + Date.now().toString(36) + '-' +
      Math.random().toString(36).slice(2);
  }

  function guardarIdentificador(storage, chave) {
    try {
      var valor = storage.getItem(chave);

      if (!valor) {
        valor = uuid();
        storage.setItem(chave, valor);
      }

      return valor;
    } catch (e) {
      return uuid();
    }
  }

  function origem() {
    try {
      var params = new URLSearchParams(window.location.search);

      var utm = params.get('utm_source') ||
        params.get('src') ||
        params.get('ref');

      if (utm) {
        return utm.toLowerCase()
          .replace(/[^a-z0-9._-]/g, '')
          .slice(0, 80);
      }

      if (params.get('gclid')) return 'google-ads';
      if (params.get('fbclid')) return 'facebook-ads';

      if (!document.referrer) return 'direto';

      var host = new URL(document.referrer).hostname
        .toLowerCase()
        .replace(/^(www|m|l|lm|mobile|web)\./, '');

      var atual = window.location.hostname
        .toLowerCase()
        .replace(/^www\./, '');

      if (host === atual) return 'interno';

      var fontes = [
        [/instagram\./, 'instagram'],
        [/tiktok\./, 'tiktok'],
        [/facebook\.|fb\.|fb\.me/, 'facebook'],
        [/pinterest\.|pin\.it/, 'pinterest'],
        [/whatsapp|wa\.me/, 'whatsapp'],
        [/telegram|t\.me/, 'telegram'],
        [/youtube\.|youtu\.be/, 'youtube'],
        [/google\./, 'google'],
        [/bing\.|duckduckgo|yahoo\./, 'busca']
      ];

      for (var i = 0; i < fontes.length; i++) {
        if (fontes[i][0].test(host)) return fontes[i][1];
      }

      return host.slice(0, 80) || 'direto';
    } catch (e) {
      return 'direto';
    }
  }

  function registrar() {
    try {
      if (window.__DW_TRAFEGO_V2_REGISTRADO__) return;

      try {
  if (typeof isAdmin !== 'undefined' && isAdmin === true) return;
} catch (e) {}
      if (window.location.hash === '#admin') return;

      if (typeof sb === 'undefined' || !sb) return;

      try {
        if (sessionStorage.getItem(CHAVE_REGISTRADA)) return;
      } catch (e) {}

      var params = new URLSearchParams(window.location.search);
      var refHost = null;

      try {
        if (document.referrer) {
          refHost = new URL(document.referrer).hostname.slice(0, 160);
        }
      } catch (e) {}

      var dados = {
        p_visitor_id: guardarIdentificador(localStorage, CHAVE_VISITANTE),
        p_session_id: guardarIdentificador(sessionStorage, CHAVE_SESSAO),
        p_source: origem(),
        p_medium: (params.get('utm_medium') || '').slice(0, 100) || null,
        p_campaign: (params.get('utm_campaign') || '').slice(0, 150) || null,
        p_content: (params.get('utm_content') || '').slice(0, 150) || null,
        p_referrer_host: refHost,
        p_landing_path: (
          window.location.pathname +
          window.location.search
        ).slice(0, 500)
      };

      sb.rpc('dw_track_visit_v2', dados)
        .then(function (resposta) {
          if (resposta && resposta.error) {
            console.warn(
              '[DarkWall tráfego] Não foi possível registrar a visita:',
              resposta.error.message || resposta.error
            );
            return;
          }

          window.__DW_TRAFEGO_V2_REGISTRADO__ = true;

          try {
            sessionStorage.setItem(CHAVE_REGISTRADA, '1');
          } catch (e) {}
        })
        .catch(function (erro) {
          console.warn('[DarkWall tráfego] Falha de conexão:', erro);
        });

    } catch (erro) {
      console.warn('[DarkWall tráfego] Erro:', erro);
    }
  }

  /*
   * Espera o Supabase estar disponível.
   * Não altera nem remove dados de armazenamento do admin.
   */
  var tentativas = 0;

  function iniciar() {
    if (typeof sb !== 'undefined' && sb) {
      registrar();
      return;
    }

    tentativas++;

    if (tentativas < 12) {
      window.setTimeout(iniciar, 1000);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }

  /*
   * Remove o painel duplicado caso tenha sido criado por
   * uma versão anterior deste módulo durante a mesma sessão.
   */
  function removerPainelDuplicado() {
    var painel = document.getElementById('dwtv2');

    if (painel) {
      painel.remove();
    }
  }

  removerPainelDuplicado();

  console.info(
    '[DarkWall] Tráfego v2 ativo. Painel duplicado desativado.'
  );

})();
