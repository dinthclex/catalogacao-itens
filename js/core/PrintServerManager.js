/* js/core/PrintServerManager.js — [155ª rodada, 05/10/2026] Servidor de impressão (window.PrintServerManager).
 *
 * Prompt 8_impressora.txt: "PrintServerManager (servidor dedicado no rack): fila central, balanceamento de carga, retém trabalhos com atolamento
 * ou impressora desligada". Aqui:
 *   - cada computador tem as SUAS impressoras instaladas (obj.pc.impressoras = [{ id, nome, tipo: 'rede'|'usb'|'fila', padrao }]): "Adicionar
 *     impressora de rede" pelo IP valida a rota física (NetworkManager — cabos RJ45, patch panel, switch) e só então fica "Instalada";
 *   - FILAS COMPARTILHADAS do servidor (map.impressao.filas = [{ id, nome, impressoras: [ids] }]): o trabalho vai para a impressora membro que
 *     estiver pronta e com MENOS trabalhos pendentes (balanceamento); se todas estiverem com erro/desligadas, ele fica RETIDO no servidor e é
 *     despachado sozinho quando alguma voltar;
 *   - portas lógicas exibidas no sistema: RAW 9100 · IPP 631 · LPD 515.
 */
(function () {
  'use strict';
  const S = () => window.PCSim, PE = () => window.PrinterEngine, NM = () => window.NetworkManager;
  const uid = (p) => p + '_' + Math.random().toString(36).slice(2, 8);
  const PSM = {
    dados(map) { map = map || S().mapaAtivo(); map.impressao = map.impressao || {}; map.impressao.filas = map.impressao.filas || []; map.impressao.retidos = map.impressao.retidos || []; return map.impressao; },
    impressoras(map) { return (map.objects || []).filter((o) => PE().ehImpressora(o)); },
    /** Impressoras que este computador alcança agora: USB ligada nele, ou de rede com rota física (ping ok). */
    disponiveis(map, pc) {
      const usb = S().perifericosDe(map, pc).impressorasUsb.map((o) => o.id);
      return this.impressoras(map).map((o) => { const d = PE().dados(o), viaUsb = usb.indexOf(o.id) >= 0, viaRede = d.conexao !== 'usb' && NM() && NM().alcanca(map, pc, o); return { o, ip: d.ip, viaUsb, viaRede, alcanca: viaUsb || viaRede, status: PE().status(o) }; });
    },
    instaladas(pc) { return ((pc.pc && pc.pc.impressoras) || []).slice(); },
    /** "Adicionar impressora de rede" pelo IP (ou instalar uma USB/fila). Devolve { ok, motivo, impressora }. */
    adicionar(map, pcId, alvo) {
      map = map || S().mapaAtivo(); const pc = S().obj(pcId, map); if (!pc) return { ok: false, motivo: 'Computador não encontrado.' };
      const lista = this.instaladas(pc);
      if (alvo.fila) { const f = this.dados(map).filas.find((x) => x.id === alvo.fila || x.nome === alvo.fila); if (!f) return { ok: false, motivo: 'Fila não encontrada no servidor.' }; if (!lista.some((x) => x.id === f.id)) lista.push({ id: f.id, nome: '\\\\SERVIDOR\\' + f.nome, tipo: 'fila', padrao: !lista.length }); S().gravarPC(pcId, { impressoras: lista }, { rebuild: false }); return { ok: true, impressora: f.nome }; }
      let o = null, porUsb = false;
      if (alvo.ip) { o = this.impressoras(map).find((x) => PE().dados(x).ip === alvo.ip && PE().dados(x).conexao !== 'usb'); if (!o) return { ok: false, motivo: 'Nenhuma impressora responde em ' + alvo.ip + ' (porta 9100).' }; if (!NM().alcanca(map, pc, o)) return { ok: false, motivo: 'Sem rota até ' + alvo.ip + ': verifique o cabo de rede, o patch panel e o switch (ping falhou).' }; }
      else if (alvo.id) { o = S().obj(alvo.id, map); if (!o) return { ok: false, motivo: 'Impressora não encontrada.' }; const disp = this.disponiveis(map, pc).find((x) => x.o.id === o.id); if (!disp || !disp.alcanca) return { ok: false, motivo: 'Impressora não alcançável (cabo USB/rede).' }; porUsb = disp.viaUsb; }
      if (!lista.some((x) => x.id === o.id)) lista.push({ id: o.id, nome: o.nome || PE().familia(o).rotulo, tipo: !porUsb && (alvo.ip || PE().dados(o).conexao !== 'usb') ? 'rede' : 'usb', ip: PE().dados(o).ip, padrao: !lista.length });
      S().gravarPC(pcId, { impressoras: lista }, { rebuild: false });
      return { ok: true, impressora: o.nome || PE().familia(o).rotulo };
    },
    remover(pcId, id) { const pc = S().obj(pcId); if (!pc) return; S().gravarPC(pcId, { impressoras: this.instaladas(pc).filter((x) => x.id !== id) }, { rebuild: false }); },
    definirPadrao(pcId, id) { const pc = S().obj(pcId); if (!pc) return; S().gravarPC(pcId, { impressoras: this.instaladas(pc).map((x) => Object.assign({}, x, { padrao: x.id === id })) }, { rebuild: false }); },
    criarFila(map, nome, ids) { const d = this.dados(map), f = { id: uid('fila'), nome: String(nome || 'Fila').replace(/[\\/]/g, ''), impressoras: ids || [] }; d.filas.push(f); S().salvar(map); return f; },
    /** Envia um trabalho. destinoId = impressora instalada ou fila; null = a padrão. Devolve { ok, motivo, impressora, jobId }. */
    enviar(map, pcId, destinoId, titulo, texto) {
      map = map || S().mapaAtivo(); const pc = S().obj(pcId, map); if (!pc) return { ok: false, motivo: 'Computador não encontrado.' };
      const inst = this.instaladas(pc), dest = destinoId ? inst.find((x) => x.id === destinoId) : (inst.find((x) => x.padrao) || inst[0]);
      if (!dest) return { ok: false, motivo: 'Nenhuma impressora instalada (abra "Impressoras" e adicione uma).' };
      const job = { titulo: titulo || 'Documento', texto: texto || '', origem: pcId, origemNome: S().redeDe(pc).hostname };
      if (dest.tipo === 'fila') {
        const f = this.dados(map).filas.find((x) => x.id === dest.id); if (!f) return { ok: false, motivo: 'A fila não existe mais no servidor.' };
        const alvo = this._escolher(map, pc, f);
        if (!alvo) { const j = Object.assign({ id: uid('job'), fila: f.id, status: 'retido no servidor', t: Date.now() }, job); this.dados(map).retidos.push(j); S().salvar(map); return { ok: true, impressora: '\\\\SERVIDOR\\' + f.nome + ' (retido: nenhuma impressora pronta)', jobId: j.id }; }
        const j = PE().enfileirar(alvo.id, Object.assign(job, { via: 'servidor:' + f.nome })); return { ok: true, impressora: '\\\\SERVIDOR\\' + f.nome + ' → ' + (alvo.nome || alvo.tipo), jobId: j.id };
      }
      const o = S().obj(dest.id, map); if (!o) return { ok: false, motivo: 'A impressora não existe mais no mapa.' };
      const disp = this.disponiveis(map, pc).find((x) => x.o.id === o.id);
      if (!disp || !disp.alcanca) { const j = PE().enfileirar(o.id, Object.assign(job, { via: dest.tipo, status: 'retido' })); return { ok: true, impressora: (o.nome || 'impressora') + ' (offline: trabalho retido)', jobId: j.id }; }
      const j = PE().enfileirar(o.id, Object.assign(job, { via: disp.viaUsb ? 'usb' : 'rede' })); return { ok: true, impressora: o.nome || PE().familia(o).rotulo, jobId: j.id };
    },
    /** Balanceamento: membro pronto (sem erro) e alcançável com menos trabalhos pendentes. */
    _escolher(map, pc, f) {
      const cand = f.impressoras.map((id) => S().obj(id, map)).filter(Boolean).filter((o) => { const fs = PE().fase(o); return fs !== 'desligado' && !PE().erro(o) && (!pc || NM().alcanca(map, pc, o)); });
      cand.sort((a, b) => PE().dados(a).fila.filter((j) => j.status === 'na fila' || j.status === 'imprimindo').length - PE().dados(b).fila.filter((j) => j.status === 'na fila' || j.status === 'imprimindo').length);
      return cand[0] || null;
    },
    tick() {
      const map = S() && S().mapaAtivo(); if (!map || !map.impressao || !(map.impressao.retidos || []).length) return;
      const d = this.dados(map), resto = [];
      d.retidos.forEach((j) => { const f = d.filas.find((x) => x.id === j.fila); const pc = S().obj(j.origem, map); const alvo = f && this._escolher(map, pc, f); if (alvo) PE().enfileirar(alvo.id, { titulo: j.titulo, texto: j.texto, origem: j.origem, origemNome: j.origemNome, via: 'servidor:' + f.nome }); else resto.push(j); });
      if (resto.length !== d.retidos.length) { d.retidos = resto; S().salvar(map); }
    },
  };
  window.PrintServerManager = PSM;
})();
