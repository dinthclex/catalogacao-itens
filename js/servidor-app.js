/* js/servidor-app.js — [322ª] O APP RODANDO POR UM SERVIDOR: detecção, pasta de dados (storage/) e sincronização automática.
 *
 * Pedidos verbatim:
 *  • "Faça uma verificação em todos os recursos do app que ficam limitados ao 'file:///' para que funcionem corretamente e de forma
 *    simples quando estiverem rodando por um servidor. Por exemplo, quando estiver rodando por um servidor, os arquivos devem ser
 *    guardados (além do IndexedDB opcionalmente) em uma pasta do app."
 *  • "Ao rodar por um servidor, todas as coisas devem estar preparadas, simples e intuitivas para que funcionem. [...] (neste caso o PC
 *    é o servidor e vários celulares e outros PCs podem se conectar a ele para enviar informações para ele em um pc. Ações padrão devem
 *    ser executadas para não sobrecarregar o servidor nem entupir de arquivos duplicados)."
 *
 * O QUE FAZ (só quando a página veio de http(s) e o servidor do app — server/receive.php ou receive.js — respondeu):
 *  • ServidorApp.info: endereços desta máquina na rede local, porta, pasta de dados, limites (ação 'info-servidor').
 *  • GUARDA NA PASTA, sozinho, em segundo plano (ligado por padrão; Configurações › Servidor e rede › 📁 Pasta do app):
 *      mapas  → storage/text/mapas/<nome>__<id>.json      (um arquivo por mapa, sobrescrito; arraste no app para importar)
 *      fotos  → storage/images/fotos/<mapa>__<id>/<foto>.jpg + .json
 *    O IndexedDB continua sendo a cópia de trabalho do navegador (rápida e offline); a pasta é a cópia durável, que sobrevive a
 *    "limpar dados do navegador" e junta o que vários aparelhos mandam. "Restaurar da pasta" (Configurações) traz tudo de volta.
 *  • CONTRA SOBRECARGA E DUPLICADOS (ações padrão): só manda o que mudou (impressão digital de cada mapa/foto guardada no aparelho,
 *    e o servidor confere de novo); um envio por vez, com intervalo; espera 15 s depois da última mudança; a imagem da foto só vai
 *    quando a própria imagem muda (mexer nas bolinhas manda só os dados); erro de rede → tenta de novo em 2 min; arquivo grande
 *    demais para o servidor → avisa uma vez e pula até mudar; mapa/foto apagado → vai para storage/lixeira/ (nada some de vez).
 * [323ª] APARELHOS QUE SÓ ENVIAM ARQUIVOS. Pedido verbatim: "Sobre usar celulares e PCs para se conectarem ao servidor, deve ser possível
 *    enviar os arquivos gerados nos aparelhos para o servidor, não se conectar e usar a câmera. É só para enviar os arquivos. No caso dos
 *    patrimônios deve ser possível guardar todos os arquivos enviados separadamente por ID de aparelho. A mesclagem pode ser feita
 *    posteriormente. A questão é poder enviar os arquivos para o servidor numa rede local para servir de ponto central de guardar arquivos."
 *  • Cada aparelho tem um ID (gerado uma vez, guardado nele) e um nome editável ("Celular do João"). O celular/outro PC usa o app do jeito
 *    que quiser — a cópia dele (file:///, instalada) ou aberta pelo endereço do servidor — e, com o endereço do servidor em Configurações ›
 *    Servidor e rede, MANDA para o PC: os patrimônios (um .json por item), os mapas e as fotos, para storage/aparelhos/<nome>__<id>/.
 *    Nada se mistura com o catálogo do PC; no PC, "📱 Aparelhos" lista quem mandou o quê e "🔀 Mesclar" traz para o catálogo dele (pelo
 *    importador de sempre, que pergunta o que fazer com os repetidos) — quando quiser.
 *  • O próprio PC (aberto por localhost) continua como na 322ª: mapas em text/mapas/, fotos em images/fotos/, itens pelo salvamento
 *    automático de sempre.
 *  • As mesmas proteções: só o que mudou (impressão digital por item), um envio por vez, item apagado → lixeira, item grande demais → pula.
 * JavaScript global puro; por servidor ou por file:/// (com o endereço do servidor configurado).
 */
