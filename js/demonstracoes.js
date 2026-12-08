/* =====================================================================================================================
 * js/demonstracoes.js — [312ª rodada, 31/10/2026] LISTA DE DEMONSTRAÇÕES do "Ver em 3D" (window.Demonstracoes)
 *
 * Pedido verbatim: "No 'Ver em 3D', no botão lateral direito ('+'), no botão vertical 'Ferramentas', no botão 'Demonstração', deve ser
 * possível escolher demonstrações em uma lisa para que sejam feitas, não apenas 'um prédio de 2 andares'. Deve ser possível carregar um
 * mapa para que a demonstração seja feita com ele, usar os exemplos (em assets/exemplo) e outros mapas (faça novos mapas variados). Deve
 * haver uma opção para habilitar/desabilitar se o personagem ficará no mapa feito na demonstração ou se volta ao mapa que estava antes.
 * Por padrão, volta ao mapa que estava antes (o mapa em que se estava , quando se clicou no botão 'Demonstração')."
 *
 * O botão 🎬 Demonstração agora abre esta janela:
 *  • 🎬 Roteiro passo a passo: o prédio de 2 andares de sempre (js/filme-construcao.js — constrói peça por peça num mapa novo).
 *  • 🗺️ Mapas de demonstração (novos, assets/demos/demo-*.js): casa térrea com quintal, escritório open space, praça com quiosques,
 *    galpão de oficina com mezanino, sobrado de 3 andares. São .js (window.DEMOS_MAPAS) e entram por <script>, que funciona em file:///.
 *  • 📚 Exemplos do app (assets/exemplos/mapa-exemplo-*.json, pela lista de arquivos do app). Com servidor, abrem direto; em file:/// o
 *    navegador não deixa ler .json da pasta — o app abre o seletor de arquivo para você escolher o mesmo exemplo.
 *  • 💾 Meus mapas (os mapas salvos neste aparelho) e 📂 Carregar um mapa (.json) do computador.
 *  Como mostrar (mapas): 🎬 Construção em cenas (js/construcao-mapa-pronto.js, com ou sem o passeio do personagem), 🪣 Despejo rápido
 *  (as peças caem do balde) ou 🛸 Tour pelo mapa (voo do js/cinema-tour.js).
 *  "Ficar no mapa da demonstração ao terminar" (desmarcado por padrão): ao terminar (ou ao parar pelo ⏹), volta para o mapa em que se
 *  estava, na mesma posição da câmera, e o mapa temporário da demonstração é apagado da lista de mapas. Marcado: fica nele (e ele fica
 *  guardado na lista de mapas). Um mapa seu (💾 Meus mapas) nunca é apagado nem alterado.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const V = () => window.View3D, E = () => window.View3D && View3D._engine;
  const toast = (t, ms) => { try { Utils.toast(t, { duration: ms || 3200 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const LS = 'demonstracoes312';

  const MAPAS = [
    { id: 'casa-terrea-quintal', titulo: 'Casa térrea com quintal', desc: 'Sala, cozinha, quarto e banheiro; garagem com carro, muro, portão e árvores.' },
    { id: 'escritorio-open-space', titulo: 'Escritório open space', desc: 'Recepção, 4 ilhas de mesas com computadores, sala de reunião e luminárias no teto.' },
    { id: 'praca-quiosques', titulo: 'Praça com quiosques', desc: 'Ruas, calçadas, árvores, bancos, postes, ponto de ônibus e dois quiosques.' },
    { id: 'galpao-oficina', titulo: 'Galpão de oficina', desc: '24 × 16 m com 6 m de pé-direito, portão, estantes, carros e escritório no mezanino.' },
    { id: 'sobrado-tres-andares', titulo: 'Sobrado de 3 andares', desc: 'Três andares ligados por escadas, lajes com o vão da escada e mobília em cada andar.' },
  ];
  const MODOS = { cenas: '🎬 Construção em cenas', despejo: '🪣 Despejo rápido', tour: '🛸 Tour pelo mapa' };
  const D = { jan: null, vigia: 0, rodando: null };
  const pref = () => { let p = {}; try { p = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { p = {}; } return Object.assign({ fonte: 'roteiro:predio', modo: 'cenas', ritmo: 'curto', passeio: true, ficar: false, dur: 45, verTudo: true, distVisao: 'auto' }, p); };
  const gravarPref = (p) => { try { localStorage.setItem(LS, JSON.stringify(p)); } catch (e) { /* ignora */ } };

  /* ═════════ de onde vêm os mapas ═════════ */
  function exemplos() {
    const L = (window.LISTA_ARQUIVOS_APP && LISTA_ARQUIVOS_APP.arquivos) || [];
    return L.filter((a) => /^assets\/exemplos\/mapa-exemplo-.*\.json$/i.test(a[0])).map((a) => ({ arq: a[0], kb: Math.round(a[1] / 1024), nome: a[0].replace(/^assets\/exemplos\/mapa-exemplo-/, '').replace(/\.json$/, '').replace(/-/g, ' ') }))
      .sort((a, b) => { const na = +((a.arq.match(/mapa-exemplo-(\d+)/) || [])[1] || 0), nb = +((b.arq.match(/mapa-exemplo-(\d+)/) || [])[1] || 0); return nb - na || a.nome.localeCompare(b.nome, 'pt'); });   /* os mais novos (rodada maior) primeiro */
  }
  function carregarScript(src) {
    return new Promise((ok, falha) => { const s = document.createElement('script'); s.src = src; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); falha(new Error('não encontrei ' + src)); }; document.head.appendChild(s); });
  }
  /** .json da pasta do app: fetch (com servidor) ou XMLHttpRequest (alguns navegadores deixam em file:///) */
  /* [313ª] pedido (resumo): com o app num servidor, ler direto (sem seletor) usando a lista de arquivos em memória; em file:/// também
     usa a pasta do app já escolhida antes (📦 Exportar versão do app guarda a pasta) — js/arquivos-app.js */
  async function lerJson(url) {
    const AA = window.ArquivosApp;
    if (AA) { const j = await AA.lerJson(url, { pedir: true }); if (j == null) throw new Error('bloqueado'); return j; }
    return lerJson0(url);
  }
  function lerJson0(url) {
    if (location.protocol !== 'file:') return fetch(url).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    return new Promise((ok, falha) => { try { const x = new XMLHttpRequest(); x.open('GET', url); x.onload = () => { try { if (!x.responseText) throw new Error('vazio'); ok(JSON.parse(x.responseText)); } catch (e) { falha(e); } }; x.onerror = () => falha(new Error('bloqueado')); x.send(); } catch (e) { falha(e); } });
  }
  const primeiroMapa = (j) => (j && Array.isArray(j.maps) && j.maps[0]) || (j && Array.isArray(j.ambientes) && j.ambientes[0]) || (j && (j.walls || j.objects) ? j : null);
  function escolherArquivo(dica) {
    return new Promise((ok) => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.style.display = 'none'; document.body.appendChild(inp);
      inp.addEventListener('cancel', () => { inp.remove(); ok(null); });   /* fechou o seletor sem escolher */
      inp.onchange = async () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) { ok(null); return; } try { ok(primeiroMapa(JSON.parse(await f.text()))); } catch (e) { toast('Não consegui ler ' + f.name + ': ' + e.message); ok(null); } };
      if (dica) toast(dica, 6000); inp.click();
    });
  }
  /** { mapa, temporario } da fonte escolhida ('roteiro:predio' é tratado à parte) */
  async function mapaDe(fonte) {
    const [tipo, ref] = [fonte.slice(0, fonte.indexOf(':')), fonte.slice(fonte.indexOf(':') + 1)];
    if (tipo === 'demo') {
      if (!(window.DEMOS_MAPAS && DEMOS_MAPAS[ref])) await carregarScript('assets/demos/demo-' + ref + '.js');
      const m = window.DEMOS_MAPAS && DEMOS_MAPAS[ref]; if (!m) throw new Error('o mapa de demonstração "' + ref + '" não carregou (pasta assets/demos/).');
      return { mapa: JSON.parse(JSON.stringify(m)), temporario: true };
    }
    if (tipo === 'exemplo') {
      let m = null;
      let erro = null;
      try { m = primeiroMapa(await lerJson(ref)); } catch (e) { m = null; erro = e; }
      /* [313ª] no servidor não pergunta nada: se o arquivo não veio, avisa (não é o file:/// que bloqueou) */
      if (!m && location.protocol !== 'file:') throw new Error('não consegui ler ' + ref + ' do servidor' + (erro && erro.message ? ' (' + erro.message + ')' : '') + '.');
      if (!m) m = await escolherArquivo('Neste modo (file:///) o navegador não deixa o app ler a pasta sozinho — escolha o arquivo ' + ref.split('/').pop() + ' (pasta assets/exemplos). Dica: escolhendo a pasta do app uma vez em ❓ › 📦 Exportar versão do app, os exemplos passam a abrir direto.');
      if (!m) return null; return { mapa: m, temporario: true };
    }
    if (tipo === 'meu') { const m = await DB.getMap(ref); return m ? { mapa: m, temporario: false } : null; }
    if (tipo === 'arquivo') { const m = await escolherArquivo(); return m ? { mapa: m, temporario: true } : null; }
    return null;
  }
  async function guardarTemporario(m0) {
    const m = JSON.parse(JSON.stringify(m0)); m.id = 'demo_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    m.nome = '🎬 Demonstração — ' + String(m0.nome || 'mapa').replace(/^🎬 Demonstração — /, '').replace(/^Demonstração — /, ''); m.demoTemporaria = true; m.criadoEm = new Date().toISOString();
    try { if (window.Mapping && Mapping.ensureNewFields) Mapping.ensureNewFields(m); } catch (e) { /* ignora */ }
    await DB.saveMap(m, { immediate: true }); return m;
  }
  async function apagarTemporarias(exceto) {
    try { const ms = await DB.getAllMaps(); for (const m of ms) if (m && m.demoTemporaria && m.id !== exceto && (!V() || !V()._map || V()._map.id !== m.id)) await DB.deleteMap(m.id); } catch (e) { /* ignora */ }
  }
  async function abrir3D(id) {
    if (E() && V()._map && V()._map.id === id) return true;
    try { if (DB.setCurrentMap) await DB.setCurrentMap(id); } catch (e) { /* ignora */ }
    await App.openView3D(id);
    for (let i = 0; i < 150 && !(E() && E()._ready !== false && V()._map && V()._map.id === id && V()._running !== false); i++) await espera(100);
    await espera(400); return !!(E() && V()._map && V()._map.id === id);
  }

  /* ═════════ [313ª] visão da demonstração — pedido verbatim: "No 'Ver em 3D', no modo 'Demonstração', quando o Y fica muito alto, por exemplo
     150m, fica apenas um cinza na tela, acredito que é por causa das configurações de distância nas 'configurações 3D'. Deve ter alguma opção
     para resolver isso de modo que seja possível ver tudo que está acontecendo, aplicando configurações apenas para a demonstração."
     CAUSA: a câmera da demonstração sobe (órbitas, abertura, final) bem acima da "distância de renderização" das Configurações 3D (42 m por
     padrão) — a neblina, que termina nessa distância, pinta tudo de cinza, e o plano de corte da câmera fica perto. Com "Ver tudo do alto"
     (ligado por padrão), enquanto a demonstração toca, o motor 3D usa uma distância de visão grande (automática: pelo tamanho do mapa + a
     altura das câmeras; ou 300/600/1200/2500 m), a neblina e o corte acompanham, e a adaptação de distância por FPS fica de lado. Nada é
     gravado nas Configurações 3D: ao terminar (ou ao voltar ao mapa de antes) tudo volta como estava. ═════════ */
  const CHAVES_VISAO = ['renderDistance', 'cameraZFar', 'adaptDistancia3D', 'distanciaManda299'];
  function raioMapa(m) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; const add = (x, z) => { if (!Number.isFinite(x) || !Number.isFinite(z)) return; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
    (m.walls || []).forEach((w) => { add(+w.x1, +w.y1); add(+w.x2, +w.y2); }); (m.objects || []).forEach((o) => add(+o.x, +o.y));
    return x1 > x0 ? Math.hypot(x1 - x0, z1 - z0) / 2 : 30;
  }
  function visaoDemo(liga, opc) {
    const eg = E(); if (!eg || !eg.setConfig) return;
    if (liga) {
      if (eg._visaoDemo0) return; const c = eg._config || {}; eg._visaoDemo0 = {}; CHAVES_VISAO.forEach((k) => { eg._visaoDemo0[k] = c[k]; });
      const m = V() && V()._map; const auto = Math.round(Math.min(3000, Math.max(450, raioMapa(m || {}) * 4 + 300)));
      const d = opc && opc.distVisao && opc.distVisao !== 'auto' ? Math.max(100, +opc.distVisao || 600) : auto;
      eg.setConfig({ renderDistance: Math.max(+c.renderDistance || 42, d), cameraZFar: Math.max(+c.cameraZFar || 0, d * 2.4), adaptDistancia3D: false, distanciaManda299: false });
      eg._visaoDemoD = d; return;
    }
    if (!eg._visaoDemo0) return; const v0 = eg._visaoDemo0; eg._visaoDemo0 = null; eg.setConfig(v0);
  }

  /* ═════════ tocar e voltar ═════════ */
  async function executar(fonte, opc) {
    opc = Object.assign(pref(), opc || {});
    const v = V(), c = v && v._camera; const antes = { id: v && v._map && v._map.id, cam: c ? { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch } : null, nome: v && v._map && v._map.nome };
    pararVigia(); fecharPainel();
    await apagarTemporarias(antes.id);
    let demoId = null, temporario = true;
    try {
      if (fonte === 'roteiro:predio') {
        const FC = window.FilmeConstrucao; if (!FC || !FC.demo) { toast('O filme de demonstração não está nesta versão do app.'); return false; }
        const ok = await FC.demo({ temporaria: true }); if (!ok) return false; demoId = V() && V()._map && V()._map.id; if (opc.verTudo !== false) visaoDemo(true, opc);
      } else {
        const r = await mapaDe(fonte); if (!r || !r.mapa) { toast('Nenhum mapa escolhido — a demonstração não começou.'); return false; }
        temporario = r.temporario; const m = temporario ? await guardarTemporario(r.mapa) : r.mapa; demoId = m.id;
        if (!(await abrir3D(m.id))) { toast('Não consegui abrir o mapa da demonstração no 3D.'); return false; }
        if (opc.verTudo !== false) visaoDemo(true, opc);   /* [313ª] */
        if (opc.modo === 'despejo' && window.ConstrucaoMapa && ConstrucaoMapa.despejar) await ConstrucaoMapa.despejar({ dur: +opc.dur || 45, balde: true });
        else if (opc.modo === 'tour' && window.CinemaTour) { const mm = V()._map; if (!CinemaTour.cfgDe(mm).trajetos.length) CinemaTour.gerarEGuardar(mm); CinemaTour.voar(); }
        else if (window.ConstrucaoMapa && ConstrucaoMapa.assistir) await ConstrucaoMapa.assistir({ ritmo: opc.ritmo || 'curto', passeio: opc.passeio !== false });
        else { toast('O filme da construção não está nesta versão do app.'); }
      }
    } catch (e) { console.warn('[Demonstracoes]', e); toast('A demonstração não pôde começar: ' + ((e && e.message) || e)); return false; }
    D.rodando = { antes, demoId, temporario, ficar: !!opc.ficar, fonte, t0: performance.now(), visto: false };
    vigiar(); return true;
  }
  function pararVigia() { if (D.vigia) { clearInterval(D.vigia); D.vigia = 0; } }
  /** espera a demonstração acabar (o selo "Tocando agora" some) e então volta — ou fica, se assim foi pedido */
  function vigiar() {
    pararVigia();
    D.vigia = setInterval(() => {
      const r = D.rodando; if (!r) { pararVigia(); return; }
      if (!E() || !V()._map) { pararVigia(); D.rodando = null; return; }   /* saiu do 3D: não mexe em nada */
      const a = window.Reproducao3D && Reproducao3D.ativo();
      if (a) { r.visto = true; return; }
      if (!r.visto && performance.now() - r.t0 < 15000) return;
      pararVigia(); terminar(r);
    }, 500);
  }
  async function terminar(r) {
    D.rodando = null; try { visaoDemo(false); } catch (e) { /* ignora */ }   /* [313ª] a distância de visão volta à das Configurações 3D */
    if (r.ficar || !r.antes.id || r.antes.id === r.demoId) {
      if (r.temporario && r.demoId) { try { const m = await DB.getMap(r.demoId); if (m && m.demoTemporaria) { delete m.demoTemporaria; await DB.saveMap(m, { immediate: true }); } } catch (e) { /* ignora */ } }
      if (r.ficar && r.antes.id !== r.demoId) toast('🎬 Fim da demonstração — você ficou no mapa dela (guardado na lista de mapas).', 4500);
      return;
    }
    toast('🎬 Fim da demonstração — voltando para "' + (r.antes.nome || 'o mapa de antes') + '"…', 3000);
    const ok = await abrir3D(r.antes.id);
    if (ok && r.antes.cam) { try { Object.assign(V()._camera, r.antes.cam); } catch (e) { /* ignora */ } }
    if (r.temporario && r.demoId) { try { await DB.deleteMap(r.demoId); } catch (e) { /* ignora */ } }
  }

  /* ═════════ janela ═════════ */
  function css() {
    if (document.getElementById('demoPainelCss')) return; const s = document.createElement('style'); s.id = 'demoPainelCss';
    s.textContent = '.demoPainel{position:fixed;right:16px;top:70px;z-index:10060;width:min(520px,94vw);max-height:84vh;display:flex;flex-direction:column;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.45);font:13px system-ui,sans-serif}'
      + '.demoPainel .cab{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid rgba(127,127,127,.3);cursor:move}.demoPainel .corpo{overflow:auto;padding:8px 10px}.demoPainel .rod{display:flex;gap:6px;justify-content:flex-end;padding:8px 10px;border-top:1px solid rgba(127,127,127,.3)}'
      + '.demoPainel button{font:inherit;padding:4px 9px;border-radius:6px;border:1px solid rgba(127,127,127,.45);background:rgba(127,127,127,.15);color:inherit;cursor:pointer}.demoPainel button.pri{background:#2563eb;border-color:#2563eb;color:#fff}'
      + '.demoPainel h4{margin:8px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;opacity:.75}.demoPainel .item{display:flex;gap:8px;align-items:flex-start;padding:5px 6px;border-radius:6px;cursor:pointer}.demoPainel .item:hover{background:rgba(127,127,127,.12)}.demoPainel .item.sel{background:rgba(37,99,235,.22);outline:1px solid #2563eb}'
      + '.demoPainel .item small{display:block;opacity:.7;font-size:11.5px}.demoPainel .lista{max-height:160px;overflow:auto}.demoPainel .opc{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin:6px 0}.demoPainel .opc label{display:flex;gap:4px;align-items:center}'
      + '.demoPainel .aviso{font-size:11.5px;opacity:.75;margin:4px 0}';
    document.head.appendChild(s);
  }
  function fecharPainel() { if (D.jan) { D.jan.remove(); D.jan = null; } }
  async function abrirPainel() {
    if (D.jan) { fecharPainel(); return; }
    css(); const p = pref(); let meus = [];
    if (!window.LISTA_ARQUIVOS_APP) { try { await carregarScript('js/lista-arquivos-app.js'); } catch (e) { /* sem a lista: sem os exemplos */ } }   /* lista dos arquivos do app (só carregada quando precisa) */ try { meus = (await DB.getAllMaps()).filter((m) => m && !m.demoTemporaria); } catch (e) { meus = []; }
    const atual = V() && V()._map && V()._map.id;
    const it = (fonte, tit, desc) => '<div class="item' + (p.fonte === fonte ? ' sel' : '') + '" data-fonte="' + esc(fonte) + '"><input type="radio" name="demoFonte"' + (p.fonte === fonte ? ' checked' : '') + '><div><b>' + tit + '</b>' + (desc ? '<small>' + desc + '</small>' : '') + '</div></div>';
    const ex = exemplos();
    const j = D.jan = document.createElement('div'); j.className = 'demoPainel';
    j.innerHTML = '<div class="cab" data-cab><b>🎬 Demonstrações</b><span style="flex:1"></span><button data-a="fechar" title="Fechar">✕</button></div><div class="corpo">'
      + '<h4>🎬 Roteiro passo a passo</h4>' + it('roteiro:predio', 'Prédio de 2 andares', 'Constrói peça por peça num mapa novo: paredes, portas, janelas, escada, laje, mobília, setores e o passeio.')
      + '<h4>🗺️ Mapas de demonstração</h4><div class="lista">' + MAPAS.map((m) => it('demo:' + m.id, m.titulo, m.desc)).join('') + '</div>'
      + '<h4>📚 Exemplos do app (assets/exemplos)</h4><div class="lista">' + (ex.length ? ex.map((e) => it('exemplo:' + e.arq, esc(e.nome), e.kb + ' kB')).join('') : '<div class="aviso">A lista de arquivos do app não trouxe nenhum exemplo.</div>') + '</div>'
      + '<h4>💾 Meus mapas</h4><div class="lista">' + (meus.length ? meus.map((m) => it('meu:' + m.id, esc(m.nome || m.id) + (m.id === atual ? ' <small style="display:inline">(o mapa aberto)</small>' : ''), ((m.walls || []).length + ' paredes · ' + (m.objects || []).length + ' objetos'))).join('') : '<div class="aviso">Nenhum mapa salvo.</div>') + '</div>'
      + it('arquivo:', '📂 Carregar um mapa (.json) do computador…', 'Um mapa exportado pelo app (ou um backup): a demonstração é feita com ele.')
      + '<h4>Como mostrar</h4><div class="opc" data-so="mapa">' + Object.keys(MODOS).map((k) => '<label><input type="radio" name="demoModo" value="' + k + '"' + (p.modo === k ? ' checked' : '') + '> ' + MODOS[k] + '</label>').join('') + '</div>'
      + '<div class="opc" data-so="mapa"><label data-so-modo="cenas">Ritmo <select data-k="ritmo"><option value="curto"' + (p.ritmo === 'curto' ? ' selected' : '') + '>curto</option><option value="medio"' + (p.ritmo === 'medio' ? ' selected' : '') + '>médio</option><option value="longo"' + (p.ritmo === 'longo' ? ' selected' : '') + '>longo</option></select></label>'
      + '<label data-so-modo="cenas"><input type="checkbox" data-k="passeio"' + (p.passeio !== false ? ' checked' : '') + '> 🚶 Passeio do personagem no fim</label>'
      + '<label data-so-modo="despejo">Duração <select data-k="dur">' + [20, 45, 90, 180].map((s) => '<option value="' + s + '"' + (+p.dur === s ? ' selected' : '') + '>' + (s < 60 ? s + ' s' : (s / 60) + ' min') + '</option>').join('') + '</select></label></div>'
      + '<div class="aviso" data-so="roteiro">O roteiro passo a passo tem a sua própria história (capítulos e takes); os modos acima valem para os mapas.</div>'
      + '<div class="opc" style="margin-top:8px"><label title="Só durante a demonstração: distância de visão grande, neblina e plano de corte acompanhando — do alto não fica tudo cinza. Nada muda nas Configurações 3D."><input type="checkbox" data-k="verTudo"' + (p.verTudo !== false ? ' checked' : '') + '> 👁️ Ver tudo do alto (só na demonstração)</label><label>distância <select data-k="distVisao">' + [['auto', 'automática'], ['300', '300 m'], ['600', '600 m'], ['1200', '1,2 km'], ['2500', '2,5 km']].map(([v, t]) => '<option value="' + v + '"' + (String(p.distVisao || 'auto') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label></div>'
      + '<div class="opc" style="margin-top:8px"><label><input type="checkbox" data-k="ficar"' + (p.ficar ? ' checked' : '') + '> Ficar no mapa da demonstração ao terminar</label></div>'
      + '<div class="aviso">Desmarcado (padrão): ao terminar — ou ao parar pelo ⏹ — o personagem volta para o mapa em que estava, no mesmo lugar, e o mapa da demonstração sai da lista de mapas. Um mapa seu (💾 Meus mapas) nunca é apagado nem alterado.</div>'
      + '</div><div class="rod"><button data-a="fechar">Fechar</button><button class="pri" data-a="ok">▶ Assistir</button></div>';
    const pai = document.body; pai.appendChild(j); if (window.JanelaArrastavel) JanelaArrastavel.ligar(j, j.querySelector('[data-cab]'));
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'dblclick'].forEach((n) => j.addEventListener(n, (e) => e.stopPropagation()));
    const ler = () => { const q = pref(); const s = j.querySelector('.item.sel'); if (s) q.fonte = s.dataset.fonte; const md = j.querySelector('input[name="demoModo"]:checked'); if (md) q.modo = md.value; j.querySelectorAll('[data-k]').forEach((el) => { q[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; }); q.dur = +q.dur || 45; return q; };
    const mostrar = () => { const q = ler(), rot = q.fonte === 'roteiro:predio'; j.querySelectorAll('[data-so="mapa"]').forEach((el) => { el.style.opacity = rot ? '.45' : ''; }); j.querySelectorAll('[data-so="roteiro"]').forEach((el) => { el.style.display = rot ? '' : 'none'; }); j.querySelectorAll('[data-so-modo]').forEach((el) => { el.style.display = el.dataset.soModo === q.modo ? '' : 'none'; }); gravarPref(q); };
    j.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]'); if (a) { if (a.dataset.a === 'fechar') fecharPainel(); else if (a.dataset.a === 'ok') { const q = ler(); gravarPref(q); executar(q.fonte, q); } return; }
      const item = e.target.closest('.item'); if (item) { j.querySelectorAll('.item').forEach((x) => { x.classList.toggle('sel', x === item); const r = x.querySelector('input'); if (r) r.checked = x === item; }); mostrar(); }
    });
    j.addEventListener('change', mostrar); mostrar();
    const s = j.querySelector('.item.sel'); if (s) try { s.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignora */ }
  }

  window.Demonstracoes = { abrirPainel, fecharPainel, executar, MAPAS, exemplos, D, mapaDe, visaoDemo };
})();
