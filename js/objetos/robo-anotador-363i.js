/* js/objetos/robo-anotador-363i.js — [363ª, lote I] ROBÔ DE ANOTAÇÕES, PLANILHA DE ENTRADA/SAÍDA E REGISTRO DE MOVIMENTAÇÃO (window.RoboAnotador363)
 *
 * Pedido (verbatim): "Deve ter um robô que faz 'anotações'. Por exemplo, este robô fica na entrada do setor de informática e anota em uma planilha
 * de computador ou em uma planilha impressa. Nessa planilha em cada linha tem (Entrada: data, número de patrimônio, entregue por. E Saída: data,
 * número de patrimônio, retirado por. Por último, observações). Deve ser possível editar essa planilha no PC. Deve ser possível estabelecer um
 * diálogo com o robô, deve ser possível manualmente colocar informações na planilha. Assim será possível saber de onde vem e para onde vai cada
 * dispositivo. Ao tirar um dispositivo de um lugar e colocar em outro lugar isso deve ficar registrado em algum lugar. Por exemplo, um gabinete
 * de computador saiu do prédio O, sala 203, e foi para o prédio L, sala 205."
 *
 * O QUE FAZ
 *  • 'robo-anotador363' (balcão com tablet ou humanoide com prancheta): o SETOR dele é o cômodo onde está (ou 6 m em volta). Quando um
 *    dispositivo (PC, gabinete, monitor, notebook, impressora, projetor, switch…) ENTRA no setor, ele lança uma linha de Entrada; quando SAI,
 *    lança a Saída (data, nº de patrimônio; "entregue por"/"retirado por" ficam "a informar" até alguém dizer). Anuncia com um balão.
 *  • REGISTRO DE MOVIMENTAÇÃO de todos os dispositivos do mapa (não só do setor): ao mover um dispositivo de um lugar para outro, grava
 *    data, dispositivo, patrimônio, DE (prédio, andar, sala) e PARA. Guardado no mapa (movimentacoes363).
 *  • 💬 Diálogo: "entrada do gabinete 12345 entregue por Ana", "saída do 778 retirado por João", "onde está o 12345?", "histórico do 12345",
 *    "o que entrou hoje?", "resumo", "imprimir", "ajuda". Entradas sem nome: o robô pergunta quem entregou/retirou e completa a linha.
 *  • 📋 Planilha editável (janela flutuante e app "Planilha do setor" nos PCs simulados): colunas Entrada (data, patrimônio, entregue por),
 *    Saída (data, patrimônio, retirado por) e Observações; ➕ linha manual, ✕ apagar, filtro, CSV, 🖨 imprimir; aba 📦 Movimentações.
 *  • 'planilha-impressa363': prancheta com a folha impressa, que mostra as últimas linhas de verdade (refeita quando a planilha muda).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const RP = () => window.RobosProgramas, V3 = () => window.View3D, MV = () => window.MapView, OD = () => window.ObjDet;
  const mapa = () => (V3() && V3()._engine && V3()._map) || (MV() && MV()._map) || null;
  const andarDe = (o) => (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o && o.piso) || 0);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 3000 }); } catch (e) { /* ignora */ } };
  const novoId = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const DISP = /(^|-)(pc|gabinete|computador|notebook|monitor|impressora|projetor|servidor|switch|roteador|nobreak|rack|telefone|tela-pc|mini-pc|desktop|tablet|scanner)/i;
  const ehDisp = (o) => !!o && (DISP.test(o.tipo || '') || !!o.patrimonio) && !/robo|mesa|cadeira|planilha/.test(o.tipo || '');
  const ROTULO_T = (o) => (o.nome || o.tipo || 'dispositivo');
  function hoje() { const d = new Date(); return d.toLocaleDateString('pt-BR'); }
  function agoraTxt() { const d = new Date(); return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }

  /* ═════════════ dados no mapa ═════════════ */
  function planilha(m, roboId) { m.planilhas363 = m.planilhas363 || {}; const P = m.planilhas363[roboId] = m.planilhas363[roboId] || { linhas: [] }; P.linhas = P.linhas || []; return P; }
  const movs = (m) => (m.movimentacoes363 = m.movimentacoes363 || []);
  let tSalvar = null;
  function salvar(motivo) { clearTimeout(tSalvar); tSalvar = setTimeout(() => { const m = mapa(); if (!m) return; try { const v = V3(); if (v && v._engine && typeof v._saveMap === 'function') v._saveMap(motivo || '📋 Planilha'); else if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { console.warn('[RoboAnotador363] salvar', e); } atualizarImpressas(m); atualizarJanelas(); try { if (window.PlanilhaSetor365) PlanilhaSetor365.sincronizar(m); } catch (e) { /* ignora */ } }, 300); }
  function patDe(m, o) {
    if (o.patrimonio) return String(o.patrimonio);
    const it = (o.itemIds || []).find((x) => x && x.patrimonio); if (it) return String(it.patrimonio);
    const inv = (m.inventarioRede344 || []).find((d) => d && d.id === o.id && d.patrimonio); return inv ? String(inv.patrimonio) : '';
  }
  function localDe(m, o) {
    const inv = (m.inventarioRede344 || []).find((d) => d && d.id === o.id) || {}; let sala = '';
    try { const c = RP() && RP().comodoEm ? RP().comodoEm(m, o.x, o.y, andarDe(o)) : null; if (c) sala = nomeSala(m, c); } catch (e) { /* ignora */ }
    const an = andarDe(o);
    return { predio: o.predio || inv.predio || m.predio363 || '', andar: an ? an + 'º andar' : 'térreo', sala: sala || o.sala || inv.sala || ('perto de (' + o.x.toFixed(1) + ', ' + o.y.toFixed(1) + ')'), x: +o.x.toFixed(2), y: +o.y.toFixed(2) };
  }
  /** nome da sala: o do cômodo; se for o automático ("Cômodo 3"), o TEXTO escrito no mapa dentro dele (ex.: "Sala 203") */
  function pipXY(x, z, pts) { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j], ax = a.x != null ? a.x : a[0], az = a.y != null ? a.y : a[1], bx = b.x != null ? b.x : b[0], bz = b.y != null ? b.y : b[1]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az || 1e-9) + ax) d = !d; } return d; }
  function nomeSala(m, c) { const n = c.rotulo || c.nome || ''; if (n && !/^c[oô]modo \d+$/i.test(n)) return n; const t = (m.textos || []).find((tx) => (tx.piso || 0) === (c.piso || 0) && (tx.content || tx.texto) && pipXY(+tx.x, +tx.y, c.pontos || [])); return t ? String(t.content || t.texto).split('\n')[0].slice(0, 40) : n; }
  const txtLocal = (L) => L ? [L.predio, L.andar, L.sala].filter(Boolean).join(', ') : '—';
  const anotadores = (m) => (m.objects || []).filter((o) => o.tipo === 'robo-anotador363');
  function noSetor(m, robo, o) {
    if (andarDe(o) !== andarDe(robo)) return false;
    try { const c = RP().comodoEm(m, robo.x, robo.y, andarDe(robo)); if (c) { const c2 = RP().comodoEm(m, o.x, o.y, andarDe(o)); return !!c2 && c2.id === c.id; } } catch (e) { /* ignora */ }
    return Math.hypot(o.x - robo.x, o.y - robo.y) <= (+robo.raioSetor363 || 6);
  }
  const nomeSetor = (m, robo) => { try { const c = RP().comodoEm(m, robo.x, robo.y, andarDe(robo)); if (c) return nomeSala(m, c) || 'setor'; } catch (e) { /* ignora */ } return 'arredores (' + (+robo.raioSetor363 || 6) + ' m)'; };

  /* ═════════════ vigia: movimentação e entrada/saída do setor ═════════════ */
  const SNAP = new Map(); let mapaSnap = null;
  function vigiar() {
    const m = mapa(); if (!m) return; if (mapaSnap !== m) { SNAP.clear(); mapaSnap = m; }
    const robos = anotadores(m), agora = performance.now(); let mudou = false;
    (m.objects || []).forEach((o) => {
      if (!ehDisp(o)) return; let s = SNAP.get(o.id);
      if (!s) { SNAP.set(o.id, { x: o.x, y: o.y, an: andarDe(o), local: localDe(m, o), setores: robos.filter((r) => noSetor(m, r, o)).map((r) => r.id), parado: agora }); return; }
      if (Math.hypot(o.x - s.x, o.y - s.y) > 0.05 || andarDe(o) !== s.an) { s.x = o.x; s.y = o.y; s.an = andarDe(o); s.parado = agora; s.pendente = true; return; }
      if (!s.pendente || agora - s.parado < 1200) return;   /* espera soltar (arrasto terminado) */
      s.pendente = false; const novo = localDe(m, o), pat = patDe(m, o), antes = s.local;
      if (Math.hypot(novo.x - s.local.x, novo.y - s.local.y) > 0.5 || txtLocal(novo) !== txtLocal(s.local)) {
        if (txtLocal(novo) !== txtLocal(s.local)) { movs(m).push({ id: novoId(), em: new Date().toISOString(), data: agoraTxt(), objId: o.id, nome: ROTULO_T(o), tipo: o.tipo, patrimonio: pat, de: s.local, para: novo }); mudou = true; }
        s.local = novo;
      }
      const agoraSet = robos.filter((r) => noSetor(m, r, o)).map((r) => r.id);
      robos.forEach((r) => { const estava = s.setores.includes(r.id), depois = agoraSet.includes(r.id); if (estava === depois) return; const P = planilha(m, r.id);
        if (depois) { P.linhas.push({ id: novoId(), entData: agoraTxt(), entPat: pat || '(sem nº)', entPor: 'a informar', saiData: '', saiPat: '', saiPor: '', obs: ROTULO_T(o) + ' — veio de ' + txtLocal(antes), objId: o.id, auto: true }); balao(r, '📥 Entrada anotada: ' + ROTULO_T(o) + (pat ? ' (pat. ' + pat + ')' : '') + '. Quem entregou?'); PERG.set(r.id, { tipo: 'ent', linha: P.linhas[P.linhas.length - 1].id }); }
        else { const aberta = [...P.linhas].reverse().find((l) => l.objId === o.id && !l.saiData); const L = { saiData: agoraTxt(), saiPat: pat || '(sem nº)', saiPor: 'a informar' }; let lid; if (aberta) { Object.assign(aberta, L); aberta.obs = (aberta.obs ? aberta.obs + '; ' : '') + 'foi para ' + txtLocal(novo); lid = aberta.id; } else { const l = Object.assign({ id: novoId(), entData: '', entPat: '', entPor: '', obs: ROTULO_T(o) + ' — foi para ' + txtLocal(novo), objId: o.id, auto: true }, L); P.linhas.push(l); lid = l.id; } balao(r, '📤 Saída anotada: ' + ROTULO_T(o) + (pat ? ' (pat. ' + pat + ')' : '') + '. Quem retirou?'); PERG.set(r.id, { tipo: 'sai', linha: lid }); }
        mudou = true; });
      s.setores = agoraSet;
    });
    if (mudou) salvar('📋 Movimentação registrada');
  }
  setInterval(() => { try { vigiar(); } catch (e) { console.warn('[RoboAnotador363] vigiar', e); } }, 500);
  const PERG = new Map();
  function balao(robo, txt) { toast('🤖 ' + (robo.nome || 'Robô anotador') + ': ' + txt, 4200); const ch = CHATS.get(robo.id); if (ch) ch.push({ de: 'robo', txt }); atualizarJanelas(); }

  /* ═════════════ diálogo ═════════════ */
  const CHATS = new Map();
  function responder(robo, frase) {
    const m = mapa(), P = planilha(m, robo.id), f = String(frase || '').trim(), fl = f.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const numero = (f.match(/\b(\d[\d.\-/]{2,})\b/) || [])[1] || '';
    const pessoa = (f.match(/(?:entregue|entregou|retirado|retirou|levado|levou|trouxe|trazido)\s+(?:por\s+)?(?:o\s+|a\s+)?([A-ZÁ-Úa-zá-ú][\wÀ-ú]+(?:\s+[A-ZÁ-Ú][\wÀ-ú]+)?)/i) || f.match(/\bpor\s+([A-ZÁ-Úa-zá-ú][\wÀ-ú]+(?:\s+[A-ZÁ-Ú][\wÀ-ú]+)?)/i) || [])[1] || '';
    const pend = PERG.get(robo.id);
    if (pend && !/entrada|saida|onde|historico|resumo|ajuda|imprim|planilha/.test(fl) && f.length < 60) { const l = P.linhas.find((x) => x.id === pend.linha); PERG.delete(robo.id); if (l) { const nome = pessoa || f.replace(/^(foi|e|é|quem)\s+/i, '').replace(/[.!?]$/, ''); if (pend.tipo === 'ent') l.entPor = nome; else l.saiPor = nome; salvar(); return 'Anotado: ' + (pend.tipo === 'ent' ? 'entregue por ' : 'retirado por ') + nome + '. ✍️'; } }
    if (/ajuda|o que voce faz|comandos|^oi|^ola|bom dia|boa tarde|boa noite/.test(fl)) return 'Olá! Eu anoto o que entra e sai do setor "' + nomeSetor(m, robo) + '". Diga por exemplo: "entrada do gabinete 12345 entregue por Ana", "saída do 778 retirado por João", "onde está o 12345?", "histórico do 12345", "o que entrou hoje?", "resumo" ou "imprimir".';
    if (/^(entrada|entrou|chegou|recebi|recebe|entregue|entregou|trouxe)|\bentrada\b/.test(fl)) { const l = { id: novoId(), entData: agoraTxt(), entPat: numero || '(sem nº)', entPor: pessoa || 'a informar', saiData: '', saiPat: '', saiPor: '', obs: obsDe(f), manual: true }; P.linhas.push(l); salvar(); if (!pessoa) { PERG.set(robo.id, { tipo: 'ent', linha: l.id }); return 'Entrada do patrimônio ' + l.entPat + ' anotada (' + l.entData + '). Quem entregou?'; } return 'Entrada anotada: patrimônio ' + l.entPat + ', entregue por ' + l.entPor + ', em ' + l.entData + '. ✍️'; }
    if (/^(saida|saiu|retirad|retirou|levou|levad)|\bsaida\b/.test(fl)) { const aberta = numero ? [...P.linhas].reverse().find((x) => x.entPat === numero && !x.saiData) : null; const L = { saiData: agoraTxt(), saiPat: numero || '(sem nº)', saiPor: pessoa || 'a informar' }; let l; if (aberta) { Object.assign(aberta, L); l = aberta; } else { l = Object.assign({ id: novoId(), entData: '', entPat: '', entPor: '', obs: obsDe(f), manual: true }, L); P.linhas.push(l); } salvar(); if (!pessoa) { PERG.set(robo.id, { tipo: 'sai', linha: l.id }); return 'Saída do patrimônio ' + l.saiPat + ' anotada. Quem retirou?'; } return 'Saída anotada: patrimônio ' + l.saiPat + ', retirado por ' + l.saiPor + '. ✍️'; }
    if (/onde|localiza|cade/.test(fl)) { if (!numero) return 'Qual o número de patrimônio?'; const o = (m.objects || []).find((q) => patDe(m, q) === numero); if (o) return 'O patrimônio ' + numero + ' (' + ROTULO_T(o) + ') está em ' + txtLocal(localDe(m, o)) + '.'; const ult = [...movs(m)].reverse().find((x) => x.patrimonio === numero); return ult ? 'A última vez que vi o ' + numero + ' ele foi para ' + txtLocal(ult.para) + ' (' + ult.data + ').' : 'Não encontrei o patrimônio ' + numero + ' no mapa nem nas anotações.'; }
    if (/historico|movimenta|de onde/.test(fl)) { const L = movs(m).filter((x) => !numero || x.patrimonio === numero).slice(-8); if (!L.length) return numero ? 'Nenhuma movimentação registrada do ' + numero + '.' : 'Nenhuma movimentação registrada ainda.'; return L.map((x) => x.data + ': ' + x.nome + (x.patrimonio ? ' (pat. ' + x.patrimonio + ')' : '') + ' saiu de ' + txtLocal(x.de) + ' e foi para ' + txtLocal(x.para)).join('\n'); }
    if (/hoje|resumo|quant/.test(fl)) { const d = hoje(), e = P.linhas.filter((x) => (x.entData || '').startsWith(d)).length, s = P.linhas.filter((x) => (x.saiData || '').startsWith(d)).length, ab = P.linhas.filter((x) => x.entData && !x.saiData).length; return 'Hoje: ' + e + ' entrada(s) e ' + s + ' saída(s). ' + ab + ' dispositivo(s) continuam no setor. Total de linhas: ' + P.linhas.length + '.'; }
    if (/imprim/.test(fl)) { imprimir(robo); return 'Mandei a planilha para a impressora. 🖨'; }
    if (/planilha|abrir|editar/.test(fl)) { abrirPlanilha(robo.id); return 'Abri a planilha para você editar.'; }
    if (numero) return 'Você quer registrar uma entrada ou uma saída do patrimônio ' + numero + '? Diga "entrada do ' + numero + ' entregue por …" ou "saída do ' + numero + ' retirado por …".';
    return 'Não entendi. Diga "ajuda" para ver o que eu sei fazer.';
  }
  const obsDe = (f) => { const m2 = f.match(/(?:obs|observa[cç][aã]o)[:\s]+(.+)$/i); if (m2) return m2[1]; const t = f.match(/\b(gabinete|monitor|notebook|impressora|projetor|teclado|mouse|switch|roteador|nobreak|servidor|cabo|pc)\b/i); return t ? t[1] : ''; };

  /* ═════════════ janelas ═════════════ */
  const JANS = new Set();
  function janela(titulo, w, h) {
    const j = document.createElement('div'); j.className = 'ra363';
    j.style.cssText = 'position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:10047;width:min(' + w + 'px,96vw);height:min(' + h + 'px,86vh);background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.5);display:flex;flex-direction:column;font:12.5px system-ui,sans-serif';
    j.innerHTML = '<style>.ra363 button{padding:3px 8px;border-radius:6px;border:1px solid rgba(148,163,184,.45);background:rgba(148,163,184,.14);color:inherit;cursor:pointer;font:inherit}.ra363 button:hover{background:rgba(59,130,246,.3)}.ra363 input,.ra363 select{background:rgba(0,0,0,.25);color:inherit;border:1px solid rgba(148,163,184,.4);border-radius:5px;padding:3px 5px;font:inherit}</style><div data-cab style="display:flex;align-items:center;gap:6px;padding:6px 10px;cursor:move;border-bottom:1px solid rgba(127,127,127,.3)"><b>' + titulo + '</b><span style="flex:1"></span><button type="button" data-fechar style="border:0;background:none;color:inherit;font-size:16px;cursor:pointer">✕</button></div><div data-corpo style="flex:1;min-height:0;display:flex;flex-direction:column"></div>';
    document.body.appendChild(j); j.querySelector('[data-fechar]').onclick = () => { j.remove(); JANS.delete(j); };
    const cab = j.querySelector('[data-cab]'); let a = null; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const rc = j.getBoundingClientRect(); a = { dx: e.clientX - rc.left, dy: e.clientY - rc.top }; j.style.transform = 'none'; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!a) return; j.style.left = Math.max(0, e.clientX - a.dx) + 'px'; j.style.top = Math.max(0, e.clientY - a.dy) + 'px'; }); cab.addEventListener('pointerup', () => { a = null; });
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup', 'keypress'].forEach((ev) => j.addEventListener(ev, (e) => e.stopPropagation()));
    JANS.add(j); return j;
  }
  function atualizarJanelas() { JANS.forEach((j) => { if (!j.isConnected) { JANS.delete(j); return; } if (j._atualizar) try { j._atualizar(); } catch (e) { /* ignora */ } }); }
  function abrirDialogo(id) {
    const m = mapa(), robo = m && (m.objects || []).find((q) => q.id === id); if (!robo) return;
    const j = janela('💬 ' + esc(robo.nome || 'Robô anotador') + ' — setor ' + esc(nomeSetor(m, robo)), 520, 520), c = j.querySelector('[data-corpo]');
    if (!CHATS.has(id)) CHATS.set(id, [{ de: 'robo', txt: 'Olá! Sou o robô de anotações do setor "' + nomeSetor(m, robo) + '". Diga "ajuda" para ver o que eu sei fazer.' }]);
    c.innerHTML = '<div data-log style="flex:1;overflow:auto;padding:8px;display:flex;flex-direction:column;gap:6px"></div><div style="display:flex;gap:4px;padding:6px;border-top:1px solid rgba(127,127,127,.3)"><input data-in placeholder="Ex.: entrada do gabinete 12345 entregue por Ana" style="flex:1;background:rgba(0,0,0,.25);color:inherit;border:1px solid rgba(148,163,184,.4);border-radius:6px;padding:6px"><button data-env>Enviar</button><button data-pl title="Abrir a planilha">📋</button></div><div style="display:flex;flex-wrap:wrap;gap:4px;padding:0 6px 6px">' + ['o que entrou hoje?', 'resumo', 'histórico', 'imprimir', 'ajuda'].map((s) => '<button data-sug="' + s + '" style="font-size:11px">' + s + '</button>').join('') + '</div>';
    const log = c.querySelector('[data-log]'), inp = c.querySelector('[data-in]');
    j._atualizar = () => { log.innerHTML = CHATS.get(id).map((x) => '<div style="align-self:' + (x.de === 'robo' ? 'flex-start' : 'flex-end') + ';max-width:85%;white-space:pre-wrap;padding:6px 9px;border-radius:10px;background:' + (x.de === 'robo' ? 'rgba(34,197,94,.18)' : 'rgba(59,130,246,.3)') + '">' + (x.de === 'robo' ? '🤖 ' : '') + esc(x.txt) + '</div>').join(''); log.scrollTop = log.scrollHeight; };
    const enviar = (t) => { t = String(t || inp.value).trim(); if (!t) return; inp.value = ''; const ch = CHATS.get(id); ch.push({ de: 'eu', txt: t }); ch.push({ de: 'robo', txt: responder(robo, t) }); j._atualizar(); };
    c.querySelector('[data-env]').onclick = () => enviar(); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') enviar(); });
    c.querySelector('[data-pl]').onclick = () => abrirPlanilha(id); c.addEventListener('click', (e) => { const b = e.target.closest('[data-sug]'); if (b) enviar(b.dataset.sug); });
    j._atualizar(); setTimeout(() => inp.focus(), 50);
  }
  const COLS = [['entData', 'Data'], ['entPat', 'Nº patrimônio'], ['entPor', 'Entregue por'], ['saiData', 'Data'], ['saiPat', 'Nº patrimônio'], ['saiPor', 'Retirado por'], ['obs', 'Observações']];
  function renderPlanilha(c, idIni) {
    const st = { id: idIni, aba: 'pl', filtro: '' };
    const cssT = '<style>.pl363 table{border-collapse:collapse;width:100%;font-size:12px}.pl363 th,.pl363 td{border:1px solid rgba(148,163,184,.35);padding:2px 4px}.pl363 th{background:rgba(148,163,184,.15);position:sticky;top:0}.pl363 td[contenteditable]{min-width:60px}.pl363 td[contenteditable]:focus{outline:2px solid #3b82f6;background:rgba(59,130,246,.12)}.pl363 .bar{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:6px}.pl363 .auto{font-size:10px;opacity:.6}</style>';
    c.classList.add('pl363'); c.style.display = 'flex'; c.style.flexDirection = 'column'; c.style.minHeight = '0';
    const desenhar = () => { const m = mapa(); if (!m) { c.innerHTML = '<p style="padding:10px">Abra um mapa.</p>'; return; } const rs = anotadores(m); if (!st.id || !rs.some((r) => r.id === st.id)) st.id = rs[0] ? rs[0].id : '_geral';
      const P = planilha(m, st.id), f = st.filtro.toLowerCase(), L = P.linhas.map((l, i) => [l, i]).filter(([l]) => !f || JSON.stringify(l).toLowerCase().includes(f));
      c.innerHTML = cssT + '<div class="bar"><select data-rb>' + rs.map((r) => '<option value="' + esc(r.id) + '"' + (r.id === st.id ? ' selected' : '') + '>🤖 ' + esc((r.nome || 'Robô anotador') + ' — ' + nomeSetor(m, r)) + '</option>').join('') + (rs.length ? '' : '<option value="_geral">Planilha geral (sem robô no mapa)</option>') + '</select><button data-aba="pl"' + (st.aba === 'pl' ? ' style="font-weight:700"' : '') + '>📋 Entrada e saída</button><button data-aba="mv"' + (st.aba === 'mv' ? ' style="font-weight:700"' : '') + '>📦 Movimentações</button><input data-f placeholder="filtrar…" value="' + esc(st.filtro) + '" style="width:120px"><span style="flex:1"></span>' + (st.aba === 'pl' ? '<button data-x="add">➕ Linha</button><button data-x="csv">📤 CSV</button><button data-x="imp">🖨 Imprimir</button>' : '<button data-x="csvm">📤 CSV</button>') + '</div>'
        + '<div style="flex:1;overflow:auto;padding:0 6px 6px">' + (st.aba === 'pl'
          ? '<table><thead><tr><th rowspan="2">#</th><th colspan="3">ENTRADA</th><th colspan="3">SAÍDA</th><th rowspan="2">Observações</th><th rowspan="2"></th></tr><tr>' + COLS.slice(0, 6).map((k) => '<th>' + k[1] + '</th>').join('') + '</tr></thead><tbody>' + (L.map(([l, i]) => '<tr data-i="' + i + '"><td>' + (i + 1) + (l.auto ? '<div class="auto">robô</div>' : '') + '</td>' + COLS.map(([k]) => '<td contenteditable="true" data-k="' + k + '"' + (/a informar/.test(l[k] || '') ? ' style="color:#fbbf24"' : '') + '>' + esc(l[k] || '') + '</td>').join('') + '<td><button data-del="' + i + '" title="Apagar a linha">✕</button></td></tr>').join('') || '<tr><td colspan="9" style="text-align:center;opacity:.7;padding:12px">Nenhuma linha. Mova um dispositivo para dentro/fora do setor, converse com o robô ou ➕ Linha.</td></tr>') + '</tbody></table>'
          : '<table><thead><tr><th>Data</th><th>Dispositivo</th><th>Nº patrimônio</th><th>De (prédio, andar, sala)</th><th>Para</th></tr></thead><tbody>' + (movs(m).filter((x) => !f || JSON.stringify(x).toLowerCase().includes(f)).slice().reverse().map((x) => '<tr><td>' + esc(x.data) + '</td><td>' + esc(x.nome) + '</td><td>' + esc(x.patrimonio || '—') + '</td><td>' + esc(txtLocal(x.de)) + '</td><td>' + esc(txtLocal(x.para)) + '</td></tr>').join('') || '<tr><td colspan="5" style="text-align:center;opacity:.7;padding:12px">Nenhuma movimentação ainda: mova um PC, monitor, gabinete… de uma sala para outra.</td></tr>') + '</tbody></table>') + '</div>';
    };
    c.addEventListener('focusout', (e) => { const td = e.target.closest && e.target.closest('td[data-k]'); if (!td) return; const m = mapa(), tr = td.closest('tr'), P = planilha(m, st.id), l = P.linhas[+tr.dataset.i]; if (!l) return; const v = td.textContent.trim(); if (l[td.dataset.k] !== v) { l[td.dataset.k] = v; salvar('📋 Planilha editada'); } });
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest && e.target.closest('td[data-k]')) { e.preventDefault(); e.target.blur(); } e.stopPropagation(); });
    c.addEventListener('input', (e) => { if (e.target.dataset && e.target.dataset.f != null) { st.filtro = e.target.value; const pos = e.target.selectionStart; desenhar(); const f = c.querySelector('[data-f]'); if (f) { f.focus(); f.setSelectionRange(pos, pos); } } });
    c.addEventListener('change', (e) => { if (e.target.dataset && e.target.dataset.rb != null) { st.id = e.target.value; desenhar(); } });
    c.addEventListener('click', (e) => { const m = mapa(); if (!m) return; const ab = e.target.closest('[data-aba]'); if (ab) { st.aba = ab.dataset.aba; desenhar(); return; } const d = e.target.closest('[data-del]'); if (d) { if (!confirm('Apagar a linha ' + (+d.dataset.del + 1) + '?')) return; planilha(m, st.id).linhas.splice(+d.dataset.del, 1); salvar(); desenhar(); return; }
      const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x, P = planilha(m, st.id);
      if (x === 'add') { P.linhas.push({ id: novoId(), entData: agoraTxt(), entPat: '', entPor: '', saiData: '', saiPat: '', saiPor: '', obs: '', manual: true }); salvar(); desenhar(); const tds = c.querySelectorAll('tbody tr:last-child td[data-k]'); if (tds[1]) tds[1].focus(); }
      else if (x === 'csv') baixar('planilha-entrada-saida.csv', 'Entrada data;Entrada patrimônio;Entregue por;Saída data;Saída patrimônio;Retirado por;Observações\n' + P.linhas.map((l) => COLS.map(([k]) => '"' + String(l[k] || '').replace(/"/g, '""') + '"').join(';')).join('\n'));
      else if (x === 'csvm') baixar('movimentacoes.csv', 'Data;Dispositivo;Patrimônio;De;Para\n' + movs(m).map((v) => [v.data, v.nome, v.patrimonio, txtLocal(v.de), txtLocal(v.para)].map((s) => '"' + String(s || '').replace(/"/g, '""') + '"').join(';')).join('\n'));
      else if (x === 'imp') { const r = (m.objects || []).find((q) => q.id === st.id); imprimir(r || { id: st.id, nome: 'Planilha' }); } });
    /* [365ª] no PC simulado a janela fica num Shadow DOM: document.activeElement é o host, não a célula — por isso a célula clicada era redesenhada a cada 1,5 s. Agora usa o foco da raiz certa e não redesenha enquanto se edita. */
    c._atualizar = () => { const rn = c.getRootNode(), ae = (rn && rn.activeElement) || document.activeElement; if (ae && c.contains(ae) && ae !== c) return; desenhar(); };
    desenhar(); return c;
  }
  function baixar(nome, txt) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + txt], { type: 'text/csv;charset=utf-8' })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  function abrirPlanilha(id) { const j = janela('📋 Planilha do setor — entrada e saída de dispositivos', 1000, 560), c = j.querySelector('[data-corpo]'); renderPlanilha(c, id); j._atualizar = () => c._atualizar(); }
  function imprimir(robo) {
    const m = mapa(); if (!m) return; const P = planilha(m, robo.id), setor = robo.x != null ? nomeSetor(m, robo) : '';
    const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Planilha de entrada e saída</title><style>body{font:12px Arial,sans-serif;margin:16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #333;padding:4px 6px}th{background:#eee}h2{margin:0 0 4px}</style></head><body><h2>Controle de entrada e saída de dispositivos</h2><div>Setor: ' + esc(setor) + ' · impresso em ' + esc(agoraTxt()) + '</div><br><table><thead><tr><th colspan="3">ENTRADA</th><th colspan="3">SAÍDA</th><th rowspan="2">Observações</th></tr><tr><th>Data</th><th>Nº patrimônio</th><th>Entregue por</th><th>Data</th><th>Nº patrimônio</th><th>Retirado por</th></tr></thead><tbody>'
      + P.linhas.map((l) => '<tr>' + COLS.map(([k]) => '<td>' + esc(l[k] || '') + '</td>').join('') + '</tr>').join('') + '</tbody></table><script>setTimeout(function(){window.print()},300)<\/script></body></html>';
    const w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); } else toast('O navegador bloqueou a janela de impressão.');
    m.objects.filter((q) => q.tipo === 'planilha-impressa363' && (!q.roboId363 || q.roboId363 === robo.id)).forEach((q) => { q.impressaEm363 = agoraTxt(); });
    salvar('🖨 Planilha impressa');
  }

  /* ═════════════ 3D: robô anotador e planilha impressa ═════════════ */
  const txRosto = (g, w, h) => { g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = '#38bdf8'; [w * 0.3, w * 0.7].forEach((x) => { g.beginPath(); g.ellipse(x, h * 0.42, w * 0.08, h * 0.13, 0, 0, Math.PI * 2); g.fill(); }); g.strokeStyle = '#38bdf8'; g.lineWidth = h * 0.05; g.beginPath(); g.arc(w / 2, h * 0.6, w * 0.18, 0.2, Math.PI - 0.2); g.stroke(); };
  const txTablet = (g, w, h) => { g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e3a8a'; g.fillRect(0, 0, w, h * 0.12); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(h * 0.07) + 'px sans-serif'; g.fillText('ENTRADA | SAÍDA', w * 0.05, h * 0.09); g.strokeStyle = '#94a3b8'; for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(0, h * 0.12 + i * h * 0.098); g.lineTo(w, h * 0.12 + i * h * 0.098); g.stroke(); } g.beginPath(); g.moveTo(w / 2, h * 0.12); g.lineTo(w / 2, h); g.stroke(); };
  function folhaTx(m, roboId) {
    const P = m ? planilha(m, roboId || (anotadores(m)[0] || {}).id || '_geral') : { linhas: [] }, L = P.linhas.slice(-14);
    return (g, w, h) => { g.fillStyle = '#fdfdf8'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold ' + Math.round(h * 0.03) + 'px Arial'; g.fillText('CONTROLE DE ENTRADA E SAÍDA', w * 0.05, h * 0.05);
      const y0 = h * 0.09, lh = h * 0.058, xs = [0.03, 0.17, 0.3, 0.44, 0.58, 0.71, 0.84, 0.97].map((k) => k * w); g.strokeStyle = '#444'; g.lineWidth = 1;
      g.font = 'bold ' + Math.round(h * 0.018) + 'px Arial'; ['Data', 'Patrim.', 'Entregue', 'Data', 'Patrim.', 'Retirado', 'Obs.'].forEach((t, i) => g.fillText(t, xs[i] + 3, y0 + lh * 0.7));
      for (let r = 0; r <= 15; r++) { g.beginPath(); g.moveTo(xs[0], y0 + r * lh); g.lineTo(xs[7], y0 + r * lh); g.stroke(); } xs.forEach((x) => { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + 15 * lh); g.stroke(); });
      g.font = Math.round(h * 0.017) + 'px "Courier New",monospace'; g.fillStyle = '#1e3a8a';
      L.forEach((l, r) => COLS.forEach(([k], i) => { let t = String(l[k] || ''); if (k.endsWith('Data')) t = t.slice(0, 5); g.fillText(t.slice(0, i === 6 ? 14 : 9), xs[i] + 3, y0 + (r + 1) * lh + lh * 0.68); })); };
  }
  function roboAnotador(P, c) {
    const { K, obj } = c, mid = OD().modeloDe(obj), cor = 0xe2e8f0, ac = 0x0ea5e9;
    if (mid === 'balcao') {
      P.caixa(1.0, 1.0, 0.5, 0, 0.5, 0.35, K.madeira(0x8a5a33)); P.caixa(1.08, 0.04, 0.6, 0, 1.02, 0.35, K.pintado(0xf1f5f9));   /* balcão de atendimento */
      P.cil(0.2, 0.24, 0.6, 0, 0.3, -0.15, K.plastico(cor, 0.4), { seg: 24 }); P.cil(0.17, 0.2, 0.45, 0, 0.82, -0.15, K.plastico(cor, 0.4), { seg: 24 });
      P.sub(0, 1.12, -0.15, { parte: 'cabeca363' }, (Q) => { Q.cil(0.05, 0.06, 0.08, 0, -0.05, 0, K.plastico(0x475569, 0.4), { seg: 14 }); /* [378ª] pescoço */ Q.esfera(0.16, 0, 0.12, 0, K.plastico(cor, 0.35), { seg: 24 }); Q.plano(0.2, 0.13, 0, 0.13, 0.152, K.textura('rostoAnot', txRosto, 128, 96)); Q.cil(0.006, 0.006, 0.1, 0.06, 0.3, 0, K.metal(0x9aa0a6, 0.3)); Q.esfera(0.015, 0.06, 0.35, 0, K.emissor(ac, 2)); });
      [-1, 1].forEach((s) => P.tubo([[s * 0.18, 1.0, -0.15], [s * 0.24, 0.92, 0.02], [s * 0.12, 1.06, 0.16]], 0.025, K.plastico(cor, 0.4), { curvo: true }));
      P.caixa(0.3, 0.012, 0.22, 0, 1.06, 0.2, K.plastico(0x111827, 0.3), { rx: -0.5 }); P.plano(0.27, 0.19, 0, 1.068, 0.2, K.textura('tabletAnot', txTablet, 256, 180), { rx: -Math.PI / 2 - 0.5 });   /* tablet com a planilha */
      P.caixa(0.36, 0.2, 0.3, 0.32, 1.14, 0.3, K.plastico(0x334155, 0.4)); P.caixa(0.3, 0.004, 0.2, 0.32, 1.245, 0.3, K.papel(0xffffff));   /* impressora no balcão */
      return;
    }
    /* humanoide com prancheta */
    P.cil(0.06, 0.07, 0.8, -0.1, 0.4, 0, K.plastico(0x475569, 0.4), { seg: 14 }); P.cil(0.06, 0.07, 0.8, 0.1, 0.4, 0, K.plastico(0x475569, 0.4), { seg: 14 });
    P.caixa(0.4, 0.55, 0.24, 0, 1.1, 0, K.plastico(cor, 0.35), { r: 0.06 }); P.esfera(0.035, 0, 1.25, 0.125, K.emissor(ac, 1.5));
    P.sub(0, 1.4, 0, { parte: 'cabeca363' }, (Q) => { Q.cil(0.05, 0.06, 0.08, 0, 0.0, 0, K.plastico(0x475569, 0.4), { seg: 14 }); /* [378ª] pescoço */ Q.caixa(0.26, 0.22, 0.22, 0, 0.13, 0, K.plastico(cor, 0.35), { r: 0.06 }); Q.plano(0.2, 0.14, 0, 0.13, 0.111, K.textura('rostoAnot', txRosto, 128, 96)); });
    [-1, 1].forEach((s) => P.tubo([[s * 0.23, 1.32, 0], [s * 0.25, 1.05, 0.08], [s * 0.1, 1.0, 0.22]], 0.035, K.plastico(cor, 0.4), { curvo: true }));
    P.caixa(0.24, 0.32, 0.012, 0, 1.02, 0.25, K.madeira(0xa16207), { rx: -0.6 }); P.plano(0.21, 0.28, 0, 1.025, 0.258, K.textura('tabletAnot', txTablet, 256, 180), { rx: -0.6 });   /* prancheta */
  }
  function planilhaImpressa(P, c) {
    const { K, obj } = c, m = mapa(), L = m ? planilha(m, obj.roboId363 || (anotadores(m)[0] || {}).id || '_geral').linhas : [], ch = 'folha363_' + L.length + '_' + (L.length ? String(L[L.length - 1].id) + JSON.stringify(L[L.length - 1]).length : '0');
    P.caixa(0.235, 0.008, 0.33, 0, 0.004, 0, K.madeira(0xa16207)); P.caixa(0.08, 0.014, 0.03, 0, 0.012, -0.15, K.metal(0x9aa0a6, 0.25));   /* prancheta com o prendedor */
    P.plano(0.21, 0.297, 0, 0.0095, 0.012, K.textura(ch, folhaTx(m, obj.roboId363), 512, 724), { rx: -Math.PI / 2, parte: 'folha' });
    P.cil(0.004, 0.004, 0.15, 0.09, 0.013, 0.05, K.plastico(0x1d4ed8, 0.4), { rz: Math.PI / 2, ry: 0.4, seg: 8 });   /* caneta */
  }
  function atualizarImpressas(m) { try { const E = V3() && V3()._engine; if (!E || !E.rebuildObjectIncremental) return; (m.objects || []).filter((q) => q.tipo === 'planilha-impressa363').forEach((q) => E.rebuildObjectIncremental(q)); } catch (e) { /* ignora */ } }

  /* ═════════════ registro ═════════════ */
  function registrar() {
    const O = OD(), P = RP(); if (!O || !O.registrar || !P || !P.TIPOS || !window.Interacao || !Interacao.registrar) return false; if (O.REG['robo-anotador363']) return true;
    P.TIPOS.add('robo-anotador363');
    const painel = () => { const m = mapa() || {}; return '<div class="map-panel-section"><label class="map-panel-field"><span>Prédio (nos registros)</span><input class="ra363-pred" value="' + esc(m.predio363 || '') + '" placeholder="ex.: Prédio O"></label><button type="button" class="ra363-dlg" style="width:100%">💬 Conversar com o robô</button><button type="button" class="ra363-pl" style="width:100%;margin-top:4px">📋 Planilha de entrada e saída</button><div style="font-size:11px;opacity:.75;margin-top:3px">Anota sozinho o que entra e sai do setor (o cômodo onde ele está) e registra a movimentação de todos os dispositivos.</div></div>'; };
    O.registrar('robo-anotador363', { rotulo: 'Robô de anotações (entrada e saída de dispositivos do setor)', padrao: 'balcao', icone: '📝', semEmpilhar: true, modelos: {
      balcao: { rotulo: 'No balcão de atendimento, com tablet e impressora', w: 1.1, d: 1.0, h: 1.45, semProto353: true, build: roboAnotador },
      humanoide: { rotulo: 'Humanoide com prancheta — 1,65 m', w: 0.55, d: 0.5, h: 1.65, semProto353: true, build: roboAnotador } },
      painelExtra: painel, wireExtra: (panel, obj) => { const a = panel.querySelector('.ra363-dlg'), b = panel.querySelector('.ra363-pl'), pd = panel.querySelector('.ra363-pred'); if (pd) pd.addEventListener('change', () => { const m = mapa(); if (m) { m.predio363 = pd.value.trim(); SNAP.clear(); salvar('🏢 Prédio do registro'); } }); if (a) a.onclick = () => abrirDialogo(obj.id); if (b) b.onclick = () => abrirPlanilha(obj.id); } });
    O.registrar('planilha-impressa363', { rotulo: 'Planilha impressa de entrada e saída (prancheta)', padrao: 'a4', icone: '📋', modelos: { a4: { rotulo: 'Folha A4 na prancheta', w: 0.24, d: 0.34, h: 0.02, semProto353: true, build: planilhaImpressa } },
      painelExtra: () => '<div class="map-panel-section"><button type="button" class="ra363-pl" style="width:100%">📋 Abrir a planilha</button><div style="font-size:11px;opacity:.75;margin-top:3px">A folha mostra as últimas 14 linhas da planilha do robô anotador.</div></div>', wireExtra: (panel, obj) => { const b = panel.querySelector('.ra363-pl'); if (b) b.onclick = () => abrirPlanilha(obj.roboId363); } });
    Interacao.registrar({ id: 'robo-anotador363', prioridade: 14, alvo(mm) { const o = mm && mm.obj; if (!o) return null; if (o.tipo === 'robo-anotador363') return { rotulo: 'conversar com o robô de anotações', executar: () => abrirDialogo(o.id) }; if (o.tipo === 'planilha-impressa363') return { rotulo: 'ler / editar a planilha', executar: () => abrirPlanilha(o.roboId363) }; return null; } });
    if (window.OSComum && OSComum.registrarApp) OSComum.registrarApp('planilha-setor363', { titulo: 'Planilha do setor', icone: '📋', w: 1000, h: 560, render(c, j, extra, ctx) { c.style.height = '100%'; renderPlanilha(c, null); const tick = () => { if (c._atualizar) c._atualizar(); }; if (ctx && ctx.loop) ctx.loop(j, tick, 1500); else { const h = setInterval(() => { if (!c.isConnected) clearInterval(h); else tick(); }, 1500); } } });
    return true;
  }
  (function tentar(n) { let ok = false; try { ok = registrar(); } catch (e) { console.warn('[RoboAnotador363]', e); } if (!ok && n < 120) setTimeout(() => tentar(n + 1), 400); })(0);
  window.RoboAnotador363 = { salvar, anotadores, nomeSetor, COLS, agoraTxt, novoId, mapa, nomeSala, responder, abrirDialogo, abrirPlanilha, renderPlanilha, planilha, movs, localDe, patDe, vigiar, imprimir, ehDisp };
})();
