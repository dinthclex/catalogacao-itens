/* =====================================================================================================================
 * js/os-simulators/system-relay-pc/relay-pc-ui.js — [234ª rodada, 12/10/2026] PAINEL DO OPERADOR DO COMPUTADOR A RELÉ (window.RelayPCUI).
 *
 * Pedido: "O usuário deve conseguir abrir uma janela HTML (system-relay-pc via CSS3DRenderer) para 'perfurar' códigos binários reais de
 * instruções (ex: ADD, SUB, LOAD, STORE) nos cartões ou fitas. Ao inserir a fita perfurada no leitor 3D, mova a fita linearmente [...] e
 * execute o programa, permitindo ao usuário alterar manualmente valores nos switches dos registradores e ver os resultados sendo computados
 * passo a passo nas lâmpadas de filamento do painel."
 *
 * A câmera vai até o console da máquina (Foco3D) e o painel HTML é PROJETADO sobre a tela do console (homografia matrix3d — o mesmo
 * princípio do CSS3DRenderer); o botão "Janela" solta o painel na lateral (e a câmera passa a enquadrar os bastidores de relés).
 *   • Fita: editor de montagem (LDA/STA/ADD/SUB/LDI/JMP/JZ/JC/OUT/IN/AND/OR/XOR/SHL/HLT, rótulos e .dado), exemplos, "Perfurar" (monta e
 *     desenha a fita com os furos — clicar num furo liga/desliga aquele bit da instrução) e "Inserir no leitor" (a fita entra no leitor 3D).
 *   • Gaveta de cartões: guarda e carrega programas com nome (gravados com a máquina).
 *   • Registradores: lâmpadas de A, B, SAÍDA, PC, IR, Z, C e das 5 fases; CHAVES clicáveis (entrada manual, instrução IN).
 *   • Memória (relés): valores editáveis; a palavra selecionada acende.
 *   • Clock 0,25–8 Hz, Executar/Parar, Pulso (uma fase), Reiniciar; registro das últimas ações.
 * Esc fecha (tween de volta). JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const RT = () => window.ODRele && ODRele.RT;
  const E = () => window.RelayComputerEngine;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = 1000, H = 620;
  const CSS = '.relePc{position:fixed;left:0;top:0;width:' + W + 'px;height:' + H + 'px;transform-origin:0 0;z-index:9998;background:#16120c;color:#f5e6c8;font:12px ui-monospace,Menlo,monospace;border:3px solid #6b5432;border-radius:6px;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden}'
    + '.relePc *{box-sizing:border-box}.relePc button{font:inherit;background:#3b2f1c;color:#fde68a;border:1px solid #8a6d3b;border-radius:4px;padding:4px 8px;cursor:pointer}.relePc button:hover{background:#4d3d24}.relePc .bar{display:flex;gap:6px;align-items:center;padding:6px 8px;background:#241c10;border-bottom:1px solid #6b5432}.relePc .bar>b{max-width:330px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.relePc [data-st]{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px}'
    + '.relePc .cols{flex:1;display:grid;grid-template-columns:350px 1fr 250px;gap:8px;padding:8px;min-height:0}.relePc .box{border:1px solid #5a4628;border-radius:4px;padding:6px;overflow:auto;min-height:0}.relePc h4{margin:0 0 4px;color:#fbbf24;font-size:12px}'
    + '.relePc textarea{width:100%;height:150px;background:#0c0a07;color:#fde68a;border:1px solid #5a4628;font:12px ui-monospace,monospace;padding:4px;resize:none}.relePc select,.relePc input{background:#0c0a07;color:#fde68a;border:1px solid #5a4628;font:inherit}'
    + '.relePc .fita{background:#efe2b0;border-radius:3px;padding:3px 6px;margin-top:4px;height:150px;overflow:auto}.relePc .lin{display:flex;align-items:center;gap:3px;height:15px;color:#3b2f1c}.relePc .lin.pc{background:#fbbf2466}.relePc .f{width:11px;height:11px;border-radius:50%;border:1px solid #b9a36a;cursor:pointer}.relePc .f.on{background:#1c140a;border-color:#1c140a}.relePc .f.arr{width:6px;height:6px;background:#1c140a;margin:0 3px}'
    + '.relePc .reg{display:flex;align-items:center;gap:3px;margin:3px 0}.relePc .reg b{width:52px;color:#fbbf24}.relePc .l{width:13px;height:13px;border-radius:50%;background:#2a1a0a;box-shadow:inset 0 0 2px #000}.relePc .l.on{background:radial-gradient(#fff7d1,#ffb02e 55%,#a85e00);box-shadow:0 0 6px #ffb02e}.relePc .v{margin-left:6px;color:#fde68a}'
    + '.relePc .ch{width:14px;height:24px;border-radius:3px;background:#3b3b3b;border:1px solid #777;cursor:pointer;position:relative}.relePc .ch.on{background:#c9a227}.relePc .ch::after{content:"";position:absolute;left:3px;width:6px;height:9px;background:#e5e7eb;border-radius:2px;top:2px}.relePc .ch.on::after{top:12px}'
    + '.relePc .mem{display:grid;grid-template-columns:repeat(2,1fr);gap:2px}.relePc .mem input{width:62px}.relePc .mem div.sel{background:#fbbf2444}.relePc .log{font-size:11px;color:#d6c39a;max-height:160px;overflow:auto}.relePc .fase{display:inline-block;padding:1px 4px;border-radius:3px;background:#2a1a0a;margin-right:2px}.relePc .fase.on{background:#b45309;color:#fff}';

  const UI = {
    atual: null,
    abrir(id) {
      const R = RT() && RT().get(id); if (!R) return null; if (UI.atual) UI.fechar(true); const V = window.View3D, eng = V && V._engine;
      const d = document.createElement('div'); d.className = 'relePc'; d.id = 'relePcTela'; d.innerHTML = '<style>' + CSS + '</style>' + UI._html(R); document.body.appendChild(d);
      const S = UI.atual = { R, d, modo: 'painel', log: [], raf: 0, sel: null };
      d.addEventListener('keydown', (e) => e.stopPropagation()); d.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
      UI._wire(S); UI.pintar();
      if (R.consola && window.Foco3D && eng) UI._focar(S); else UI._modoJanela(S, true);
      S.off = R.maq.on((ev) => { if (ev.tipo === 'pulso') { S.log.unshift('[' + E().FASES[ev.fase] + '] ' + ev.acao + ' — ' + ev.mudou.length + ' relé(s)'); S.log.length = Math.min(S.log.length, 40); } });
      return S;
    },
    _focar(S) {
      const R = S.R, eng = window.View3D._engine, T = eng.THREE, k = R.consola; k.updateWorldMatrix(true, false); const ctr = new T.Vector3().setFromMatrixPosition(k.matrixWorld), n = new T.Vector3(0, 0, 1).transformDirection(k.matrixWorld);
      const fov = (eng.camera3.fov || 72) * Math.PI / 180, aspect = innerWidth / innerHeight, hh = R.consolaDim.h, ww = R.consolaDim.w, dist = Math.max((hh / 2) / Math.tan(fov / 2), (ww / 2) / (Math.tan(fov / 2) * aspect)) / 0.86, pos = ctr.clone().addScaledVector(n, dist), dir = ctr.clone().sub(pos).normalize();
      S.poseConsola = { x: pos.x, y: pos.y, z: pos.z, yaw: Math.atan2(-dir.x, dir.z), pitch: Math.asin(Math.max(-1, Math.min(1, -dir.y))) };
      if (eng.setClipPlanes) { eng.setClipPlanes(0.02, null); S.clip = true; }
      Foco3D.entrar({ id: 'relepc', pose: S.poseConsola, dur: 0.9, aoSair: () => { if (UI.atual === S) UI.fechar(true); } });
      const passo = () => { if (UI.atual !== S) return; if (S.modo === 'painel') Foco3D.css3d.projetar(S.d, W, H, R.consola, [[-ww / 2, hh / 2, 0.002], [ww / 2, hh / 2, 0.002], [-ww / 2, -hh / 2, 0.002], [ww / 2, -hh / 2, 0.002]]); S.raf = requestAnimationFrame(passo); }; S.raf = requestAnimationFrame(passo);
    },
    _modoJanela(S, semFoco) {
      S.modo = 'janela'; const esc1 = Math.min(1, (innerWidth * 0.62) / W, (innerHeight - 40) / H); S.d.style.visibility = 'visible'; S.d.style.transform = 'translate(' + Math.round(innerWidth - W * esc1 - 12) + 'px,' + Math.round((innerHeight - H * esc1) / 2) + 'px) scale(' + esc1 + ')';
      if (!semFoco && window.Foco3D && Foco3D.ativo && Foco3D.ativo.id === 'relepc') { const R = S.R, eng = View3D._engine, T = eng.THREE, p = R.g.getWorldPosition(new T.Vector3()), dd = window.ODRele.DEF[R.mid], back = Math.max(3, Math.max(dd.w, dd.d) * 0.9), a = R.g.getWorldQuaternion(new T.Quaternion()), fwd = new T.Vector3(0, 0, 1).applyQuaternion(a), pos = p.clone().addScaledVector(fwd, back).add(new T.Vector3(0, 1.6, 0)), dir = p.clone().add(new T.Vector3(0, 1.0, 0)).sub(pos).normalize(); Foco3D.irPara({ x: pos.x, y: pos.y, z: pos.z, yaw: Math.atan2(-dir.x, dir.z), pitch: Math.asin(-dir.y) }, 0.7); }
      if (semFoco && !S.escKey) { S.escKey = (e) => { if (e.key === 'Escape') UI.fechar(); }; window.addEventListener('keydown', S.escKey); }
    },
    fechar(semAnim) {
      const S = UI.atual; if (!S) return; UI.atual = null; cancelAnimationFrame(S.raf); if (S.off) S.off(); S.d.remove(); if (S.escKey) window.removeEventListener('keydown', S.escKey);
      if (S.clip && window.View3D && View3D._engine && View3D._engine.clearClipPlanes) View3D._engine.clearClipPlanes();
      if (window.Foco3D && Foco3D.ativo && Foco3D.ativo.id === 'relepc') Foco3D.sair(semAnim === true);
    },
    _html(R) {
      const m = R.maq, ex = E().EXEMPLOS;
      return '<div class="bar"><b style="color:#fbbf24">🔌 ' + esc(R.maq.nome) + '</b><span data-st style="flex:1;color:#d6c39a"></span>Clock <input type="range" min="0" max="' + (m.clockMax ? 9.65 : 5) + '" step="0.01" data-clk value="' + Math.log2(m.clockFrequency / 0.25) + '" style="width:110px"><span data-hz style="width:62px"></span><button data-run>▶ Executar</button><button data-pulso>⏭ Pulso</button><button data-rst>↺ Reiniciar</button><button data-modo>🪟 Janela</button><button data-x>✕</button></div>'
        + '<div class="cols"><div class="box"><h4>FITA PERFURADA — programa</h4><div style="display:flex;gap:4px;margin-bottom:4px"><select data-ex><option value="">Exemplos…</option>' + Object.keys(ex).map((k) => '<option value="' + k + '">' + esc(ex[k].nome) + '</option>').join('') + '</select><button data-perf>⚙ Perfurar</button><button data-ins>⤵ Inserir no leitor</button></div><textarea data-src spellcheck="false"></textarea><div data-err style="color:#f87171;min-height:14px"></div><div class="fita" data-fita></div>'
        + '<h4 style="margin-top:6px">GAVETA DE CARTÕES</h4><div style="display:flex;gap:4px"><input data-cnome placeholder="nome do cartão" style="flex:1"><button data-cgr>Guardar</button></div><div data-cartoes style="margin-top:4px"></div></div>'
        + '<div class="box"><h4>REGISTRADORES — lâmpadas de filamento</h4><div data-fases style="margin-bottom:4px"></div><div data-regs></div><h4 style="margin-top:8px">CHAVES (entrada manual — instrução IN)</h4><div data-chaves style="display:flex;gap:3px;flex-wrap:wrap"></div><div data-chv class="v" style="margin:4px 0"></div><h4 style="margin-top:8px">REGISTRO</h4><div class="log" data-log></div></div>'
        + '<div class="box"><h4>MEMÓRIA DE RELÉS</h4><div class="mem" data-mem></div></div></div>';
    },
    _wire(S) {
      const d = S.d, R = S.R, m = R.maq, q = (s) => d.querySelector(s); q('[data-src]').value = m.fonte || '';
      q('[data-x]').onclick = () => UI.fechar(); q('[data-modo]').onclick = () => { if (S.modo === 'painel') { UI._modoJanela(S); q('[data-modo]').textContent = '📌 Painel'; } else if (R.consola && S.poseConsola) { S.modo = 'painel'; q('[data-modo]').textContent = '🪟 Janela'; Foco3D.irPara(S.poseConsola, 0.7); } };
      q('[data-run]').onclick = () => { if (m.isRunning) m.stop(); else { if (window.ReleDidatico377) ReleDidatico377.garantir(R); if (!m.fita.length) UI.perfurar(true); m.run(); } UI.pintar(); };
      q('[data-pulso]').onclick = () => { if (window.ReleDidatico377) ReleDidatico377.garantir(R); m.stop(); m.pulso(); UI.pintar(); }; q('[data-rst]').onclick = () => { m.stop(); m.reiniciar(); UI.pintar(); };
      q('[data-clk]').oninput = (e) => { m.setClock(0.25 * Math.pow(2, +e.target.value)); UI.pintar(); ODRele.salvar(R); };
      q('[data-ex]').onchange = (e) => { const k = e.target.value; if (k) { q('[data-src]').value = E().EXEMPLOS[k].fonte; UI.perfurar(false); } };
      q('[data-perf]').onclick = () => UI.perfurar(false); q('[data-ins]').onclick = () => UI.perfurar(true);
      q('[data-cgr]').onclick = () => { const n = (q('[data-cnome]').value || 'Cartão ' + (R.cartoes.length + 1)).slice(0, 40); R.cartoes = R.cartoes.filter((c) => c.nome !== n).concat([{ nome: n, fonte: q('[data-src]').value }]); ODRele.salvar(R); UI.pintar(); };
      d.addEventListener('click', (e) => {
        if (e.target.closest('a')) e.preventDefault();
        const f = e.target.closest('[data-furo]'); if (f) { const [r, b] = f.dataset.furo.split(',').map(Number); if (b < 10 && S.prev && S.prev[r] != null) { S.prev[r] ^= 1 << b; q('[data-src]').value = UI._fonteDe(S.prev, S.dados || []); UI._fita(S.prev); } return; }
        const c = e.target.closest('[data-ch]'); if (c) { m.setChaves(m.chaves ^ (1 << +c.dataset.ch)); UI.pintar(); return; }
        const ca = e.target.closest('[data-carta]'); if (ca) { const cc = R.cartoes[+ca.dataset.carta]; if (cc) { q('[data-src]').value = cc.fonte; UI.perfurar(true); } return; }
        const cd = e.target.closest('[data-cdel]'); if (cd) { R.cartoes.splice(+cd.dataset.cdel, 1); ODRele.salvar(R); UI.pintar(); }
      });
      d.addEventListener('change', (e) => { const a = e.target.getAttribute('data-m'); if (a == null) return; const v = parseInt(e.target.value, 10); if (!isFinite(v)) return; const mud = []; m._memGravar(+a, v & m.mascara, mud); ODRele.salvar(R); UI.pintar(); });
      UI.perfurar(false, true);
    },
    _fonteDe(codigos, dados) { return codigos.map((c) => '        ' + E().desmontar(c)).join('\n') + (dados.length ? '\n' + dados.map(([a, v]) => '.dado ' + a + ' ' + v).join('\n') : ''); },
    /** monta o texto, desenha a fita; inserir = carrega na máquina (a fita entra no leitor 3D) */
    perfurar(inserir, silencioso) {
      const S = UI.atual; if (!S) return null; const q = (s) => S.d.querySelector(s), src = q('[data-src]').value, r = E().montar(src); q('[data-err]').textContent = r.erros.join(' · ');
      if (r.erros.length) return r; S.prev = r.codigos.slice(); S.dados = r.dados; UI._fita(S.prev);
      if (inserir) { S.R.maq.stop(); S.R.maq.carregarFonte(src); ODRele.salvar(S.R); if (!silencioso) S.log.unshift('Fita inserida no leitor: ' + r.codigos.length + ' instruções'); }
      UI.pintar(); return r;
    },
    _fita(cod) { const S = UI.atual; if (!S) return; const pc = S.R.maq.PC, E2 = E(); S.d.querySelector('[data-fita]').innerHTML = cod.map((c, r) => { const l = E2.linhaFita(c); let h = '<div class="lin' + (r === pc && S.R.maq.fita.length ? ' pc' : '') + '"><span style="width:20px">' + r + '</span>'; for (let b = 0; b < 11; b++) { if (b === 5) h += '<span class="f arr"></span>'; h += '<span class="f' + ((l >> b) & 1 ? ' on' : '') + '" data-furo="' + r + ',' + b + '" title="bit ' + b + (b === 10 ? ' (paridade)' : '') + '"></span>'; } return h + '<span style="margin-left:6px">' + esc(E2.desmontar(c)) + '</span></div>'; }).join(''); },
    pintar() {
      const S = UI.atual; if (!S) return; const R = S.R, m = R.maq, d = S.d, q = (s) => d.querySelector(s), E2 = E(); if (S._pint) return; S._pint = true;
      requestAnimationFrame(() => { S._pint = false; if (UI.atual !== S) return;
        q('[data-hz]').textContent = m.clockFrequency.toFixed(2) + ' Hz'; q('[data-run]').textContent = m.isRunning ? '⏸ Parar' : '▶ Executar';
        q('[data-st]').textContent = (m.isRunning ? '▶ executando' : m.parado ? '⏹ parado' : '⏸ pronto') + ' · ' + m.total + ' relés · ciclo ' + m.ciclos + (m.ultimo ? ' · ' + m.ultimo.acao : '');
        q('[data-fases]').innerHTML = E2.FASES.map((f, i) => '<span class="fase' + (m.ler('SEQ') >> i & 1 ? ' on' : '') + '">' + f + '</span>').join('');
        const lamp = (g, n) => { const v = m.ler(g); let h = ''; for (let i = n - 1; i >= 0; i--) h += '<span class="l' + ((v >> i) & 1 ? ' on' : '') + '"></span>'; return h; };
        const regs = [['A', m.bits], ['B', m.bits], ['SAIDA', m.bits], ['PC', 6], ['IR', 10], ['Z', 1], ['C', 1]];
        q('[data-regs]').innerHTML = regs.map(([g, n]) => '<div class="reg"><b>' + (g === 'SAIDA' ? 'SAÍDA' : g) + '</b>' + lamp(g, n) + '<span class="v">' + (g === 'IR' ? E2.desmontar(m.ler('IR')) : m.ler(g)) + '</span></div>').join('');
        let ch = ''; for (let i = m.bits - 1; i >= 0; i--) ch += '<span class="ch' + ((m.chaves >> i) & 1 ? ' on' : '') + '" data-ch="' + i + '" title="bit ' + i + '"></span>'; q('[data-chaves]').innerHTML = ch; q('[data-chv]').textContent = 'chaves = ' + m.chaves;
        const sel = m.ler('SEL'), foco = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-m');
        if (foco == null) { let h = ''; for (let a = 0; a < m.palavras; a++) h += '<div class="' + ((sel >> a) & 1 ? 'sel' : '') + '">' + String(a).padStart(2, '0') + ': <input data-m="' + a + '" value="' + m.mem(a) + '"></div>'; q('[data-mem]').innerHTML = h; }
        q('[data-log]').innerHTML = S.log.slice(0, 24).map((l) => '<div>' + esc(l) + '</div>').join('');
        q('[data-cartoes]').innerHTML = R.cartoes.length ? R.cartoes.map((c, i) => '<div>🗂 <a href="#" data-carta="' + i + '" style="color:#fde68a">' + esc(c.nome) + '</a> <a href="#" data-cdel="' + i + '" style="color:#f87171">✕</a></div>').join('') : '<span style="opacity:.6">vazia</span>';
        if (S.prev && m.fita.length) { const linPC = d.querySelectorAll('[data-fita] .lin'); linPC.forEach((l, i) => l.classList.toggle('pc', i === m.PC)); }
      });
    },
  };
  window.RelayPCUI = UI;
})();
