/* ruidario/ruidario-docs.js — [222ª] Documentação do sintetizador de sons / efeitos sonoros (window.RuidarioDocs).
 *
 * Pedido: "Faça uma documentação também sobre o nosso sintetizador de sons/efeitos de som e deixe um botão para acessar esta documentação."
 * Botões: 📖 no painel 🔊 Som do "Ver em 3D", na aba 📖 do Ruidário (app, PCs e página à parte) e em Configurações 3D › 🔊 Som.
 * Os ▶ da documentação tocam o som de verdade (no app: com o AudioSynthesizer; fora dele: com o Sfxr/AudioKit).
 */
(function (raiz) {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ouvir = (id, rot) => `<button type="button" class="rdo-btn btn sm secondary" data-ouvir="${id}" title="Ouvir">▶ ${esc(rot || 'ouvir')}</button>`;
  const GERADORES_APP = [
    ['clique', 'Clique de interruptor/porta', 'Senoide com rampa exponencial de frequência 300 → 150 Hz em 50 ms; volume A·e^(−t/τ), τ = dur/4.', 'interruptores, portas'],
    ['bip', 'Bip do POST', 'Senoide pura de 800 Hz por exatamente 0,15 s (ataque e soltura de 4 ms para não estalar).', 'computadores'],
    ['sirene', 'Sirene', 'f(t) = 900 + 300·tri(t/T): LFO triangular somado à frequência, varrendo 600 ↔ 1200 Hz.', 'alarmes'],
    ['ventoinha', 'Ventoinha', 'Zumbido das pás (rpm/60 × 7 pás) + ruído rosa em passa-faixa 200 + 600·carga Hz; a carga sobe o rpm.', 'PCs ligados'],
    ['chuva', 'Chuva', '3 camadas: "chiado" de ruído branco (passa-alta + passa-baixa), "corpo" de ruído rosa grave e GOTAS (senoides de 8–20 ms com a altura caindo, sorteadas ao acaso — processo de Poisson). Os laços de ruído têm durações diferentes (7,3 s, 11,9 s) e emendas com crossfade de potência constante, e a intensidade "respira" por passeio aleatório: não há repetição perceptível.', 'clima'],
    ['vento', 'Vento', 'Ruído marrom em passa-baixa ressonante com rajadas (LFOs lentos no filtro e no volume).', 'clima'],
    ['trovao', 'Trovão', 'Estalo de ruído + ronco grave longo com rajadas.', 'clima'],
    ['zumbido', 'Insetos', 'Duas serras desafinadas (560 e 593 Hz → batimento de 33 Hz) com vibrato de 7 Hz num passa-faixa.', 'lâmpadas'],
    ['maquina', 'Máquinas', 'Ronco de motor (serra 60 Hz + senoide 120 Hz) com ruído de ar grave; o switch de rede vira um chiado agudo.', 'chiller, switches'],
    ['ovelha', 'Voz da Ovelha', '"Bé-é": serra com vibrato de 11 Hz num formante de 1,3 kHz, 2–3 sílabas.', 'mascote'],
    ['urso', 'Voz do Urso', '"Hm" grave e curto.', 'mascote'],
  ];
  function html(opc) {
    const S = raiz.Sfxr, emb = opc && opc.embutido;
    const params = S ? Object.keys(S.PARAMS).map((k) => { const d = S.PARAMS[k]; return `<tr><td><b>${esc(d[0])}</b></td><td>${esc(d[4])}</td><td>${d[1]} … ${d[2]}</td><td>${esc(d[5])}</td></tr>`; }).join('') : '';
    return `${emb ? '' : '<h2 style="margin-top:0">🔊 Som do app e Ruidário — documentação</h2>'}
<p>Todo o som do app é <b>sintetizado na hora</b> com a Web Audio API — não há arquivos de áudio. Isso economiza espaço, funciona sem internet e aberto direto do arquivo (file:///), e deixa cada som variar com o que acontece no cenário. São três camadas:</p>
<table><tr><th>Camada</th><th>Arquivo</th><th>O que faz</th></tr>
<tr><td>Síntese procedural do cenário</td><td><code>js/core/AudioSynthesizer.js</code></td><td>Geradores dos sons do 3D (cliques, bips, sirene, ventoinhas, chuva, vento, trovão, insetos, máquinas, vozes). Cada um recebe (contexto, destino, opções).</td></tr>
<tr><td>Ecossistema de som 3D</td><td><code>js/core/AudioManager.js</code></td><td>Som espacial (THREE.PositionalAudio: cai 6 dB a cada vez que a distância dobra), categorias com volume próprio, ambiente que segue o clima, culling acústico, painel 🔊 Som.</td></tr>
<tr><td>Motor e estúdio (Ruidário)</td><td><code>ruidario/sfxr.js</code>, <code>ruidario/audiokit.js</code>, <code>ruidario/ruidario-ui.js</code></td><td>Gerador de efeitos no estilo sfxr/Bfxr, sintetizadores, efeitos e transporte no estilo Tone.js, sons com sprite/pool/fade no estilo howler.js, e a interface do Ruidário.</td></tr></table>

<h3>1. Sons do cenário (AudioSynthesizer)</h3>
<table><tr><th>Som</th><th>Como é feito</th><th>Usado em</th><th></th></tr>${GERADORES_APP.map((g) => `<tr><td><b>${esc(g[1])}</b></td><td>${esc(g[2])}</td><td>${esc(g[3])}</td><td>${ouvir('app:' + g[0])}</td></tr>`).join('')}</table>
<p>Ruídos: branco (x = sorteio −1…1), rosa (filtro de Paul Kellet, −3 dB/oitava) e marrom (y = 0,98·y + 0,02·x, −6 dB/oitava). Sons contínuos devolvem um "handle" com <code>parar()</code> (fade de 40 ms, desliga e desconecta todos os nós).</p>

<h3>2. Ecossistema de som 3D (AudioManager)</h3>
<ul><li><b>Um só AudioContext</b> (criado no 1º clique/tecla — regra de autoplay dos navegadores) e um só ouvinte preso à câmera.</li>
<li><b>Categorias</b> com volume e mudo próprios: ambiente, interruptores e portas, computadores, máquinas, alarmes, insetos, personagens, transporte e <b>sintetizador</b> (o Ruidário e os efeitos dos scripts).</li>
<li><b>Robustez (222ª):</b> limitador mestre (nada estoura, mesmo com muitos sons juntos); o áudio volta sozinho quando o navegador o suspende (aba escondida, fone desconectado, celular) — cada gesto tenta retomar, não só o primeiro; limite de sons pontuais simultâneos; erros de som nunca travam o app.</li>
<li><b>Culling acústico</b> a cada 250 ms: fonte contínua fora da vista e a mais de 4 m, ou longe demais, para e se desconecta; volta sozinha.</li>
<li><b>Ambiente</b>: chuva e vento seguem o clima com transição de 4 s; dentro de um cômodo coberto o som de fora fica abafado (passa-baixa de 700 Hz). A chuva continua viva por 20 s no volume mínimo quando para (sem "recomeço" se voltar logo).</li></ul>

<h3>3. Gerador de efeitos (estilo sfxr / Bfxr)</h3>
<p>Cada efeito é um conjunto de ~28 números; o gerador calcula as amostras a 44,1 kHz (8× superamostragem). O algoritmo é o clássico do sfxr (DrPetter, 2007), base do Bfxr e do jsfxr:</p>
<ol><li>Período da onda = 100 / (frequência² + 0,001) amostras; multiplicado a cada amostra pelo <i>deslize</i> 1 − rampa³·0,01, que também acelera.</li>
<li>Vibrato senoidal, arpejo (um salto de altura depois de um tempo), ciclo da quadrada que desliza.</li>
<li>Onda: quadrada, serra, senoide, ruído e as do Bfxr (triângulo, breaker, tangente, assobio, ruído rosa, ruído de bits LFSR).</li>
<li>Filtro passa-baixa ressonante e passa-alta (com deslize), flanger (soma com cópia atrasada até 1023 amostras).</li>
<li>Envelope ataque → sustentação (com "soco") → decaimento; repetição reinicia a frequência (sirenes, metralhadora).</li>
<li>Bfxr: harmônicos, compressão (|s|^c), bit crush; limitador suave (tanh) na saída.</li></ol>
<p>Presets: ${S ? S.PRESETS.map((p) => ouvir('sfxr:' + p.id, p.rot)).join(' ') : ''}</p>
<table><tr><th>Parâmetro</th><th>Grupo</th><th>Faixa</th><th>O que faz</th></tr>${params}</table>

<h3>4. AudioKit (ideias do Tone.js e do howler.js)</h3>
<table><tr><th>Recurso</th><th>Como usar</th></tr>
<tr><td>Sintetizador (Tone.js)</td><td><code>new AudioKit.Synth({ onda: 'fm', env: {a:0.01,d:0.2,s:0.5,r:0.4}, filtro: {tipo:'lowpass', freq:1200, q:2, env:2} }).connect(AudioKit.saida()).tocar('C4', '8n')</code> · ondas seno, triângulo, quadrada, serra, FM, AM, PWM · <code>PolySynth</code> (roubo de voz), <code>NoiseSynth</code>, <code>MembraneSynth</code> (bumbo), <code>MetalSynth</code> (prato)</td></tr>
<tr><td>Efeitos (Tone.js)</td><td><code>AudioKit.cadeia([new AudioKit.Reverb({decay:2}), new AudioKit.FeedbackDelay({tempo:'8n'})], AudioKit.saida())</code> · Reverb (resposta ao impulso gerada), eco, eco pingue-pongue, distorção, bit crusher, chorus, phaser, tremolo, autofiltro, compressor, filtro, EQ3 — todos com <code>wet()</code></td></tr>
<tr><td>Tempo (Tone.js)</td><td><code>AudioKit.Transport.bpm = 120; new AudioKit.Sequence((t, nota) => synth.tocar(nota, '16n', t), ['C4', null, 'E4', 'G4'], '8n').iniciar(); AudioKit.Transport.iniciar()</code> — agendamento antecipado ("A Tale of Two Clocks"): um relógio de 25 ms agenda 100 ms à frente no relógio do áudio.</td></tr>
<tr><td>Sons (howler.js)</td><td><code>const s = new AudioKit.Som({ fonte: { sfxr: Sfxr.presetDe('moeda') }, sprite: { a: [0, 200] }, pool: 4 }); const id = s.play(); s.fade(1, 0, 800, id); s.rate(1.5); s.pan(-0.5); s.pos(x, y, z); s.on('end', fn)</code> · fontes: sfxr, AudioBuffer, gerador ou URL (só em http); cache; destrava sozinho; auto-suspend do contexto próprio após 30 s.</td></tr>
<tr><td>Render e WAV</td><td><code>AudioKit.renderizar(seg, (ctx, destino) => { … }).then((b) => AudioKit.baixar(AudioKit.wav(b), 'som.wav'))</code> (OfflineAudioContext)</td></tr></table>

<h3>5. Ruidário (o estúdio)</h3>
<ul><li><b>🎛️ Gerador</b>: presets (moeda, laser, explosão, power-up, dano, pulo, bip, clique, sino, aleatório), 🧬 mutar, 10 formas de onda, todos os parâmetros, forma de onda desenhada, WAV, código <code>rdo1:…</code> para copiar/colar.</li>
<li><b>🎹 Sintetizador</b>: oscilador, ADSR, filtro com envelope, portamento, 10 efeitos em série, teclado na tela e no computador (A W S E D F T G Y H U J K O L P; Z/X = oitava). <b>⏺ Gravação</b>: grava as notas tocadas (com o tempo de cada uma) e exporta em WAV (renderizado com os ajustes atuais), MIDI (.mid) ou JSON; ▶ Ouvir toca de novo.</li>
<li><b>🥁 Sequenciador</b>: 16 passos × 6 trilhas (bumbo, caixa, chimbal, baixo, melodia, efeito), BPM, padrão aleatório, WAV.</li>
<li><b>📦 Banco</b>: sons salvos neste navegador, várias vozes do mesmo som (pool), pausar/retomar, fade, velocidade, pan, loop, tocar tudo como um <i>sprite</i>.</li>
<li><b>Onde abrir</b>: painel 🔊 Som do "Ver em 3D" (🎛️ Ruidário), Configurações 3D › 🔊 Som, o programa <b>Ruidário</b> nos PCs simulados (Vitral, Raiz e Pomar OS) e a página à parte <code>ruidario/index.html</code> (a pasta funciona sozinha, copiada para qualquer lugar).</li></ul>

<h3>6. Nos scripts do app</h3>
<pre>// no objeto (som 3D, sai da posição dele):
este.efeito('moeda');            // preset do Ruidário: moeda, laser, explosao, powerup, dano, pulo, bip, clique, sino
este.efeito('rdo1:{…}');         // um som feito no Gerador (📋 Copiar código)
este.efeito('banco:Meu som');    // um som salvo no 📦 Banco deste navegador
este.som(880, 0.2);              // bip simples (freq, segundos)</pre>
<h3>Limites</h3>
<ul><li>Os navegadores só liberam som depois de um clique ou tecla na página.</li><li>Aberto como arquivo (file:///) o app não lê arquivos de áudio — por isso tudo é sintetizado; a fonte <code>url</code> do AudioKit só vale em http/https.</li><li>Tone.js e howler.js não são carregados: o AudioKit reimplementa as ideias deles (sem dependências, offline).</li></ul>`;
  }
  /** Liga os botões ▶ de um container com a documentação. */
  function ligar(el) {
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ouvir]'); if (!b) return; const id = b.dataset.ouvir;
      const AK = raiz.AudioKit; if (AK) AK.destravar();
      if (id.indexOf('sfxr:') === 0) { if (AK && raiz.Sfxr) AK.tocarSfxr(raiz.Sfxr.presetDe(id.slice(5), 1)); return; }
      const k = id.slice(4), SY = raiz.AudioSynthesizer, AM = raiz.UnifiedAudioManager;
      if (SY && AM && AM.pronto && (AM.pronto() || AM.ctx)) {
        const ctx = AM.ctx, d = (c) => AM.destino(c);
        try {
          if (k === 'clique') SY.clique(ctx, d('efeitos'), { forca: 0.8 }); else if (k === 'bip') SY.bip(ctx, d('pc'), {});
          else if (k === 'ovelha' || k === 'urso') SY.voz(ctx, d('personagens'), k, { humor: 0.8 });
          else if (k === 'trovao') SY.trovao(ctx, d('ambiente'), { atraso: 0.05 });
          else if (SY[k]) { const h = SY[k](ctx, d(k === 'sirene' ? 'alarmes' : k === 'ventoinha' ? 'pc' : k === 'maquina' ? 'maquinas' : k === 'zumbido' ? 'insetos' : 'ambiente'), { vol: k === 'zumbido' ? 0.08 : 0.35, carga: 0.6 }); setTimeout(() => h && h.parar && h.parar(), k === 'chuva' || k === 'vento' ? 5000 : 2500); }
        } catch (er) { /* ignora */ }
      } else if (AK && raiz.Sfxr) { const mapa = { clique: 'clique', bip: 'bip', sirene: 'powerup', trovao: 'explosao' }; AK.tocarSfxr(raiz.Sfxr.presetDe(mapa[k] || 'bip', 3)); }
    });
  }
  /** Janela modal da documentação dentro do app. */
  function abrir() {
    document.getElementById('rdo-doc-modal')?.remove();
    const m = document.createElement('div'); m.id = 'rdo-doc-modal'; m.className = 'modal-backdrop'; m.style.zIndex = '10004';
    m.innerHTML = `<div class="modal-sheet" style="max-width:900px;max-height:88vh;overflow:auto"><div style="position:sticky;top:-16px;z-index:2;background:var(--bg-elev);margin:-16px -16px 0;padding:12px 16px 8px;display:flex;align-items:center;gap:8px;justify-content:space-between"><b>🔊 Som — documentação</b><span style="display:flex;gap:6px"><button type="button" class="btn sm secondary" id="rdo-doc-ruidario">🎛️ Abrir o Ruidário</button><button type="button" class="icon-btn sm" id="rdo-doc-fechar" title="Fechar">✕</button></span></div><div class="rdo-doc-app" style="line-height:1.5;font-size:13px">${html({})}</div></div>`;
    document.body.appendChild(m);
    const st = document.getElementById('rdo-doc-css') || document.createElement('style'); st.id = 'rdo-doc-css'; st.textContent = '.rdo-doc-app table{border-collapse:collapse;width:100%;font-size:12px;margin:6px 0}.rdo-doc-app td,.rdo-doc-app th{border:1px solid var(--border);padding:3px 6px;text-align:left;vertical-align:top}.rdo-doc-app pre{background:rgba(0,0,0,.25);padding:8px;border-radius:7px;overflow:auto}.rdo-doc-app code{background:rgba(255,255,255,.07);padding:0 3px;border-radius:3px}'; document.head.appendChild(st);
    const fechar = () => m.remove();
    m.querySelector('#rdo-doc-fechar').onclick = fechar; m.addEventListener('pointerdown', (e) => { if (e.target === m) fechar(); });
    m.querySelector('#rdo-doc-ruidario').onclick = () => { fechar(); if (raiz.Ruidario) raiz.Ruidario.abrirJanela(); };
    ligar(m); return m;
  }
  raiz.RuidarioDocs = { html, ligar, abrir, GERADORES_APP };
})(typeof window !== 'undefined' ? window : globalThis);
