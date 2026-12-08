/* js/importar-modulos.js — importação de .json conforme os módulos desta versão do app (window.ImportarModulos).
 *
 * [302ª] NOVO — pedido verbatim: "Ao importar .json, o app deverá implementar o que conseguir ler naquela versão
 * reduzida em que se encontra."
 *  - detectar(json): reconhece, além do backup/mapa do app, o banco de sons do Ruidário (array de { nome, p }) e o
 *    projeto do VanishCam ({ type: 'vanishcam-project' }) — formatos que antes eram "outro JSON (ignorado)".
 *  - especial(json, nome): aplica esses dois (banco → mesmo localStorage 'ruidario.banco' que o Ruidário usa;
 *    projeto → abre a tela do VanishCam com ele) quando o módulo existe; senão diz que ficou de fora.
 *  - filtrar(dump): do backup/mapa, fica só o que esta versão usa — patrimônios (Conferência, Fotos, Planta ou 3D),
 *    mapas (Planta, Fotos ou 3D), fotos (Fotos, Planta ou 3D; só com a Conferência, apenas as fotos anexadas aos
 *    patrimônios), scripts dos objetos (motor) — e devolve a lista do que ficou de fora, para o aviso final.
 * No app completo nada é filtrado.
 */
(function () {
  'use strict';
  const M = () => window.ModulosApp;
  const tem = (id) => !M() || M().tem(id);
  const qtd = (a) => (Array.isArray(a) ? a.length : 0);

  const ImportarModulos = {
    /** 'ruidario-banco' | 'ruidario-gravacao' | 'vanishcam-projeto' | null */
    detectar(j) {
      if (Array.isArray(j) && j.length && j.every((x) => x && typeof x === 'object' && x.p && typeof x.p === 'object' && !('patrimonio' in x))) return 'ruidario-banco';
      if (j && typeof j === 'object' && j.formato === 'ruidario-gravacao-1') return 'ruidario-gravacao';
      if (j && typeof j === 'object' && (j.type === 'vanishcam-project' || j.type === 'fspy-web-project')) return 'vanishcam-projeto';
      return null;
    },

    /** Rótulo para a janela "Conteúdo identificado" (ArchiveCodec.classificar). */
    rotulo(tipo, j) {
      if (tipo === 'ruidario-banco') return { rotulo: 'banco de sons do Ruidário', detalhe: qtd(j) + ' som(ns)' + (tem('ruidario') ? '' : ' — o Ruidário não faz parte desta versão') };
      if (tipo === 'ruidario-gravacao') return { rotulo: 'gravação do Ruidário', detalhe: qtd(j.notas) + ' nota(s) — abra no próprio Ruidário (⏺ Gravação)' };
      if (tipo === 'vanishcam-projeto') return { rotulo: 'projeto do VanishCam', detalhe: tem('vanishcam') ? 'abre na tela do VanishCam' : 'o VanishCam não faz parte desta versão' };
      return null;
    },

    /** Aplica um JSON de Ruidário/VanishCam. Devolve { ok, msg } ou null se não for um desses formatos. */
    async especial(j, nome) {
      const tipo = this.detectar(j);
      if (!tipo) return null;
      if (tipo === 'ruidario-banco') {
        if (!tem('ruidario')) return { ok: false, msg: `${nome}: banco do Ruidário — o Ruidário não faz parte desta versão` };
        let banco = [];
        try { banco = JSON.parse(localStorage.getItem('ruidario.banco') || '[]'); } catch (e) { banco = []; }
        const nomes = new Set(banco.map((x) => JSON.stringify(x.p)));
        const novos = j.filter((x) => !nomes.has(JSON.stringify(x.p)));
        try { localStorage.setItem('ruidario.banco', JSON.stringify(banco.concat(novos))); } catch (e) { return { ok: false, msg: `${nome}: não foi possível gravar o banco do Ruidário (${e.message})` }; }
        return { ok: true, msg: `${nome}: ${novos.length} som(ns) no 📦 Banco do Ruidário` + (j.length - novos.length ? ` (${j.length - novos.length} já estavam lá)` : '') };
      }
      if (tipo === 'ruidario-gravacao') return { ok: false, msg: `${nome}: gravação do Ruidário — abra pelo próprio Ruidário (⏺ Gravação)` };
      if (tipo === 'vanishcam-projeto') {
        if (!tem('vanishcam')) return { ok: false, msg: `${nome}: projeto do VanishCam — o VanishCam não faz parte desta versão` };
        try {
          await window.App.navigate('vanishcam');
          for (let i = 0; i < 40 && typeof window.loadProjectData !== 'function'; i++) await new Promise((r) => setTimeout(r, 100));
          if (typeof window.loadProjectData !== 'function') throw new Error('o VanishCam não terminou de abrir');
          await window.loadProjectData(j);
          return { ok: true, msg: `${nome}: projeto aberto no 📐 VanishCam` };
        } catch (e) { return { ok: false, msg: `${nome}: não foi possível abrir no VanishCam (${e.message})` }; }
      }
      return null;
    },

    /** Fica só com o que esta versão usa. Devolve { dados, ignorados: [texto] }. */
    filtrar(d) {
      if (!M() || !M().recortado || !d || typeof d !== 'object') return { dados: d, ignorados: [] };
      const out = Object.assign({}, d), ign = [];
      const temMapa = tem('planta') || tem('fotos') || tem('ver3d');
      const usaItens = tem('conferencia') || temMapa;
      if (!usaItens && (qtd(out.items) || qtd(out.types) || qtd(out.sectors))) {
        if (qtd(out.items)) ign.push(`${qtd(out.items)} patrimônio(s)`);
        out.items = []; out.types = []; out.sectors = [];
      }
      if (!temMapa && qtd(out.maps)) { ign.push(`${qtd(out.maps)} mapa(s)`); out.maps = []; }
      ['mapPhotos', 'fotosDeAmbiente'].forEach((k) => {
        if (!qtd(out[k])) return;
        if (temMapa) return;
        // só a Conferência: ficam as fotos anexadas aos patrimônios (fotoAnexadaId) ou marcadas como de patrimônio
        const anexadas = new Set((out.items || []).map((i) => i && i.fotoAnexadaId).filter(Boolean));
        const fica = usaItens ? out[k].filter((f) => f && (anexadas.has(f.id) || f.tipo === 'patrimonio')) : [];
        if (fica.length < out[k].length) ign.push(`${out[k].length - fica.length} foto(s) do ambiente`);
        out[k] = fica;
      });
      if (qtd(out.scripts) && !tem('motor')) { ign.push(`${qtd(out.scripts)} script(s) de objetos`); out.scripts = []; }
      return { dados: out, ignorados: ign };
    },

    /** Aviso final: o que foi aplicado de Ruidário/VanishCam e o que ficou de fora. */
    avisar(especiais, ignorados) {
      const linhas = [];
      (especiais || []).forEach((r) => linhas.push((r.ok ? '✅ ' : '⏭️ ') + r.msg));
      if ((ignorados || []).length) linhas.push('⏭️ Ficou de fora (esta versão do app não usa): ' + [...new Set(ignorados)].join(', '));
      if (!linhas.length) return;
      if (window.Utils) Utils.toast(linhas.join(' · '), { type: (especiais || []).some((r) => r.ok) || !(ignorados || []).length ? 'ok' : 'warn', duration: 7000 });
      if (window.EventLog && EventLog.log) { try { EventLog.log('Importação nesta versão do app: ' + linhas.join(' | '), { tipo: 'info' }); } catch (e) { /* ignora */ } }
    },
  };
  window.ImportarModulos = ImportarModulos;
})();
