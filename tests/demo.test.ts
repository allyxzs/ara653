import { test } from "node:test";
import assert from "node:assert/strict";
import { executarDemo, relatorioDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";

test("demo determinística com valores conferidos", () => {
  const a = executarDemo();
  const b = executarDemo();
  assert.deepEqual(a, b);
  assert.equal(a.dataReferencia, "2026-12-15");
  assert.equal(a.simulacaoLocal, true);
  const s = a.loteParaCsv.resumo;
  assert.equal(s.arquivos, 4);
  assert.equal(s.convertidos, 3);
  assert.equal(s.falhas, 1);
  assert.equal(s.linhas, 9);
  const quebrado = a.loteParaCsv.resultados.find((r) => r.nome === "quebrado.json");
  assert.equal(quebrado?.ok, false);
  assert.ok(a.exemploMarkdown.saida.includes("| pedido | cliente | total |"));
});

test("relatório da demo é estável e menciona o lote", () => {
  const texto = relatorioDemo();
  assert.equal(texto, relatorioDemo());
  assert.ok(texto.includes("3/4 convertidos"));
  assert.ok(texto.includes("quebrado.json"));
});

test("gráfico determinístico com os arquivos da demo", () => {
  const g = gerarGrafico();
  assert.equal(g, gerarGrafico());
  assert.ok(g.includes("produtos.json"));
  assert.ok(g.includes("3/4 convertidos"));
  assert.ok(g.startsWith("<svg"));
});
