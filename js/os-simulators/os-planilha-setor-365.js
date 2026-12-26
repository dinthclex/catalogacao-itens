/* =====================================================================================================================
 * js/os-simulators/os-planilha-setor-365.js — [365ª rodada, lote 8] PLANILHA DO SETOR COMO ARQUIVO NOS PCs SIMULADOS (window.PlanilhaSetor365)
 *
 * Pedido (verbatim): "Sobre o 'Planilha do setor', não está sendo possível editá-lo, pois, ao clicar em uma célula, fica toda hora
 * atualizando. Como se trata de uma planilha, deve ser um arquivo lido pelo programa 'Planilha'. Faça as adaptações para ele. Caso não tenha
 * as funcionalidades, implemente-as de forma robusta. Acredito que o botão 'CSV' pode ser feito de algum jeito usando recursos do próprio
 * programa planilhas. De todo modo, faça uma versão .html dele. Assim, poderá manter também aquele exato visual como uma página web lida pelo
 * programa Navegador."
 *
 * Causa do "fica toda hora atualizando": a janela do PC fica num Shadow DOM; o teste "a célula está com o foco?" olhava document.activeElement
 * (que é o host do sistema, não a célula) e redesenhava a tabela a cada 1,5 s, tirando o cursor da célula (corrigido em robo-anotador-363i.js).
 *
 * O que faz agora: o programa 📋 "Planilha do setor" do PC grava a planilha do robô anotador como arquivos do PC, em
 * Documentos/Planilha do setor/ — "<setor>.planilha" (aberto no programa 📊 Planilha, com o mesmo visual: título, ENTRADA | SAÍDA mesclados,
 * cores, larguras, bordas), "<setor>.html" (a mesma tabela como página, aberta no 🌍 Navegador) e, pelo botão CSV, "<setor>.csv" gerado
 * pelo próprio motor do programa Planilha (SheetCalc.csv, separador ";"). Salvar o .planilha no programa Planilha atualiza a planilha do
 * robô (e a folha impressa no 3D); uma anotação nova do robô atualiza os arquivos dos PCs que já os têm.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.PlanilhaSetor365) return;
  const RA = () => window.RoboAnotador363;
  const PASTA = 'Documentos/Planilha do setor';
  const LK = 'planilhaSetor365';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const vinc = () => { try { return JSON.parse(localStorage.getItem(LK) || '{}'); } catch (e) { return {}; } };
  const gravarVinc = (v) => { try { localStorage.setItem(LK, JSON.stringify(v)); } catch (e) { /* ignora */ } };
  const nomeArq = (s) => String(s || 'Setor').replace(/[\\/:*?"<>|]/g, '-').trim().slice(0, 60) || 'Setor';
  const COLS = () => (RA() && RA().COLS) || [['entData', 'Data'], ['entPat', 'Nº patrimônio'], ['entPor', 'Entregue por'], ['saiData', 'Data'], ['saiPat', 'Nº patrimônio'], ['saiPor', 'Retirado por'], ['obs', 'Observações']];
  const LETRAS = 'ABCDEFG';
  let escrevendo = false;

  function setorDe(m, roboId) { const r = (m.objects || []).find((o) => o.id === roboId); return r ? RA().nomeSetor(m, r) : 'Geral'; }
  /** planilha do robô → formato do programa Planilha (SheetCalc) */
  function paraPlanilha(m, roboId) {
    const P = RA().planilha(m, roboId), setor = setorDe(m, roboId), cel = {}, est = {}, bd = { t: 1, b: 1, l: 1, r: 1 };
    cel.A1 = 'CONTROLE DE ENTRADA E SAÍDA DE DISPOSITIVOS — setor ' + setor; est.A1 = { b: true, tam: 14, alin: 'centro' };
    cel.A2 = 'ENTRADA'; cel.D2 = 'SAÍDA'; cel.G2 = 'Observações';
    ['A2', 'D2', 'G2'].forEach((k) => { est[k] = { b: true, alin: 'centro', valin: 'meio', fundo: k === 'A2' ? '#dbeafe' : k === 'D2' ? '#fde2e2' : '#eef2f7', bordas: bd }; });
    COLS().slice(0, 6).forEach(([, rot], i) => { const k = LETRAS[i] + '3'; cel[k] = rot; est[k] = { b: true, alin: 'centro', fundo: i < 3 ? '#eff6ff' : '#fff1f1', bordas: bd }; });
    est.G3 = { fundo: '#eef2f7', bordas: bd };
    ['B2', 'C2', 'E2', 'F2'].forEach((k) => { est[k] = { fundo: k < 'D' ? '#dbeafe' : '#fde2e2', bordas: bd }; });
    P.linhas.forEach((l, i) => { COLS().forEach(([k], c) => { const ref = LETRAS[c] + (i + 4); const v = String(l[k] || ''); if (v) cel[ref] = /^[=+\-@]/.test(v) ? "'" + v : v; est[ref] = Object.assign({ bordas: bd, fmt: 'texto' }, /a informar/.test(v) ? { cor: '#b45309' } : {}); }); });
    /* nº de patrimônio e datas ficam como TEXTO (senão 12345 vira "12.345"), inclusive nas linhas vazias de baixo, onde se anota à mão */
    for (let r = P.linhas.length + 4; r <= Math.max(40, P.linhas.length + 10); r++) LETRAS.split('').forEach((L) => { est[L + r] = { fmt: 'texto' }; });
    return { tipo: 'planilha', versao: 1, linhas: Math.max(40, P.linhas.length + 10), colunas: 7, celulas: cel, estilos: est, mesclas: ['A1:G1', 'A2:C2', 'D2:F2', 'G2:G3'], larguras: { A: 120, B: 110, C: 140, D: 120, E: 110, F: 140, G: 220 }, alturas: { 1: 30 }, pagina: { formato: 'A4', orientacao: 'paisagem', largura: 297, altura: 210, margens: { sup: 12, inf: 12, esq: 12, dir: 12 }, fundo: '#ffffff' }, impressao: { grade: true, ajuste: 'largura', area: '' }, formas: [] };
  }
  /** formato do programa Planilha → linhas do robô (mantém id/auto das linhas existentes na mesma posição) */
  function dePlanilha(texto, antigas) {
    let p = null; try { p = JSON.parse(texto); } catch (e) { return null; } if (!p || !p.celulas) return null;
    const c = p.celulas, out = []; let max = 3; Object.keys(c).forEach((k) => { const m = k.match(/^([A-G])(\d+)$/); if (m) max = Math.max(max, +m[2]); });
    for (let r = 4; r <= max; r++) {
      const l = {}; let tem = false; COLS().forEach(([k], i) => { let v = c[LETRAS[i] + r]; v = v == null ? '' : String(v).replace(/^'/, ''); l[k] = v; if (v) tem = true; });
      if (!tem) continue; const a = antigas[out.length]; out.push(Object.assign({ id: a ? a.id : RA().novoId(), manual: a ? a.manual : true }, a && a.auto ? { auto: a.auto } : {}, l));
    }
    return out;
  }
  function paraHtml(m, roboId) {
    const P = RA().planilha(m, roboId), setor = setorDe(m, roboId);
    return '<!DOCTYPE html>\n<html lang="pt-BR"><head><meta charset="utf-8"><title>Planilha do setor — ' + esc(setor) + '</title><style>body{font:13px Arial,sans-serif;margin:16px;color:#111}h2{margin:0 0 4px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #555;padding:4px 6px}th{background:#eef2f7}.e{background:#dbeafe}.s{background:#fde2e2}.i{color:#b45309}tbody tr:nth-child(even) td{background:#fafafa}</style></head><body><h2>Controle de entrada e saída de dispositivos</h2><div>Setor: <b>' + esc(setor) + '</b> · atualizado em ' + esc(RA().agoraTxt()) + ' · ' + P.linhas.length + ' linha(s)</div><br><table><thead><tr><th rowspan="2">#</th><th colspan="3" class="e">ENTRADA</th><th colspan="3" class="s">SAÍDA</th><th rowspan="2">Observações</th></tr><tr>' + COLS().slice(0, 6).map(([, r], i) => '<th class="' + (i < 3 ? 'e' : 's') + '">' + esc(r) + '</th>').join('') + '</tr></thead><tbody>'
      + (P.linhas.map((l, i) => '<tr><td>' + (i + 1) + '</td>' + COLS().map(([k]) => '<td' + (/a informar/.test(l[k] || '') ? ' class="i"' : '') + '>' + esc(l[k] || '') + '</td>').join('') + '</tr>').join('') || '<tr><td colspan="8" style="text-align:center;color:#666">Nenhuma linha ainda.</td></tr>') + '</tbody></table></body></html>\n';
  }
  function csvDe(m, roboId) { const pl = paraPlanilha(m, roboId); if (window.SheetCalc) { try { return new SheetCalc({ planilha: pl }).csv(); } catch (e) { /* cai no simples */ } } return RA().planilha(m, roboId).linhas.map((l) => COLS().map(([k]) => '"' + String(l[k] || '').replace(/"/g, '""') + '"').join(';')).join('\n'); }

  /** grava .planilha e .html (e, se pedido, .csv) no PC; devolve os caminhos */
  function gravarNoPC(P, PC, m, roboId, comCsv) {
    const base = PASTA + '/' + nomeArq(setorDe(m, roboId)), v = vinc();
    escrevendo = true;
    try {
      P.salvarArquivo(PC, base + '.planilha', JSON.stringify(paraPlanilha(m, roboId)));
      P.salvarArquivo(PC, base + '.html', paraHtml(m, roboId));
      if (comCsv) P.salvarArquivo(PC, base + '.csv', csvDe(m, roboId));
    } finally { escrevendo = false; }
    v[PC + '|' + base + '.planilha'] = roboId; gravarVinc(v);
    return { planilha: base + '.planilha', html: base + '.html', csv: base + '.csv' };
  }
  /** salvar o .planilha (no programa Planilha) → planilha do robô */
  function aoSalvar(un, nome, texto) {
    if (escrevendo || !/\.planilha$/.test(nome) || nome.indexOf(PASTA + '/') !== 0 || !RA()) return;
    const roboId = vinc()[un + '|' + nome]; if (!roboId) return; const m = RA().mapa(); if (!m) return;
    const P = RA().planilha(m, roboId), novas = dePlanilha(texto, P.linhas); if (!novas) return;
    if (JSON.stringify(novas.map((l) => COLS().map(([k]) => l[k] || ''))) === JSON.stringify(P.linhas.map((l) => COLS().map(([k]) => l[k] || '')))) return;
    P.linhas = novas; sincronizando = true; try { RA().salvar('📋 Planilha do setor editada no PC'); } finally { setTimeout(() => { sincronizando = false; }, 400); }
    try { escrevendo = true; window.PCOS.salvarArquivo(un, nome.replace(/\.planilha$/, '.html'), paraHtml(m, roboId)); } finally { escrevendo = false; }
  }
  let sincronizando = false;
  /** anotação nova do robô → arquivos dos PCs que já têm a planilha */
  function sincronizar(m) {
    if (!window.PCOS || !RA()) return; const v = vinc();
    Object.keys(v).forEach((k) => { const i = k.indexOf('|'), PC = k.slice(0, i), nome = k.slice(i + 1), roboId = v[k]; if (!(m.objects || []).some((o) => o.id === PC)) return; const a = window.PCOS.arquivos(PC).find((x) => x.nome === nome); if (!a) return; const novo = JSON.stringify(paraPlanilha(m, roboId)); if (sincronizando) { /* veio do próprio PC: só o .html */ } else if (a.texto !== novo) { escrevendo = true; try { window.PCOS.salvarArquivo(PC, nome, novo); } finally { escrevendo = false; } } escrevendo = true; try { window.PCOS.salvarArquivo(PC, nome.replace(/\.planilha$/, '.html'), paraHtml(m, roboId)); } finally { escrevendo = false; } });
  }

  /* programa 📋 Planilha do setor do PC: grava os arquivos e abre no programa Planilha */
  const DEF = { titulo: 'Planilha do setor', icone: '📋', w: 520, h: 330, render(c, j, extra, ctx) {
    const { P, PC } = ctx, m = RA() && RA().mapa(); if (!m) { c.innerHTML = '<p>Abra um mapa.</p>'; return; }
    const rs = RA().anotadores(m); let roboId = rs[0] ? rs[0].id : '_geral', arq = null;
    const desenhar = () => {
      c.innerHTML = '<div class="lin"><span>Robô / setor:</span><select id="rb" style="flex:1">' + (rs.length ? rs.map((r) => '<option value="' + esc(r.id) + '"' + (r.id === roboId ? ' selected' : '') + '>🤖 ' + esc((r.nome || 'Robô anotador') + ' — ' + RA().nomeSetor(m, r)) + '</option>').join('') : '<option value="_geral">Planilha geral (sem robô no mapa)</option>') + '</select></div>'
        + '<div class="card"><b>Arquivos neste PC</b><div class="mut" style="margin:4px 0">' + esc((P.unidades(PC)[0] || { letra: 'C:' }).letra + '\\' + PASTA.replace(/\//g, '\\')) + '</div>' + (arq ? ['planilha', 'html'].map((k) => '<div>' + (k === 'planilha' ? '📊 ' : '🌐 ') + esc(arq[k].split('/').pop()) + '</div>').join('') : '') + '</div>'
        + '<div class="lin"><button class="btn p" id="pl" title="Abre o arquivo .planilha no programa Planilha (salvar lá atualiza a planilha do robô)">📊 Abrir no programa Planilha</button><button class="btn" id="nv" title="A mesma tabela como página web, no Navegador">🌍 Versão web (Navegador)</button><button class="btn" id="csv" title="Gera o .csv com o motor do programa Planilha (separador ;)">⬇ CSV</button></div><div class="mut" id="msg">Salvar no programa Planilha (💾 ou Ctrl+S) atualiza a planilha do robô e a folha impressa no 3D; anotações novas do robô atualizam estes arquivos.</div>';
      c.querySelector('#rb').onchange = (e) => { roboId = e.target.value; arq = gravarNoPC(P, PC, m, roboId); desenhar(); };
      c.querySelector('#pl').onclick = () => { arq = gravarNoPC(P, PC, m, roboId); OSArquivos.abrirArquivo(ctx, PC, arq.planilha, 'planilhas'); };
      c.querySelector('#nv').onclick = () => { arq = gravarNoPC(P, PC, m, roboId); OSArquivos.abrirArquivo(ctx, PC, arq.html, 'navegador'); };
      c.querySelector('#csv').onclick = () => { arq = gravarNoPC(P, PC, m, roboId, true); c.querySelector('#msg').textContent = 'CSV gravado: ' + arq.csv.split('/').pop() + ' (abra-o no programa Planilha ou no Arquivos).'; };
    };
    arq = gravarNoPC(P, PC, m, roboId); desenhar();
    if (!(extra && extra.semAbrir)) setTimeout(() => { try { OSArquivos.abrirArquivo(ctx, PC, arq.planilha, 'planilhas'); } catch (e) { /* ignora */ } }, 50);
  } };
  function instalar() {
    if (!window.OSComum || !OSComum.registrarApp) return false;
    if (!OSComum._ps365) { OSComum._ps365 = true; const r0 = OSComum.registrarApp; OSComum.registrarApp = function (k, def) { return r0.call(this, k, k === 'planilha-setor363' ? DEF : def); }; }
    OSComum.registrarApp('planilha-setor363', DEF);
    if (window.Explorador365 && Explorador365.aoSalvar.indexOf(aoSalvar) < 0) Explorador365.aoSalvar.push(aoSalvar);
    return !!window.Explorador365;
  }
  (function tentar(n) { if (!instalar() && n < 100) setTimeout(() => tentar(n + 1), 300); })(0);
  window.PlanilhaSetor365 = { paraPlanilha, dePlanilha, paraHtml, csvDe, gravarNoPC, sincronizar, aoSalvar, DEF };
})();
