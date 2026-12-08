# Pesquisa da 343ª rodada (13/11/2026)

Nota 157 — a extensão no Znuny de verdade, pacote para o servidor do Znuny, níveis de detalhe do mapa simples, salas detectadas pelas
paredes e o assistente de requisição pelo mapa.

Pedido: "Além da versão que você fez para ser extensão de navegador, já faça uma versão para ser colocada dentro do servidor, podendo
funcionar junto com o Znuny. Na versão do Znuny que eu uso, a tela do botão 'Painel' tem a url
https://catalogoservicos.ufrgs.br/atendimento/?Action=AgentDashboard." (…) "Faça outra extensão para navegador separada desta que você já
fez. Agora, baseada no site https://www.if.ufrgs.br/if/informatica/requisitar-servicos." (…) "Deve ser possível ter algum jeito para
ajustar o nível de detalhes do mapa."

## 1. Por que a extensão da 342ª não aparecia no Znuny do usuário
- O script de conteúdo de uma extensão é ligado por **padrões de endereço** (`matches`): esquema, servidor e caminho. A parte depois do
  `?` (a consulta) **não entra** no padrão. A 342ª usava `*://*/*index.pl*`, o endereço clássico do OTRS/Znuny.
- O Znuny da UFRGS atende em `/atendimento/?Action=AgentDashboard` — sem `index.pl`. O padrão nunca casava e nada era injetado.
- Correção: o manifesto ganhou `*://catalogoservicos.ufrgs.br/atendimento/*` e o script passou a decidir pela **estrutura da página**
  (`#AppWrapper`, `#NavigationContainer ul#Navigation`, `#ToolBar`, rodapé "Powered by Znuny"), conferida nas duas páginas que o usuário
  baixou (Painel e chamado do Znuny::ITSM 6.5). O número do chamado sai do `<h1>` ("Chamado#2026…", em português) ou do título da aba.
- Outro Znuny em outro endereço: basta acrescentar o padrão dele em `content_scripts.matches` do manifest.json.

## 2. Pacote para o servidor do Znuny 6.5
- Um pacote (.opm) é um XML `<otrs_package version="1.0">` com `Name`, `Version`, `Framework` (aqui `6.5.x` — "x" casa qualquer
  correção), `Vendor`, `URL`, `License`, `Description` e a `Filelist`; no pacote pronto cada `<File Location Permission Encode="Base64">`
  leva o arquivo dentro. Instala-se em Admin › Gerenciador de Pacotes ou por `bin/otrs.Console.pl Admin::Package::Install`.
- O que o pacote MapaInventario registra (arquivo XML de configuração, formato `otrs_config version="2.0"`):
  `Frontend::Module###AgentMapaInventario` (o módulo), `Frontend::Navigation###AgentMapaInventario###002-MapaInventario` (item "Mapa"
  no menu), `Loader::Agent::CommonJS###200-MapaInventario` e `Loader::Agent::CommonCSS###200-MapaInventario` (script e estilo em todas
  as telas do atendente) e duas opções próprias (grupos que gravam; tamanho máximo).
- **Ordem de carga**: os scripts do Loader são executados ANTES de o Znuny preencher o `Core.Config` (Baselink, ChallengeToken, WebPath),
  que vem num script no fim da página. Por isso o script do pacote espera o `DOMContentLoaded` e o guarda-dados procura o servidor só
  quando é usado (preguiçoso). O servidor de teste reproduz essa ordem.
- **Gravação**: `Action=AgentMapaInventario;Subaction=Gravar` exige o `ChallengeToken` da sessão (proteção contra pedido forjado), confere
  se o texto é JSON e se o atendente tem `rw` num dos grupos de `MapaInventario::GruposEscrita`; grava em `var/mapa-inventario/<chave>.json`
  e deixa a gravação anterior em `.bak`. `Subaction=Versao` devolve só a data de gravação, que os navegadores consultam a cada 20 s.
- Não testado num Znuny real: o Perl só passou pela conferência de sintaxe.

## 3. Níveis de detalhe do mapa simples
Um arquivo "navegável" passa a servir a seis níveis, escolhidos no visualizador (aba Mapa) — a escada do CityGML ao contrário:

| Nível | O que aparece | Dentro do prédio L (triângulos por quadro) |
|---:|---|---:|
| 5 | tudo: vãos, portas, janelas, pilares, vigas, móveis | 19 112 |
| 4 | sem vigas e sem móveis pequenos (< 70 cm) | 18 308 |
| 3 | sem móveis | 18 020 |
| 2 | sem o nível "perto": paredes de cada linha fundidas, sem vãos | 17 260 |
| 1 | só as paredes de fora, as lajes e o telhado | 12 234 |
| 0 | blocos: uma caixa por prédio (LOD1 do CityGML) | 5 122 |

