# ARA 653 · Conversor de Formatos

![Demonstração do ARA 653: um plugue viajando do compartimento JSON até o CSV e carimbando o resultado](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="Logo do ARA 653: estojo de adaptadores de viagem com plugues JSON e CSV">

> **Um estojo de adaptadores: cada formato encaixa no outro, sem sair da máquina.**

Arquivos convertidos **em lote** entre formatos de texto/dados —
JSON, CSV, TSV, tabela Markdown, tabela HTML, XML simples e YAML
simples — 100% local e privado. O modelo interno é uma tabela
(colunas + linhas); o que não sobrevive à conversão (tipos,
aninhamento, quebras de linha, nome de coluna que não vira tag) é
**avisado no relatório**, nunca escondido. Em TypeScript no
Node 22+, só com a biblioteca padrão e **zero dependências** — sem
conta, sem nuvem, sem rede.

## O que ele faz

- **Conversões reais** entre os 7 formatos, nos dois sentidos:
  JSON (lista de objetos ou objeto chave/valor), CSV/TSV com aspas
  de verdade (campo com separador, aspas dobradas e quebra de linha
  interna), tabela Markdown, tabela HTML (`<th>`/`<td>`, entidades
  decodificadas), XML simples (`<registros><registro>…`) e YAML
  simples (lista de mapas escalares).
- **Avisos de perda explícitos**: JSON→CSV avisa que tipos viram
  texto; CSV→JSON avisa que tipos foram inferidos; valor aninhado
  vira texto JSON com aviso; coluna `preço final` vira a tag
  `<preco_final>` com aviso; célula Markdown perde a quebra de linha
  — avisado.
- **Lote com relatório**: manifesto JSON com vários arquivos; cada um
  converte ou falha sozinho (um arquivo quebrado não derruba o
  lote), e o resumo traz convertidos/falhas/linhas/bytes/avisos.
  Com `--destino pasta/`, grava cada convertido lá; sem, só relata.
- **Interface-objeto**: um estojo de adaptadores de tomada de viagem
  aberto, com zíper, etiqueta e plugues de vários países (tipos A,
  C, G, I, N, F, J), um para cada formato de destino. Clicar num
  plugue escolhe o destino; converter carimba o resultado como um
  carimbo de passaporte.
- **Servidor só em `127.0.0.1:6530`**, sem CDN e sem telemetria.

## A demonstração (offline, valores reais)

Quatro arquivos fictícios fixos (referência 2026-12-15) convertidos
em lote para CSV — incluindo um JSON quebrado de propósito:

```console
$ ./bin/ara653 demo
ARA 653 · Conversor de Formatos — demo offline (referência 2026-12-15)
Estojo de adaptadores aberto: 4 arquivos fictícios, destino CSV.

  produtos.json    json → csv · 3 linhas · 238 → 119 bytes · 1 aviso(s)
      ⚠ tudo vira texto: tipos (número/booleano/nulo) não sobrevivem
  pedidos.csv      csv → csv · 4 linhas · 111 → 111 bytes · 1 aviso(s)
      ⚠ tudo vira texto: tipos (número/booleano/nulo) não sobrevivem
  equipe.yaml      yaml → csv · 2 linhas · 106 → 70 bytes · 1 aviso(s)
      ⚠ tudo vira texto: tipos (número/booleano/nulo) não sobrevivem
  quebrado.json    FALHOU: JSON inválido (o lote continua)

Resumo do lote: 3/4 convertidos · 1 falha(s) · 9 linhas · 474 → 300 bytes · 3 aviso(s) de perda

E o mesmo pedidos.csv virando tabela Markdown:

| pedido | cliente | total |
| --- | --- | --- |
| 1001 | Ana Souza | 249.80 |
| 1002 | Bruno Lima | 59.90 |
| 1003 | Carla Reis | 539.80 |
| 1004 | Diego Melo | 189.90 |

Tudo local: nenhum arquivo saiu desta máquina.
```

![Print do estojo de adaptadores do ARA 653](assets/print.png)

![Gráfico do lote da demonstração: bytes de entrada e saída por arquivo](assets/grafico.svg)

## Como rodar

Requer Node 22+ (type stripping nativo). Sem instalar nada:

```console
./bin/ara653 demo                                   # demonstração offline
./bin/ara653 converter exemplo/produtos.json --para csv
./bin/ara653 converter exemplo/pedidos.csv --para json --saida pedidos.json
./bin/ara653 lote exemplo/lote.json --para markdown
./bin/ara653 lote exemplo/lote.json --para csv --destino convertidos/
./bin/ara653 grafico                                # imprime assets/grafico.svg
./bin/ara653 serve                                  # estojo web em http://127.0.0.1:6530/
./bin/ara653 --version
```

Sem `--de`, o formato de origem vem da extensão do arquivo. O
manifesto do lote é `{"arquivos":[...]}` com itens
`{"caminho":"exemplo/produtos.json"}` (arquivo local indicado por
você) ou `{"nome":"a.json","conteudo":"…"}`.

**Limites honestos**: XML e YAML são as versões simples (registros /
lista de mapas escalares) — documento complexo gera erro claro, não
chute. Formatos binários (PDF, XLSX, imagens) estão fora do escopo:
aqui é texto/dados.

## API local

| Rota | O que faz |
| --- | --- |
| `GET /` | estojo de adaptadores (UI) |
| `GET /api/health` | `{"ok":true,"agente":"ara653","porta":6530}` |
| `GET /api/demo` | a demonstração em JSON |
| `POST /api/converter` | `{conteudo, de, para}` ou `{itens:[{nome,conteudo}], para}` |

## Testes

```console
make check   # testes + gráfico byte a byte + demo + lote de exemplo
```

Testes de núcleo (aspas CSV, ida e volta Markdown/HTML/XML/YAML,
aninhamento, tag sanitizada, lote com falha isolada), demo/gráfico
determinísticos, servidor (health/página/demo/POST) e CLI.

## Privacidade

Tudo roda na sua máquina: servidor só em `127.0.0.1:6530`, nenhuma
requisição externa, nenhuma credencial pedida ou gravada. Segredos
óbvios em mensagens de erro são mascarados (`token=••••`).

## Licença

MIT © 2026 allyxzs — veja [LICENSE](LICENSE).
