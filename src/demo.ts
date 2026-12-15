// demo.ts — demonstração determinística offline do ARA 653.
// Quatro arquivos fictícios fixos (data de referência 2026-12-15)
// convertidos em lote para CSV, mais uma conversão JSON→Markdown
// mostrada por inteiro. Nada de rede, nada de arquivo real.

import { converter, converterLote } from "./conversor.ts";
import type { ResultadoItemLote } from "./conversor.ts";

export const DATA_REFERENCIA = "2026-12-15";

export const ARQUIVOS_DEMO = [
  {
    nome: "produtos.json",
    conteudo:
      '[\n  {"sku": "CAM-01", "nome": "Camiseta, básica", "preco": 59.9, "estoque": 120},\n' +
      '  {"sku": "CAL-02", "nome": "Calça jeans", "preco": 189.9, "estoque": 45},\n' +
      '  {"sku": "TEN-03", "nome": "Tênis corrida", "preco": 349.9, "estoque": 30}\n]\n',
  },
  {
    nome: "pedidos.csv",
    conteudo:
      "pedido,cliente,total\n1001,Ana Souza,249.80\n1002,Bruno Lima,59.90\n" +
      "1003,Carla Reis,539.80\n1004,Diego Melo,189.90\n",
  },
  {
    nome: "equipe.yaml",
    conteudo:
      "- nome: Ana Souza\n  cargo: design\n  cidade: Recife\n" +
      "- nome: Bruno Lima\n  cargo: suporte\n  cidade: Curitiba\n",
  },
  {
    nome: "quebrado.json",
    conteudo: '[{"sku": "X-1", }]\n',
  },
];

export interface Demo {
  dataReferencia: string;
  simulacaoLocal: true;
  loteParaCsv: { resultados: ResultadoItemLote[]; resumo: Record<string, number> };
  exemploMarkdown: { de: string; para: string; saida: string; avisos: string[] };
}

export function executarDemo(): Demo {
  const lote = converterLote(ARQUIVOS_DEMO, "csv");
  const md = converter(ARQUIVOS_DEMO[1].conteudo, "csv", "markdown");
  return {
    dataReferencia: DATA_REFERENCIA,
    simulacaoLocal: true,
    loteParaCsv: lote,
    exemploMarkdown: { de: "csv", para: "markdown", saida: md.saida, avisos: md.avisos },
  };
}

export function relatorioDemo(demo: Demo = executarDemo()): string {
  const linhas: string[] = [
    `ARA 653 · Conversor de Formatos — demo offline (referência ${demo.dataReferencia})`,
    "Estojo de adaptadores aberto: 4 arquivos fictícios, destino CSV.",
    "",
  ];
  for (const r of demo.loteParaCsv.resultados) {
    if (r.ok) {
      linhas.push(
        `  ${r.nome.padEnd(16)} ${r.de} → csv · ${r.linhas} linhas · ` +
          `${r.bytesEntrada} → ${r.bytesSaida} bytes · ${r.avisos.length} aviso(s)`,
      );
      for (const aviso of r.avisos) linhas.push(`      ⚠ ${aviso}`);
    } else {
      linhas.push(`  ${r.nome.padEnd(16)} FALHOU: ${r.erro} (o lote continua)`);
    }
  }
  const s = demo.loteParaCsv.resumo;
  linhas.push(
    "",
    `Resumo do lote: ${s.convertidos}/${s.arquivos} convertidos · ${s.falhas} falha(s) · ` +
      `${s.linhas} linhas · ${s.bytesEntrada} → ${s.bytesSaida} bytes · ${s.avisos} aviso(s) de perda`,
    "",
    "E o mesmo pedidos.csv virando tabela Markdown:",
    "",
    demo.exemploMarkdown.saida.trimEnd(),
    "",
    "Tudo local: nenhum arquivo saiu desta máquina.",
  );
  return linhas.join("\n") + "\n";
}
