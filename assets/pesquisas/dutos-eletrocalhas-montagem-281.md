# 281. Dutos de ar central e eletrocalhas: como se monta de verdade e como virou construtor no app

377ª rodada, lote 7 (v1316).

## Pedido

> "Sobre os objetos 'Ar central' e os dutos de ar, certifique-se de que é possível ir ligando várias partes para se construir uma sistematica em um andar inteior com várias salas e entre vários andares de um prédio, por exemplo. [...] Informe-me como acessar a sistemática de constução do sistema de ar central (esse modo)."
>
> "Sobre os objetos eletrocalha, faça uma montagem usando todas as peças de modo a construir um caminho completo com curvas, andares, mudanças de nível. Será um teste para verificar os encaixes e a utilização do modo para se fazer isso."

## Dutos de ar: regras usadas

| Assunto | Regra | De onde |
|---|---|---|
| Curva | raio no eixo igual à largura do duto; nunca menos que 1,0, de preferência 1,5 | Northwestern University, seção 23 3114; memorial da Secretaria de Saúde de SP |
| Redução | inclinação de 1:7; no aperto, até 1:4 | memorial de SP |
| Ramal de seção retangular | saída com entrada a 45°, para o ar não descolar | Northwestern 23 3114 |
| Tirantes | a cada 2,5 a 3,0 m, vergalhão de 3/8" | memorial de SP |
| Registro | um em cada ramal, para balancear as salas | memorial de SP |
| Lona flexível | entre a máquina e o duto, para a vibração não passar | memorial de SP |
| Damper corta-fogo | onde o duto atravessa laje ou parede com resistência ao fogo | Northwestern 23 3114 |

No app: curva com raio igual à largura, tirantes a cada 2,4 m, flange a cada 1,2 m, damper corta-fogo com etiqueta em cada laje, moldura em cada parede, lona e registro como peças. A seção de cada trecho sai da vazão que passa por ele.

## O que impedia montar um andar inteiro

A montagem da 362ª era uma **fila**: uma ponta só. Não havia derivação com duas pontas, não havia peça vertical, os retos tinham 1,2 m ou 0,6 m e o eixo do duto ficava a 2,72 m com teto de 3,0 m. Num prédio com andares de 2,8 m, o duto furava a laje. Agora a rede é uma **árvore** de peças com várias bocas abertas, e a altura vem do andar.

## Eletrocalha: regras usadas

| Assunto | Regra | De onde |
|---|---|---|
| Suportes | a cada 1,5 a 2,0 m, no máximo | Engehall |
| Vão | nunca maior que o comprimento da barra; no máximo uma emenda entre dois suportes | NEMA VE 2, citada pela Industrial Monitor Direct |
| Talas | parafuso de cabeça lentilha com a cabeça para dentro e a porca para fora | Engehall |
| Energia e dados juntos | septo divisor metálico | Engehall |
| Ocupação | 40% a 50% da área | Engehall |

## O teste dos encaixes

1. **Peça por peça, por conta.** Cada peça das três famílias (eletrocalha, perfilado e canaleta), nos 9 tipos de chapa, com curva em recortes e lisa, em quatro posições (deitada, em pé, em rampa e girada): 2.296 bocas. Em todas, a seção da malha coincide com a seção de catálogo.
2. **Percurso completo.** 75 peças em três andares, com as 26 peças do catálogo de eletrocalha: 74 juntas, folga máxima de 0,001 mm. Mais 42 suportes de 7 tipos, presos em teto, parede, pilar e piso.
3. **Rota automática.** Uma rota de nove pontos por três andares, com rampa, duas prumadas e um ramal em tê.

Defeitos achados e corrigidos:

- **Tala em cima da dobra.** Na rota, a tala da curva ficava centrada no começo da dobra, e metade dela atravessava a parede da curva. As curvas de fábrica têm uma ponta reta para a tala: agora ela fica ali.
- **"No ar" debaixo da laje.** Visto de baixo, o piso do andar de cima não era aceito como laje quando vinha do piso do mapa, e a eletrocalha do térreo ficava sem tirante.
- **Mão francesa torta.** Num ramal a 45°, o braço ia na diagonal até uma parede que não estava de frente. Agora só vale a superfície de frente.
- **Curva de inversão e saída lateral** só existiam para a direita.
- **Aço quase preto.** O metal da chapa dependia de reflexo do ambiente, que o Ver em 3D não tem por padrão.

## Fontes

- Memorial de ar-condicionado, Secretaria de Estado da Saúde de São Paulo: https://www.saude.sp.gov.br/resources/ses/perfil/cidadao/licitacoes-cga/polo_ostomia_dt_ac_r01.pdf
- Northwestern University, Design Guidelines 23 3114 Ductwork: https://www.northwestern.edu/facilities/docs/construction/design_guidelines/23_hvac/NU_23%203114%20-%20DUCTWORK.pdf
- Engehall, como instalar eletrocalha: https://engehall.com.br/como-instalar-eletrocalha/
- Industrial Monitor Direct, resumo da NEMA VE 2: https://industrialmonitordirect.com/blogs/knowledgebase/nema-ve-2-vertical-cable-tray-support-spacing-requirements
