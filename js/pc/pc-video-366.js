/* =====================================================================================================================
 * js/pc/pc-video-366.js — [366ª] "SEM SINAL" EXPLICADO + ADAPTADOR DE VÍDEO — window.PCVideo366.
 *
 * Pedido (Ambiente.json): "monitor conectado, 'funcionar sem energia' ligado, e não consigo acessar o PC simulado".
 * Causas encontradas no mapa:
 *   1) o cabo HDMI do monitor está na saída "HDMI 1 da PLACA DE VÍDEO" do Pc_laboratorio.003, mas esse PC NÃO tem placa de vídeo
 *      (pecas.gpu = null). A única saída de vídeo ativa dele é o VGA da placa-mãe (V845PE, vídeo integrado), e o monitor só tem HDMI e
 *      DisplayPort → o PC liga e chega à área de trabalho, mas o monitor fica em "standby / sem sinal".
 *   2) o monitor e o PC estavam no nível de detalhe "leve" (LOD, longe da câmera): a janelinha "🖥️ Acessar o PC" (duplo clique no
 *      monitor) procurava a tela viva do monitor, não achava e se fechava no mesmo instante — parecia que o clique não fazia nada.
 *      Correção em js/pc/pc-imersao.js: a janelinha detalha o monitor na hora (como o "Acessar" já fazia).
 * Aqui: diagnóstico do vídeo (diag) com texto claro e ações:
 *   • "Mover o cabo para <saída ativa do mesmo tipo>" (ex.: HDMI da placa-mãe) quando existir;
 *   • "Usar adaptador VGA → HDMI" (conversor ativo, igual aos de verdade): a ponta do PC passa para o VGA da placa-mãe e o cabo
 *     guarda adapt366 = 'vga-hdmi' (o 3D desenha o cabo saindo do VGA).
 *   • ao ligar um cabo de vídeo numa saída inativa (placa de vídeo ausente), um aviso logo na hora.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.PCVideo366) return;
  const S = () => window.PCSim;
  const VIDEO = ['hdmi', 'dp', 'vga', 'dvi', 'usbc'];
  const NOME = { hdmi: 'HDMI', dp: 'DisplayPort', vga: 'VGA', dvi: 'DVI', usbc: 'USB-C' };

  /** Diagnóstico do vídeo de um monitor: null quando há imagem (ou nada a dizer); senão { texto, acoes:[{ rot, fazer() }] } */
  function diag(map, mon) {
    const P = S(); if (!P || !map || !mon || P.classeDe(mon.tipo) !== 'monitor') return null;
    const st = P.estadoDe(map, mon) || {}; if (st.sinal) return null;
    const F = P.videoDoMonitor(map, mon); if (!F.length) return { texto: 'Nenhum cabo de vídeo liga este monitor a um computador.', acoes: [] };
    for (const f of F) {
      const pc = f.pc, pt = f.porta; if (!pt) continue;
      const r = P.rt[pc.id] || {}, d = pc.pc || {};
      if (!d.ligado) return { texto: (pc.nome || 'O PC') + ' está desligado.', acoes: [{ rot: '⏻ Ligar o computador', fazer: () => P.alternarEnergia(pc.id) }] };
      const gpuSaida = pt.id.indexOf('_gpu') >= 0, semGpu = gpuSaida && !P.temGpu(pc);
      if (pt.ativa && !semGpu) {
        if (r.fase === 'semPost' || r.fase === 'travado') return { texto: (pc.nome || 'O PC') + ' parou (' + r.fase + '): sem imagem.', acoes: [{ rot: '↻ Reiniciar', fazer: () => P.reiniciar(pc.id) }] };
        continue;
      }
      const ativas = P.portas(pc).filter((q) => VIDEO.indexOf(q.tipo) >= 0 && q.ativa && !(q.id.indexOf('_gpu') >= 0 && !P.temGpu(pc)));
      const livre = (q) => !P.caboNaPorta(map, pc.id, q.id);
      const mesmo = ativas.find((q) => q.tipo === f.cabo.tipo && livre(q));
      const tiposMon = new Set(P.portas(mon).filter((q) => VIDEO.indexOf(q.tipo) >= 0).map((q) => q.tipo));
      const vga = ativas.find((q) => q.tipo === 'vga' && livre(q));
      let texto = 'O cabo ' + (NOME[f.cabo.tipo] || f.cabo.tipo) + ' está na saída "' + pt.rotulo + '", ' + (semGpu ? 'mas este PC não tem placa de vídeo instalada' : 'que está inativa') + ' — por isso o monitor fica sem sinal.';
      if (ativas.length) texto += ' Saída(s) de vídeo ativa(s) do PC: ' + ativas.map((q) => q.rotulo).join(', ') + '. O monitor tem: ' + [...tiposMon].map((t) => NOME[t] || t).join(', ') + '.';
      const acoes = [];
      if (mesmo) acoes.push({ rot: '🔌 Mover o cabo para ' + mesmo.rotulo, fazer: () => mover(map, f.cabo, pc.id, mesmo.id, null) });
      else if (vga && !tiposMon.has('vga') && (f.cabo.tipo === 'hdmi' || f.cabo.tipo === 'dp' || f.cabo.tipo === 'dvi')) acoes.push({ rot: '🔁 Usar adaptador VGA → ' + (NOME[f.cabo.tipo] || f.cabo.tipo), fazer: () => mover(map, f.cabo, pc.id, vga.id, 'vga-' + f.cabo.tipo) });
      if (semGpu) texto += ' Outra saída: instalar uma placa de vídeo (Propriedades do PC › Peças) compatível com o slot da placa-mãe.';
      return { texto, acoes };
    }
    return null;
  }

  /** muda a ponta do PC do cabo para outra porta (com histórico/Ctrl+Z do PCSim) */
  function mover(map, cabo, pcId, portaId, adapt) {
    const P = S(); const ponta = cabo.a.obj === pcId ? cabo.a : cabo.b;
    P.comHistorico(adapt ? 'Adaptador de vídeo ' + adapt.toUpperCase() : 'Mover cabo de vídeo', [], () => { ponta.porta = portaId; if (adapt) cabo.adapt366 = adapt; else delete cabo.adapt366; });
    if (window.PCSim3D && PCSim3D.marcarCabos) PCSim3D.marcarCabos();
    P.salvar(map); P.atualizar(map, { forcar: true });
    if (window.Utils && Utils.toast) Utils.toast(adapt ? '🔁 Adaptador ' + adapt.toUpperCase().replace('-', ' → ') + ' colocado: o cabo agora sai do VGA da placa-mãe.' : '🔌 Cabo de vídeo movido.', { duration: 2600 });
    return true;
  }

  /* aviso ao ligar um cabo de vídeo numa saída inativa (validarCabo continua aceitando: a porta existe fisicamente no gabinete) */
  function instalar() {
    const P = S(); if (!P || P._v366) return !!P; P._v366 = true;
    const c0 = P.conectar.bind(P);
    P.conectar = function (a, b, opc) {
      const r = c0(a, b, opc);
      try {
        if (r && r.ok && VIDEO.indexOf(r.cabo.tipo) >= 0) {
          const map = this.mapaAtivo();
          [a, b].forEach((pn) => { const o = this.obj(pn.obj, map); if (!o || !P.HOSTS[P.classeDe(o.tipo)]) return; const pt = P.portas(o).find((q) => q.id === pn.porta);
            if (pt && !pt.ativa) setTimeout(() => window.Utils && Utils.toast && Utils.toast('⚠️ "' + pt.rotulo + '" está inativa' + (pt.id.indexOf('_gpu') >= 0 ? ' (o PC não tem placa de vídeo)' : '') + ': o monitor vai ficar sem sinal. Use uma saída ativa ou um adaptador.', { type: 'warning', duration: 5200 }), 1500); });
        }
        /* [378ª] caixa de som na entrada de microfone: entra, mas não toca */
        if (r && r.ok && r.cabo.tipo === 'p2') { const map = this.mapaAtivo(), som = [a, b].some((pn) => P.classeObj(this.obj(pn.obj, map)) === 'som'), mic = [a, b].some((pn) => /mic/.test(pn.porta)); if (som && mic) setTimeout(() => window.Utils && Utils.toast && Utils.toast('⚠️ A caixa de som ficou na entrada de microfone (rosa): assim ela não toca. Use a saída verde.', { type: 'warning', duration: 5200 }), 1500); }
      } catch (e) { /* ignora */ }
      return r;
    };
    return true;
  }
  if (!instalar()) document.addEventListener('DOMContentLoaded', instalar);

  /* ───────────── [366ª] mirando um gabinete/PC no Ver em 3D: E abre a lista com as ações (1–4 escolhem) ─────────────
     Pedido: "ao apontar para o gabinete, 3 ações: propriedades, desmontar/montar e acessar o PC" (+ o liga/desliga que o E já fazia). */
  function pcMirado(m) {
    const P = S(); if (!P || !m || !m.obj || m.dist > 3.2) return null; const o = m.obj, cl = P.classeDe(o.tipo);
    /* [378ª] o notebook também tem as ações da tecla E no corpo dele; a tela, o botão e as portas já respondem direto */
    if (cl === 'notebook') { let q = m.malha; while (q && !(q.userData && q.userData.pcParte)) q = q.parent; if (q && q.userData.pcParte !== 'carcaca') return null; } else if (cl !== 'desktop') return null;
    if (window.PCSim3D && PCSim3D._mao) return null;   /* peça/cabo na mão: o clique/E é do encaixe */
    let n = m.malha, parte = ''; while (n && !parte) { parte = (n.userData && n.userData.parte) || ''; n = n.parent; }
    if (/tampa|frente|peca|snap|porta/i.test(parte)) return null;   /* partes com ação própria (tirar tampa, portas de cabo…) */
    return o;
  }
  function registrarAcoes() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(registrarAcoes, 700); return; } if (I._pc366) return; I._pc366 = true;
    I.registrar({ id: 'pc366-acessar', prioridade: 25, alvo(m, view) { const o = pcMirado(m); if (!o || !window.PCImersao) return null; return { rotulo: '🖥️ acessar o PC', executar: () => PCImersao.entrar(view, o.id) }; } });
    I.registrar({ id: 'pc366-energia', prioridade: 24, alvo(m) { const o = pcMirado(m); if (!o) return null; const lig = !!(o.pc && o.pc.ligado); return { rotulo: lig ? '⏻ desligar o PC' : '⏻ ligar o PC', executar: () => S().alternarEnergia(o.id) }; } });
    I.registrar({ id: 'pc366-props', prioridade: 23, alvo(m, view) { const o = pcMirado(m); if (!o || !view || typeof view._openObjectProperties3D !== 'function') return null; return { rotulo: '📋 propriedades', executar: () => { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignora */ } view._openObjectProperties3D(o); } }; } });
    I.registrar({ id: 'pc366-bancada', prioridade: 22, alvo(m, view) { const o = pcMirado(m); if (!o || !window.PCSimUI || !PCSimUI.abrirBancada || S().classeDe(o.tipo) !== 'desktop') return null; return { rotulo: '🧰 abrir a janela de peças do computador', executar: () => { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignora */ } PCSimUI.abrirBancada(o.id, view); } }; } });
  }
  registrarAcoes();

  /* ───────────── [366ª] "sistema 2D simples para ligar gabinete–monitor, teclado/mouse, impressora e rede" ─────────────
     🔗 Ligar automaticamente (Propriedades do PC › 🔌 Conexões, no 2D ou no 3D): para cada coisa que falta, liga o aparelho MAIS PERTO
     que esteja ao alcance do cabo, numa porta livre e compatível — vídeo (monitor; se só houver VGA no PC e o monitor não tiver VGA, usa o
     adaptador), teclado, mouse, caixas de som (USB e P2), impressora (USB), rede (RJ45: switch/tomada de rede) e força (tomada).
     [378ª] pedido: "Testes abrir, trocar peças, fazer ligações." Achado no teste dos 10 computadores: (1) o PC ligava, mas o monitor ficava
     apagado, porque só o cabo de força DO PC era ligado (agora o monitor e a impressora ligados nele também recebem o deles); (2) as caixas de som
     ficavam de fora; (3) cada cabo era um passo do Ctrl+Z, e não um só; (4) com placa de vídeo, o monitor ia para a saída da placa-mãe. */
  const daGpu = (q) => q.id.indexOf('_gpu') >= 0;
  function ligarTudo(map, pc) {
    const P = S(); if (!P || !map || !pc) return [];
    const feitos = [];
    P.comHistorico('🔗 Ligar automaticamente', [], () => { P._semHist378 = (P._semHist378 || 0) + 1; try { ligarFaltas(P, map, pc, feitos); } finally { P._semHist378--; } });
    if (feitos.length) { if (window.PCSim3D && PCSim3D.marcarCabos) PCSim3D.marcarCabos(); P.salvar(map); P.atualizar(map, { forcar: true }); }
    return feitos;
  }
  function ligarFaltas(P, map, pc, feitos) {
    /* [378ª] a altura entra na conta. CAUSA: só a planta era medida; nos prédios de peças (piso 0 + elevação) o mais perto podia ser o de outro andar */
    const alturaDe = (o) => { try { return window.EletricaDisp && EletricaDisp.tem(o) ? EletricaDisp.nivel(o, map).y : Mapping.yGlobalObjeto(map, o); } catch (e) { return +o.elevacao || 0; } };
    const longe = (a, b) => Math.hypot((+a.x || 0) - (+b.x || 0), (+a.y || 0) - (+b.y || 0), (alturaDe(a) - alturaDe(b)) * 1.5), pcPos = (o) => longe(o, pc);
    const temGpu = P.temGpu(pc);
    const outro = (c, id) => P.obj(c.a.obj === id ? c.b.obj : c.a.obj, map);
    const ligados = (cl) => P.cabosDe(map, pc.id).map((c) => outro(c, pc.id)).filter((o) => o && P.classeDe(o.tipo) === cl);
    /* porta mais perto que serve; `so`: só portas do PC que passam no filtro */
    const achar = (o, portas, aceita, pos) => { let m = null; portas.forEach((q, i) => { P.opcoesDeConexao(map, o, q.id).forEach((op) => { if (!aceita(op)) return; const d = pos(op.obj) + i * 1e-3; if (!m || d < m.d) m = { d, a: { obj: o.id, porta: q.id }, b: { obj: op.obj.id, porta: op.porta.id }, nome: op.obj.nome, o2: op.obj }; }); }); return m; };
    const livres = (tipos, so) => P.portas(pc).filter((q) => tipos.indexOf(q.tipo) >= 0 && q.ativa !== false && !q.saida && !(daGpu(q) && !temGpu) && !P.caboNaPorta(map, pc.id, q.id) && (!so || so(q)));
    const ligar = (m, rot) => { if (!m) return false; const r = P.conectar(m.a, m.b, { avisar: false }); if (r && r.ok) { feitos.push(rot + ' → ' + (m.nome || 'aparelho')); return true; } return false; };
    const tentar = (tipos, cl, rot) => {
      if (ligados(cl).length) return true;
      return ligar(achar(pc, livres(tipos), (op) => P.classeDe(op.obj.tipo) === cl, pcPos), rot);
    };
    /* vídeo: com placa de vídeo, as saídas dela vêm antes das da placa-mãe */
    if (!ligados('monitor').length) {
      const semVideo = (op) => P.classeDe(op.obj.tipo) === 'monitor' && !P.cabosDe(map, op.obj.id).some((c) => VIDEO.indexOf(c.tipo) >= 0);
      const ok = (temGpu && ligar(achar(pc, livres(VIDEO, daGpu), semVideo, pcPos), 'vídeo')) || ligar(achar(pc, livres(VIDEO), semVideo, pcPos), 'vídeo');
      if (!ok) {   /* adaptador: VGA do PC → HDMI/DP do monitor mais perto e livre */
        const vga = livres(['vga'], daGpu)[0] || livres(['vga'])[0];
        const mons = vga ? (map.objects || []).filter((o) => P.classeDe(o.tipo) === 'monitor' && (o.piso || 0) === (pc.piso || 0) && pcPos(o) < 3 && !P.cabosDe(map, o.id).some((c) => VIDEO.indexOf(c.tipo) >= 0)).sort((x, y) => pcPos(x) - pcPos(y)) : [];
        for (const m of mons) { const pm = P.portas(m).find((q) => (q.tipo === 'hdmi' || q.tipo === 'dp' || q.tipo === 'dvi') && !P.caboNaPorta(map, m.id, q.id)); if (!pm) continue;
          const cabo = { id: 'cabo_' + Math.random().toString(36).slice(2, 9), tipo: pm.tipo, a: { obj: m.id, porta: pm.id }, b: { obj: pc.id, porta: vga.id }, adapt366: 'vga-' + pm.tipo };
          P.cabos(map).push(cabo); feitos.push('vídeo (adaptador VGA → ' + (NOME[pm.tipo] || pm.tipo) + ') → ' + (m.nome || 'monitor')); break; }
      }
    }
    tentar(['usb'], 'teclado', 'teclado'); tentar(['usb'], 'mouse', 'mouse'); tentar(['usb'], 'impressora', 'impressora'); tentar(['rj45'], 'rede', 'rede');
    /* caixas de som: alimentação USB + áudio na saída P2, as duas pontas na mesma caixa */
    if (P.classeDe(pc.tipo) !== 'notebook') {
      const eh = (op) => P.classeDe(op.obj.tipo) === 'som', cx0 = ligados('som')[0], tem = (t) => cx0 && P.cabosDe(map, cx0.id).some((c) => c.tipo === t && outro(c, cx0.id) === pc);
      const m = !tem('p2') && achar(pc, livres(['p2'], (q) => /p2_out|fp2|p21/.test(q.id)), (op) => eh(op) && (!cx0 || op.obj === cx0), pcPos), cx = cx0 || (m && m.o2);
      if (m) ligar(m, 'som (P2)');
      if (cx && !tem('usb')) ligar(achar(pc, livres(['usb']), (op) => op.obj === cx, pcPos), 'som (USB)');
    }
    /* força: do PC e do que ficou ligado nele e precisa de tomada (monitor, impressora) */
    [pc].concat(ligados('monitor'), ligados('impressora')).forEach((o) => {
      if (P.cabosDe(map, o.id).some((c) => c.tipo === 'ac' && ((c.a.obj === o.id && c.a.porta === 'ac') || (c.b.obj === o.id && c.b.porta === 'ac')))) return;
      if (o.tipo === 'pc_mini' && window.FonteMiniPC365 && FonteMiniPC365.alimenta && FonteMiniPC365.alimenta(map, o)) return;   /* já está na fonte externa que ficou na mesa */
      const pa = P.portas(o).filter((q) => q.tipo === 'ac' && !q.saida && !P.ehSaidaAc(o, q) && !P.caboNaPorta(map, o.id, q.id)); if (!pa.length) return;
      ligar(achar(o, pa, () => true, (t) => longe(t, o)), o === pc ? 'força' : 'força (' + (o.nome || P.classeDe(o.tipo)) + ')');
    });
  }

  window.PCVideo366 = { diag, mover, instalar, pcMirado, ligarTudo };
})();
