/* ============================================================================================================================================
 * js/interacoes-374.js — [374ª rodada, lote H] INTERAÇÕES CONFIGURÁVEIS: POR MODELO E POR OBJETO (window.Interacoes374)
 *
 * Pedido (verbatim): "Alguns objetos do catálogo tem interação através do botão 'E'. Alguns objetos do catálogo tem até níveis de interação,
 * por exemplo, primeiro aperta-se o 'E' (estando próximo do objeto) e depois aparece um menu com opções. Todos os objetos devem poder receber
 * interação, ou seja, deve ser possível definir isso, por algum botão na janela de propriedades de cada objeto individualmente ou no seu modelo.
 * Ao definir para o modelo, todos os objeto ficam com aquelas interações. Ao definir para o objeto individualmente, apenas aquele objeto recebe
 * aquelas interações. Faça algum jeito de conciliar as interações do modelo e as interações de um objeto individual para que possam coexistir.
 * Faça testes de desempenho de modo que não sejam scripts rodando, mas sejam integrados ao objeto, assim como os que já possuem interação. Ache o
 * melhor lugar para poder definir as interações para o modelo (que afeta todos que são inseridos no cenário) e ache o melhor lugar para colocar
 * a possibilidade de editar as interações do objeto individual. Acredito que na janela de propriedades do objeto. Para ambos casos, deve dar
 * acesso a uma janela em tela cheia com todas as possibilidades de configuração e com exemplo prontos."
 *
 * Como funciona:
 *  • Uma interação é DADO, não script: { id, rotulo, gatilho ('E' | 'aproximar'), alcance, alterna, acoes[], acoesVolta[] }. As ações são
 *    peças prontas: mensagem, som, mover, girar, escala, cor, brilho, esconder, campo do objeto (ligado, aberta…), teleporte, acionar outro
 *    objeto, esperar. Nada roda por quadro enquanto ninguém interage: o E consulta um índice (tipo|modelo → regras) e só as animações em curso
 *    passam pelo laço do 3D, que fica vazio no resto do tempo.
 *  • MODELO: map.interacoesModelo374['tipo|modelo'] — vale para todos os objetos daquele modelo NESTE mapa (vai junto quando o mapa é
 *    exportado). OBJETO: obj.interacoes374 = { regras, doModelo: 'somar' | 'substituir' | 'ignorar' }. "Somar" (padrão): aparecem as do
 *    modelo e as do objeto; uma do objeto com o MESMO id que uma do modelo a substitui (o objeto personaliza a do modelo). "Substituir": só as
 *    do objeto. "Ignorar": nenhuma do modelo.
 *  • Onde editar: no painel de propriedades de QUALQUER objeto (2D e Ver em 3D), seção "🎛️ Interações", com dois botões — "deste objeto" e
 *    "do modelo (todos)" — que abrem a janela em tela cheia (lista, editor de cada interação, ações, exemplos prontos, ▶ Testar).
 *  • As interações próprias dos objetos (portas, gavetas, torneiras…) continuam; as novas entram no mesmo menu do E.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Interacoes374) return;
  const toast = (t, ty, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'info', duration: d || 2600 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const V3 = () => window.View3D, MV = () => window.MapView;
  const mapas = () => { const L = []; [V3() && V3()._map, MV() && MV()._map].forEach((m) => { if (m && L.indexOf(m) < 0) L.push(m); }); return L; };
  const mapa = () => mapas()[0] || null;
  const uid = () => 'r' + Math.random().toString(36).slice(2, 8);
  const chaveModelo = (o) => o.tipo + '|' + (o.modelo || '');
  const nomeModelo = (o) => { const R = window.ObjDet && ObjDet.REG && ObjDet.REG[o.tipo], m = R && R.modelos && R.modelos[o.modelo]; return (m && m.rotulo) || (o.tipo + (o.modelo ? ' · ' + o.modelo : '')); };

  /* ─────────── dados ─────────── */
  function regrasModelo(o) { const m = mapa(); return (m && m.interacoesModelo374 && m.interacoesModelo374[chaveModelo(o)]) || []; }
  function cfgObj(o) { return Object.assign({ regras: [], doModelo: 'somar' }, o.interacoes374 || {}); }
  /** regras efetivas do objeto (modelo + objeto, conciliadas) */
  function regras(o) {
    if (!o) return []; const c = cfgObj(o), mod = c.doModelo === 'substituir' || c.doModelo === 'ignorar' ? [] : regrasModelo(o);
    if (!mod.length) return c.regras; if (!c.regras.length) return mod;
    const ids = new Set(c.regras.map((r) => r.id)); return mod.filter((r) => !ids.has(r.id)).concat(c.regras);
  }
  function salvarMapa(m) { try { const V = V3(); if (V && V._map === m && V._saveMap) V._saveMap('interacoes374'); else if (MV() && MV()._map === m && MV()._saveMap) MV()._saveMap('interacoes374'); else if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { /* ignora */ } }
  function gravarObj(o, patch) { mapas().forEach((m) => { const x = (m.objects || []).find((y) => y.id === o.id); if (x) Object.assign(x, JSON.parse(JSON.stringify(patch))); }); Object.assign(o, patch); salvarMapa(mapa()); }
  function gravarModelo(o, lista) { mapas().forEach((m) => { m.interacoesModelo374 = Object.assign({}, m.interacoesModelo374 || {}); if (lista.length) m.interacoesModelo374[chaveModelo(o)] = JSON.parse(JSON.stringify(lista)); else delete m.interacoesModelo374[chaveModelo(o)]; }); salvarMapa(mapa()); indiceAprox(true); }
  const estadoDe = (o, r) => !!(o.estado374 && o.estado374[r.id]);
  const objPorId = (id) => { for (const m of mapas()) { const o = (m.objects || []).find((x) => x.id === id); if (o) return o; } return null; };
  const objPorNome = (n) => { const s = String(n || '').trim().toLowerCase(); if (!s) return null; for (const m of mapas()) { const o = (m.objects || []).find((x) => x.id === n || String(x.nome || '').trim().toLowerCase() === s); if (o) return o; } return null; };

  /* ─────────── o grupo 3D do objeto ─────────── */
  function grupoDe(o) {
    const E = V3() && V3()._engine; if (!E || !E._group) return null;
    for (const c of E._group.children) { const u = c.userData || {}; if (u.odObjId === o.id || (u.pick && u.pick.ref && u.pick.ref.id === o.id)) return c; }
    let achado = null; E._group.traverse((x) => { if (achado) return; const u = x.userData || {}; if (u.pick && u.pick.ref && u.pick.ref.id === o.id && x.parent === E._group) achado = x; });
    if (!achado) { const ms = (E._pickMeshes || []).filter((m) => m.userData && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === o.id); if (ms.length) { let p = ms[0]; while (p.parent && p.parent !== E._group) p = p.parent; achado = p.parent === E._group ? p : null; } }
    return achado;
  }
  function soltarDoAssado(g, o) { const E = V3() && V3()._engine, A = window.Assador; if (!g || g.userData._solta374 || !A || !A.soltarNo354) return; g.userData._solta374 = true; try { A.soltarNo354(E, g, o); } catch (e) { /* ignora */ } }

  /* ─────────── animações (só enquanto há alguma em curso) ─────────── */
  const ANIM = new Set();
  /* cada ação animada guarda no grupo o quanto já aplicou (g.userData.off374[chave]); a animação vai do valor ATUAL ao alvo e aplica só a
     diferença a cada passo — interromper no meio (E de novo antes de terminar) ou somar várias interações no mesmo objeto não acumula erro */
  function animar(g, chave, para, seg, aplicarDif, neutro) {
    const off = g.userData.off374 || (g.userData.off374 = {}); ANIM.forEach((x) => { if (x.g === g && x.chave === chave) ANIM.delete(x); });
    const de = off[chave] == null ? neutro : off[chave];
    const a = { g, chave, de, para, ult: de, t0: performance.now(), dur: Math.max(0.01, seg || 0.5), aplicar: (v) => { aplicarDif(v, a.ult); a.ult = v; off[chave] = v; } };   /* tempo real: dura o mesmo com 3 ou 60 fps */
    if (!(seg > 0)) { a.aplicar(para); return; } ANIM.add(a); gancho();
  }
  function gancho() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro || E._int374) return; E._int374 = true;
    const f = () => { if (!ANIM.size) return; const agora = performance.now();
      ANIM.forEach((a) => { const k = Math.min(1, (agora - a.t0) / 1000 / a.dur), s = k * k * (3 - 2 * k); a.aplicar(a.de + (a.para - a.de) * s); if (k >= 1) ANIM.delete(a); }); };
    f._int374 = true; E.porQuadro.push(f);
  }

  /* ─────────── sons ─────────── */
  function som(tipo) {
    try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = som.c || (som.c = new A()), t = c.currentTime, g = c.createGain(); g.connect(c.destination);
      const nota = (f, t0, d, tp, v) => { const o = c.createOscillator(); o.type = tp || 'sine'; o.frequency.value = f; const gg = c.createGain(); gg.gain.setValueAtTime(0.0001, t0); gg.gain.exponentialRampToValueAtTime(v || 0.12, t0 + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(gg); gg.connect(g); o.start(t0); o.stop(t0 + d + 0.02); };
      if (tipo === 'campainha') { nota(880, t, 0.5, 'sine', 0.15); nota(698, t + 0.45, 0.7, 'sine', 0.15); }
      else if (tipo === 'sino') { nota(1320, t, 1.2, 'sine', 0.1); nota(1980, t, 0.6, 'sine', 0.05); }
      else if (tipo === 'clique') nota(1800, t, 0.04, 'square', 0.05);
      else if (tipo === 'porta') { nota(140, t, 0.25, 'sawtooth', 0.06); nota(90, t + 0.05, 0.3, 'triangle', 0.08); }
      else if (tipo === 'erro') { nota(220, t, 0.18, 'square', 0.06); nota(180, t + 0.18, 0.25, 'square', 0.06); }
      else nota(1200, t, 0.08, 'square', 0.04);
    } catch (e) { /* ignora */ }
  }

  /* ─────────── ações ─────────── */
  const ESPERA = (s) => new Promise((r) => setTimeout(r, Math.max(0, (+s || 0) * 1000)));
  const corParaHex = (c) => parseInt(String(c || '#ffffff').replace('#', ''), 16) || 0xffffff;
  async function executarAcao(o, a, ida, ctx) {
    const g = grupoDe(o), sg = ida ? 1 : -1;
    switch (a.tipo) {
      case 'mensagem': if (ida || ctx.temVolta) toast(a.texto || '…', 'info', Math.max(1, +a.segundos || 2.6) * 1000); break;
      case 'som': som(a.som); break;
      case 'esperar': await ESPERA(a.seg); break;
      case 'mover': if (g) { soltarDoAssado(g, o); const ry = g.rotation.y, dx = (+a.dx || 0), dz = (+a.dz || 0), wx = dx * Math.cos(ry) + dz * Math.sin(ry), wz = -dx * Math.sin(ry) + dz * Math.cos(ry), wy = +a.dy || 0;
        animar(g, ctx.chave + ':m', ida ? 1 : 0, ctx.seg != null ? ctx.seg : (+a.seg || 0.6), (v, u) => { const k = v - u; g.position.x += wx * k; g.position.y += wy * k; g.position.z += wz * k; }, 0); } break;
      case 'girar': if (g) { soltarDoAssado(g, o); const eixo = /^[xyz]$/.test(a.eixo) ? a.eixo : 'y', d = (+a.graus || 90) * Math.PI / 180;
        animar(g, ctx.chave + ':g', ida ? d : 0, ctx.seg != null ? ctx.seg : (+a.seg || 0.6), (v, u) => { g.rotation[eixo] += v - u; }, 0); } break;
      case 'escala': if (g) { soltarDoAssado(g, o); const f = Math.max(0.05, +a.fator || 1.2);
        animar(g, ctx.chave + ':e', ida ? f : 1, ctx.seg != null ? ctx.seg : (+a.seg || 0.4), (v, u) => { const k = v / (u || 1); g.scale.multiplyScalar(k); }, 1); } break;
      case 'cor': case 'brilho': if (g) { soltarDoAssado(g, o); g.traverse((m) => { if (!m.isMesh || !m.material) return; const mats = Array.isArray(m.material) ? m.material : [m.material];
        const novos = mats.map((mt) => { if (!mt.color && !mt.emissive) return mt; if (!mt.userData.dono374) { mt = mt.clone(); mt.userData.dono374 = true; mt.userData.cor0 = mt.color ? mt.color.getHex() : null; mt.userData.em0 = mt.emissive ? mt.emissive.getHex() : null; mt.userData.ei0 = mt.emissiveIntensity; }
          if (a.tipo === 'cor' && mt.color) mt.color.setHex(ida ? corParaHex(a.cor) : mt.userData.cor0);
          if (a.tipo === 'brilho' && mt.emissive) { mt.emissive.setHex(ida ? corParaHex(a.cor || '#ffd27a') : mt.userData.em0); mt.emissiveIntensity = ida ? Math.max(0.1, +a.intensidade || 1) : mt.userData.ei0; } return mt; });
        m.material = Array.isArray(m.material) ? novos : novos[0]; }); } break;
      case 'esconder': if (g) { soltarDoAssado(g, o); g.visible = !ida; } break;
      case 'mostrar': if (g) { soltarDoAssado(g, o); g.visible = ida; } break;
      case 'campo': { if (!a.campo) break; let v = a.valor; if (v === 'true') v = true; else if (v === 'false') v = false; else if (v !== '' && v != null && !isNaN(+v)) v = +v;
        const patch = {}; patch[a.campo] = ida ? v : (typeof v === 'boolean' ? !v : (a.volta != null ? a.volta : v));
        if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); else gravarObj(o, patch);
        try { const E = V3() && V3()._engine; if (E && E.rebuildObjectIncremental) E.rebuildObjectIncremental(objPorId(o.id) || o); } catch (e) { /* ignora */ } break; }
      case 'teleporte': if (ida) { const V = V3(), c = V && V._camera; if (!c) break; const al = a.alvo ? objPorNome(a.alvo) : null; if (al) { c.x = al.x + 0.8; c.z = al.y + 0.8; } else { if (a.x !== '' && a.x != null) c.x = +a.x; if (a.z !== '' && a.z != null) c.z = +a.z; if (a.y !== '' && a.y != null) c.y = +a.y; } toast('🌀 Teleporte.'); } break;
      case 'acionar': { const al = objPorNome(a.alvo); if (!al) { toast('🔗 Objeto "' + (a.alvo || '') + '" não está no mapa.', 'error'); break; } const rs = regras(al), r = rs.find((x) => x.id === a.regra || x.rotulo === a.regra) || rs[0]; if (r && (ctx.prof || 0) < 4) await executar(al, r, { prof: (ctx.prof || 0) + 1 }); else if (!r) toast('🔗 "' + (al.nome || al.tipo) + '" não tem interação para acionar.', 'error'); break; }
      /* [375ª K] "Certifique-se de que essa sistemática está vinculada com os scripts do app, podendo fazer executar um script, além das ações
         pré-definidas." — script gravado no mapa (💾 do Console de scripts), o script do próprio objeto ou o código escrito aqui; recebe obj,
         ligado (true na ida, false na volta) e view3d, com a guarda de laços e o relato de erros do Console de scripts. */
      case 'script': { const alvo = objPorId(o.id) || o, esc375 = { obj: window.Components && Components.wrapScriptObj ? Components.wrapScriptObj(alvo) : alvo, ligado: ida, view3d: V3() }, nome = 'E: ' + (alvo.nome || alvo.tipo); let r = null;
        try { if (a.origem === 'do mapa') { if (!a.nome) { toast('📜 Escolha o script do mapa nesta ação.', 'error'); break; } r = await app.scripts.executar(a.nome, { escopo: esc375 }); }
          else { const cod = a.origem === 'do objeto' ? alvo.scriptCode : a.codigo; if (!String(cod || '').trim()) { toast('📜 Esta ação ainda não tem código.', 'error'); break; } r = await ScriptSandboxEngine.executarScriptApp(cod, { nome, escopo: esc375 }); }
        } catch (e) { r = { ok: false, erro: { mensagem: e.message || String(e) } }; }
        if (r && r.ok === false) toast('📜 Erro no script' + (r.erro && r.erro.linha ? ' (linha ' + r.erro.linha + ')' : '') + ': ' + ((r.erro && r.erro.mensagem) || 'falhou'), 'error', 5000);
        else { salvarMapa(mapa()); if (a.refazer !== 'não') try { const E = V3() && V3()._engine; if (E && E.rebuildObjectIncremental) E.rebuildObjectIncremental(objPorId(o.id) || o); } catch (e) { /* ignora */ } } break; }
      default: break;
    }
  }
  /** executa uma interação (alterna = liga/desliga com volta) */
  async function executar(o, r, ctx) {
    ctx = ctx || {}; const liga = r.alterna ? !estadoDe(o, r) : true;
    if (r.alterna) { const st = Object.assign({}, o.estado374 || {}); st[r.id] = liga; gravarObj(o, { estado374: st }); }
    const temVolta = !!(r.acoesVolta && r.acoesVolta.length), acoes = r.acoes || [];
    /* ida: as ações na ordem; volta sem lista própria: as mesmas ações de trás para a frente, com a MESMA chave (desfaz exatamente) */
    const lista = !r.alterna || liga ? acoes.map((a, i) => [a, 'a' + i]) : (temVolta ? r.acoesVolta.map((a, i) => [a, 'v' + i]) : acoes.map((a, i) => [a, 'a' + i]).reverse());
    const ida = !r.alterna || liga || temVolta;
    for (const [a, k] of lista) await executarAcao(o, a, ida, Object.assign({ temVolta, chave: r.id + ':' + k }, ctx));
  }

  /* ─────────── gatilhos: E (menu do Interacao) e aproximar ─────────── */
  (function registrarE(n) {
    const I = window.Interacao; if (!I || !I.registrar) { if (n < 300) setTimeout(() => registrarE(n + 1), 300); return; } if (I._int374) return; I._int374 = true;
    for (let i = 0; i < 8; i++) I.registrar({ id: 'int374-' + i, prioridade: 22, alvo(m) {
      const o = m && m.obj; if (!o) return null; const rs = regras(o).filter((r) => (r.gatilho || 'E') === 'E'); const r = rs[i]; if (!r || m.dist > (+r.alcance || 2.5)) return null;
      const atual = objPorId(o.id) || o, rot = r.alterna ? (estadoDe(atual, r) ? (r.rotuloVolta || ('desfazer: ' + (r.rotulo || 'interação'))) : (r.rotulo || 'interagir')) : (r.rotulo || 'interagir');
      return { rotulo: (r.icone ? r.icone + ' ' : '') + rot, executar: () => executar(atual, r) };
    } });
  })(0);
  /* aproximar: só os objetos que têm regra de aproximação (índice refeito quando as regras mudam ou o mapa troca), a cada 0,3 s */
  const APROX = { lista: [], mapa: null, dentro: new Set() };
  function indiceAprox(forcar) {
    const m = mapa(); if (!m) { APROX.lista = []; return; } if (!forcar && APROX.mapa === m) return; APROX.mapa = m;
    APROX.lista = (m.objects || []).filter((o) => regras(o).some((r) => r.gatilho === 'aproximar'));
  }
  setInterval(() => {
    const V = V3(), c = V && V._engine && V._camera; if (!c) return; indiceAprox(false); if (!APROX.lista.length) return;
    APROX.lista.forEach((o) => regras(o).forEach((r) => { if (r.gatilho !== 'aproximar') return; const k = o.id + '|' + r.id, d = Math.hypot(o.x - c.x, o.y - c.z), raio = +r.alcance || 2;
      if (d <= raio && !APROX.dentro.has(k)) { APROX.dentro.add(k); executar(objPorId(o.id) || o, r); } else if (d > raio * 1.15 && APROX.dentro.has(k)) { APROX.dentro.delete(k); if (r.alterna && estadoDe(objPorId(o.id) || o, r)) executar(objPorId(o.id) || o, r); } }));
  }, 300);
  /* objeto refeito (mudou algo e o 3D reconstruiu): reaplica o estado "ligado" das interações que mexem no visual — só os que têm estado */
  setInterval(() => {
    const V = V3(); if (!V || !V._engine || !V._map) return;
    (V._map.objects || []).forEach((o) => { if (!o.estado374) return; const g = grupoDe(o); if (!g || g.userData.reaplicado374) return; g.userData.reaplicado374 = true;
      regras(o).forEach((r) => { if (!r.alterna || !o.estado374[r.id]) return; (r.acoes || []).forEach((a, i) => { if (/^(mover|girar|escala|cor|brilho|esconder|mostrar)$/.test(a.tipo)) executarAcao(o, a, true, { chave: r.id + ':a' + i, seg: 0 }); }); }); });
  }, 1000);

  /* ─────────── exemplos prontos ─────────── */
  const EXEMPLOS = [
    { n: '💡 Liga / desliga (brilho + clique)', r: { rotulo: 'ligar', rotuloVolta: 'desligar', alterna: true, acoes: [{ tipo: 'som', som: 'clique' }, { tipo: 'brilho', cor: '#ffd27a', intensidade: 1.2 }] } },
    { n: '🚪 Abre girando 90°', r: { rotulo: 'abrir', rotuloVolta: 'fechar', alterna: true, acoes: [{ tipo: 'som', som: 'porta' }, { tipo: 'girar', eixo: 'y', graus: 90, seg: 0.7 }] } },
    { n: '🗄️ Desliza para fora (35 cm)', r: { rotulo: 'puxar', rotuloVolta: 'empurrar', alterna: true, acoes: [{ tipo: 'mover', dx: 0, dy: 0, dz: 0.35, seg: 0.5 }] } },
    { n: '🔔 Campainha', r: { rotulo: 'tocar a campainha', acoes: [{ tipo: 'som', som: 'campainha' }, { tipo: 'mensagem', texto: 'Ding-dong!', segundos: 2 }] } },
    { n: '🪧 Placa informativa', r: { rotulo: 'ler', acoes: [{ tipo: 'mensagem', texto: 'Escreva aqui o texto da placa.', segundos: 5 }] } },
    { n: '👻 Some e aparece', r: { rotulo: 'esconder', rotuloVolta: 'mostrar', alterna: true, acoes: [{ tipo: 'esconder' }] } },
    { n: '🎨 Troca de cor', r: { rotulo: 'pintar de vermelho', rotuloVolta: 'cor original', alterna: true, acoes: [{ tipo: 'cor', cor: '#d93636' }] } },
    { n: '📈 Cresce quando alguém chega perto', r: { rotulo: 'aproximar', gatilho: 'aproximar', alcance: 1.6, alterna: true, acoes: [{ tipo: 'escala', fator: 1.25, seg: 0.4 }] } },
    { n: '🌀 Portal (teleporte até outro objeto)', r: { rotulo: 'atravessar o portal', acoes: [{ tipo: 'som', som: 'sino' }, { tipo: 'teleporte', alvo: '' }] } },
    { n: '🔗 Interruptor que aciona outro objeto', r: { rotulo: 'apertar', acoes: [{ tipo: 'som', som: 'clique' }, { tipo: 'acionar', alvo: '', regra: '' }] } },
    { n: '⚙️ Liga o campo "ligado" do objeto', r: { rotulo: 'ligar o aparelho', rotuloVolta: 'desligar o aparelho', alterna: true, acoes: [{ tipo: 'campo', campo: 'ligado', valor: 'true' }] } },
    { n: '📜 Executa um script', r: { rotulo: 'executar o script', acoes: [{ tipo: 'script', origem: 'escrito aqui', codigo: "obj.cor = '#3b82f6';\nUtils.toast('Olá, eu sou ' + (obj.nome || obj.tipo));" }] } },
    { n: '⏱️ Sequência com espera', r: { rotulo: 'acionar a sequência', acoes: [{ tipo: 'som', som: 'bip' }, { tipo: 'esperar', seg: 1 }, { tipo: 'girar', eixo: 'y', graus: 180, seg: 1 }, { tipo: 'mensagem', texto: 'Pronto!' }] } },
  ];
  const TIPOS_ACAO = [['mensagem', '💬 Mensagem'], ['som', '🔊 Som'], ['mover', '↔️ Mover'], ['girar', '🔄 Girar'], ['escala', '📏 Escala'], ['cor', '🎨 Cor'], ['brilho', '💡 Brilho'], ['esconder', '👻 Esconder'], ['mostrar', '👁️ Mostrar'], ['campo', '⚙️ Campo do objeto'], ['teleporte', '🌀 Teleporte'], ['acionar', '🔗 Acionar outro objeto'], ['esperar', '⏱️ Esperar'], ['script', '📜 Executar um script']];
  const PARAMS = {
    mensagem: [['texto', 'Texto', 'text'], ['segundos', 'Segundos', 'number']], som: [['som', 'Som', 'sel:bip,clique,campainha,sino,porta,erro']],
    mover: [['dx', 'dx (m, lado)', 'number'], ['dy', 'dy (m, cima)', 'number'], ['dz', 'dz (m, frente)', 'number'], ['seg', 'Duração (s)', 'number']],
    girar: [['eixo', 'Eixo', 'sel:y,x,z'], ['graus', 'Graus', 'number'], ['seg', 'Duração (s)', 'number']], escala: [['fator', 'Fator', 'number'], ['seg', 'Duração (s)', 'number']],
    cor: [['cor', 'Cor', 'color']], brilho: [['cor', 'Cor', 'color'], ['intensidade', 'Intensidade', 'number']], esconder: [], mostrar: [],
    campo: [['campo', 'Campo (ex.: ligado, aberta)', 'text'], ['valor', 'Valor', 'text']], teleporte: [['alvo', 'Objeto (nome ou id) — ou x/y/z', 'text'], ['x', 'x', 'number'], ['y', 'y (altura)', 'number'], ['z', 'z', 'number']],
    acionar: [['alvo', 'Objeto (nome ou id)', 'text'], ['regra', 'Interação (id ou rótulo; vazio = a 1ª)', 'text']], esperar: [['seg', 'Segundos', 'number']],
    script: [['origem', 'Script', 'sel:escrito aqui,do mapa,do objeto'], ['nome', 'Nome do script do mapa', 'mapa'], ['codigo', 'Código (recebe obj, ligado, view3d e app)', 'area'], ['refazer', 'Atualizar o objeto no 3D depois', 'sel:sim,não']],
  };

  /* ─────────── janela em tela cheia ─────────── */
  const CSS = `.int374{position:fixed;inset:0;z-index:12100;background:rgba(8,10,14,.98);display:flex;flex-direction:column;color:var(--text,#e5e7eb);font:13px system-ui,sans-serif}
.int374 header{display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid #334155;background:#111722}
.int374 header b{font-size:15px}.int374 .abas button{background:#1f2937;border:1px solid #334155;color:#e5e7eb;border-radius:8px;padding:5px 10px;cursor:pointer}
.int374 .abas button.on{background:#2563eb;border-color:#3b82f6}.int374 .corpo{flex:1;display:grid;grid-template-columns:260px 1fr 300px;gap:0;min-height:0}
.int374 .col{overflow:auto;padding:12px;border-right:1px solid #233046}.int374 .col:last-child{border-right:0}
.int374 .item{padding:7px 9px;border-radius:8px;border:1px solid #2b3a52;margin:5px 0;cursor:pointer;display:flex;gap:6px;align-items:center}
.int374 .item.on{background:#1e3a5f;border-color:#3b82f6}.int374 .item:hover{background:#18263a}.int374 .item small{opacity:.65}
.int374 .bt{background:#1f2937;border:1px solid #3b4a63;color:#e5e7eb;border-radius:7px;padding:5px 9px;cursor:pointer;transition:filter .12s}.int374 .bt:hover{filter:brightness(1.25)}
.int374 .bt.pri{background:#2563eb;border-color:#3b82f6}.int374 .bt.red{background:#7f1d1d;border-color:#b91c1c}
.int374 label.f{display:flex;flex-direction:column;gap:3px;margin:7px 0}.int374 input,.int374 select{background:#0f172a;color:#e5e7eb;border:1px solid #334155;border-radius:6px;padding:5px 7px}
.int374 .acao{border:1px solid #2b3a52;border-radius:8px;padding:8px;margin:6px 0;background:#0f1724}.int374 .acao .lin{display:flex;gap:6px;align-items:end;flex-wrap:wrap}
.int374 .acao label{display:flex;flex-direction:column;font-size:11px;opacity:.9}.int374 .ex{border:1px solid #2b3a52;border-radius:8px;padding:8px;margin:6px 0;display:flex;justify-content:space-between;gap:6px;align-items:center}
.int374 .dica{font-size:11.5px;opacity:.75;line-height:1.4}`;
  let jan = null;
  function fechar() { if (jan) { jan.remove(); jan = null; } }
  function abrir(o, escopo, sel) {
    if (!o) return; if (!document.getElementById('int374-css')) { const st = document.createElement('style'); st.id = 'int374-css'; st.textContent = CSS; document.head.appendChild(st); }
    fechar(); o = objPorId(o.id) || o;
    const S = { escopo: escopo === 'modelo' ? 'modelo' : 'objeto', sel: sel || 0 };
    const lista = () => (S.escopo === 'modelo' ? regrasModelo(o).map((r) => JSON.parse(JSON.stringify(r))) : JSON.parse(JSON.stringify(cfgObj(o).regras)));
    let L = lista();
    const salvar = () => { if (S.escopo === 'modelo') gravarModelo(o, L); else gravarObj(o, { interacoes374: Object.assign(cfgObj(o), { regras: L }) }); indiceAprox(true); };
    jan = document.createElement('div'); jan.className = 'int374'; jan.setAttribute('data-janela374', 'temporaria');
    ['pointerdown', 'mousedown', 'keydown', 'wheel'].forEach((t) => jan.addEventListener(t, (ev) => { if (t === 'keydown' && ev.key === 'Escape') return; ev.stopPropagation(); }));
    const desenhar = () => {
      const r = L[S.sel], cfg = cfgObj(o), doModelo = regrasModelo(o).length;
      const param = (a, i, k, rot, tp, lista) => { const v = a[k] == null ? '' : a[k];
        if (tp === 'mapa') { if (a.origem !== 'do mapa') return ''; let nomes = []; try { nomes = app.scripts.list().map((s) => s.nome); } catch (e) { /* ignora */ } return '<label>' + rot + '<select data-a="' + lista + ':' + i + ':' + k + '"><option value="">' + (nomes.length ? 'escolha…' : '(nenhum gravado: use 💾 Salvar no mapa no Console de scripts)') + '</option>' + nomes.map((x) => '<option' + (x === String(v) ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label>'; }
        if (tp === 'area') { if ((a.origem || 'escrito aqui') !== 'escrito aqui') return ''; return '<label style="flex:1 1 100%">' + rot + '<textarea data-a="' + lista + ':' + i + ':' + k + '" rows="5" spellcheck="false" placeholder="obj.cor = ligado ? \'#ff0000\' : \'#00ff00\';" style="background:#0f172a;color:#e5e7eb;border:1px solid #334155;border-radius:6px;padding:6px;font:12px ui-monospace,monospace;width:100%;box-sizing:border-box">' + esc(v) + '</textarea></label>'; } if (tp.indexOf('sel:') === 0) return '<label>' + rot + '<select data-a="' + lista + ':' + i + ':' + k + '">' + tp.slice(4).split(',').map((x) => '<option' + (x === String(v) ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label>';
        return '<label>' + rot + '<input data-a="' + lista + ':' + i + ':' + k + '" type="' + (tp === 'number' ? 'number" step="any' : tp) + '" value="' + esc(tp === 'color' && !v ? '#ffd27a' : v) + '" style="width:' + (tp === 'text' ? '220px' : tp === 'color' ? '48px' : '80px') + '"></label>'; };
      const acoesHtml = (arr, nome) => (arr || []).map((a, i) => '<div class="acao"><div class="lin"><label>Ação<select data-tipo="' + nome + ':' + i + '">' + TIPOS_ACAO.map(([v, t]) => '<option value="' + v + '"' + (v === a.tipo ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
        + (PARAMS[a.tipo] || []).map(([k, rot, tp]) => param(a, i, k, rot, tp, nome)).join('') + '<span style="flex:1"></span><button class="bt" data-sobe="' + nome + ':' + i + '" title="Subir">↑</button><button class="bt" data-desce="' + nome + ':' + i + '" title="Descer">↓</button><button class="bt red" data-tira="' + nome + ':' + i + '" title="Tirar esta ação">✕</button></div></div>').join('')
        + '<button class="bt" data-poe="' + nome + '">➕ Ação</button>';
      jan.innerHTML = '<header><b>🎛️ Interações</b><span>' + esc(o.nome || o.tipo) + ' — ' + esc(nomeModelo(o)) + '</span><span class="abas" style="margin-left:12px"><button data-esc="objeto" class="' + (S.escopo === 'objeto' ? 'on' : '') + '">Deste objeto</button> <button data-esc="modelo" class="' + (S.escopo === 'modelo' ? 'on' : '') + '">Do modelo (todos neste mapa)</button></span><span style="flex:1"></span><button class="bt" data-x>✕ Fechar (Esc)</button></header>'
        + '<div class="corpo"><div class="col"><div class="dica">' + (S.escopo === 'modelo' ? 'Valem para TODOS os objetos "' + esc(nomeModelo(o)) + '" deste mapa.' : 'Só deste objeto. ' + (doModelo ? 'O modelo tem ' + doModelo + ' interação(ões): <select data-domodelo><option value="somar"' + (cfg.doModelo === 'somar' ? ' selected' : '') + '>somar com as deste objeto</option><option value="substituir"' + (cfg.doModelo === 'substituir' ? ' selected' : '') + '>usar só as deste objeto</option><option value="ignorar"' + (cfg.doModelo === 'ignorar' ? ' selected' : '') + '>ignorar as do modelo</option></select>' : '')) + '</div>'
        + L.map((x, i) => '<div class="item' + (i === S.sel ? ' on' : '') + '" data-sel="' + i + '"><span>' + esc(x.icone || (x.gatilho === 'aproximar' ? '📡' : '⌨️')) + '</span><span style="flex:1">' + esc(x.rotulo || '(sem nome)') + '<br><small>' + (x.gatilho === 'aproximar' ? 'ao chegar perto' : 'E') + (x.alterna ? ' · liga/desliga' : '') + ' · ' + (x.acoes || []).length + ' ação(ões)</small></span></div>').join('')
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="bt pri" data-nova>➕ Nova</button>' + (r ? '<button class="bt" data-dup>⧉ Duplicar</button><button class="bt red" data-apaga>🗑 Apagar</button>' : '') + (S.escopo === 'objeto' && r && regrasModelo(o).some((x) => x.id === r.id) ? '' : '') + '</div>'
        + (S.escopo === 'objeto' && doModelo ? '<div class="dica" style="margin-top:10px">Do modelo:<br>' + regrasModelo(o).map((x) => '• ' + esc(x.rotulo || x.id) + ' <button class="bt" data-pers="' + esc(x.id) + '" title="Copia para este objeto com o mesmo id: a cópia substitui a do modelo só aqui">personalizar aqui</button>').join('<br>') + '</div>' : '')
        + '</div><div class="col">' + (r ? '<label class="f">Texto no menu do E (rótulo)<input data-c="rotulo" value="' + esc(r.rotulo || '') + '"></label>'
          + '<div style="display:flex;gap:10px;flex-wrap:wrap"><label class="f">Gatilho<select data-c="gatilho"><option value="E"' + ((r.gatilho || 'E') === 'E' ? ' selected' : '') + '>E (ou duplo clique) mirando o objeto</option><option value="aproximar"' + (r.gatilho === 'aproximar' ? ' selected' : '') + '>Ao chegar perto</option></select></label>'
          + '<label class="f">Alcance (m)<input data-c="alcance" type="number" step="0.1" value="' + esc(r.alcance || (r.gatilho === 'aproximar' ? 2 : 2.5)) + '" style="width:80px"></label><label class="f">Ícone<input data-c="icone" value="' + esc(r.icone || '') + '" style="width:60px"></label></div>'
          + '<label style="display:flex;gap:6px;align-items:center;margin:6px 0"><input type="checkbox" data-c="alterna"' + (r.alterna ? ' checked' : '') + '> Liga / desliga (a 2ª vez desfaz: volta posição, giro, cor…)</label>'
          + (r.alterna ? '<label class="f">Texto para desfazer<input data-c="rotuloVolta" value="' + esc(r.rotuloVolta || '') + '"></label>' : '')
          + '<h4 style="margin:10px 0 4px">Ações ' + (r.alterna ? '(ao ligar)' : '') + '</h4>' + acoesHtml(r.acoes, 'acoes')
          + (r.alterna ? '<h4 style="margin:12px 0 4px">Ações ao desligar <span class="dica">(vazio = desfaz as de cima na ordem inversa)</span></h4>' + acoesHtml(r.acoesVolta, 'acoesVolta') : '')
          + '<div style="margin-top:12px;display:flex;gap:8px"><button class="bt pri" data-testa>▶ Testar agora</button><span class="dica">Testa no objeto do mapa aberto (no Ver em 3D, as animações aparecem na cena).</span></div>'
          : '<div class="dica">Crie uma interação (➕ Nova) ou use um exemplo pronto ao lado.</div>')
        + '</div><div class="col"><b>Exemplos prontos</b><div class="dica">"Usar" cria uma interação nova a partir do exemplo — dá para mudar tudo depois.</div>' + EXEMPLOS.map((e, i) => '<div class="ex"><span>' + esc(e.n) + '</span><button class="bt" data-ex="' + i + '">Usar</button></div>').join('')
        + '<div class="dica" style="margin-top:10px">Sem scripts rodando: as interações são dados guardados no objeto (ou no mapa, para o modelo); só o E, a aproximação e as animações em curso fazem trabalho.</div></div></div>';
    };
    const atual = () => L[S.sel];
    const pegar = (s) => { const [nome, i, k] = s.split(':'); return { arr: atual()[nome] = atual()[nome] || [], i: +i, k }; };
    jan.addEventListener('click', (ev) => {
      const b = ev.target.closest('button,[data-sel]'); if (!b) return; const d = b.dataset;
      if ('x' in d) { fechar(); return; }
      if (d.esc) { S.escopo = d.esc; S.sel = 0; L = lista(); desenhar(); return; }
      if (d.sel != null && !d.ex) { S.sel = +d.sel; desenhar(); return; }
      if ('nova' in d) { L.push({ id: uid(), rotulo: 'nova interação', gatilho: 'E', acoes: [{ tipo: 'mensagem', texto: 'Olá!' }] }); S.sel = L.length - 1; salvar(); desenhar(); return; }
      if ('dup' in d && atual()) { const c = JSON.parse(JSON.stringify(atual())); c.id = uid(); c.rotulo += ' (cópia)'; L.push(c); S.sel = L.length - 1; salvar(); desenhar(); return; }
      if ('apaga' in d && atual()) { L.splice(S.sel, 1); S.sel = Math.max(0, S.sel - 1); salvar(); desenhar(); return; }
      if (d.ex != null) { const e = JSON.parse(JSON.stringify(EXEMPLOS[+d.ex].r)); e.id = uid(); L.push(e); S.sel = L.length - 1; salvar(); desenhar(); toast('Exemplo "' + EXEMPLOS[+d.ex].n + '" adicionado.'); return; }
      if (d.pers) { const m = regrasModelo(o).find((x) => x.id === d.pers); if (m) { const i = L.findIndex((x) => x.id === m.id); if (i < 0) { L.push(JSON.parse(JSON.stringify(m))); S.sel = L.length - 1; } else S.sel = i; salvar(); desenhar(); } return; }
      if (d.poe) { const arr = atual()[d.poe] = atual()[d.poe] || []; arr.push({ tipo: 'mensagem', texto: '' }); salvar(); desenhar(); return; }
      if (d.tira) { const p = pegar(d.tira); p.arr.splice(p.i, 1); salvar(); desenhar(); return; }
      if (d.sobe || d.desce) { const p = pegar(d.sobe || d.desce), j = p.i + (d.sobe ? -1 : 1); if (j >= 0 && j < p.arr.length) { const t = p.arr[p.i]; p.arr[p.i] = p.arr[j]; p.arr[j] = t; salvar(); desenhar(); } return; }
      if ('testa' in d && atual()) { executar(objPorId(o.id) || o, atual()); return; }
    });
    jan.addEventListener('change', (ev) => {
      const el = ev.target, d = el.dataset;
      if (d.domodelo != null && el.matches('[data-domodelo]')) { gravarObj(o, { interacoes374: Object.assign(cfgObj(o), { doModelo: el.value }) }); indiceAprox(true); return; }
      if (d.c && atual()) { atual()[d.c] = el.type === 'checkbox' ? el.checked : el.value; salvar(); if (d.c === 'alterna' || d.c === 'gatilho') desenhar(); else desenhar(); return; }
      if (d.tipo) { const [nome, i] = d.tipo.split(':'); atual()[nome][+i] = { tipo: el.value }; salvar(); desenhar(); return; }
      if (d.a) { const p = pegar(d.a); p.arr[p.i][p.k] = el.value; salvar(); if (p.k === 'origem') desenhar(); return; }
    });
    desenhar(); document.body.appendChild(jan); return jan;
  }

  /* ─────────── seção no painel de propriedades (qualquer objeto, 2D e 3D) ─────────── */
  function secao(o) {
    const n = cfgObj(o).regras.length, nm = regrasModelo(o).length;
    return '<div class="map-panel-section" id="int374-sec"><div class="map-panel-section-title">🎛️ Interações</div><div style="font-size:12px;opacity:.85;margin-bottom:4px">Deste objeto: ' + n + ' · do modelo: ' + nm + ' · E mirando o objeto no Ver em 3D.</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" data-int374="objeto">✏️ Deste objeto…</button><button type="button" class="btn sm" data-int374="modelo" title="Vale para todos os objetos deste modelo no mapa">🧩 Do modelo (todos)…</button></div></div>';
  }
  (function ganchoPainel(n) {
    const M = MV(); if (!M || typeof M._openObjectPanel !== 'function') { if (n < 300) setTimeout(() => ganchoPainel(n + 1), 300); return; } if (M._openObjectPanel._int374) return;
    const f0 = M._openObjectPanel;
    const f = function (obj) {
      const r = f0.apply(this, arguments), pos = () => { try { const p = this._panelEl; if (!p || !obj || p.querySelector('#int374-sec')) return; const alvo = p.querySelector('.map-panel-body') || p; const d = document.createElement('div'); d.innerHTML = secao(obj); const s = d.firstChild; alvo.appendChild(s); s.querySelectorAll('[data-int374]').forEach((b) => b.addEventListener('click', () => abrir(obj, b.dataset.int374))); if (window.Interacoes375) Interacoes375.painel(s, obj); } catch (e) { /* ignora */ } };
      if (r && typeof r.then === 'function') r.then(pos, pos); else pos(); return r;
    };
    f._int374 = true; M._openObjectPanel = f;
    /* outros módulos que embrulharem depois: confere de vez em quando e reembrulha (o embrulho é idempotente) */
    setTimeout(() => { const M2 = MV(); if (M2 && M2._openObjectPanel && !M2._openObjectPanel._int374) { const g0 = M2._openObjectPanel; const g = function (obj) { const r = g0.apply(this, arguments), pos = () => { try { const p = this._panelEl; if (!p || !obj || p.querySelector('#int374-sec')) return; const alvo = p.querySelector('.map-panel-body') || p; const d = document.createElement('div'); d.innerHTML = secao(obj); const s = d.firstChild; alvo.appendChild(s); s.querySelectorAll('[data-int374]').forEach((b) => b.addEventListener('click', () => abrir(obj, b.dataset.int374))); if (window.Interacoes375) Interacoes375.painel(s, obj); } catch (e) { /* ignora */ } }; if (r && typeof r.then === 'function') r.then(pos, pos); else pos(); return r; }; g._int374 = true; M2._openObjectPanel = g; } }, 8000);
  })(0);

  window.Interacoes374 = { gravarObj, salvarMapa, mapas, objPorId, regras, regrasModelo, cfgObj, executar, abrir, fechar, EXEMPLOS, TIPOS_ACAO, grupoDe, gravarModelo, chaveModelo };
})();
