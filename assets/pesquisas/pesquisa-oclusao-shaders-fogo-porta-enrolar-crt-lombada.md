# Pesquisa — oclusão, shaders do cenário, travada do "Aplicar", fósforo/botijão, porta de enrolar, CRT e lombada (293ª rodada, 26/10/2026)

## 1. "Aplicar" um cartão do 🧩 Customizado travava a página
- Perfil de CPU (mapa do IF, configuração do usuário): 18 s no cartão ⚡ e 36 s no 🚀, ~95 % em `HTMLCanvasElement.toDataURL`,
  chamado por `Texture.toJSON` ← `JSON.stringify(userData)` ← `Material.copy` ← `material.clone()` do "sem texturas" ao refazer a cena.
- O three.js copia `userData` de materiais e objetos com `JSON.parse(JSON.stringify(...))` (Material.copy / Object3D.copy). 176 materiais
  guardavam uma TEXTURA dentro de `userData` (concreto lavado dos recortes do piso, máscara da câmera de fotos); serializar uma textura
  de canvas gera a imagem inteira em PNG — a cada clone.
- Correção: cópia estrutural de `userData` (Material e Object3D) que mantém por referência o que não é objeto simples (texturas, cores,
  vetores, funções); os dados simples continuam copiados. Medido depois: 0,9 s (⚡) e 1,3 s (🚀).

## 2. "Desabilitar todos os shaders"
- No WebGL nada é desenhado sem um programa (vertex + fragment shader). O que pesa é a VARIEDADE: o three.js monta um programa por
  combinação de material e estado (mapa, neblina, nº de luzes, sombras, transparência, `onBeforeCompile`…); cada combinação nova é
  compilada no 1º desenho (o quadro de ~350 ms da rodada anterior).
- Opção "Shaders do cenário": Simples = `MeshLambertMaterial` compartilhado por (cor, textura, transparência, lado) — luz difusa e
  sombras, sem PBR; Mínimos = `MeshMatcapMaterial` (o sombreado vem de uma textura indexada pela normal em espaço de câmera — não depende
  de luzes) e mapa de sombras desligado. Ficam como estão ShaderMaterial (céu, água, partículas), linhas, pontos e o que já é Basic.

## 3. Oclusão ("não desenhar o que está atrás de uma parede")
- O three.js só corta pelo frustum (esfera envolvente); as faces de costas são descartadas pela GPU depois do vertex shader. Não há
  oclusão por padrão — motores de jogo usam visibilidade pré-calculada (PVS/portais), oclusores de software ou CONSULTAS DE OCLUSÃO por
  hardware (o objeto é testado desenhando só a caixa dele contra a profundidade, com o resultado lido 1–2 quadros depois).
- Paredes do mapa: grade de 50 cm do andar da câmera com as paredes que tapam (altas, opacas; portas fechadas), raios em 360° com
  percurso de grade célula a célula (Amanatides–Woo), parando na 1ª parede. Nó cuja caixa (+50 cm) não toca célula vista sai do desenho
  pela camada do three.js. No exemplo (loja + depósito com passagem aberta): 98 → 59 chamadas de desenho, 16 mil → 9,6 mil triângulos;
  o corte por setor antigo não ajudava porque a passagem junta os dois cômodos num setor só.
- Consulta de oclusão (WebGL2 `ANY_SAMPLES_PASSED_CONSERVATIVE`): blocos de 8 × 8 m por andar, caixa desenhada sem cor e sem escrever
  profundidade logo depois do desenho principal; sem pixel visível em 2 resultados seguidos → fora; visível → volta. No mapa do IF (quase
  sem paredes do mapa — o que tapa lá são lajes, abóbadas e vigas): 31 de 158 blocos tapados num ponto do 2º nível, −8 % de triângulos;
  ganho pequeno porque a maior parte já está em malhas fundidas (HLOD) que aparecem na tela.
- Por que a distância de renderização, a neblina e os chunks pesam tanto: sem oclusão, tudo que está no frustum até a distância de
  renderização é desenhado, mesmo atrás de paredes — por isso diminuir a distância (com a neblina escondendo o corte) ajudava tanto.

