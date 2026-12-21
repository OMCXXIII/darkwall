
/* =========================================================
   DARKWALL — CONTADORES CENTRALIZADOS v1.0
   Arquivo: dw-contadores.js

   Objetivos:
   - Centralizar views, downloads, favs e shares.
   - Manter compatibilidade com os módulos existentes.
   - Preservar os registros históricos do Supabase.
   - Não fazer upsert alternativo que possa contornar limites.
   - Reverter a atualização visual quando o RPC falhar.

   IMPORTANTE:
   Carregar depois de dw-engajar.js.
   ========================================================= */

(function () {
  'use strict';

  var root = window;

  if (root.__DW_CONTADORES_V1__) return;

  /*
   * Verifica se o DarkWall já carregou suas funções principais.
   * Se não carregou, não interfere no site.
   */
  if (
    typeof root.bump !== 'function' ||
    typeof root.paintStats !== 'function'
  ) {
    console.warn(
      '[DarkWall Contadores] Funções principais ainda não disponíveis.'
    );
    return;
  }

  var originalBump = root.bump;
  var filas = Object.create(null);

  var TIPOS = {
    views: true,
    downloads: true,
    favs: true,
    shares: true
  };

  function obterStats(w) {
    try {
      if (
        typeof stats !== 'undefined' &&
        stats &&
        typeof stats === 'object'
      ) {
        if (!stats[w.id]) {
          stats[w.id] = { wid: w.id };
        }

        return stats[w.id];
      }
    } catch (e) {
      console.warn('[DarkWall Contadores] Stats indisponíveis.', e);
    }

    return null;
  }

  function atualizarTela(w) {
    try {
      if (typeof root.paintStats === 'function') {
        root.paintStats(w);
      }
    } catch (e) {
      console.warn('[DarkWall Contadores] Falha visual.', e);
    }
  }

  function reverter(w, campo, quantidade) {
    try {
      var atual = obterStats(w);

      if (!atual) return;

      atual[campo] = Math.max(
        0,
        (Number(atual[campo]) || 0) - quantidade
      );

      atualizarTela(w);
    } catch (e) {
      console.warn('[DarkWall Contadores] Falha ao reverter.', e);
    }
  }

  /*
   * Função central.
   * Continua usando a RPC existente dw_bump.
   *
   * Não utiliza upsert como alternativa:
   * isso evita contornar os limites definidos no Supabase.
   */
  function novoBump(w, campo, quantidade) {
    if (!w || w.demo || !w.id) return;

    if (!TIPOS[campo]) {
      console.warn(
        '[DarkWall Contadores] Tipo de contador inválido:',
        campo
      );
      return;
    }

    quantidade = quantidade === undefined
      ? 1
      : Number(quantidade);

    if (!Number.isFinite(quantidade)) return;

    quantidade = Math.trunc(quantidade);

    if (!quantidade) return;

    var atual = obterStats(w);

    if (!atual) {
      console.warn(
        '[DarkWall Contadores] Não foi possível acessar stats.'
      );
      return;
    }

    /*
     * Atualização visual imediata.
     */
    atual[campo] = Math.max(
      0,
      (Number(atual[campo]) || 0) + quantidade
    );

    atualizarTela(w);

    /*
     * Sem conexão Supabase: mantém a interface,
     * mas não inventa confirmação de gravação.
     */
    if (typeof sb === 'undefined' || !sb) {
      console.warn(
        '[DarkWall Contadores] Supabase indisponível.'
      );
      reverter(w, campo, quantidade);
      return;
    }

    var chave = String(w.id) + ':' + campo;

    /*
     * Serializa chamadas do mesmo wallpaper e contador.
     */
    var anterior = filas[chave] || Promise.resolve();

    var tarefa = anterior
      .catch(function () {})
      .then(function () {
        return sb.rpc('dw_bump', {
          p_wid: w.id,
          p_k: campo,
          p_n: quantidade
        });
      })
      .then(function (resposta) {
        if (resposta && resposta.error) {
          throw resposta.error;
        }

        return true;
      })
      .catch(function (erro) {
        /*
         * Se a RPC falhar, desfaz somente a alteração
         * visual desta chamada.
         *
         * Não grava diretamente na tabela stats.
         */
        reverter(w, campo, quantidade);

        console.error(
          '[DarkWall Contadores] Erro ao registrar ' +
          campo + ' de ' + w.id,
          erro
        );

        return false;
      });

    filas[chave] = tarefa;

    return tarefa;
  }

  /*
   * Substitui a função global mantendo o mesmo nome.
   * dw-midia.js e dw-engajar.js continuam chamando bump().
   */
  root.bump = novoBump;

  root.__DW_CONTADORES_V1__ = {
    versao: '1.0',
    ativo: true,
    tipos: Object.keys(TIPOS),
    bumpOriginal: originalBump
  };

  console.info(
    '[DarkWall Contadores] Sistema centralizado carregado.'
  );

})();
