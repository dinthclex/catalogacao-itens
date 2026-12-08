/* js/janelas-ferramentas-3d.js — [344ª rodada] apoio comum das ferramentas novas do Ver em 3D (window.Ferr344): botões em ➕ › Ferramentas e
 * janelas flutuantes simples.
 *
 * Pedido (verbatim, 343ª): "No 'Ver em 3D': botão do cabeçalho 'Otimizações' deve ir para o botão '+' do lado direito › 'Ferramentas'." — as
 * ferramentas novas (🧊 Modo simples, 🗺️ Planta, 🧾 Campos dos dispositivos, 📦 Exportar cenário, 🐞 Painel de depuração) seguem a mesma regra:
 * nada de botão novo no cabeçalho.
 *
 * Causa: cada ferramenta nova repetia o mesmo trecho para entrar na grade de Ferramentas (embrulhar View3D._renderFerramentasPanel) e para
 * abrir uma janela arrastável.
 *
 * O que faz: Ferr344.botao({ id, html, titulo, aoClicar }) registra um botão que aparece na grade de ➕ › Ferramentas toda vez que ela é
 * desenhada; Ferr344.janela({ classe, titulo, sub, largura }) cria uma janela flutuante (cabeçalho arrastável, corpo, rodapé, ✕ e Esc) e
 * devolve { el, corpo, rod, fechar }. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const botoes = [];
  function pintar(V) {
    const grid = V._container && V._container.querySelector('#v3d-objcat-tab-content-ferramentas .v3d-ferr-grid'); if (!grid) return;
    botoes.forEach((b) => {
      if (grid.querySelector('[data-ferr344="' + b.id + '"]')) return;
      const o = document.createElement('button'); o.type = 'button'; o.className = 'v3d-ferr-btn v3d-ferr-344'; o.dataset.ferr344 = b.id; o.innerHTML = b.html; o.title = b.titulo || '';
      o.addEventListener('click', (e) => { e.stopPropagation(); try { document.exitPointerLock && document.exitPointerLock(); } catch (er) { /* ignora */ } try { b.aoClicar(); } catch (er) { console.warn('[Ferr344]', b.id, er); } });
      grid.appendChild(o);
    });
  }
  function instalar() {
    const V = window.View3D; if (!V || typeof V._renderFerramentasPanel !== 'function') return false; if (V._renderFerramentasPanel._ferr344) return true;
    const orig = V._renderFerramentasPanel;
    V._renderFerramentasPanel = function () { const r = orig.apply(this, arguments); try { pintar(this); } catch (e) { /* ignora */ } return r; };
    V._renderFerramentasPanel._ferr344 = true; if (orig._otim343) V._renderFerramentasPanel._otim343 = true;
    return true;
  }
  function botao(b) { if (!b || !b.id || botoes.some((x) => x.id === b.id)) return; botoes.push(b); try { if (window.View3D && View3D._container) pintar(View3D); } catch (e) { /* ignora */ } }
  function estilo() {
    if (document.getElementById('ferr344-css')) return; const s = document.createElement('style'); s.id = 'ferr344-css';
    s.textContent = '.jan344{position:fixed;left:50%;top:8%;transform:translateX(-50%);z-index:10060;max-height:86vh;display:flex;flex-direction:column;background:var(--bg-elev-1,#1f242b);color:var(--text,#e6e9ee);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 14px 40px rgba(0,0,0,.45);font-size:13px}'
      + '.jan344 .jCab{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid var(--border,#3a4250);cursor:move;user-select:none}.jan344 .jSub{font-size:12px;color:var(--text-dim,#9aa4b2)}'
      + '.jan344 .jCorpo{padding:10px 12px;overflow:auto}.jan344 .jRod{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:8px 12px;border-top:1px solid var(--border,#3a4250)}'
      + '.jan344 table{width:100%;border-collapse:collapse;font-size:12px}.jan344 th,.jan344 td{border-bottom:1px solid var(--border,#3a4250);padding:3px 6px;text-align:left}.jan344 td.n,.jan344 th.n{text-align:right;font-variant-numeric:tabular-nums}'
      + '.jan344 .jLinha{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0}.jan344 .jDica{font-size:12px;color:var(--text-dim,#9aa4b2)}.jan344 h4{margin:10px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-dim,#9aa4b2)}'
      + '.jan344 input[type=text],.jan344 input[type=number],.jan344 select{background:var(--bg,#171a1f);color:inherit;border:1px solid var(--border,#3a4250);border-radius:5px;padding:3px 6px;font:inherit}.jan344 input[type=number]{width:74px}';
    document.head.appendChild(s);
  }
  function janela(o) {
    estilo(); o = o || {};
    document.querySelectorAll('.jan344.' + (o.classe || 'x')).forEach((x) => x.remove());
    const el = document.createElement('div'); el.className = 'jan344 ' + (o.classe || ''); el.setAttribute('role', 'dialog'); el.style.width = 'min(' + (o.largura || 720) + 'px,94vw)';
    el.innerHTML = '<div class="jCab"><b></b><span class="jSub"></span><span style="flex:1"></span><button type="button" class="icon-btn sm" data-a="fechar" title="Fechar">✕</button></div><div class="jCorpo"></div><div class="jRod"></div>';
    el.querySelector('.jCab b').textContent = o.titulo || ''; el.querySelector('.jSub').textContent = o.sub || '';
    const fechar = () => { document.removeEventListener('keydown', tecla, true); el.remove(); try { o.aoFechar && o.aoFechar(); } catch (e) { /* ignora */ } };
    const tecla = (e) => { if (e.key === 'Escape' && el.isConnected && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) { e.stopPropagation(); fechar(); } };
    el.querySelector('[data-a="fechar"]').addEventListener('click', fechar); document.addEventListener('keydown', tecla, true);
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    const cab = el.querySelector('.jCab'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; el.style.transform = 'none'; el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; el.style.left = Math.max(0, Math.min(window.innerWidth - 80, e.clientX - arr.dx)) + 'px'; el.style.top = Math.max(0, Math.min(window.innerHeight - 40, e.clientY - arr.dy)) + 'px'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    document.body.appendChild(el);
    return { el, corpo: el.querySelector('.jCorpo'), rod: el.querySelector('.jRod'), fechar };
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo, ms) => { try { window.Utils && Utils.toast && Utils.toast(t, { type: tipo || 'info', duration: ms || 3200 }); } catch (e) { /* ignora */ } };
  function baixar(nome, texto, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo || 'text/plain;charset=utf-8' })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  window.Ferr344 = { botao, janela, esc, toast, baixar, _botoes: botoes };
  let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 200) clearInterval(iv); }, 300);
})();
