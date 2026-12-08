/* js/barras-editor-2d.js — [335ª] editor do CABEÇALHO e do RODAPÉ do mapa 2D (window.BarrasEditor335).
 *
 * Pedido (332ª, item do rodapé): "...uma seção nas configurações 2D para controlar o conteúdo e a posição do rodapé e do cabeçalho, com uma
 * janela interativa." (pendente desde a 332ª; a 334ª pediu para finalizar tudo).
 *
 *   • Configurações 2D › "🧩 Cabeçalho e rodapé" › "Editar…" abre uma janela arrastável com cada botão/campo das barras, por lugar:
 *     Cabeçalho — linha 1 e linha 2; Rodapé — esquerda, navegação e direita. Para cada um: mostrar/ocultar, ↑/↓ (ordem), e "Lugar" (levar
 *     para outra barra). As mudanças valem na hora e ficam guardadas no navegador (localStorage 'barras2d335').
 *   • Passar o cursor numa linha da janela destaca o botão na barra (contorno amarelo). "Restaurar o padrão" volta tudo como era.
 *   • As barras são refeitas pelo app de vez em quando (troca de ferramenta, de mapa): o arranjo é reaplicado sozinho.
 * Só move/esconde; os botões continuam os mesmos (atalhos e funções intactos). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const LS = 'barras2d335';
  const LUGARES = [['#tbm-row0', 'Cabeçalho — linha 1'], ['#tbm-row1', 'Cabeçalho — linha 2'], ['.bbm-row-left', 'Rodapé — esquerda'], ['.bbm-row-nav', 'Rodapé — navegação'], ['.bbm-row-right', 'Rodapé — direita']];
  const CURTO = { '#tbm-row0': 'Cabeç. 1', '#tbm-row1': 'Cabeç. 2', '.bbm-row-left': 'Rodapé esq.', '.bbm-row-nav': 'Rodapé nav.', '.bbm-row-right': 'Rodapé dir.' };
  const ler = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } };
  const gravar = (c) => { try { localStorage.setItem(LS, JSON.stringify(c)); } catch (e) { /* ignora */ } };
  /* filhos sem id (ex.: o botão Salvar e o indicador "Salvo", que só têm classe) ganham um id estável a partir da 1ª classe, para poderem
     ser escondidos/movidos e lembrados */
  const garantirIds = (c) => { [...c.el.children].forEach((x) => { if (x.id) return; const k = (x.className && typeof x.className === 'string' ? x.className.split(/\s+/)[0] : ''); if (!k || /^(topbar-mapa-sep|bbm-unit-dropdown)/.test(k)) return; const id = 'be335-' + k; if (!document.getElementById(id)) x.id = id; }); return c; };
  const conts = () => LUGARES.map(([sel, nome]) => ({ sel, nome, el: document.querySelector(sel) })).filter((c) => c.el).map(garantirIds);
  const nomeDe = (el) => { const t = (el.title || el.getAttribute('aria-label') || el.textContent || el.id || '').replace(/\s+/g, ' ').trim(); return t.length > 60 ? t.slice(0, 58) + '…' : t; };
  const itens = () => { const out = []; conts().forEach((c) => [...c.el.children].forEach((el) => { if (el.id && !/^bbm-unit-dropdown/.test(el.id)) out.push({ el, id: el.id, cont: c }); })); return out; };
  let aplicando = false;
  function aplicar() {
    const cfg = ler(); if (!Object.keys(cfg).length) return; aplicando = true;
    try {
      const cs = conts(), porSel = new Map(cs.map((c) => [c.sel, c.el]));
      Object.keys(cfg).forEach((id) => {
        const el = document.getElementById(id), c = cfg[id]; if (!el || !c) return;
        if (c.para && porSel.get(c.para) && el.parentElement !== porSel.get(c.para)) { if (!el._be335Orig) el._be335Orig = { pai: el.parentElement, prox: el.nextElementSibling }; porSel.get(c.para).appendChild(el); }
        el.style.display = c.oculto ? 'none' : (el.dataset.disp335 != null ? el.dataset.disp335 : el.style.display === 'none' ? '' : el.style.display);
        el.style.order = c.ordem != null ? String(c.ordem) : '';
      });
    } finally { aplicando = false; }
  }
  /* reaplica quando as barras são refeitas */
  const vistos = new WeakSet();
  setInterval(() => { conts().forEach((c) => { if (vistos.has(c.el)) return; vistos.add(c.el); new MutationObserver(() => { if (!aplicando) queueMicrotask(aplicar); }).observe(c.el, { childList: true }); }); aplicar(); }, 900);

  let jan = null;
  function abrir() {
    if (jan) { jan.remove(); jan = null; }
    jan = document.createElement('div'); jan.className = 'be335';
    jan.style.cssText = 'position:fixed;right:24px;top:80px;z-index:100003;width:420px;max-height:75vh;display:flex;flex-direction:column;background:var(--bg-elev,#1b2230);color:var(--text,#e2e8f0);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.55);font:13px system-ui';
    jan.innerHTML = '<div class="be-cab" style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--border,#3a4250);cursor:move"><b style="flex:1">🧩 Cabeçalho e rodapé do mapa 2D</b><button type="button" class="btn secondary sm be-reset">Restaurar o padrão</button><button type="button" class="icon-btn sm be-x">✕</button></div><div class="be-corpo" style="overflow:auto;padding:6px 10px"></div><div style="padding:6px 10px;font-size:11.5px;opacity:.75;border-top:1px solid var(--border,#3a4250)">Passe o cursor numa linha para ver o botão na barra. ↑/↓ mudam a ordem; "Lugar" leva o botão para outra barra.</div>';
    document.body.appendChild(jan);
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(jan, jan.querySelector('.be-cab')); } catch (e) { /* ignora */ }
    jan.querySelector('.be-x').onclick = () => { jan.remove(); jan = null; };
    jan.querySelector('.be-reset').onclick = () => {
      gravar({});
      itens().forEach((it) => { const el = it.el, o = el._be335Orig; el.style.order = ''; if (el.style.display === 'none') el.style.display = el.dataset.disp335 || ''; if (o && o.pai && o.pai.isConnected) { if (o.prox && o.prox.parentElement === o.pai) o.pai.insertBefore(el, o.prox); else o.pai.appendChild(el); } delete el._be335Orig; });
      try { Utils.toast('🧩 Cabeçalho e rodapé: arranjo de fábrica.', { duration: 2000 }); } catch (e) { /* ignora */ } render(); };
    render();
  }
  function render() {
    if (!jan) return; const corpo = jan.querySelector('.be-corpo'), cfg = ler(), cs = conts();
    const lugarOpts = (sel) => LUGARES.map(([s, n]) => '<option value="' + s + '"' + (s === sel ? ' selected' : '') + '>' + CURTO[s] + '</option>').join('');
    corpo.innerHTML = cs.map((c) => {
      const filhos = [...c.el.children].filter((el) => el.id).sort((a, b) => (+a.style.order || 0) - (+b.style.order || 0));
      return '<div style="font-weight:700;margin:8px 0 4px">' + c.nome + '</div>' + filhos.map((el) => { const k = cfg[el.id] || {}; return '<div class="be-it" data-id="' + el.id + '" style="display:flex;align-items:center;gap:6px;padding:3px 4px;border-radius:6px">'
        + '<input type="checkbox" class="be-vis"' + (k.oculto ? '' : ' checked') + ' title="Mostrar"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + (el.id) + '">' + nomeDe(el).replace(/</g, '&lt;') + '</span>'
        + '<button type="button" class="icon-btn sm be-up" title="Para a esquerda">↑</button><button type="button" class="icon-btn sm be-dn" title="Para a direita">↓</button>'
        + '<select class="be-lugar" title="Lugar: em qual barra o botão fica" style="width:104px;flex:none;font-size:12px;padding:2px 4px;height:26px;min-height:0">' + lugarOpts(c.sel) + '</select></div>'; }).join('');
    }).join('');
    corpo.querySelectorAll('.be-it').forEach((row) => {
      const id = row.dataset.id, el = () => document.getElementById(id);
      row.addEventListener('mouseenter', () => { const e = el(); if (e) { e.style.outline = '2px solid #facc15'; e.style.outlineOffset = '2px'; } row.style.background = 'rgba(250,204,21,.12)'; });
      row.addEventListener('mouseleave', () => { const e = el(); if (e) e.style.outline = ''; row.style.background = ''; });
      const mudar = (patch) => { const c = ler(); c[id] = Object.assign({}, c[id] || {}, patch); gravar(c); aplicar(); };
      row.querySelector('.be-vis').onchange = (e) => { const x = el(); if (x && !e.target.checked) x.dataset.disp335 = x.style.display || ''; mudar({ oculto: !e.target.checked }); };
      const mover = (dir) => {
        const e = el(); if (!e) return; const pai = e.parentElement, irmaos = [...pai.children].filter((x) => x.id && x.style.display !== 'none' || x.id === id);
        irmaos.sort((a, b) => (+a.style.order || 0) - (+b.style.order || 0) || [...pai.children].indexOf(a) - [...pai.children].indexOf(b));
        const c = ler(); irmaos.forEach((x, i) => { c[x.id] = Object.assign({}, c[x.id] || {}, { ordem: i * 10 }); });
        const i = irmaos.findIndex((x) => x.id === id), j = i + dir; if (j < 0 || j >= irmaos.length) { gravar(c); return; }
        c[id].ordem = j * 10; c[irmaos[j].id].ordem = i * 10; gravar(c); aplicar(); render();
      };
      row.querySelector('.be-up').onclick = () => mover(-1); row.querySelector('.be-dn').onclick = () => mover(1);
      row.querySelector('.be-lugar').onchange = (e) => { mudar({ para: e.target.value }); render(); };
    });
  }
  /* seção nas Configurações 2D (junto da seção "📝 Texto") */
  setInterval(() => {
    const ref = document.getElementById('mc-txt-brilho'); if (!ref || document.getElementById('be335-sec')) return;
    const lab = ref.closest('label'); if (!lab) return;
    const sec = document.createElement('div'); sec.id = 'be335-sec';
    sec.innerHTML = '<h5 class="mc-subtitulo" style="margin-top:12px">🧩 Cabeçalho e rodapé</h5><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button type="button" class="btn secondary sm" id="be335-abrir">Editar o cabeçalho e o rodapé…</button><span style="font-size:12px;opacity:.75">mostrar/ocultar, ordem e lugar de cada botão — vale na hora</span></div>';
    const hover = document.getElementById('mc-hover-contraste'), depois = (hover && hover.closest('label')) || lab;
    depois.parentNode.insertBefore(sec, depois.nextSibling);
    sec.querySelector('#be335-abrir').onclick = (e) => { e.preventDefault(); abrir(); };
  }, 700);
  window.BarrasEditor335 = { abrir, aplicar, ler };
})();
