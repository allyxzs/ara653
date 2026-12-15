# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 653 Conversor de Formatos: arquivos convertidos
  em lote entre formatos de texto/dados, local e privado, em
  TypeScript (Node 22+, só stdlib, zero dependências).
- Conversões reais entre JSON, CSV, TSV, tabela Markdown, tabela
  HTML, XML simples e YAML simples (lista de mapas escalares), com
  modelo interno de tabela e avisos explícitos de perda (tipos,
  aninhamento, tags sanitizadas, quebras de linha).
- Lote por manifesto JSON com relatório por arquivo: uma falha não
  derruba o lote; `--destino` grava os convertidos na pasta indicada.
- Interface-objeto: estojo de adaptadores de tomada de viagem
  aberto, com zíper e plugues de vários países (tipos A/C/G/I/N/F/J),
  um por formato de destino. Servidor só em `127.0.0.1:6530`, com
  API JSON (`/api/health`, `/api/demo`, `POST /api/converter`).
- CLI com `demo` determinística offline, `converter`, `lote`,
  `grafico`, `serve`, `--version` e `--help`.