(function () {
  'use strict';
  const T = (m, o) => { try { window.Utils?.toast?.(m, o); } catch (e) { /* ignora */ } };
  /* impressão digital rápida (cyrb53) — crypto.subtle não existe em http://IP-da-rede (só em https/localhost) */
  function hash(str, seed) {
    let h1 = 0xdeadbeef ^ (seed || 0), h2 = 0x41c6ce57 ^ (seed || 0);
    for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36) + '-' + str.length.toString(36);
  }
  const chaveImagem = (d) => (d ? d.length + ':' + hash(d.slice(0, 256) + d.slice(-256)) : '');

  const S = {
    ativo: false, url: null, info: null, estado: 'parado', ultimo: null, erro: null,
    enviados: { mapas: {}, mapasEm: {}, fotos: {}, fotosImg: {}, grandes: {}, itens: {} },
    aparelho: null, remoto: false,
    _timer: null, _rodando: false, _proxima: 0, _ouvintes: new Set(),

    porServidor() { return /^https?:$/.test(location.protocol); },
    on(fn) { this._ouvintes.add(fn); return () => this._ouvintes.delete(fn); },
    _avisar() { this._ouvintes.forEach((fn) => { try { fn(this.resumo()); } catch (e) { /* ignora */ } }); },
    resumo() { return { ativo: this.ativo, url: this.url, info: this.info, estado: this.estado, ultimo: this.ultimo, erro: this.erro, mapas: Object.keys(this.enviados.mapas).length, fotos: Object.keys(this.enviados.fotos).length, itens: Object.keys(this.enviados.itens || {}).length, aparelho: this.aparelho, remoto: this.remoto }; },
    /** [323ª] este aparelho é o próprio servidor (aberto por localhost)? Senão, é um "aparelho" que manda os arquivos para a pasta dele */
    ehEstePC() { return this.porServidor() && /^(localhost|127\.|\[::1\])/.test(location.hostname); },
    async carregarAparelho() {
      const DB = window.DB; let id = await DB.getSetting('aparelhoId323', ''), nome = await DB.getSetting('aparelhoNome323', '');
      if (!/^[A-Za-z0-9_-]{4,64}$/.test(id || '')) { id = 'ap-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); await DB.setSetting('aparelhoId323', id); }
      if (!nome) { const ua = navigator.userAgent || ''; nome = /Android/i.test(ua) ? 'Celular Android' : /iPhone|iPad/i.test(ua) ? 'iPhone/iPad' : /Windows/i.test(ua) ? 'PC Windows' : /Mac/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'PC Linux' : 'Aparelho'; }
      this.aparelho = { id, nome }; return this.aparelho;
    },
    async definirNomeAparelho(nome) { const n = String(nome || '').trim().slice(0, 60); if (!n) return; await window.DB.setSetting('aparelhoNome323', n); if (this.aparelho) this.aparelho.nome = n; this._avisar(); },
    _ap(corpo) { return this.remoto && this.aparelho ? Object.assign({ aparelho: this.aparelho }, corpo) : corpo; },

    async post(corpo, opc) {
      const url = this.url || await window.DB?.getSetting?.('servidorUrl', '');
      if (!url) throw new Error('sem servidor');
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), (opc && opc.prazo) || 60000);
      try {
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo), signal: ctl.signal });
        const j = await res.json().catch(() => null);
        if (!res.ok && !(j && j.erro)) throw Object.assign(new Error('servidor respondeu ' + res.status), { status: res.status });
        return Object.assign({ _status: res.status }, j || {});
      } finally { clearTimeout(to); }
    },

    /** Chamado no boot (App, depois da detecção do servidor). */
    async iniciar() {
      if (this._iniciado) return;
      this.url = await window.DB?.getSetting?.('servidorUrl', '') || '';
      if (!this.url) return;   // [323ª] por file:/// também, se o endereço do servidor estiver configurado (o aparelho só envia)
      this._iniciado = true;
      try { await this.carregarAparelho(); } catch (e) { /* sem DB ainda */ }
      this.remoto = !this.ehEstePC();
      try { this.info = await this.post({ acao: 'info-servidor' }, { prazo: 6000 }); } catch (e) { this.info = null; }
      if (!this.info || !this.info.ok) { this.info = null; this._avisar(); return; }   // servidor de versão antiga: só a API de antes
      this.ativo = true;
      try { const e = await window.DB.getSetting('servidorEnviados322', null); if (e && typeof e === 'object') this.enviados = Object.assign({ mapas: {}, mapasEm: {}, fotos: {}, fotosImg: {}, grandes: {}, itens: {} }, e); } catch (e) { /* começa do zero */ }
      if (this.remoto) this._ganchoItens();
      document.documentElement.classList.add('por-servidor322');
      if (await this.guardarNaPasta()) {
        try { window.PSM?.on?.((ev) => { if (ev === 'gravado') this.agendar(15000); }); } catch (e) { /* ignora */ }
        setInterval(() => this.agendar(1000), 180000);   // fotos novas/alteradas e mapas apagados: a cada 3 min
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') this.agendar(0); });
        this.agendar(8000);
      }
      this._avisar();
    },
    async guardarNaPasta() { return (await window.DB?.getSetting?.('servidorGuardarPasta', true)) !== false; },
    async definirGuardarNaPasta(v) { await window.DB.setSetting('servidorGuardarPasta', !!v); if (v) { this._iniciado = false; await this.iniciar(); this.agendar(500); } },

    agendar(ms) {
      if (!this.ativo) return;
      const quando = Date.now() + Math.max(0, ms || 0);
      if (this._timer && this._proxima <= quando) return;
      clearTimeout(this._timer); this._proxima = quando;
      this._timer = setTimeout(() => { this._timer = null; this.sincronizar().catch(() => {}); }, Math.max(0, ms || 0));
    },

    async _gravarEnviados() { try { await window.DB.setSetting('servidorEnviados322', this.enviados); } catch (e) { /* ignora */ } },

    /** Manda para a pasta do servidor só o que mudou. Um pedido por vez. */
    async sincronizar(opc) {
      if (!this.ativo || this._rodando || !(await this.guardarNaPasta())) return null;
      this._rodando = true; this.estado = 'enviando'; this.erro = null; this._avisar();
      const r = { mapas: 0, fotos: 0, iguais: 0, arquivados: 0, falhas: 0 };
      const pausa = () => new Promise((ok) => setTimeout(ok, 120));
      try {
        /* [336ª] gargalo na abertura com muitos mapas: antes lia TODOS os mapas inteiros (getAllMaps) só para conferir a data de cada um.
           Agora confere pelos resumos (só o registro do mapa, sem as partes) e carrega por inteiro só o mapa que mudou — e o descarrega
           de novo depois de enviar, se ele não estava aberto. */
        const DB = window.DB; const nomes = {};
        const resumos = typeof DB.getResumoMapas335 === 'function' ? await DB.getResumoMapas335() : await DB.getAllMaps();
        for (const r0 of resumos) {
          nomes[r0.id] = r0.nome || r0.name || '';
          const em = r0.atualizadoEm || '';
          if (em && this.enviados.mapasEm[r0.id] === em && this.enviados.mapas[r0.id]) continue;   // não mudou desde o último envio: nem calcula
          const psm = window.PSM, eraResumo = !!(psm && psm.activeState && psm.activeState.get(r0.id) && psm.activeState.get(r0.id).__parcial335);
          const m = r0.__parcial335 || eraResumo ? await DB.getMap(r0.id) : r0; if (!m) continue;
          const soltar = () => { try { if (eraResumo && psm.descarregar335 && !(window.MapView && MapView._map && MapView._map.id === m.id) && !(window.View3D && View3D._map && View3D._map.id === m.id)) psm.descarregar335(m.id); } catch (e) { /* ignora */ } };
          const json = JSON.stringify(m), h = hash(json);
          if (this.enviados.mapas[m.id] === h || this.enviados.grandes['m:' + m.id] === h) { this.enviados.mapasEm[m.id] = em; soltar(); continue; }
          try {
            const res = await this.post(this._ap({ acao: 'salvar-mapa', id: m.id, nome: nomes[m.id], hash: h, mapaJson: json }), { prazo: 120000 });
            if (res._status === 413) { soltar(); this.enviados.grandes['m:' + m.id] = h; T(`⚠️ O mapa "${nomes[m.id] || m.id}" é grande demais para o servidor guardar (${res.erro || ''}).`, { type: 'warn', duration: 6000 }); continue; }
            if (!res.ok) throw new Error(res.erro || 'falha');
            this.enviados.mapas[m.id] = h; this.enviados.mapasEm[m.id] = em; if (res.gravado) r.mapas++; else r.iguais++;
          } catch (e) { r.falhas++; if (!e.status) throw e; }
          soltar(); await pausa();
        }
        for (const id of Object.keys(this.enviados.mapas)) {
          if (nomes[id] !== undefined) continue;
          try { await this.post(this._ap({ acao: 'arquivar', tipo: 'mapa', id })); delete this.enviados.mapas[id]; delete this.enviados.mapasEm[id]; r.arquivados++; } catch (e) { r.falhas++; }
        }
        const fotos = await DB.getAllAmbientePhotos(); const vivas = new Set();
        for (const f of fotos) {
          vivas.add(f.id);
          const { dataUrl, ...meta } = f;
          const h = hash(JSON.stringify(meta)) + '|' + chaveImagem(dataUrl);
          if (this.enviados.fotos[f.id] === h || this.enviados.grandes['f:' + f.id] === h) continue;
          const ki = chaveImagem(dataUrl), mandarImg = this.enviados.fotosImg[f.id] !== ki;
          const corpo = this._ap({ acao: 'salvar-foto', id: f.id, mapaId: f.ambienteId || 'sem-mapa', mapaNome: nomes[f.ambienteId] || (f.tipo === 'patrimonio' ? 'fotos-de-patrimonio' : ''), hash: h, metaJson: JSON.stringify(meta) });
          try {
            let res = await this.post(mandarImg ? Object.assign({ dataUrl }, corpo) : corpo, { prazo: 120000 });
            if (res.precisaImagem) res = await this.post(Object.assign({ dataUrl }, corpo), { prazo: 120000 });
            if (res._status === 413) { this.enviados.grandes['f:' + f.id] = h; continue; }
            if (!res.ok) throw new Error(res.erro || 'falha');
            this.enviados.fotos[f.id] = h; this.enviados.fotosImg[f.id] = ki; if (res.gravado) r.fotos++; else r.iguais++;
          } catch (e) { r.falhas++; if (!e.status) throw e; }
          await pausa();
        }
        for (const id of Object.keys(this.enviados.fotos)) {
          if (vivas.has(id)) continue;
          try { await this.post(this._ap({ acao: 'arquivar', tipo: 'foto', id })); delete this.enviados.fotos[id]; delete this.enviados.fotosImg[id]; r.arquivados++; } catch (e) { r.falhas++; }
        }
        /* [323ª] patrimônios deste aparelho → storage/aparelhos/<nome>__<id>/itens/ (só quando este aparelho NÃO é o PC do servidor) */
        if (this.remoto && this.aparelho && DB.getAllItems) {
          r.itens = 0; const itens = await DB.getAllItems(); const vivos = new Set(); this.enviados.itens = this.enviados.itens || {};
          for (const it of itens) {
            if (!it || !it.id) continue; vivos.add(it.id);
            const json = JSON.stringify(it), h = hash(json); if (this.enviados.itens[it.id] === h || this.enviados.grandes['i:' + it.id] === h) continue;
            try {
              const res = await this.post(this._ap({ acao: 'salvar-item-aparelho', id: it.id, patrimonio: it.patrimonio || '', hash: h, itemJson: json }), { prazo: 120000 });
              if (res._status === 413) { this.enviados.grandes['i:' + it.id] = h; continue; }
              if (!res.ok) throw new Error(res.erro || 'falha');
              this.enviados.itens[it.id] = h; if (res.gravado) r.itens++; else r.iguais++;
            } catch (e) { r.falhas++; if (!e.status) throw e; }
            await pausa();
          }
          for (const id of Object.keys(this.enviados.itens)) { if (vivos.has(id)) continue; try { await this.post(this._ap({ acao: 'arquivar', tipo: 'item', id })); delete this.enviados.itens[id]; r.arquivados++; } catch (e) { r.falhas++; } }
        }
        this.estado = 'ok'; this.ultimo = Object.assign({ em: new Date().toISOString() }, r);
        if (opc && opc.avisar) T(`📁 Pasta do servidor em dia — ${r.itens != null ? r.itens + ' patrimônio(s), ' : ''}${r.mapas} mapa(s) e ${r.fotos} foto(s) gravados agora${r.arquivados ? `, ${r.arquivados} para a lixeira` : ''}${this.remoto ? ` (pasta deste aparelho: ${this.aparelho ? this.aparelho.nome : ''})` : ''}.`, { type: 'ok' });
      } catch (e) {
        this.estado = 'erro'; this.erro = (e && e.message) || String(e);
        this.agendar(120000);   // sem rede/servidor parado: tenta de novo em 2 min, sem insistir
      } finally {
        this._rodando = false; await this._gravarEnviados(); this._avisar();
      }
      return r;
    },

    /** Esquece o que já foi enviado (o próximo ciclo confere tudo de novo com o servidor — ele não regrava o que for igual). */
    async reenviarTudo() { this.enviados = { mapas: {}, mapasEm: {}, fotos: {}, fotosImg: {}, grandes: {}, itens: {} }; await this._gravarEnviados(); return this.sincronizar({ avisar: true }); },

    /** Traz os mapas e as fotos da pasta do servidor para este aparelho (pelo importador de sempre — pergunta os conflitos). */
    async restaurarDaPasta() {
      const res = await this.post({ acao: 'restauracao-pastas' }, { prazo: 300000 });
      if (!res || !res.ok || !res.backup) throw new Error((res && res.erro) || 'o servidor não devolveu os arquivos');
      const b = res.backup; if (!(b.maps || []).length && !(b.mapPhotos || []).length) { T('A pasta do servidor ainda não tem mapas nem fotos.', { type: 'warn' }); return false; }
      const arq = new File([JSON.stringify(b)], 'pasta-do-servidor.json', { type: 'application/json' });
      if (window.SettingsView && typeof SettingsView._importarArquivos === 'function') { await SettingsView._importarArquivos({ target: { files: [arq], value: '' } }); return true; }
      throw new Error('o importador do app não carregou');
    },

    /** Endereços para abrir o app nos outros aparelhos da rede. */
    linksDaRede() {
      const i = this.info; if (!i) return [];
      const porta = i.porta && ![80, 443].includes(i.porta) ? ':' + i.porta : '';
      const base = i.base || '/';
      return (i.ips || []).map((ip) => `${location.protocol}//${ip}${porta}${base}`);
    },
    /** Salva um arquivo numa pasta de storage/ (sem duplicar o mesmo conteúdo). `dados`: string ou Blob/ArrayBuffer. */
    async salvarArquivo(pasta, nome, dados) {
      let corpo;
      if (typeof dados === 'string') corpo = { acao: 'salvar-arquivo', pasta, nome, texto: dados };
      else {
        const buf = dados instanceof Blob ? new Uint8Array(await dados.arrayBuffer()) : new Uint8Array(dados);
        let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
        corpo = { acao: 'salvar-arquivo', pasta, nome, base64: btoa(bin) };
      }
      return this.post(corpo, { prazo: 120000 });
    },
    /** [323ª] item salvo/apagado neste aparelho → manda em 15 s */
    _ganchoItens() {
      const DB = window.DB; if (!DB || DB._ap323) return; DB._ap323 = true;
      ['addItem', 'updateItem', 'deleteItem', 'putItemRaw'].forEach((k) => { const f = DB[k]; if (typeof f !== 'function') return; DB[k] = async function (...a) { const r = await f.apply(this, a); try { S.agendar(15000); } catch (e) { /* ignora */ } return r; }; });
    },
    /** [323ª] no PC: quem mandou o quê */
    async listarAparelhos() { const r = await this.post({ acao: 'listar-aparelhos' }, { prazo: 30000 }); return (r && r.ok && r.aparelhos) || []; },
    /** [323ª] no PC: traz os patrimônios (e mapas) de um aparelho — ou de todos — para o catálogo deste PC, pelo importador de sempre */
    async mesclarAparelhos(aparelhoId) {
      const r = await this.post({ acao: 'itens-aparelhos', aparelhoId: aparelhoId || '' }, { prazo: 300000 });
      if (!r || !r.ok) throw new Error((r && r.erro) || 'o servidor não respondeu');
      const items = [], maps = []; (r.aparelhos || []).forEach((a) => { (a.itens || []).forEach((it) => items.push(Object.assign({}, it, { aparelhoOrigem: a.nome, aparelhoOrigemId: a.id }))); (a.mapas || []).forEach((m) => maps.push(m)); });
      if (!items.length && !maps.length) { T('Os aparelhos ainda não mandaram patrimônios nem mapas.', { type: 'warn' }); return false; }
      const arq = new File([JSON.stringify({ app: 'catalogacao-itens', tipoArquivo: 'mesclar-aparelhos', items, maps })], 'aparelhos-do-servidor.json', { type: 'application/json' });
      if (window.SettingsView && typeof SettingsView._importarArquivos === 'function') { await SettingsView._importarArquivos({ target: { files: [arq], value: '' } }); return true; }
      throw new Error('o importador do app não carregou');
    },
    podeInstalarObjetos() { return !!(this.ativo && this.info && this.info.podeInstalarObjetos); },
  };
  S._hash = hash;
  window.ServidorApp = S;
})();
