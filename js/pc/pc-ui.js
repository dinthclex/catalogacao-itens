/* js/pc/pc-ui.js — [152ª rodada, 04/10/2026] Interface do simulador de PC (window.PCSimUI).
 *
 * - Registro dos objetos na seção "Hardware / Montagem de PC" (Objetos): PC de mesa (gabinete montável), Workstation, Notebook e Monitor.
 *   O antigo "Impressora" (só uma caixa) saiu da janela Objetos — a nova sistemática de impressoras vem numa rodada própria.
 * - Painel de propriedades (2D e 3D): estado (energia/boot), ligar/desligar e "🔌 Conexões" (cabos de força, vídeo, USB, áudio).
 * - Bancada de montagem (janela flutuante): encaixes (SnapPoints) com a peça de cada um, compatibilidade, cabos internos da fonte, consumo,
 *   componentes com isInstalled / hasPower / isConnectedToVideo, e "🖐 Pegar" (no 3D a peça vai para a mão e encaixa ao apontar para o lugar dela).
 * - Mapa 2D: cabos desenhados entre as portas (cor por tipo) e bolinha de estado de cada aparelho.
 */
(function () {
  'use strict';
  const S = () => window.PCSim, C = () => window.PCCatalogo;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svg = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

  // ───────────────────────── registro (perfis 3D / ícones / categoria) ─────────────────────────
  const TIPOS = {
    pc_gabinete: { label: 'PC de mesa (gabinete montável)', perfil: { shape: 'box', w: 0.215, d: 0.44, h: 0.47, y0: 0, color: 0x1d1f23 }, svg: svg('<rect x="7" y="2.5" width="10" height="19" rx="1.2"/><circle cx="12" cy="5.5" r="0.9"/><path d="M9 9h6M9 12h6"/><circle cx="12" cy="16.5" r="2.2"/>') },
    workstation: { label: 'Workstation (Full Tower montável)', perfil: { shape: 'box', w: 0.24, d: 0.52, h: 0.55, y0: 0, color: 0x15171a }, svg: svg('<rect x="6" y="2" width="12" height="20" rx="1.2"/><path d="M8.5 6h7M8.5 9h7"/><circle cx="12" cy="14" r="2.4"/><circle cx="12" cy="19" r="1"/>') },
    // [167ª] gabinetes de escritório (troca no painel do PC) e o PC de casa das fotos
    pc_escritorio: { label: 'PC de escritório (gabinete de marca)', perfil: { shape: 'box', w: 0.154, d: 0.293, h: 0.324, y0: 0, color: 0x16171a }, svg: svg('<rect x="7.5" y="3" width="9" height="18" rx="1"/><circle cx="14.5" cy="5.5" r="0.8"/><path d="M9.5 9h3M9.5 11h3M9.5 13h3M9.5 15h3"/>') },
    pc_casa_preto: { label: 'PC de casa preto (frente brilhante, leitor de cartões)', perfil: { shape: 'box', w: 0.18, d: 0.4, h: 0.36, y0: 0, color: 0x0d0e10 }, svg: svg('<rect x="7" y="3" width="10" height="18" rx="1"/><path d="M8.5 5h7M8.5 7.5h7M9 10h4"/><circle cx="15.2" cy="10" r="0.6"/><path d="M11 13v6M13 13v6"/>') },   // [263ª] gabinete das fotos (js/pc/pc-gabinete-preto.js)
    pc_antigo: { label: 'PC antigo (2009: DDR2, porta paralela, serial, PS/2, DVI)', perfil: { shape: 'box', w: 0.18, d: 0.42, h: 0.42, y0: 0, color: 0xb8bcc2 }, svg: svg('<rect x="7" y="2.5" width="10" height="19" rx="1"/><path d="M8.5 5h7M8.5 7.5h7M9 11h6"/><circle cx="12" cy="16" r="1.2"/>') },
    pc_laboratorio: { label: 'PC de laboratório (minitorre galvanizada, frente preta com faixa prata)', perfil: { shape: 'box', w: 0.18, d: 0.39, h: 0.37, y0: 0, color: 0x07080a }, svg: svg('<rect x="7" y="2.5" width="10" height="19" rx="1.2"/><path d="M8.5 5h7M8.5 7.5h7"/><path d="M8 12h8" stroke-width="2.2"/><circle cx="8.8" cy="12" r="0.6"/><path d="M9 18.5h6" stroke-dasharray="0.6 0.9"/>') },   // [296ª]
    pc_laboratorio_atx: { label: 'PC de laboratório (torre ATX preta, fonte em cima, etiqueta de patrimônio)', perfil: { shape: 'box', w: 0.185, d: 0.43, h: 0.415, y0: 0, color: 0x0b0c0e }, svg: svg('<rect x="7" y="2" width="10" height="20" rx="1"/><path d="M8.5 4.5h7M8.5 7h7"/><circle cx="12" cy="17" r="1.1"/><path d="M15.5 10v4" stroke="#c62828" stroke-width="2"/>') },   // [350ª]
    pc_casa: { label: 'PC de casa (minitorre, fonte em cima)', perfil: { shape: 'box', w: 0.175, d: 0.34, h: 0.4, y0: 0, color: 0x141517 }, svg: svg('<rect x="7" y="2.5" width="10" height="19" rx="1"/><path d="M8.5 4.5h7M8.5 6.5h7M7 9.5h10"/><circle cx="15" cy="8" r="0.6"/>') },
    notebook: { label: 'Notebook', perfil: { shape: 'box', w: 0.36, d: 0.25, h: 0.24, y0: 0.75, color: 0x3a3e44 }, svg: svg('<rect x="4" y="4.5" width="16" height="11" rx="1"/><path d="M1.5 19h21l-1.5-3h-18z"/>') },
    pc_monitor_s16: { label: 'Monitor Sanmei SyncView 633W 15,6" (VGA, fonte externa)', perfil: { shape: 'box', w: 0.38, d: 0.18, h: 0.32, y0: 0.75, color: 0x121316 }, svg: svg('<rect x="2.5" y="3.5" width="19" height="12.5" rx="1"/><path d="M9 20.5h6M12 16v4.5"/>') },
    pc_monitor_a16: { label: 'Monitor Aurea e1621W 15,6" LED (VGA, fonte externa)', perfil: { shape: 'box', w: 0.37, d: 0.18, h: 0.31, y0: 0.75, color: 0x121316 }, svg: svg('<rect x="2.5" y="3.5" width="19" height="12.5" rx="1"/><path d="M9 20.5h6M12 16v4.5"/>') },
    pc_monitor_a20: { label: 'Monitor Aurea e2050W 19,5" LED (VGA, fonte externa)', perfil: { shape: 'box', w: 0.46, d: 0.18, h: 0.36, y0: 0.75, color: 0x121316 }, svg: svg('<rect x="2.5" y="3.5" width="19" height="12.5" rx="1"/><path d="M9 20.5h6M12 16v4.5"/>') },
    pc_monitor_h17: { label: 'Monitor Hélio L176 17" 5:4 (VGA, fonte interna)', perfil: { shape: 'box', w: 0.37, d: 0.18, h: 0.4, y0: 0.75, color: 0x121316 }, svg: svg('<rect x="2.5" y="3.5" width="19" height="12.5" rx="1"/><path d="M9 20.5h6M12 16v4.5"/>') },
    /* [357ª] mini PC das fotos (marca fictícia) */
    pc_mini: { label: 'Mini PC Orvento OrbiCentre Tiny (17,9 × 3,4 × 18,2 cm, deitado, fonte externa)', perfil: { shape: 'box', w: 0.179, d: 0.182, h: 0.034, y0: 0, color: 0x16171a }, svg: svg('<rect x="3" y="9" width="18" height="6" rx="1"/><circle cx="5.5" cy="12" r="0.9"/><path d="M9 12h3M13.5 11v2"/><path d="M16 10.5h3.5v3H16z"/>') },
    pc_monitor: { label: 'Monitor (com tela funcional)', perfil: { shape: 'box', w: 0.55, d: 0.2, h: 0.46, y0: 0.75, color: 0x16181c }, svg: svg('<rect x="2.5" y="3.5" width="19" height="12.5" rx="1"/><path d="M9 20.5h6M12 16v4.5"/><circle cx="19" cy="14.6" r=".5" fill="currentColor"/>') },
  };
  Object.keys(TIPOS).forEach((k) => {
    const t = TIPOS[k];
    if (window.OBJECT3D_PROFILES) OBJECT3D_PROFILES[k] = t.perfil;
    if (window.Icons && Icons.MAP_OBJECT_EXTRAS) Icons.MAP_OBJECT_EXTRAS[k] = { label: t.label, svg: t.svg };
    if (window.ObjCategorias) { ObjCategorias.definir(k, 'hardware'); if (!/^pc_monitor/.test(k) && ObjCategorias.definirTipoUso) ObjCategorias.definirTipoUso(k, k === 'notebook' ? 'basico' : 'especial'); }
  });

  // [154ª] peças avulsas (componentes internos soltos no cenário)
  const ICO_PECA = svg('<rect x="3" y="7" width="18" height="10" rx="1"/><path d="M6 17v2M10 17v2M14 17v2M18 17v2M7 10h4v4H7z"/>');
  if (window.PCSim3D) Object.keys(PCSim3D.PECAS_OBJ).forEach((k) => {
    const d = PCSim3D.PECAS_OBJ[k];
    if (window.OBJECT3D_PROFILES) OBJECT3D_PROFILES[k] = { shape: 'box', w: d.w, d: d.d, h: d.h, y0: 0, color: 0x3a3f47 };
    if (window.Icons && Icons.MAP_OBJECT_EXTRAS) Icons.MAP_OBJECT_EXTRAS[k] = { label: d.label, svg: ICO_PECA };
    if (window.ObjCategorias) ObjCategorias.definir(k, 'hardware');
    const OT = window.ObjectTypes, def = OT && OT.get(k); if (!def || def._pcUI) return; def._pcUI = true;
    def.panelHtml = function (obj) {
      const pc = obj.peca || {}, f = pc.familia || d.familia, catF = f === 'm2' || f === 'sata' ? 'armaz' : f, atual = pc.id || d.id;
      const op = C().lista(catF).filter((it) => (f === 'm2' ? it.tipo === 'nvme' : f === 'sata' ? (k === 'pc_peca_hd' ? (it.tipo === 'hdd35' || it.tipo === 'hdd25') : it.tipo === 'sata25') : true));
      return `<div class="map-panel-field pc-peca" style="display:block;border:1px solid var(--border,#555);border-radius:6px;padding:6px 8px;margin-top:4px"><div style="font-weight:600;margin-bottom:4px" title="Peça solta no cenário. No Ver em 3D: mire e aperte E (ou clique no Modo Edição) para pegar; leve até um PC com a tampa aberta e aponte para o lugar dela (ponto verde).">🧩 ${esc(C().FAMILIAS[f] || 'Peça')}</div>
        <label class="map-panel-field"><span>Modelo</span><select id="pc-peca-mod">${op.map((it) => `<option value="${it.id}"${it.id === atual ? ' selected' : ''}>${esc(it.rotulo)}</option>`).join('')}</select></label>${k === 'pc_peca_hd' ? `<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Tira a tampa do HD: aparecem os pratos (discos), o eixo, o braço com as cabeças de leitura e o ímã."><input type="checkbox" id="pc-peca-aberto"${pc.aberto ? ' checked' : ''} style="width:auto"> <span>Tampa aberta (mostrar os discos)</span></label>` : ''}${k === 'pc_peca_optico' ? `<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Gaveta para fora: a bandeja com os rebaixos de 120 e 80 mm e o disco"><input type="checkbox" id="pc-peca-aberto"${pc.aberto ? ' checked' : ''} style="width:auto"> <span>Gaveta aberta</span></label><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Tira a tampa de cima: aparecem o motor do eixo, a cabeça óptica nos trilhos, o fuso, as engrenagens e a placa"><input type="checkbox" id="pc-peca-semtampa"${pc.semTampa ? ' checked' : ''} style="width:auto"> <span>Sem a tampa de cima (ver por dentro)</span></label><label class="map-panel-field"><span>Disco na gaveta</span><select id="pc-peca-disco"><option value="">(nenhum)</option>${Object.keys((window.PCOptico && PCOptico.DISCOS) || {}).map((dk) => `<option value="${dk}"${pc.disco === dk ? ' selected' : ''}>${esc(PCOptico.DISCOS[dk].rotulo)}</option>`).join('')}</select></label>` : ''}</div>`;   /* [192ª] */
    };
    def.wirePanel = function (panel, obj, ctx) { const sel = panel.querySelector('#pc-peca-mod'); if (!sel) return; sel.addEventListener('change', () => { const f = (obj.peca && obj.peca.familia) || d.familia; S().paraTodos(obj.id, (o) => { o.peca = { familia: f, id: sel.value }; o.nome = (C().get(f === 'm2' || f === 'sata' ? 'armaz' : f, sel.value) || {}).rotulo || o.nome; }); S().reconstruir3D(obj.id); S().salvar(); if (ctx && ctx._openObjectPanel) ctx._openObjectPanel(S().obj(obj.id) || obj); });
      /* [273ª] drive avulso: sem a tampa de cima / disco na gaveta */
      const st = panel.querySelector('#pc-peca-semtampa'), dc = panel.querySelector('#pc-peca-disco'), grava = (patch) => { const f = (obj.peca && obj.peca.familia) || d.familia, id0 = (obj.peca && obj.peca.id) || d.id; S().paraTodos(obj.id, (o) => { o.peca = Object.assign({ familia: f, id: id0 }, o.peca || {}, patch); }); S().reconstruir3D(obj.id); S().salvar(); };
      if (st) st.addEventListener('change', () => grava({ semTampa: st.checked })); if (dc) dc.addEventListener('change', () => grava({ disco: dc.value || null }));
      const ab = panel.querySelector('#pc-peca-aberto'); if (ab) ab.addEventListener('change', () => { const f = (obj.peca && obj.peca.familia) || d.familia, id0 = (obj.peca && obj.peca.id) || d.id; S().paraTodos(obj.id, (o) => { o.peca = Object.assign({ familia: f, id: id0 }, o.peca || {}, { aberto: ab.checked }); }); S().reconstruir3D(obj.id); S().salvar(); });   /* [192ª] abre/fecha a tampa do HD */
    };
  });

  // ───────────────────────── textos de estado ─────────────────────────
  const FASE = { travado: 'TRAVOU (peça retirada com o PC ligado)', desligado: 'desligado', post: 'POST (teste de hardware)', bios: 'na BIOS (configuração ou menu de partida)', logo: 'logo da fabricante', menu: 'menu de dual boot', carregando: 'carregando o sistema', desktop: 'área de trabalho', semPost: 'sem POST (sem imagem)', erroPost: 'erro no POST', superaquecido: 'superaquecimento — desligando', semDisco: 'sem disco de boot' };
  function linhaEstado(map, o) {
    const cl0 = S().classeDe(o.tipo);
    if (cl0 === 'impressora' && window.PrinterEngine) { const ld = PrinterEngine.led(o); return ({ verde: '🟢 ', laranja: '🟠 ', vermelho: '🔴 ' }[ld] || '⚫ ') + PrinterEngine.status(o); }
    if (cl0 === 'teclado' || cl0 === 'mouse' || cl0 === 'som' || cl0 === 'pendrive') {   // [155ª] periférico: em qual computador está ligado e se ele está rodando
      const cs = S().cabos(map).filter((c) => c.a.obj === o.id || c.b.obj === o.id);
      const host = cs.map((c) => S().obj(c.a.obj === o.id ? c.b.obj : c.a.obj, map)).find((x) => x && S().HOSTS[S().classeDe(x.tipo)]);
      if (!host) return '⚫ ' + (cl0 === 'pendrive' ? 'solto (clique no 3D para plugar numa USB livre)' : 'sem cabo ligado num computador');
      const r = S().rt[host.id] || {}, falta = cl0 === 'som' && cs.length < 2 ? ' — falta o cabo ' + (cs[0].tipo === 'usb' ? 'P2 (áudio)' : 'USB (alimentação)') : '';
      return (r.fase && r.fase !== 'desligado' ? '🟢 ' : '🟡 ') + 'ligado em ' + nomeObj(host) + (r.fase && r.fase !== 'desligado' ? '' : ' (computador desligado)') + falta;
    }
    const st = S().estadoDe(map, o); if (!st) return '…';
    if (st.classe === 'monitor') return st.led === 'ativo' ? '🔵 com imagem' : st.led === 'standby' ? '🟠 standby / sem sinal' : '⚫ ' + (st.hasPower ? 'desligado no botão' : (st.energia && st.energia.motivo) || 'sem energia');
    const f = st.fase || 'desligado';
    if (f === 'desligado') return '⚫ desligado' + (st.hasPower ? '' : ' — ' + ((st.motivos || [])[0] || 'sem energia'));
    return (f === 'desktop' ? '🟢 ' : ['erroPost', 'superaquecido', 'semPost', 'semDisco', 'travado'].indexOf(f) >= 0 ? '🔴 ' : '🟡 ') + FASE[f];
  }
  const nomeObj = (o) => (o && (o.nome || (Icons && Icons.labelForAnyKey ? Icons.labelForAnyKey(o.tipo) : o.tipo))) || '?';

  // ───────────────────────── painel de propriedades (2D/3D) ─────────────────────────
  function painelHtml(obj) {
    const map = S().mapaAtivo(); if (!map) return '';
    S().atualizar(map);
    const cl = S().classeDe(obj.tipo);
    const TIT = { monitor: '🖥️ Monitor', notebook: '💻 Notebook', desktop: '🖥️ PC', teclado: '⌨️ Teclado', mouse: '🖱️ Mouse', som: '🔊 Caixas de som', pendrive: '💾 Pendrive', impressora: '🖨️ Impressora' };
    let h = `<div class="map-panel-field pc-bloco" style="display:block;border:1px solid var(--border,#555);border-radius:6px;padding:6px 8px;margin-top:4px">
      <div style="font-weight:600;margin-bottom:4px" title="Simulador de PC: energia vem da tomada pelo cabo de força; o PC só dá boot com placa-mãe energizada, CPU, RAM e cooler; o monitor mostra a imagem se houver cabo de vídeo ligado numa saída ativa.">${TIT[cl] || '🖥️ PC'} — <span id="pc-st">${esc(linhaEstado(map, obj))}</span></div>`;
    if (cl === 'teclado' || cl === 'mouse' || cl === 'som' || cl === 'pendrive' || cl === 'impressora') {   // [155ª]
      if (cl === 'impressora' && window.PrinterEngine && PrinterEngine.modelosDo(obj.tipo).length) { const PE = PrinterEngine, f = PE.familia(obj); h += `<label class="map-panel-field" title="Modelo de mercado (ficha oficial: medidas, ppm, bandejas, ADF, painel, consumo, consumível)"><span>Modelo</span><select id="pc-imp-mod">${PE.FAMILIAS[obj.tipo].modeloPadrao ? '' : `<option value=""${!f.modelo ? ' selected' : ''}>Genérica</option>`}${PE.modelosDo(obj.tipo).map((k) => `<option value="${k}"${k === f.modelo ? ' selected' : ''}>${esc(PE.MODELOS[k].rotulo)}</option>`).join('')}</select></label><div style="font-size:11.5px;color:var(--text-dim);margin:2px 0">${f.ppm} ppm · bandeja ${f.bandeja} · ${f.adf ? 'ADF ' + f.adf + ' · ' : ''}${esc(f.consumivel || '')}${f.peso ? ' · ' + String(f.peso).replace('.', ',') + ' kg' : ''}</div>`; }
      if (cl === 'impressora') h += `<div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0"><button type="button" class="btn sm" id="pc-imp-painel" title="Estado, papel, toner, IP estático, atolamento, filas do servidor e fila de impressão">🖨️ Painel da impressora</button><button type="button" class="btn sm secondary" id="pc-imp-pw">⏻ ${window.PrinterEngine && PrinterEngine.dados(obj).ligado ? 'Desligar' : 'Ligar'}</button></div>`;
      if (cl === 'pendrive') h += `<div style="display:flex;gap:4px;margin:4px 0"><button type="button" class="btn sm" id="pc-pd" title="Pluga direto na porta USB livre mais próxima de um computador (até 3 m) ou tira da porta">💾 ${obj.pc && obj.pc.plugadoEm ? 'Remover da porta USB' : 'Plugar no computador mais próximo'}</button></div>`;
      if (cl !== 'pendrive') h += conexoesHtml(map, obj);
      return h + '</div>';
    }
    if (cl === 'monitor') {
      const d = S().dadosMonitor(obj);
      h += `<label class="map-panel-field" title="Modelo do monitor (tamanho, resolução, frequência e entradas)."><span>Modelo</span><select id="pc-mon-mod">${C().lista('monitor').map((m) => `<option value="${m.id}"${m.id === d.modelo ? ' selected' : ''}>${esc(m.rotulo)}</option>`).join('')}</select></label>`;
      /* [350ª] propriedades próprias do monitor (por cima do modelo): polegadas, resolução, taxa, entradas (várias) e fonte externa ou interna */
      { const M = S().monitorDe ? S().monitorDe(obj) : C().get('monitor', d.modelo), cu = d.custom || {}, CON = [['vga', 'VGA'], ['dvi', 'DVI'], ['hdmi', 'HDMI'], ['dp', 'DisplayPort'], ['usbc', 'USB-C']];
        h += `<details class="pc-mon350" style="margin:4px 0"${d.custom ? ' open' : ''}><summary title="Mudar o tamanho, a resolução, a taxa, as entradas e a fonte só deste monitor. O tamanho da tela segue a diagonal e a proporção da resolução.">🖥️ Propriedades do monitor${d.custom ? ' (personalizado)' : ''}</summary>
          <label class="map-panel-field" title="Diagonal da tela em polegadas (qualquer valor, ex.: 15,6 / 17 / 19,5 / 21,5)"><span>Polegadas</span><input type="number" id="pc-mon-pol" min="7" max="100" step="0.1" value="${M.pol}"></label>
          <label class="map-panel-field" title="Resolução nativa (largura × altura em pixels): também define a proporção da tela (16:9, 16:10, 5:4, 4:3…)"><span>Resolução</span><span style="display:flex;gap:4px;align-items:center"><input type="number" id="pc-mon-rw" min="320" max="8000" value="${M.res[0]}" style="width:72px"> × <input type="number" id="pc-mon-rh" min="200" max="5000" value="${M.res[1]}" style="width:72px"></span></label>
          <label class="map-panel-field" title="Taxa de atualização"><span>Taxa (Hz)</span><input type="number" id="pc-mon-hz" min="24" max="500" value="${M.hz}"></label>
          <div class="map-panel-field" title="Entradas de vídeo atrás do monitor (marque quantas tiver; cada uma aceita um cabo)"><span>Entradas</span><span style="display:flex;gap:6px;flex-wrap:wrap">${CON.map(([k, r]) => `<label><input type="checkbox" data-mon-con="${k}"${(M.portas || []).indexOf(k) >= 0 ? ' checked' : ''}> ${r}</label>`).join('')}</span></div>
          <label class="map-panel-field" title="Fonte externa: adaptador de mesa (o cabo de força vai nele e um fio fino vai até a entrada DC do monitor). Interna: o cabo de força entra direto no monitor."><span>Fonte</span><select id="pc-mon-fonte"><option value="interna"${M.fonte !== 'externa' ? ' selected' : ''}>Interna (cabo de força direto)</option><option value="externa"${M.fonte === 'externa' ? ' selected' : ''}>Externa (adaptador de mesa)</option></select></label>
          <div style="display:flex;gap:4px"><button type="button" class="btn sm" id="pc-mon-ok">Aplicar</button>${d.custom ? '<button type="button" class="btn secondary sm" id="pc-mon-reset" title="Volta às propriedades do modelo escolhido">Como o modelo</button>' : ''}</div>
        </details>`; }
    }
    if (obj.tipo === 'pc_mouse') {   /* [350ª] propriedades próprias do mouse */
      const M = Object.assign({ cor: '#1a1c20', dpi: 1000, botoes: 3, semFio: false }, obj.mouse350 || {});
      h += `<details class="pc-mouse350" style="margin:4px 0" open><summary>🖱️ Propriedades do mouse</summary>
        <label class="map-panel-field"><span>Cor</span><input type="color" id="pc-ms-cor" value="${esc(M.cor)}"></label>
        <label class="map-panel-field" title="Resolução do sensor óptico (pontos por polegada)"><span>DPI</span><select id="pc-ms-dpi">${[800, 1000, 1200, 1600, 2400, 3200].map((v) => `<option${v === +M.dpi ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="map-panel-field" title="Botões: esquerdo, direito e a roda (3) ou com os 2 laterais (5)"><span>Botões</span><select id="pc-ms-bt"><option value="3"${+M.botoes === 3 ? ' selected' : ''}>3 (esq., dir., roda)</option><option value="5"${+M.botoes === 5 ? ' selected' : ''}>5 (+ avançar/voltar)</option></select></label>
        <label class="map-panel-field" title="Sem fio: receptor USB (nano) no PC, sem o cabo"><span>Sem fio</span><input type="checkbox" id="pc-ms-sf"${M.semFio ? ' checked' : ''}></label></details>`;
    }
    h += `<div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0">
      <button type="button" class="btn sm" id="pc-power" title="Botão POWER (no 3D: Modo Edição, clique no botão do aparelho).">⏻ ${(cl === 'monitor' ? S().dadosMonitor(obj).ligado : obj.pc && obj.pc.ligado) ? 'Desligar' : 'Ligar'}</button>
      ${cl === 'desktop' ? '<button type="button" class="btn sm" id="pc-btn-bancada" title="Bancada de montagem: peças, encaixes, compatibilidade, cabos internos e consumo.">🔧 Bancada de montagem</button>' : ''}
      ${cl === 'desktop' || cl === 'notebook' || cl === 'monitor' ? '<button type="button" class="btn sm" id="pc-btn-acessar366" title="Usar o computador como um de verdade (abre o Ver em 3D se preciso e leva a câmera até a tela)">🖥️ Acessar o PC</button>' : ''}
      <button type="button" class="btn sm secondary" id="pc-guia" title="Como funciona o simulador de PC.">📖</button></div>`;
    if ((cl === 'desktop' || cl === 'notebook') && window.BiosPC377) h += BiosPC377.painelHtml(obj);   /* [377ª] "faça uma sistemática de BIOS" */
    h += conexoesHtml(map, obj) + '</div>';
    return h;
  }
  function conexoesHtml(map, obj) {
    const ps = S().portas(obj), K = S().CONECTORES;
    const ligadas = ps.map((p) => ({ p, c: S().caboNaPorta(map, obj.id, p.id) })).filter((x) => x.c);
    let h = `<div style="font-weight:600;margin-top:4px" title="Cabos externos deste aparelho. No 3D (Modo Edição) também dá para clicar numa porta e levar o cabo até a outra porta (encaixa a ≤ 5 cm).">🔌 Conexões</div>`;
    if (window.PCVideo366 && (S().classeDe(obj.tipo) === 'desktop' || S().classeDe(obj.tipo) === 'notebook')) h += `<button type="button" class="btn sm secondary" id="pc-ligar366" style="margin:2px 0 4px" title="Liga o que falta ao aparelho mais perto e ao alcance: monitor (vídeo), teclado, mouse, caixas de som, impressora (USB), rede (RJ45) e a força do computador, do monitor e da impressora. Um Ctrl+Z desfaz tudo.">🔗 Ligar automaticamente (monitor, teclado, mouse, som, impressora, rede, força)</button>`;   /* [366ª] */
    /* [352ª] "Deve haver algum jeito para marcar que liga mesmo sem cabo de energia, pois é um cenário simulado." */
    if (ps.some((p) => p.id === 'ac' && !p.saida)) { const sc = !!(obj.energia352 && obj.energia352.semCabo), glob = !!(window.MapConfig && MapConfig._cache && MapConfig._cache.energiaSemCabo352);
      h += `<label style="display:flex;gap:6px;align-items:center;font-size:12px;margin:2px 0" title="Sem o cabo de força numa tomada, o aparelho não liga (como de verdade). Marcado: liga mesmo sem o cabo (cenário simulado). Com o cabo ligado, vale a tomada.${glob ? ' — Agora TODOS ligam sem cabo (Configurações 3D › Simulador de PC).' : ''}"><input type="checkbox" id="pc-semcabo352"${sc ? ' checked' : ''}> ⚡ Liga sem cabo de força (cenário simulado)${glob ? ' <i style="opacity:.7">(todos: ligado)</i>' : ''}</label>`; }
    if (!ligadas.length) h += '<div style="font-size:12px;color:var(--text-dim)">Nenhum cabo ligado.</div>';
    ligadas.forEach(({ p, c }) => {
      const outra = c.a.obj === obj.id ? c.b : c.a, o2 = S().obj(outra.obj, map), p2 = o2 && S().portas(o2).find((x) => x.id === outra.porta);
      h += `<div style="display:flex;align-items:center;gap:4px;font-size:12px;margin:2px 0"><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${K[c.tipo].css}"></span><span style="flex:1" title="${esc(K[c.tipo].rotulo)}${c._comprimento ? ' — ' + c._comprimento + ' m de cabo' : ''}">${esc(p.rotulo)} → ${esc(nomeObj(o2))} (${esc(p2 ? p2.rotulo : outra.porta)})</span><button type="button" class="btn sm secondary" data-pc-desc="${c.id}" title="Desconectar este cabo">✖</button></div>`;
    });
    const livres = ps.filter((p) => !S().caboNaPorta(map, obj.id, p.id));
    if (livres.length) h += `<div style="display:flex;gap:4px;margin-top:4px"><select id="pc-con-porta" style="flex:1;min-width:0" title="Porta livre deste aparelho"><option value="">＋ Conectar cabo em…</option>${livres.map((p) => `<option value="${p.id}">${esc(p.rotulo)}${p.ativa ? '' : ' (inativa)'}</option>`).join('')}</select></div>
      <div style="display:flex;gap:4px;margin-top:3px"><select id="pc-con-alvo" style="flex:1;min-width:0" disabled title="Porta compatível de outro aparelho ao alcance do cabo"><option value="">(escolha a porta acima)</option></select><button type="button" class="btn sm" id="pc-con-ok" disabled title="Liga o cabo (no Ver em 3D, com o modo de ligação Cinemático, mostra a animação)">Ligar</button>${window.PCImersao && PCImersao.view3dAtiva() ? '<button type="button" class="btn sm secondary" id="pc-con-anim" disabled title="Liga com animação: o cabo vai de ponta a ponta e a câmera passa por trás do aparelho para encaixar o plugue">▶ Ligar com animação</button>' : ''}</div>`;
    return h;
  }
  function ligarPainel(panel, obj, ctx) {
    const q = (s) => panel.querySelector(s); if (!q('.pc-bloco')) return;
    const reabrir = () => { const atual = S().obj(obj.id) || obj; if (ctx && ctx._openObjectPanel) ctx._openObjectPanel(atual); else if (q('#pc-st')) q('#pc-st').textContent = linhaEstado(S().mapaAtivo(), atual); };
    q('#pc-power')?.addEventListener('click', () => { S().alternarEnergia(obj.id); setTimeout(reabrir, 60); });
    q('#pc-btn-bancada')?.addEventListener('click', () => PCSimUI.abrirBancada(obj.id, window.View3D && View3D._container && View3D._container.offsetParent ? View3D : null));
    q('#pc-guia')?.addEventListener('click', () => PCSimUI.abrirGuia());
    if (window.BiosPC377) BiosPC377.ligarPainel(panel, obj);   /* [377ª] */
    q('#pc-ligar366')?.addEventListener('click', () => { const map = S().mapaAtivo(), o = S().obj(obj.id, map) || obj, f = PCVideo366.ligarTudo(map, o); if (window.Utils) Utils.toast(f.length ? '🔗 Ligado: ' + f.join(' · ') : 'Nada a ligar: o que falta não tem aparelho livre ao alcance do cabo (ou já está ligado).', { type: f.length ? 'ok' : 'warning', duration: 4200 }); reabrir(); });
    /* [366ª] "botão nas propriedades para acessar o PC": no Ver em 3D entra direto; no 2D abre o Ver em 3D e entra quando o motor fica pronto */
    q('#pc-btn-acessar366')?.addEventListener('click', () => {
      const P = S(), map = P.mapaAtivo(), o = P.obj(obj.id, map) || obj, cl = P.classeDe(o.tipo);
      const alvoPc = cl === 'monitor' ? ((P.videoDoMonitor(map, o)[0] || {}).pc || {}).id : o.id, tela = cl === 'monitor' ? o.id : undefined;
      if (!alvoPc) { if (window.Utils) Utils.toast('Este monitor não tem cabo de vídeo ligado num computador.', { type: 'error' }); return; }
      const V = window.View3D, aberto = !!(V && V._engine && V._engine._ready && V._container && V._container.offsetParent);
      const entrar = () => { try { document.querySelectorAll('.map2d-props-panel').forEach((pn) => { const x = pn.querySelector('.map2d-props-close, [data-close]'); if (x) x.click(); }); } catch (e) { /* ignora */ } PCImersao.entrar(window.View3D, alvoPc, tela); };
      if (aberto) { entrar(); return; }
      try { App.openView3D(map && map.id); } catch (e) { return; }
      let n = 0; const t = setInterval(() => { const W = window.View3D; if (W && W._engine && W._engine._ready && W._container && W._container.offsetParent) { clearInterval(t); setTimeout(entrar, 1200); } else if (++n > 60) clearInterval(t); }, 500);
    });
    ['#pc-ms-cor', '#pc-ms-dpi', '#pc-ms-bt', '#pc-ms-sf'].forEach((id) => q(id)?.addEventListener('change', () => { const M = { cor: q('#pc-ms-cor').value, dpi: +q('#pc-ms-dpi').value, botoes: +q('#pc-ms-bt').value, semFio: q('#pc-ms-sf').checked }; S().paraTodos(obj.id, (o) => { o.mouse350 = M; }); S().reconstruir3D(obj.id); S().salvar(); }));   /* [350ª] */
    q('#pc-mon-ok')?.addEventListener('click', () => { const v = (id) => +(q(id) || {}).value; const portas = [...panel.querySelectorAll('[data-mon-con]')].filter((c) => c.checked).map((c) => c.dataset.monCon); const c = { pol: v('#pc-mon-pol'), res: [v('#pc-mon-rw'), v('#pc-mon-rh')], hz: v('#pc-mon-hz'), portas: portas.length ? portas : ['vga'], fonte: (q('#pc-mon-fonte') || {}).value || 'interna' }; S().comHistorico('Propriedades do monitor', [obj.id], () => S().gravarPC(obj.id, { monitor350: c })); reabrir(); });   /* [350ª] */
    q('#pc-mon-reset')?.addEventListener('click', () => { S().comHistorico('Monitor como o modelo', [obj.id], () => S().gravarPC(obj.id, { monitor350: null })); reabrir(); });
    q('#pc-mon-mod')?.addEventListener('change', (e) => { S().comHistorico('Modelo do monitor', [obj.id], () => S().gravarPC(obj.id, { modelo: e.target.value })); reabrir(); });
    q('#pc-semcabo352')?.addEventListener('change', (e) => { const v = !!e.target.checked; S().comHistorico(v ? 'Liga sem cabo de força' : 'Precisa do cabo de força', [obj.id], () => S().paraTodos(obj.id, (o) => { o.energia352 = Object.assign({}, o.energia352 || {}, { semCabo: v }); })); S().salvar(S().mapaAtivo()); S().atualizar(S().mapaAtivo(), { forcar: true }); setTimeout(reabrir, 60); });   /* [352ª] */
    panel.querySelectorAll('[data-pc-desc]').forEach((b) => b.addEventListener('click', () => { S().desconectar(b.getAttribute('data-pc-desc')); reabrir(); }));
    const sp = q('#pc-con-porta'), sa = q('#pc-con-alvo'), ok = q('#pc-con-ok');
    if (sp) sp.addEventListener('change', () => {
      const map = S().mapaAtivo(), op = sp.value ? S().opcoesDeConexao(map, S().obj(obj.id) || obj, sp.value) : [];
      sa.innerHTML = op.length ? op.map((x) => `<option value="${x.obj.id}|${x.porta.id}">${esc(nomeObj(x.obj))} — ${esc(x.porta.rotulo)}</option>`).join('') : '<option value="">(nada compatível ao alcance)</option>';
      sa.disabled = !op.length; ok.disabled = !op.length; if (q('#pc-con-anim')) q('#pc-con-anim').disabled = !op.length;
    });
    const ligar = (anim) => {
      const [oid, pid] = sa.value.split('|'), a = { obj: obj.id, porta: sp.value }, b = { obj: oid, porta: pid };
      // [155ª] modo cinemático (Configurações 3D › Simulador de PC) ou botão "▶ Ligar com animação"
      if (window.PCImersao && PCImersao.view3dAtiva() && (anim || PCImersao.modoCabos() === 'cinematico')) { PCImersao.ligarCinematico(View3D, a, b, reabrir); return; }
      const r = S().conectar(a, b); if (!r.ok && window.Utils) Utils.toast(r.motivo, { type: 'error' }); reabrir();
    };
    if (ok) ok.addEventListener('click', () => ligar(false));
    q('#pc-con-anim')?.addEventListener('click', () => ligar(true));
    q('#pc-imp-mod')?.addEventListener('change', (e) => { if (window.PrinterUI) PrinterUI.trocarModelo(obj.id, e.target.value); setTimeout(reabrir, 80); });
    q('#pc-imp-painel')?.addEventListener('click', () => window.PrinterUI && PrinterUI.abrirPainel(obj.id));
    q('#pc-imp-pw')?.addEventListener('click', () => { if (window.PrinterEngine) PrinterEngine.alternarEnergia(obj.id); setTimeout(reabrir, 60); });
    q('#pc-pd')?.addEventListener('click', () => { if (window.PCPerifericos) PCPerifericos.alternarPendrive(window.View3D && View3D._engine && View3D._container && View3D._container.offsetParent ? View3D : null, S().obj(obj.id) || obj); setTimeout(reabrir, 60); });
  }
  const TIPOS_PAINEL = Object.keys(TIPOS).concat(window.PCPerifericos ? Object.keys(PCPerifericos.TIPOS) : [], window.PrinterEngine ? Object.keys(PrinterEngine.FAMILIAS) : []);   // [155ª]
  TIPOS_PAINEL.forEach((tipo) => {
    const OT = window.ObjectTypes; if (!OT) return;
    const def = OT.get(tipo) || {}; if (def._pcUI) return; def._pcUI = true;
    const p0 = def.panelHtml, w0 = def.wirePanel;
    def.panelHtml = function (obj, ctx) { let h = ''; try { h = p0 ? (p0.call(this, obj, ctx) || '') : ''; } catch (e) { h = ''; } try { h += painelHtml(obj); } catch (e) { console.warn('[PC] painel:', e); } return h; };
    def.wirePanel = function (panel, obj, ctx, salvarCampo) { try { if (w0) w0.call(this, panel, obj, ctx, salvarCampo); } catch (e) { console.warn(e); } try { ligarPainel(panel, obj, ctx); } catch (e) { console.warn('[PC] painel:', e); } };
    if (!OT.get(tipo)) OT.register(tipo, def);
  });

  // ───────────────────────── bancada de montagem ─────────────────────────
  const CSS0 = `#pc-bancada{position:fixed;right:16px;top:70px;width:min(430px,calc(100vw - 32px));max-height:calc(100vh - 90px);display:flex;flex-direction:column;background:var(--surface,#1e2128);color:var(--text,#e8eaed);border:1px solid var(--border,#3a3f4a);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);z-index:99930;font-size:13px}
  #pc-bancada .pcb-cab{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--border,#3a3f4a);cursor:move;user-select:none;font-weight:600}
  #pc-bancada .pcb-corpo{overflow:auto;padding:8px 10px}
  #pc-bancada .pcb-sec{margin:6px 0 4px;font-weight:600;color:var(--text-dim,#aab)}
  #pc-bancada .pcb-slot{display:grid;grid-template-columns:118px 1fr auto;gap:4px;align-items:center;margin:3px 0}
  #pc-bancada .pcb-slot span{font-size:12px;color:var(--text-dim,#aab);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #pc-bancada select{min-width:0;width:100%;font-size:12px;padding:3px 4px;background:var(--surface-2,#2a2e37);color:inherit;border:1px solid var(--border,#3a3f4a);border-radius:5px}
  #pc-bancada input{min-width:0;width:100%;font-size:12px;padding:3px 5px;background:var(--surface-2,#2a2e37);color:inherit;border:1px solid var(--border,#3a3f4a);border-radius:5px}
  #pc-bancada .pcb-msg{font-size:12px;margin:2px 0}
  #pc-bancada table{width:100%;border-collapse:collapse;font-size:11.5px} #pc-bancada td,#pc-bancada th{border-bottom:1px solid var(--border,#3a3f4a);padding:2px 3px;text-align:left}
  #pc-bancada .btn.sm{padding:3px 7px;font-size:12px}
  @media (max-width:600px){#pc-bancada{right:8px;left:8px;width:auto;top:60px}#pc-bancada .pcb-slot{grid-template-columns:96px 1fr auto}}`;
  // [155ª] o mesmo visual vale para as outras janelas flutuantes do simulador (painel da impressora etc.: classe .pc-flutuante)
  const CSS = CSS0.replace(/#pc-bancada/g, '.pc-flutuante');
  function arrastavel(el) {
    el.addEventListener('mousedown', (e) => { const cab = e.target.closest('.pcb-cab'); if (!cab || e.target.closest('button,select,input')) return; const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; const mv = (ev) => { el.style.left = Math.max(0, ev.clientX - dx) + 'px'; el.style.top = Math.max(0, ev.clientY - dy) + 'px'; el.style.right = 'auto'; }; const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); }; window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up); });
  }
  function garantirCss() { if (document.getElementById('pc-css')) return; const st = document.createElement('style'); st.id = 'pc-css'; st.textContent = CSS; document.head.appendChild(st); }

  const PCSimUI = {
    TIPOS, linhaEstado,
    /* [351ª] "O projetor deve poder receber imagem do PC por cabo": o painel do projetor usa o mesmo bloco 🔌 Conexões */
    conexoesHtml, ligarPainel,
    _css: garantirCss, _arrastavel: arrastavel,
    /** Clique na tela de um PC na área de trabalho (3D): entra no modo "Acessar o PC" (pc-imersao.js). */
    focarTela(view, pcId) { if (window.PCImersao) return PCImersao.entrar(view, pcId); },
    _bancadaId: null,
    abrirBancada(id, view) {
      /* [378ª] "Testes abrir, trocar peças": o clique no corpo do notebook (ou do monitor) abria esta janela, com "Tirar tampa lateral" e a lista de
         gabinetes, porque ela é a do computador de mesa. Quem não é montado de peças abre as propriedades (ligar, acessar, BIOS, conexões). */
      { const a = S().obj(id), cl = a && S().classeDe(a.tipo); if (a && cl !== 'desktop') { const v = view || (window.View3D && View3D._container && View3D._container.offsetParent ? View3D : null); if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* ignora */ } if (v && v._openObjectProperties3D) v._openObjectProperties3D(a); else if (window.MapView && MapView._openObjectPanel) MapView._openObjectPanel(a); return; } }
      garantirCss();
      if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* ignora */ }
      this._bancadaId = id; this._view = view || (window.View3D && View3D._container && View3D._container.offsetParent ? View3D : null);
      let el = document.getElementById('pc-bancada');
      if (!el) {
        el = document.createElement('div'); el.id = 'pc-bancada'; el.className = 'pc-flutuante'; document.body.appendChild(el);
        arrastavel(el);   // arrastar pelo cabeçalho
        el.addEventListener('keydown', (e) => { if (e.code === 'Escape') { e.stopPropagation(); this.fecharBancada(); } });
      }
      this.renderBancada();
    },
    fecharBancada() { const el = document.getElementById('pc-bancada'); if (el) el.remove(); this._bancadaId = null; },
    atualizarBancada() { const el = document.getElementById('pc-bancada'); if (!el || !this._bancadaId) return; const map = S().mapaAtivo(), o = S().obj(this._bancadaId, map); if (!o) return this.fecharBancada(); const st = el.querySelector('#pcb-estado'); if (st) st.innerHTML = this._estadoHtml(map, o); const tb = el.querySelector('#pcb-comp'); if (tb) tb.innerHTML = this._compHtml(map, o); },
    _estadoHtml(map, o) {
      const st = S().estadoDe(map, o) || {}, chk = S().checkSystemFunctionality(map, o);
      let h = `<div class="pcb-msg"><b>${esc(linhaEstado(map, o))}</b></div>`;
      h += `<div class="pcb-msg">Energia: ${chk.hasPower ? '🟢 tomada → cabo → fonte OK' : '⚫ ' + esc((chk.motivos || [])[0] || 'sem energia')}${st.consumo ? ` · consumo estimado ${S().rodando(o) ? C().consumo(S().dadosPC(o).pecas, st.fase === 'desktop').ac : 2} W na tomada` : ''}</div>`;
      (chk.motivos || []).filter((m) => m !== (chk.motivos || [])[0] || chk.hasPower).forEach((m) => { h += `<div class="pcb-msg" style="color:#ff6b6b">✖ ${esc(m)}</div>`; });
      (chk.avisos || []).forEach((m) => { h += `<div class="pcb-msg" style="color:#ffb300">⚠ ${esc(m)}</div>`; });
      if (!chk.motivos.length && !(chk.avisos || []).length) h += '<div class="pcb-msg" style="color:#4ade80">✔ Montagem compatível.</div>';
      return h;
    },
    _compHtml(map, o) {
      const comp = S().componentes(o, map).filter((c) => c.isInstalled), sim = (b) => (b ? '✔' : '—');
      return `<tr><th>Componente</th><th title="isInstalled">Instalado</th><th title="hasPower">Energia</th><th title="isConnectedToVideo">Vídeo</th></tr>` + comp.map((c) => `<tr><td>${esc(c.rotulo)}</td><td>${sim(c.isInstalled)}</td><td>${sim(c.hasPower)}</td><td>${c.familia === 'gpu' ? sim(c.isConnectedToVideo) : ''}</td></tr>`).join('');
    },
    renderBancada() {
      const el = document.getElementById('pc-bancada'); if (!el) return;
      const map = S().mapaAtivo(), o = S().obj(this._bancadaId, map); if (!o) return this.fecharBancada();
      const d = S().dadosPC(o), p = d.pecas, cat = C(), lay = window.PCSim3D ? PCSim3D.layoutDesktop(p) : null, no3D = !!(this._view && this._view._engine);
      const fam = (f) => (f === 'm2' || f === 'sata' ? 'armaz' : f);
      const opcoes = (f, slot, atual) => cat.lista(fam(f)).filter((it) => (f === 'm2' ? it.tipo === 'nvme' : f === 'sata' ? it.tipo !== 'nvme' : true)).map((it) => { const mot = cat.podeEncaixar(p, f, it.id, slot); return `<option value="${it.id}"${it.id === atual ? ' selected' : ''}${mot && it.id !== atual ? ' disabled' : ''} title="${esc(mot || '')}">${esc(it.rotulo)}${mot && it.id !== atual ? ' ✖' : ''}</option>`; }).join('');
      const mini = o.tipo === 'pc_mini';   /* [378ª] uma tampa só (sai com a frente), fonte externa, nenhum cabo por dentro */
      let h = `<div class="pcb-cab">🔧 Bancada — ${esc(nomeObj(o))}<span style="flex:1"></span><button type="button" class="btn sm secondary" id="pcb-guia" title="Guia do simulador">📖</button><button type="button" class="btn sm secondary" id="pcb-x" title="Fechar (Esc)">✕</button></div><div class="pcb-corpo">`;
      h += `<div id="pcb-estado">${this._estadoHtml(map, o)}</div>`;
      h += `<div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0">
        <button type="button" class="btn sm" id="pcb-power">⏻ ${d.ligado ? 'Desligar' : 'Ligar'}</button>
        <button type="button" class="btn sm secondary" id="pcb-reset" title="Botão RESET">↻ Reiniciar</button>
        <button type="button" class="btn sm secondary" id="pcb-tampa" title="${mini ? 'A tampa de cima, que sai junto com o painel da frente' : 'Tampa lateral ESQUERDA (vidro/chapa do lado das peças): tirar para mexer nas peças'}">${mini ? (d.tampaAberta ? '🪟 Colocar a tampa' : '🪟 Tirar a tampa') : d.tampaAberta ? '🪟 Colocar tampa lateral esquerda' : '🪟 Tirar tampa lateral esquerda'}</button>
        <button type="button" class="btn sm secondary" id="pcb-tampa-dir"${mini ? ' hidden' : ''} title="Tampa lateral DIREITA (atrás da bandeja da placa-mãe: cabos e conectores de trás)">${o.pc && o.pc.tampaDirAberta ? '🪟 Colocar tampa lateral direita' : '🪟 Tirar tampa lateral direita'}</button>
        <button type="button" class="btn sm secondary" id="pcb-psu"${mini ? ' hidden' : ''} title="Chave I/O atrás da fonte">Fonte: ${d.chavePsu ? 'I' : 'O'}</button></div>`;
      h += `<label class="pcb-slot"><span title="Sistema que o menu de dual boot escolhe sozinho após 5 s">Sistema padrão</span><select id="pcb-so">${[['win', 'Vitral OS (janelas, barra embaixo)'], ['unix', 'Raiz OS (barra em cima, terminal)'], ['mac', 'Pomar OS (menus em cima, dock)']].map(([v, r]) => `<option value="${v}"${v === d.soPadrao ? ' selected' : ''}>${r}</option>`).join('')}</select><i></i></label>`;
      h += `<div class="pcb-sec">Gabinete e encaixes${no3D ? ' — 🖐 leva a peça para a mão no 3D (aponte para o lugar dela, no ponto verde)' : ''}</div>`;
      h += `<label class="pcb-slot"><span>Gabinete</span><select data-pcb-f="gabinete" data-pcb-s="0">${opcoes('gabinete', 0, p.gabinete)}</select><i></i></label>`;
      (lay ? lay.enc : []).forEach((e) => {
        const atual = Array.isArray(p[e.familia]) ? p[e.familia][e.slot] : p[e.familia];
        h += `<div class="pcb-slot"><span title="${esc(e.rotulo)}">${esc(e.rotulo)}</span><select data-pcb-f="${e.familia}" data-pcb-s="${e.slot}"><option value="">(vazio)</option>${opcoes(e.familia, e.slot, atual)}</select>
          <span style="display:flex;gap:2px">${e.externa ? '' : (atual ? `<button type="button" class="btn sm secondary" data-pcb-tirar="${e.familia}:${e.slot}" title="Retirar a peça">✖</button>` : '') + (no3D ? `<button type="button" class="btn sm secondary" data-pcb-pegar="${e.familia}:${e.slot}" title="Pegar a peça escolhida na lista e encaixar no 3D">🖐</button>` : '')}</span></div>`;
      });
      if (!mini) h += `<div class="pcb-sec">Cabos internos da fonte</div><div style="display:flex;flex-wrap:wrap;gap:8px;font-size:12px">${[['atx24', 'ATX 24 pinos'], ['eps', 'EPS 8 pinos (CPU)'], ['pcie', 'PCIe / 12V-2x6 (GPU)'], ['sata', 'SATA (discos)'], ['painelFrontal', 'Painel frontal (F_PANEL, USB, áudio)']].map(([k, r]) => `<label><input type="checkbox" data-pcb-ci="${k}"${d.cabosInternos[k] ? ' checked' : ''}> ${r}</label>`).join('')}</div>`;
      h += `<div class="pcb-sec">Componentes</div><table id="pcb-comp">${this._compHtml(map, o)}</table></div>`;
      el.innerHTML = h;
      const q = (s) => el.querySelector(s), toast = (m, t) => window.Utils && Utils.toast(m, { type: t || 'ok', duration: 2600 });
      q('#pcb-x').onclick = () => this.fecharBancada();
      q('#pcb-guia').onclick = () => this.abrirGuia();
      q('#pcb-power').onclick = () => { S().alternarEnergia(o.id); setTimeout(() => this.renderBancada(), 80); };
      q('#pcb-reset').onclick = () => S().reiniciar(o.id);
      q('#pcb-tampa').onclick = () => { S().alternarTampa(o.id); this.renderBancada(); };
      q('#pcb-tampa-dir').onclick = () => { if (S().alternarTampaDir366) S().alternarTampaDir366(o.id); else S().gravarPC(o.id, { tampaDirAberta: !(o.pc && o.pc.tampaDirAberta) }); this.renderBancada(); };   /* [366ª] */
      q('#pcb-psu').onclick = () => { S().gravarPC(o.id, { chavePsu: !d.chavePsu }); this.renderBancada(); };
      q('#pcb-so').onchange = (e) => S().gravarPC(o.id, { soPadrao: e.target.value }, { rebuild: false });
      el.querySelectorAll('select[data-pcb-f]').forEach((s) => s.addEventListener('change', () => {
        const f = s.getAttribute('data-pcb-f'), slot = +s.getAttribute('data-pcb-s');
        const r = s.value ? S().instalar(o.id, f, s.value, slot) : (S().remover(o.id, f, slot), null);
        if (typeof r === 'string') toast(r, 'error');
        this.renderBancada();
      }));
      el.querySelectorAll('[data-pcb-tirar]').forEach((b) => b.onclick = () => { const [f, s] = b.getAttribute('data-pcb-tirar').split(':'); const r = S().remover(o.id, f, +s); if (typeof r === 'string' && !C().get(fam(f), r)) toast(r, 'error'); this.renderBancada(); });
      el.querySelectorAll('[data-pcb-pegar]').forEach((b) => b.onclick = () => {
        // [154ª] encaixe ocupado: a peça instalada vai para a mão (Cancelar devolve); vazio: pega uma peça NOVA do catálogo (a escolhida ou a 1ª compatível)
        const [f, s] = b.getAttribute('data-pcb-pegar').split(':'), atual = Array.isArray(p[f]) ? p[f][+s] : p[f];
        let cand = atual, origem = null;
        if (atual) { const r = S().remover(o.id, f, +s); if (typeof r === 'string' && !C().get(fam(f), r)) { toast(r, 'error'); return; } origem = { tipo: 'pc', pcId: o.id, familia: f, slot: +s }; }
        else cand = (cat.lista(fam(f)).filter((it) => (f === 'm2' ? it.tipo === 'nvme' : f === 'sata' ? it.tipo !== 'nvme' : true)).find((it) => !cat.podeEncaixar(p, f, it.id, +s)) || {}).id;
        if (!cand) { toast('Nenhuma peça compatível para este encaixe.', 'error'); return; }
        this.fecharBancada();
        PCSim3D.segurar(this._view, o.id, f, cand, origem);
        toast('Clique no 3D para voltar a mirar; aproxime a peça do encaixe verde e clique (ou E). Esc/X/Q cancelam.', 'ok');
      });
      el.querySelectorAll('[data-pcb-ci]').forEach((c) => c.onchange = () => { const r = S().alternarCaboInterno(o.id, c.getAttribute('data-pcb-ci')); if (r) { toast(r, 'error'); } this.renderBancada(); });
    },

    // ───────────────────────── mapa 2D ─────────────────────────
    desenhar2D(ctx, R) {
      const map = R.mapData; if (!map) return;
      try { S().tick(); } catch (e) { /* ignora */ }
      const cabos = Array.isArray(map.pcCabos) ? map.pcCabos : [], objs = map.objects || [];
      /* [244ª] GARGALO DO ZOOM NO 2D (medido no campus: ~50 % do tempo de cada quadro): a cada quadro, para CADA cabo dos 668 PCs, a posição de
         mundo das duas portas era recalculada (pose do aparelho, lista de portas) e os 23 mil objetos eram varridos duas vezes. Agora:
         (1) a lista de aparelhos de PC é guardada até o número de objetos mudar; (2) cabo com as duas pontas fora da tela nem é calculado;
         (3) a posição de cada porta fica guardada até o aparelho mudar de lugar/ângulo; (4) com zoom muito afastado (< 6 px/m) o cabo vira
         uma linha reta entre os aparelhos, numa passada só por cor. */
      const memo = this._pcsMemo && this._pcsMemo.objs === objs && this._pcsMemo.n === objs.length && this._pcsMemo.u === objs[objs.length - 1] ? this._pcsMemo : (this._pcsMemo = { objs, n: objs.length, u: objs[objs.length - 1] /* [378ª] apagar um e pôr outro deixa o mesmo tamanho: o computador novo ficava sem portas e sem a bolinha no 2D */, pcs: objs.filter((o) => { const cl = S().classeDe(o.tipo); return cl && cl !== 'tomada'; }) });
      if (!memo.pcs.length && !cabos.length) return;
      const W = (x, z) => R.worldToScreen(x, z), z = (R.view && R.view.zoom) || 32, K = S().CONECTORES;
      const cw = ctx.canvas.width, ch = ctx.canvas.height, M = 80, fora = (p) => p.x < -M || p.y < -M || p.x > cw + M || p.y > ch + M;
      const cache = this._portasCache || (this._portasCache = new Map()), posP = (o, porta) => { const k = o.id + '|' + porta, sig = o.x + ',' + o.y + ',' + (o.angulo || 0) + ',' + (o.piso || 0) + ',' + (o.elevacao || 0) + ',' + o.tipo + ',' + (o.rackId || '') + ',' + (o.rackU || ''); let e = cache.get(k); if (!e || e.sig !== sig) { e = { sig, p: S().posPorta(map, o, porta) }; cache.set(k, e); } return e.p; };
      if (cache.size > 20000) cache.clear();
      ctx.save();
      if (z < 6) {   /* LOD: muito afastado — linhas retas agrupadas por cor */
        const porCor = new Map();
        cabos.forEach((c) => { const oa = S().obj(c.a.obj, map), ob = S().obj(c.b.obj, map); if (!oa || !ob) return; if (R._pisoVisible && (!R._pisoVisible(oa) && !R._pisoVisible(ob))) return; if (R._layerVisible && !R._layerVisible(oa.layerId) && !R._layerVisible(ob.layerId)) return; const pa = W(oa.x, oa.y), pb = W(ob.x, ob.y); if (fora(pa) && fora(pb)) return; const cor = K[c.tipo] ? K[c.tipo].css : '#888'; let l = porCor.get(cor); if (!l) { l = []; porCor.set(cor, l); } l.push(pa.x, pa.y, pb.x, pb.y); });
        ctx.lineWidth = 1; ctx.setLineDash([]); porCor.forEach((l, cor) => { ctx.strokeStyle = cor; ctx.beginPath(); for (let i = 0; i < l.length; i += 4) { ctx.moveTo(l[i], l[i + 1]); ctx.lineTo(l[i + 2], l[i + 3]); } ctx.stroke(); });
        ctx.restore(); return;
      }
      cabos.forEach((c) => {
        const oa = S().obj(c.a.obj, map), ob = S().obj(c.b.obj, map); if (!oa || !ob) return;
        if (R._pisoVisible && (!R._pisoVisible(oa) && !R._pisoVisible(ob))) return;
        if (R._layerVisible && !R._layerVisible(oa.layerId) && !R._layerVisible(ob.layerId)) return;   /* [222ª] cabo some com as camadas das duas pontas */
        if (fora(W(oa.x, oa.y)) && fora(W(ob.x, ob.y))) return;   /* [244ª] as duas pontas fora da tela */
        const A = posP(oa, c.a.porta), B = posP(ob, c.b.porta); if (!A || !B) return;
        const pa = W(A.x, A.z), pb = W(B.x, B.z), pa2 = W(A.x + A.nx * 0.12, A.z + A.nz * 0.12), pb2 = W(B.x + B.nx * 0.12, B.z + B.nz * 0.12);
        ctx.strokeStyle = K[c.tipo] ? K[c.tipo].css : '#888'; ctx.lineWidth = Math.max(1.2, Math.min(4, z * (K[c.tipo] ? K[c.tipo].raio : 0.003) * 2.2));
        if (c.tipo === 'ac') ctx.setLineDash([]); else ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.bezierCurveTo(pa2.x, pa2.y, pb2.x, pb2.y, pb.x, pb.y); ctx.stroke();
        ctx.fillStyle = ctx.strokeStyle; [pa, pb].forEach((p) => { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.5, ctx.lineWidth), 0, 7); ctx.fill(); });
      });
      // estado: bolinha no canto de cada aparelho
      let animando = false;
      if (z > 8) memo.pcs.forEach((o) => {   /* [244ª] só os aparelhos de PC (lista guardada) e só os que estão na tela */
        const cl = S().classeDe(o.tipo); if (!cl || cl === 'tomada') return; if (R._pisoVisible && !R._pisoVisible(o)) return; if (R._layerVisible && !R._layerVisible(o.layerId)) return;   /* [222ª] */
        if (fora(W(o.x, o.y))) return;
        const st = S().estadoDe(map, o); if (!st) return;
        let cor = '#41464d';
        if (cl === 'monitor') cor = st.led === 'ativo' ? '#3b82f6' : st.led === 'standby' ? '#f59e0b' : '#41464d';
        else { const f = st.fase || 'desligado'; cor = f === 'desktop' ? '#22c55e' : f === 'desligado' ? (st.hasPower ? '#6b7280' : '#41464d') : ['erroPost', 'superaquecido', 'semPost', 'semDisco'].indexOf(f) >= 0 ? '#ef4444' : '#facc15'; if (f !== 'desligado' && f !== 'desktop') animando = true; }
        const p = W(o.x, o.y), r = Math.max(3, Math.min(6, z * 0.05));
        ctx.beginPath(); ctx.arc(p.x + r * 2, p.y - r * 2, r, 0, 7); ctx.fillStyle = cor; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#111'; ctx.stroke();
      });
      ctx.restore();
      if (animando && !this._tRed) this._tRed = setTimeout(() => { this._tRed = null; if (window.MapView) MapView._redrawDirty = true; }, 300);
    },

    // ───────────────────────── guia ─────────────────────────
    abrirGuia() {
      garantirCss();
      let el = document.getElementById('pc-guia'); if (el) el.remove();
      el = document.createElement('div'); el.id = 'pc-guia';
      el.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9600;display:flex;align-items:center;justify-content:center;padding:16px';
      el.innerHTML = `<div style="background:var(--surface,#1e2128);color:var(--text,#e8eaed);border:1px solid var(--border,#3a3f4a);border-radius:10px;max-width:720px;width:100%;max-height:calc(100vh - 32px);overflow:auto;padding:14px 16px;font-size:13.5px;line-height:1.45">
        <div style="display:flex;align-items:center"><b style="font-size:16px">🖥️ Simulador de PC — como funciona</b><span style="flex:1"></span><button type="button" class="btn sm secondary" id="pc-guia-x">✕</button></div>
        <p><b>Objetos</b> (Objetos › Hardware / Montagem de PC): PC de mesa (gabinete montável), PC de escritório (gabinete de marca), PC de casa (minitorre com fonte em cima), Workstation, Notebook e Monitor. O gabinete troca no painel do PC (modelos de escritório com nomes fictícios, de casa…). Tomadas ficam em Elétrica.</p>
        <p><b>Energia</b>: o aparelho só tem energia com o <b>cabo de força</b> ligado numa <b>tomada</b>. Com a simulação elétrica do mapa ligada, a tomada precisa estar num circuito energizado (disjuntor ligado), e o consumo do PC/monitor entra na carga do circuito.</p>
        <p><b>Boot</b> (checkSystemFunctionality): tomada → cabo → fonte (chave I/O) → cabos ATX 24p e EPS 8p → placa-mãe. Só dá boot com <b>CPU, RAM e cooler</b>; peças incompatíveis (socket, DDR4×DDR5, fonte fraca, peça que não cabe) mostram o erro no POST. Sequência: POST → logo da marca fictícia → menu de dual boot (Vitral OS, Raiz OS, Pomar OS) → área de trabalho.</p>
        <p><b>Monitor</b>: precisa de energia e de um cabo de vídeo (HDMI/DisplayPort/VGA) numa saída <b>ativa</b>: as da placa de vídeo, ou as da placa-mãe quando a CPU tem vídeo integrado. Sem isso: "Sem Sinal" e LED âmbar; com imagem: LED azul.</p>
        <p><b>Montagem no 3D</b> (Modo Edição): clique no botão POWER, na chave da fonte, no vidro lateral (tira/recoloca), numa peça (com a tampa aberta ela vai para a mão) ou numa porta (o cabo vai para a mão). Peça na mão encaixa quando você <b>aponta para o lugar dela</b> (ponto verde; vermelho = não cabe). Cabo na mão encaixa numa porta compatível a ≤ 5 cm. Clique para confirmar; botão direito ou Esc cancela.</p>
        <p><b>Bancada</b>: escolhe as peças de cada encaixe (opções incompatíveis aparecem com ✖ e o motivo), liga/desliga cabos internos, mostra consumo, erros, avisos e a tabela de componentes (instalado / energia / vídeo).</p>
        <p><b>Cabos externos</b>: deitam sobre a mesa (raycast para baixo em cada ponto do cabo) e caem no chão ao passar da borda; são refeitos quando um aparelho é movido. Comprimento máximo por tipo (força 3 m, HDMI 5 m, DisplayPort 3 m, USB 5 m).</p>
        <p style="color:var(--text-dim,#aab)">Peças com números de mercado (out/2026): sockets IC-1/IC-2/OM-4/OM-5, DDR4/DDR5, placas de vídeo de várias gerações, fontes 80 Plus/ATX 3.1, NVMe Gen3–Gen5.</p></div>`;
      document.body.appendChild(el);
      el.addEventListener('click', (e) => { if (e.target === el || e.target.id === 'pc-guia-x') el.remove(); });
    },
  };
  window.PCSimUI = PCSimUI;
  // o botão antigo "📖 Descrição do simulador de hardware" (Configurações › Mapa) passa a abrir este guia
  window.HardwareDocs = { abrir: () => PCSimUI.abrirGuia() };
})();