- As paredes de dentro levam categoria própria (11) no nível "longe", para o nível 1 sair do mesmo arquivo.
- **Nível automático**: em movimento, se a média de 24 quadros ficar abaixo da meta (30 fps, com 8 % de folga), desce um nível; não sobe
  sozinho (para não ficar oscilando). Junto com a resolução adaptativa da 342ª.
- Os números do IF-mapa mudaram: o mapa que o usuário enviou nesta rodada tem 19 abas (8 661 peças): 6 858 caixas de perto, 2 301 de
  longe, 755 no extremo.

## 4. Salas tiradas das paredes (preenchimento por inundação)
- Para cada andar, as paredes do perfil "longe" (com os vãos de porta já fechados) são pintadas numa grade de 25 cm, na altura de 1,2 m
  acima do piso. Um preenchimento por pilha parte do canto de fora; o que ele não alcança, e fica ligado entre si com 3 m² ou mais, é uma
  sala. Saem o retângulo envolvente, a área e o centro.
- Nome: o do cômodo nomeado no app, ou o de um texto 3D curto (até 28 letras) dentro da sala; sem nome, "Sala 1", "Sala 2"… por andar.
- No IF-mapa só o 2º piso do prédio L tem salas fechadas (8); nos outros andares a inundação entra (faltam paredes ou fechamento) e o
  assistente usa o andar inteiro.

## 5. Câmera que não fica atrás de parede
- Do alvo saem raios em 16 direções, 6 distâncias (2,6 a 0,55 m) e as alturas possíveis; cada raio é testado contra TODAS as caixas
  (parede, piso, forro, telhado, pilar, viga, porta, janela, móvel) das células por onde passa. Vale a posição mais afastada com a vista
  livre e 22 cm de folga atrás da câmera. Se nenhuma servir, a câmera pára logo antes do primeiro obstáculo.
- Conferido nos 22 dispositivos de exemplo, nos 2 mapas e nos modos Andar e Voar: 88 de 88 sem nada na frente.

## 6. Assistente de requisição (a 2ª extensão)
- A página do IF é um WordPress com uma sanfona (SiteOrigin): cada painel `.sow-accordion-panel` tem o título em `.sow-accordion-title` e
  o botão para o Catálogo de Serviços da UFRGS. A extensão lê isso na hora (18 serviços na página baixada), então a lista do último passo
  é sempre a da página, não uma cópia.
- Seis passos, um zoom fixo cada, caixas tiradas do mapa: prédios (abas com paredes) › salas (seção 4) › mesas (equipamentos a menos de
  0,8 m) › equipamentos › problema (por tipo) › serviço (o título da página que mais combina com o problema vem marcado).

## 7. Luminária, poste e relógio: o 404
- Os três tipos tinham `malhaGlb: true` no arquivo de configuração do catálogo, o que mandava carregar `assets/modelos/<tipo>.glb.js` —
  arquivos que nunca foram gerados. Daí o 404 a cada abertura do Ver em 3D com um deles no mapa. Agora ficam como os outros tipos
  (`malhaEstatica: true`, a malha `.malha.js`), e o carregador de .glb embutido saiu do index.html.

## Fontes
- Chrome for Developers — Manifest: content scripts (matches, include_globs): https://developer.chrome.com/docs/extensions/reference/manifest/content-scripts
- Chrome for Developers — Content scripts: https://developer.chrome.com/docs/extensions/mv3/content_scripts
- Znuny/OTRS 6 — Package Building (arquivo .sopm/.opm): https://doc.znuny.org/doc/manual/developer/6.0/en/html/package-building.html
- Znuny — Packaging Code: https://doc.znuny.org/znuny/developer/extending/package-building.html
- Znuny 6.5 API — Kernel::System::Package: https://doc.znuny.org/znuny-6_5-api/API/Kernel/System/Package.html
- TU Delft — CityGML e os níveis LOD0–LOD4: https://3d.bk.tudelft.nl/projects/geobim-benchmark/citygml.html
- Páginas baixadas pelo usuário (não publicadas): "Painel - Znuny::ITSM 6.5", "chamado" e "Informática – Requisitar serviços – Instituto de Física da UFRGS" (https://www.if.ufrgs.br/if/informatica/requisitar-servicos)
