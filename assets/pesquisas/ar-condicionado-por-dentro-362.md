# Ar-condicionado por dentro, split funcional e tipos (362ª, lote E)

## Partes (o que foi modelado)
- **Evaporadora (split hi-wall)**: filtros de ar, serpentina do evaporador (tubos de cobre + aletas de alumínio), turbina tangencial (rolo) com
  motor, bandeja de condensado e dreno, aletas direcionadoras com motor de swing, placa eletrônica, receptor do controle e visor.
  Fonte: [Cursa — componentes do split](https://cursa.app/pt/pagina/componentes-do-ar-condicionado-split-focados-na-manutencao-preventiva);
  [WebArCondicionado — unidade interna e externa](https://webarcondicionado.com.br/unidade-interna-e-unidade-externa-evaporadora-condensadora-compressor).
- **Condensadora**: "três peças principais: compressor, trocador de calor e ventilador" (WebArCondicionado); serpentina com aletas, ventilador
  e motor, carenagem e grelhas, base, mãos-francesas, coxins, caixa elétrica, tubulação de cobre isolada (linhas de líquido e de sucção)
  ([Cursa — unidade externa](https://cursa.app/pt/pagina/unidade-externa-condensadora-do-ar-condicionado-split-inspecao-e-limpeza-preventiva)).
  Capacitor de partida/marcha, acumulador de sucção e válvulas de serviço: peças padrão dos compressores rotativos herméticos (catálogo de
  peças de compressores: [Tecumseh — catálogo de peças](https://www.tecumseh.com/userfiles/documents/marketing-brochures/catalogo_spare-parts_sa_pt.pdf)).
- **Aletas de alumínio**: aumentam a área de troca; "amassam com facilidade" (lavadora de alta pressão amassa), aletas amassadas restringem o
  ar (Cursa). Espaçamento real de 1,5–2 mm; no modelo, como chapas reais, uma a cada 4 mm.

## Tipos (WebArCondicionado — tipos de aparelhos)
Janela (condensadora e evaporadora no mesmo gabinete, "no buraco da parede"), split hi-wall ("o tipo mais comum"), multi-split (várias
evaporadoras para uma condensadora), portátil, cassete (até 4 vias, no forro), piso-teto, canto-teto, quatro lados e dutado ("ambientes de
grande porte"). Fonte: [WebArCondicionado — tipos](https://webarcondicionado.com.br/tipos-de-aparelhos).

## Decisões no projeto
- Hélices: pá com contorno (raiz estreita, ponta larga, varrida), girada no próprio eixo pelo passo (≈ 21–26°); a profundidade ocupada é
  medida e o cubo é posto com folga entre a grade e o motor/serpentina (ArCond362.HELICES). O erro antigo: pás giradas no eixo X do mundo
  atravessavam a grade.
- Aletas como textura por padrão (2 faces por serpentina), opaca ou vazada (alphaTest); chapas reais opcionais.
- Medidas usuais de catálogo (estimadas por modelos comerciais): evaporadoras 9k ≈ 80 × 28,5 × 20 cm, 12k ≈ 84 × 31 × 19, 18k ≈ 96 × 30 × 22,
  24k ≈ 108 × 33 × 24; condensadora 12k ≈ 72 × 48 × 23, 18k ≈ 80 × 55 × 30; vertical de descarga para cima 60k ≈ 76 × 76 × 92; VRF de 2 hélices
  ≈ 94 × 134 × 37. Fotos da pasta "ares": condensadoras de parede (1, 2, 7), vertical (3, 4), exaustor de parede (5), ar de janela na caixa (6),
  compacta redonda (8). Marcas fictícias (Brisa, Polar, Ártico).
