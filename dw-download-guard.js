
/* =========================================================
   DARKWALL — DOWNLOAD GUARD
   Proteção complementar ao dw-engajar.js.
   Bloqueia chamadas diretas de download de itens grátis
   ainda não liberados pelo compartilhamento.
   ========================================================= */
(function () {
  'use strict';

  if (window.__DW_DOWNLOAD_GUARD__) return;
  window.__DW_DOWNLOAD_GUARD__ = true;

  function ler(chave, padrao) {
    try {
      var valor = localStorage.getItem(chave);
      return valor ? JSON.parse(valor) : padrao;
    } catch (e) {
      return padrao;
    }
  }

  function admin() {
    try {
      return typeof isAdmin !== 'undefined' && isAdmin === true;
    } catch (e) {
      return false;
    }
  }

  function segundosRestantes(id) {
    var wait = ler('dw_wait', {});
    var fim = Number(wait && wait[id]) || 0;
    return Math.max(0, Math.ceil((fim - Date.now()) / 1000));
  }

  function liberado(id) {
    var shared = ler('dw_shared', []);
    return Array.isArray(shared) && shared.indexOf(id) !== -1;
  }

  function bloquear(w) {
    if (!w || !w.id || w.demo || w.premium || admin()) return false;
    return !liberado(w.id);
  }

  function mensagem(w) {
    var n = segundosRestantes(w.id);
    var btn = document.getElementById('md');

    if (btn) {
      btn.disabled = true;
      btn.setAttribute('aria-disabled', 'true');
      btn.textContent = n > 0
        ? '🔒 Aguarde para baixar · ' + n + ' s'
        : '🔒 Compartilhe para liberar';
    }

    return false;
  }

  function instalar() {
    if (typeof window.download !== 'function') {
      return false;
    }

    if (window.download.__dwGuarded) return true;

    var original = window.download;

    function protegido(w) {
      if (bloquear(w)) {
        return Promise.resolve(mensagem(w));
      }

      return original.apply(this, arguments);
    }

    protegido.__dwGuarded = true;
    protegido.__dwOriginal = original;
    window.download = protegido;

    console.info('[DarkWall] Proteção complementar de download ativa.');
    return true;
  }

  if (!instalar()) {
    var tentativas = 0;
    var timer = setInterval(function () {
      tentativas++;

      if (instalar() || tentativas >= 15) {
        clearInterval(timer);
      }
    }, 500);
  }
})();
