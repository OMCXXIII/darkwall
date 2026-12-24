
/* =========================================================
   DARKWALL — CONTADORES CENTRALIZADOS v2.0
   Arquivo: dw-contadores.js

   Objetivos:
   - Centralizar views, downloads, favs e shares.
   - Confirmar a gravação no Supabase antes de manter
     a atualização visual.
   - Reverter a atualização quando a gravação for recusada.
   - Preservar os dados históricos.
   - Não contornar os limites de proteção contra abuso.
   - Manter compatibilidade com os módulos existentes.

   DEPENDÊNCIA:
   Supabase RPC: dw_bump_v2
   A função deve retornar BOOLEAN:
   true  = gravação aceita
   false = gravação recusada

   Carregar depois de dw-engajar.js.
   ========================================================= */

(function () {
  'use strict';

  var root = window;

  if (root.__DW_CONTADORES_V2__) return;

  /*
   * Verifica as funções principais do DarkWall.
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

  /*
   * Obtém os dados locais dos contadores.
   */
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
      console.warn(
        '[DarkWall Contadores] Stats indisponíveis.',
        e
      );
    }

    return null;
  }

  /*
   * Atualiza os números exibidos na interface.
   */
  function atualizarTela(w) {
    try {
      if (typeof root.paintStats === 'function') {
        root.paintStats(w);
      }
    } catch (e) {
      console.warn(
        '[DarkWall Contadores] Falha visual.',
        e
      );
    }
  }

  /*
   * Reverte uma atualização visual não confirmada.
   */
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
      console.warn(
        '[DarkWall Contadores] Falha ao reverter.',
        e
      );
    }
  }

  /*
   * Interpreta a resposta da RPC.
   * Só aceita confirmação explícita do servidor.
   */
  function confirmou(resposta) {
    if (!resposta || resposta.error) {
      return false;
    }

    if (resposta.data === true) {
      return true;
    }

    if (
      resposta.data &&
      typeof resposta.data === 'object' &&
      resposta.data.ok === true
    ) {
      return true;
    }

    return false;
  }

  /*
   * Nova função central de contadores.
   */
  function novoBump(w, campo, quantidade) {
    if (!w || w.demo || !w.id) return;

    if (!TIPOS[campo]) {
      console.warn(
        '[DarkWall Contadores] Tipo inválido:',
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

    /*
     * Somente favoritos podem receber incremento negativo.
     */
    if (quantidade < 0 && campo !== 'favs') {
      console.warn(
        '[DarkWall Contadores] Operação negativa bloqueada:',
        campo
      );
      return;
    }

    var atual = obterStats(w);

    if (!atual) {
      console.warn(
        '[DarkWall Contadores] Não foi possível acessar stats.'
      );
      return;
    }

    /*
     * Atualização visual provisória.
     */
    atual[campo] = Math.max(
      0,
      (Number(atual[campo]) || 0) + quantidade
    );

    atualizarTela(w);

    /*
     * Sem Supabase, reverte a alteração.
     */
    if (
      typeof sb === 'undefined' ||
      !sb ||
      typeof sb.rpc !== 'function'
    ) {
      console.warn(
        '[DarkWall Contadores] Supabase indisponível.'
      );

      reverter(w, campo, quantidade);
      return Promise.resolve(false);
    }

    var chave = String(w.id) + ':' + campo;

    /*
     * Serializa operações do mesmo wallpaper e contador.
     */
    var anterior = filas[chave] || Promise.resolve();

    var tarefa = anterior
      .catch(function () {})
      .then(function () {

        return sb.rpc('dw_bump_v2', {
          p_wid: String(w.id),
          p_k: campo,
          p_n: quantidade
        });

      })
      .then(function (resposta) {

        if (!confirmou(resposta)) {
          throw (
            resposta && resposta.error
              ? resposta.error
              : new Error(
                  'O Supabase não confirmou a gravação.'
                )
          );
        }

        return true;

      })
      .catch(function (erro) {

        /*
         * Reverte somente esta operação.
         * Não altera diretamente a tabela stats.
         */
        reverter(w, campo, quantidade);

        console.error(
          '[DarkWall Contadores] Falha ao registrar ' +
          campo + ' de ' + w.id,
          erro
        );

        return false;
      });

    filas[chave] = tarefa;

    return tarefa;
  }

  /*
   * Mantém o nome global usado pelos módulos existentes.
   */
  root.bump = novoBump;

  /*
   * Identificação da versão ativa.
   */
  root.__DW_CONTADORES_V2__ = {
    versao: '2.0',
    ativo: true,
    rpc: 'dw_bump_v2',
    tipos: Object.keys(TIPOS),
    bumpOriginal: originalBump
  };

  console.info(
    '[DarkWall Contadores] Sistema v2 carregado.'
  );

})();
