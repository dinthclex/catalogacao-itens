/* js/vanishcam-foto.js — tela do VanishCam aberta a partir de uma foto/câmera do mapa (window.VanishCamFoto).
 *
 * [302ª] MOVIDO de js/mapview.js (MapView._openVanishCamScreen e os 2 auxiliares) — pedido verbatim: "Ao desativar a
 * 'Planta baixa', não deveria impossibilitar o acesso ao 'Fotos' ('Mapa'->'Fotos')." As Fotos do ambiente abrem o
 * VanishCam ("📐 linhas de referência") e isso morava dentro do MapView (Planta baixa); numa versão sem ela o botão
 * quebrava. Agora é do módulo 'vanishcam' (js/modulos-app.js) e recebe o mapa por parâmetro; MapView e
 * AmbientePhotos só chamam VanishCamFoto.abrir(photoId, map). Código e textos idênticos aos de antes.
 */
(function () {
  'use strict';
  const VanishCamFoto = {
    _vanishCamLastPhotoId: null,
    _vanishCamProjetos: {},   // [312ª] último projeto salvo por foto nesta sessão (só informativo; a fonte é a própria foto)

  async abrir(photoId, map) {
    map = map || (await DB.getOrCreateSingleMap());
    if (document.getElementById('vanishcam-screen-overlay')) return;
    const el = document.createElement('div');
    el.id = 'vanishcam-screen-overlay';
    el.className = 'vanishcam-screen-overlay';
    el.innerHTML = `
      <div class="vanishcam-screen-topbar">
        <span class="vanishcam-screen-title">📐 vanishCam — definição da câmera por linhas de referência</span>
        <span class="vanishcam-screen-status" id="vanishcam-screen-status"></span>
        <button type="button" class="btn sm" id="vanishcam-screen-concluir" title="Salvar os parâmetros de câmera calculados no vanishCam nesta foto e fechar">✅ Concluir</button>
        <button type="button" class="btn secondary sm" id="vanishcam-screen-cancelar" title="Fechar sem salvar">✖ Cancelar</button>
      </div>
      <div class="vanishcam-screen-container" id="vanishcam-screen-container"></div>
    `;
    document.body.appendChild(el);
    const container = el.querySelector('#vanishcam-screen-container');
    const statusEl = el.querySelector('#vanishcam-screen-status');
    const fechar = () => {
      try { vanishCamUnmount(); } catch (e) { console.warn('[vanishCam] falha ao desmontar:', e); }
      el.remove();
    };
    el.querySelector('#vanishcam-screen-cancelar').onclick = fechar;
    // pasta 'vanishcam' não encontrada (ou vazia) na raiz do projeto — a
    // tag <script src="vendor/vanishcam/js/embed-api.js"> de index.html deu 404 e
    // `vanishCamMount` nunca chegou a existir. Mostra o aviso já aqui, sem
    // sequer tentar montar (não há o que tentar).
    try {
      if (typeof vanishCamMount !== 'function') {
        throw new Error("A pasta 'vanishcam' não foi encontrada em vendor/ (ou está vazia) — vendor/vanishcam/js/embed-api.js não carregou.");
      }
    } catch (e) {
      console.warn('[vanishCam] indisponível:', e);
      el.querySelector('.vanishcam-screen-topbar')?.remove();
      container.innerHTML = this._vanishCamAvisoNaoEncontradoHTML(this._vanishCamClassificarErro(e));
      container.querySelector('#vanishcam-aviso-voltar').onclick = fechar;
      return;
    }
    // "No contêiner dela (a janela) deve ter uma botão para concluir. Ao
    // clicar neste botão de confirmação, as informações da câmera são
    // guardadas e a janela fecha." — ATUALIZADO (09/09/2026), pedido
    // verbatim: "Elimine a restrição de 'marque pelo menos 2 pontos de
    // fuga antes de concluir'." — salva o que `vanishCamGetCamProps()`
    // devolver (inclusive `null`, se ainda não há calibração válida — os
    // mesmos casos em que o painel do próprio vanishCam mostra "—") e
    // SEMPRE fecha a janela, sem bloquear.
    el.querySelector('#vanishcam-screen-concluir').onclick = async () => {
      let props = null;
      try { props = vanishCamGetCamProps(); } catch (e) { console.warn('[vanishCam] falha ao ler os parâmetros da câmera:', e); }
      try {
        // NOVO (09/09/2026) — mesmo campo de sempre (`mapaVanishCam`, ver
        // js/view3d.js _fotoCamFovFor e js/mapview.js _refreshFotosNoMapa):
        // "Todo o JSON gerado deve ser colocado junto no bundle de
        // informações do orb de câmera."
        // [22/09/2026] MUDADO — `CameraPin.save` cobre Câmera nova E linha
        // legada (o FIELD_MAP interno já traduz `mapaVanishCam`/
        // `mapaVanishCamDefinidoEm`, ver js/objecttypes/camera.js).
        /* [312ª] pedido verbatim: "Certifique-se de que o que é feito no vanishCam é guardado junto com as informações daquela foto
           específica, pois cada foto tem suas informações, incluindo as do vanishCam." — além dos parâmetros da câmera (mapaVanishCam),
           guarda o PROJETO inteiro do vanishCam desta foto (pontos de fuga, eixos, retângulo, ponto principal, origem, distância de
           referência, opções, zoom) em `mapaVanishCamProjeto`, sem a imagem (a imagem é a própria foto). Ao reabrir ESTA foto — mesmo
           depois de abrir outras ou de recarregar o app — tudo volta como estava. */
        let projeto = null;
        try { if (typeof serializeProject === 'function') { projeto = serializeProject(); if (projeto) { projeto = JSON.parse(JSON.stringify(projeto)); delete projeto.imageDataURL; projeto.fotoId = photoId; projeto.salvoEm = DB.nowISO(); } } } catch (e) { console.warn('[vanishCam] falha ao ler o projeto:', e); projeto = null; }
        const patch312 = { mapaVanishCam: props, mapaVanishCamDefinidoEm: DB.nowISO() }; if (projeto) patch312.mapaVanishCamProjeto = projeto;
        const salvo = await CameraPin.save(map, photoId, patch312);
        this._vanishCamProjetos[photoId] = projeto;
        if (!salvo) throw new Error('Foto/Câmera não encontrada.');
        EventLog?.log?.('Câmera definida por linhas de referência (vanishCam) para uma foto do mapa.', { tipo: 'ok' });
        Utils.toast?.('✅ Câmera salva.', { type: 'ok' });
      } catch (e) {
        console.warn('[FotoPin] falha ao salvar os parâmetros do vanishCam:', e);
        if (statusEl) statusEl.textContent = '⚠️ Falha ao salvar — tente de novo.';
        return;
      }
      fechar();
    };
    if (statusEl) statusEl.textContent = 'Carregando…';
    try {
      // NOVO (09/09/2026), pedido verbatim (bug relatado): "Ao mudar os
      // eixos de fuga [...] e clicar em 'concluir', ao clicar novamente em
      // 'linhas de referência' as alterações que tinham acabado de serem
      // feitas são resetadas. Tudo que for mudado ali deve ser preservado
      // abrindo e fechando a janela do vanishCam várias vezes." — CAUSA
      // RAIZ: `vanishCamMount()` sem `{keepState:true}` sempre começa uma
      // instância NOVA (chama `resetProject()` por dentro — ver
      // vendor/vanishcam/js/embed-api.js `vanishCamMount`), e estávamos chamando
      // assim TODA vez, mesmo reabrindo a MESMA foto. Agora: só recarrega
      // a imagem do zero (sem `keepState`) na 1ª vez que esta foto é
      // aberta nesta carga de página, OU ao trocar pra uma foto DIFERENTE
      // (`this._vanishCamLastPhotoId`, guardado na instância do MapView,
      // que sobrevive a fechar/reabrir a janela) — reabrindo a MESMA foto
      // de novo, usa `{keepState:true}` e NÃO passa `imageFile` de novo
      // (evita re-tocar em `vanishCamLoadImage` à toa), preservando 100%
      // do que estava lá (pontos de fuga, eixos, tudo).
      const mesmaFotoDeAntes = this._vanishCamLastPhotoId === photoId;
      this._vanishCamLastPhotoId = photoId;
      /* [312ª] projeto do vanishCam guardado nesta foto (ver "Concluir") — reabre exatamente como estava */
      let fotoReg = null; try { fotoReg = await CameraPin.get(map, photoId); } catch (e) { fotoReg = null; }
      const projSalvo = (fotoReg && (fotoReg.vanishCamProjeto || fotoReg.mapaVanishCamProjeto)) || null;
      const imgSrc312 = (fotoReg && (fotoReg.dataUrl || fotoReg.thumbDataUrl)) || null;
      if (mesmaFotoDeAntes) {
        await vanishCamMount(container, { keepState: true });
      } else if (projSalvo && imgSrc312 && typeof loadProjectData === 'function') {
        await vanishCamMount(container);
        loadProjectData(Object.assign({}, projSalvo, { type: projSalvo.type || 'vanishcam-project', imageDataURL: imgSrc312, __fileName: String((fotoReg && fotoReg.nome) || 'foto') + '.vanishcam.json' }));
      } else {
        // "a interface do vanishCam deve aparecer com a imagem da foto
        // tirada" — busca o registro CRU da foto (não depende dela já
        // estar em `map.fotos`, mesmo motivo documentado em
        // `_openFotoPinWheel`) e converte o `dataUrl` (data: URL) num
        // Blob/File — `vanishCamMount`/`vanishCamLoadImage` aceitam os
        // dois (ver vendor/vanishcam/README-embed.md).
        // [22/09/2026] MUDADO — `CameraPin.get` (não `DB.getAmbientePhoto`
        // direto) pra achar a foto acessória certa quando `photoId` é uma
        // Câmera nova independente (id da foto real é outro, via `fotoId`).
        const photo = await CameraPin.get(map, photoId);
        const imgSrc = photo?.dataUrl || photo?.thumbDataUrl || null;
        let imageFile = null;
        if (imgSrc) {
          const resp = await fetch(imgSrc);
          const blob302 = await resp.blob();
          // [302ª] CORRIGIDO — o VanishCam lê `file.name` (project-io.js loadImageFile) e um Blob não tem nome:
          // dava "Cannot read properties of undefined (reading 'replace')" ao abrir pela foto. Vira um File com nome.
          imageFile = new File([blob302], String(photo?.nome || 'foto').replace(/[\\/:*?"<>|]+/g, '_') + '.' + ((blob302.type || 'image/jpeg').split('/')[1] || 'jpg'), { type: blob302.type || 'image/jpeg' });
        }
        // [15/09/2026 UTC] NOVO — pedido verbatim: "Ao clicar no botão do
        // 'vanishCam' [...], na primeira vez em que for usado para aquela
        // foto (sem ter salvado nada do vanishCam ainda para ela), a imagem
        // deve aparecer centralizada na tela. Se já ter algo salvo, isto não
        // deve acontecer." "Nada salvo ainda" = `photo.mapaVanishCam` ainda
        // não existe (nunca se clicou em "✅ Concluir" com uma calibração
        // válida pra esta foto — ver o handler do botão "Concluir" acima,
        // que grava exatamente este campo). `vanishCamMount`/`loadImageFile`
        // (vendor/vanishcam/js/project-io.js) sempre centralizavam a imagem ao
        // carregar um `imageFile` novo (`centerImage()`, incondicional) —
        // adicionado nesta rodada `opts.skipCenterImage` em `vanishCamMount`
        // (repassado a `vanishCamLoadImage`/`loadImageFile` como
        // `{skipCenter}`, ver vendor/vanishcam/js/embed-api.js e
        // vendor/vanishcam/js/project-io.js) pra poder pedir explicitamente "não
        // centralize desta vez" quando a foto já tiver algo salvo.
        const jaTemVanishCamSalvo = !!(photo?.mapaVanishCam || photo?.vanishCam);
        await vanishCamMount(container, imageFile ? { imageFile, skipCenterImage: jaTemVanishCamSalvo } : undefined);
      }
      if (statusEl) statusEl.textContent = '';
    } catch (e) {
      // pasta 'vanishcam' presente mas incompleta (algum dos arquivos que
      // ensureLoaded() carrega em sequência — css/style.css,
      // js/embed-root-template.js, ou qualquer um dos demais js/*.js —
      // faltando/corrompido) — mesmo aviso de "vanishCam não encontrado".
      console.warn('[vanishCam] falha ao montar:', e);
      el.querySelector('.vanishcam-screen-topbar')?.remove();
      container.innerHTML = this._vanishCamAvisoNaoEncontradoHTML(this._vanishCamClassificarErro(e));
      container.querySelector('#vanishcam-aviso-voltar').onclick = fechar;
    }
  },

  /** [17/09/2026] NOVO — pedido verbatim: "Uma caixa deve aparecer
   *  exatamente o que faltou: a pasta, os arquivos, arquivos corrompidos e
   *  a mensagem do try{}catch(){}." Classifica o `Error` capturado em
   *  `_openVanishCamScreen` (tanto o lançado à mão pra pasta ausente/vazia,
   *  quanto os que o próprio `vendor/vanishcam/js/embed-api.js#ensureLoaded()` já
   *  lançava sozinho — ver os 2 pontos de `throw`/reject citados nos
   *  comentários de `_openVanishCamScreen`) num resumo direto: qual das 3
   *  situações foi (pasta ausente/vazia, arquivo faltando — com o nome do
   *  arquivo exato, extraído da própria mensagem — ou arquivo presente mas
   *  corrompido/inválido), além da mensagem crua do erro, pra exibir tudo
   *  isso na caixa de detalhes do aviso. */
  _vanishCamClassificarErro(e) {
    const mensagem = (e && e.message) || String(e);
    let situacao = 'Falha ao carregar o vanishCam.';
    let arquivo = null;
    let m;
    if (/pasta 'vanishcam' não foi encontrada/.test(mensagem)) {
      situacao = "Pasta faltando: a pasta 'vendor/vanishcam/' não existe (ou existe, mas está vazia).";
    } else if ((m = mensagem.match(/falha ao carregar o (?:CSS|script) \(([^)]+)\)/))) {
      arquivo = m[1];
      situacao = `Arquivo faltando dentro da pasta 'vendor/vanishcam/': ${arquivo}`;
    } else if (/não definiu __VANISHCAM_ROOT_HTML__/.test(mensagem)) {
      arquivo = 'vendor/vanishcam/js/embed-root-template.js';
      situacao = `Arquivo corrompido/inválido dentro da pasta 'vendor/vanishcam/': ${arquivo} (vazio ou sem o conteúdo esperado).`;
    } else if (/markup de #vanishcamRoot inválido/.test(mensagem)) {
      arquivo = 'vendor/vanishcam/js/embed-root-template.js';
      situacao = `Arquivo corrompido/inválido dentro da pasta 'vendor/vanishcam/': ${arquivo} (conteúdo não reconhecido).`;
    }
    return { situacao, arquivo, mensagem };
  },

  /** Monta o HTML da tela de aviso "vanishCam não encontrado" (ver
   *  `_openVanishCamScreen` acima, as 3 situações de pasta
   *  ausente/vazia/incompleta) — botão de voltar para a tela anterior +
   *  aviso com o caminho exato até o download (repo → "Releases" → a
   *  release "Latest" → "Source code (zip)"), reproduzindo as cores reais
   *  do GitHub para esses 2 elementos (conferidas contra a documentação do
   *  Primer, design system do GitHub, 17/09/2026): o rótulo "Latest" usa o
   *  verde de sucesso do GitHub, `#1a7f37`, tanto no TEXTO quanto na BORDA
   *  (fundo transparente — pedido verbatim, 17/09/2026: "o texto ('Latest')
   *  deve ser o verde a borda deve ser o mesmo verde [...] e o fundo do
   *  botão deve ser transparente"), com `border-width` em
   *  `var(--borderWidth-thin, .0625rem)` (mesma variável de espessura de
   *  borda fina do Primer, com fallback pro valor fixo caso o app hospedeiro
   *  não tenha essa variável definida) e cantos totalmente arredondados
   *  (formato "pill"/estádio); o link "Source code (zip)" usa o azul de
   *  link do GitHub, `#096bdf`. Link direto já com o caminho todo percorrido
   *  (`/releases`) incluído, como pedido. Recebe `detalhe` (objeto de
   *  `_vanishCamClassificarErro`) pra montar a caixa "o que faltou". */
  _vanishCamAvisoNaoEncontradoHTML(detalhe) {
    detalhe = detalhe || { situacao: 'Falha ao carregar o vanishCam.', arquivo: null, mensagem: '' };
    return `
      <div class="vanishcam-aviso-nao-encontrado" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;height:100%;padding:32px 24px;text-align:center;box-sizing:border-box;overflow:auto;">
        <button type="button" id="vanishcam-aviso-voltar" class="btn secondary" title="Voltar para a tela anterior">← Voltar</button>
        <div style="font-size:2.4em;line-height:1;">⚠️</div>
        <div style="max-width:560px;font-size:1.05em;line-height:1.5;">
          <strong>vanishCam não encontrado.</strong><br>
          A pasta <code>vendor/vanishcam/</code> não foi encontrada, está vazia, ou está incompleta (faltam arquivos do vanishCam nela, ou algum deles está corrompido).
        </div>
        <div style="max-width:560px;width:100%;text-align:left;font-size:0.85em;line-height:1.5;background:rgba(127,127,127,0.12);border:1px solid rgba(127,127,127,0.3);border-radius:8px;padding:10px 14px;font-family:monospace;">
          <div style="font-weight:600;font-family:inherit;margin-bottom:4px;">O que faltou:</div>
          <div>${Utils.escapeHtml ? Utils.escapeHtml(detalhe.situacao) : detalhe.situacao}</div>
          <div style="margin-top:6px;opacity:0.75;">Mensagem do try/catch: ${Utils.escapeHtml ? Utils.escapeHtml(detalhe.mensagem) : detalhe.mensagem}</div>
        </div>
        <div style="max-width:560px;font-size:0.95em;line-height:1.6;opacity:0.85;">
          Você pode baixar o vanishCam pelo link do projeto
          <a href="https://github.com/dinthclex/vanishCam" target="_blank" rel="noopener noreferrer">github.com/dinthclex/vanishCam</a>
          → no canto direito da página, logo abaixo de "About", em "Releases" a que diz
          <span style="display:inline-block;padding:2px 12px;border-radius:999px;background:transparent;border-style:solid;border-width:var(--borderWidth-thin, .0625rem);border-color:#1A7F37;color:#1A7F37;font-weight:600;font-size:0.9em;">Latest</span>
          → <a href="https://github.com/dinthclex/vanishCam/releases" target="_blank" rel="noopener noreferrer" style="color:#096BDF;font-weight:600;">Source code (zip)</a>.
        </div>
        <div>
          <a href="https://github.com/dinthclex/vanishCam/releases" target="_blank" rel="noopener noreferrer" class="btn sm" style="text-decoration:none;">📦 Abrir as Releases do vanishCam</a>
        </div>
      </div>
    `;
  },
  };
  window.VanishCamFoto = VanishCamFoto;
})();