## 4. Piso girado: queda e altura
- O motor gira o piso em torno do pé com q = extra(rotX, rotZ) · Ry(−ângulo). A vertical do mundo por (x, z), levada ao referencial da
  laje (q⁻¹), é uma reta inclinada; cada nível da laje é cortado num ponto diferente e a face de cima fica em base + (esp − p₀·y) / u·y.
  Teste: piso de 25 cm a 12°: ±1,2 m do centro → 0,80 e 1,31 m (reto: 1,05 m); 1,2 m·sen 12° = 0,25 m.

## 5. Fogo no botijão
- Orientação da Defesa Civil de SP para vazamento com fogo: "se possível, feche o registro de gás", afaste as pessoas, desligue a chave
  geral e chame os bombeiros (193). A chama de um vazamento só existe enquanto sai gás: fechar o registro apaga. O regulador de baixa
  pressão (NBR 8473) limita a vazão a ~2 kg/h — usado como consumo do fogo.
- Fósforo de segurança: só acende riscado na lixa da caixa; palito de 47 mm queima ~20 s.

## 6. Porta de aço de enrolar
- Cortina de lâminas meia-cana (cega ou transvision, com microfuros), chapa 20/22/24 (0,95/0,85/0,65 mm) galvanizada, guias laterais e
  soleira perfilada reforçada; acionamento manual (mola no eixo) ou motor. A cortina sobe e enrola no tubo dentro da caixa (bandô).

## 7. Lombada (ondulação transversal)
- DER-PR (ES-OC 16/18, Res. CONTRAN 600/2016): Tipo A — comprimento 3,70 m, altura 0,08–0,10 m, largura da pista, velocidade máxima
  30 km/h; Tipo B — 1,50 m, 0,06–0,08 m, 20 km/h. Pintura e sinalização pelos anexos da resolução (faixas amarelas).
- Física: a altura do topo no ponto passa a ser o perfil (cos² do centro à borda), lido pelo personagem e pela suspensão por roda dos carros.

## 8. Monitores e TVs de tubo
- Medidas típicas: monitor 15" ≈ 36 × 37 × 39 cm, 17" ≈ 41 × 41 × 43 cm; TV 14" ≈ 37 × 34 × 36 cm, 20" ≈ 49 × 44 × 46 cm, 29" ≈ 77 × 60 ×
  52 cm (a profundidade é quase a largura por causa do tubo; ex.: um televisor de 33" mede 760 × 575 × 692 mm).

## Fontes
- three.js — Material.copy / Object3D.copy (userData por JSON): https://github.com/mrdoob/three.js/blob/r160/src/materials/Material.js
- three.js — MeshMatcapMaterial: https://threejs.org/docs/#api/en/materials/MeshMatcapMaterial
- three.js — MeshLambertMaterial: https://threejs.org/docs/#api/en/materials/MeshLambertMaterial
- MDN — WebGL2RenderingContext.beginQuery (ANY_SAMPLES_PASSED_CONSERVATIVE): https://developer.mozilla.org/docs/Web/API/WebGL2RenderingContext/beginQuery
- NVIDIA GPU Gems 2, cap. 6 — Hardware Occlusion Queries Made Useful: https://developer.nvidia.com/gpugems/gpugems2/part-i-geometric-complexity/chapter-6-hardware-occlusion-queries-made-useful
- Amanatides & Woo — A Fast Voxel Traversal Algorithm for Ray Tracing: http://www.cse.yorku.ca/~amana/research/grid.pdf
- DER-PR — ES-OC 16/18 Ondulações transversais e sonorizadores: https://www.der.pr.gov.br/sites/der/arquivos_restritos/files/documento/2019-10/esoc1618ondulacoestransversaisesonorizadores.pdf
- Resolução CONTRAN 600/2016: https://sintse.tse.jus.br/documentos/2016/Mai/27/para-conhecimento/resolucao-no-600-de-24-de-maio-de-2016-estabelece
- Prefeitura de SP / Defesa Civil — cuidados com gás: https://prefeitura.sp.gov.br/web/defesa_civil/w/cuidados_importantes/179950
- AECweb — porta de enrolar meia-cana transvision: https://www.aecweb.com.br/produto/porta-meia-cana-transvision/52326
- Radiomuseum — televisor de tubo de 33" (760 × 575 × 692 mm): https://radiomuseum.org/r/sanyo_cep_3359.html
