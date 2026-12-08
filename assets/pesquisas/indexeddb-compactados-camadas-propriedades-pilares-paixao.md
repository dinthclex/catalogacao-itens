# Pesquisa 48 — [235ª rodada, 12–13/10/2026] IndexedDB à prova de falhas, backup compactado, camadas, propriedades com desfazer, pilares/vigas/pisos, limitações da 234ª e A Paixão de Cristo

## 1. IndexedDB — "The database connection is closing"
- O navegador fecha a conexão quando outra aba pede uma versão nova (`versionchange`), quando o banco é apagado pelo usuário/limpeza de dados ou sob pressão de memória/armazenamento (evento `close`). Qualquer `db.transaction()` depois disso lança `InvalidStateError: The database connection is closing`.
- Práticas recomendadas (MDN "Using IndexedDB", web.dev "IndexedDB best practices", Jake Archibald/idb): tratar `onversionchange` fechando a conexão e reabrindo; `onblocked`; reconectar sob demanda; transações curtas; `navigator.storage.estimate()` para cota e `navigator.storage.persist()` para pedir armazenamento persistente.
- Aplicado: `ResilientIndexedDBWatchdog` (reconexão, VersionError → versão do disco, timeouts com abort, repetição em InvalidStateError, reconstrução preservando dados legíveis, compressão gzip acima de 90% da cota, contingência em memória/localStorage com reenvio) e o Monitor com abas Erros e IndexedDB.

## 2. Backup compactado (.zip, .7z, .rar, .tar, .gz)
- ZIP: Deflate (RFC 1951) via JSZip já vendorizado. 7z: cabeçalho de assinatura `7z\xBC\xAF\x27\x1C`, cabeçalhos codificados e LZMA/LZMA2 (especificação LZMA do SDK de Igor Pavlov, "lzma-specification.txt"). RAR4/RAR5: formato proprietário; leitura só de entradas armazenadas (sem compressão), escrita indisponível (a licença do unRAR não permite criar).
- Classificação do conteúdo: backup completo / mapa JSON / mapa em texto / outro.

## 3. Propriedades com Ctrl+Z/Ctrl+Y sem reconstruir a janela
- Padrão "command" com foto antes/depois por edição confirmada (`change`), em vez de um comando por tecla — o mesmo que editores como Blender (undo push no confirm) e Figma fazem. Restaurar no mesmo objeto (sem trocar a referência) mantém o painel ligado à entidade.

## 4. Snap no zoom máximo e arraste
- Snap pela borda ou pelo centro (a menor correção), como o "snap to object bounds" de ferramentas CAD; limiar de arraste medido em pixels de tela (4 px), não em metros (evita "grudar" com zoom alto).

## 5. Pilar com reentrâncias por lado, abertura para viga, cantos arredondados
- Sem CSG: decomposição da seção em grade pelas bordas das reentrâncias (técnica de "cell decomposition"), uma caixa por célula; furo para viga montado como parte de baixo + parte de cima + montantes.
- Cantos arredondados: `ExtrudeGeometry` com `bevelOffset` negativo mantém o contorno e a espessura (three.js r104+).

## 6. Piso 39,4 × 39,4 cm e cerâmica 41 × 41 cm
- Formatos comerciais de porcelanato/cerâmica de piso (ex.: 39,4 × 39,4 e 45 × 45 cm) e azulejos de parede 33 × 45 / 41 × 41; rejunte de 2–3 mm para piso cerâmico (NBR 13753) e 1,5–3 mm para revestimento de parede (NBR 13755).

## 7. Mark I (IBM ASCC, 1944)
- 51 pés de comprimento, ~765 mil peças, ~3.500 relés; um eixo de transmissão de 50 pés (15,24 m) movido por um motor elétrico de 5 hp sincronizava todas as unidades — funcionava como o relógio da máquina (Harvard University, "Mark I" exhibit; IBM Archives; Cohen, *Howard Aiken: Portrait of a Computer Pioneer*, MIT Press, 1999).

## 8. Bibliotecas de três níveis e escada em caracol
- Reading Room do British Museum e Real Gabinete Português de Leitura: galerias sobrepostas em anel com escadas em caracol de ferro fundido; degraus de ~19 cm.

## 9. Portas automáticas de vidro
- Portas de correr automáticas com sensor de presença (radar/infravermelho) abrem a ~1,5–3 m; vidro temperado de 10 mm (NBR 14698).

## 10. A Paixão de Cristo
- Falas parafraseadas com referência (Mt 26–28, Mc 14–16, Lc 22–24, Jo 18–20); as traduções ARC/NTLH têm direitos autorais e não foram reproduzidas.

Fontes: MDN Web Docs (IndexedDB API, StorageManager); web.dev "Best practices for persisting application state with IndexedDB"; LZMA SDK (7-zip.org/sdk.html); three.js docs (ExtrudeGeometry); ABNT NBR 13753, 13755, 14698; Harvard Collection of Historical Scientific Instruments; IBM Archives (ASCC).
