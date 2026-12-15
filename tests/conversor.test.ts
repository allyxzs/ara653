import { test } from "node:test";
import assert from "node:assert/strict";
import {
  converter,
  converterLote,
  lerDelimitado,
  validarFormato,
  ErroConversao,
} from "../src/conversor.ts";

const JSON_PRODUTOS =
  '[{"sku":"CAM-01","nome":"Camiseta, básica","preco":59.9,"ativo":true},' +
  '{"sku":"CAL-02","nome":"Calça \\"jeans\\"","preco":189.9,"ativo":false}]';

test("json → csv escapa vírgula e aspas, avisa perda de tipos", () => {
  const r = converter(JSON_PRODUTOS, "json", "csv");
  assert.equal(r.linhas, 2);
  assert.ok(r.saida.includes('"Camiseta, básica"'));
  assert.ok(r.saida.includes('"Calça ""jeans"""'));
  assert.ok(r.avisos.some((a) => a.includes("tipos")));
});

test("csv → json infere número e booleano", () => {
  const r = converter("sku,preco,ativo\nCAM-01,59.9,true\n", "csv", "json");
  const dados = JSON.parse(r.saida);
  assert.deepEqual(dados, [{ sku: "CAM-01", preco: 59.9, ativo: true }]);
});

test("csv com campo entre aspas e quebra de linha interna", () => {
  const t = lerDelimitado('a,b\n"linha1\nlinha2",x\n', ",");
  assert.equal(t.linhas[0].a, "linha1\nlinha2");
  assert.equal(t.linhas[0].b, "x");
});

test("json aninhado vira texto com aviso", () => {
  const r = converter('[{"nome":"Ana","endereco":{"cidade":"Recife"}}]', "json", "csv");
  assert.ok(r.avisos.some((a) => a.includes("aninhado")));
  assert.ok(r.saida.includes("Recife"));
});

test("csv → markdown → csv ida e volta", () => {
  const md = converter("nome,cidade\nAna,Recife\nBruno,Curitiba\n", "csv", "markdown");
  assert.ok(md.saida.includes("| nome | cidade |"));
  const volta = converter(md.saida, "markdown", "csv");
  assert.equal(volta.saida, "nome,cidade\nAna,Recife\nBruno,Curitiba\n");
});

test("csv → html escapa e html → csv relê", () => {
  const html = converter("nome,nota\nAna <b>,5 & 6\n", "csv", "html");
  assert.ok(html.saida.includes("Ana &lt;b&gt;"));
  const volta = converter(html.saida, "html", "csv");
  assert.ok(volta.saida.includes("Ana <b>"));
});

test("json → xml → json ida e volta", () => {
  const xml = converter('[{"nome":"Ana","cidade":"Recife"}]', "json", "xml");
  assert.ok(xml.saida.includes("<nome>Ana</nome>"));
  const volta = converter(xml.saida, "xml", "json");
  assert.deepEqual(JSON.parse(volta.saida), [{ nome: "Ana", cidade: "Recife" }]);
});

test("coluna com espaço/acento vira tag xml válida com aviso", () => {
  const r = converter('[{"preço final":10}]', "json", "xml");
  assert.ok(r.saida.includes("<preco_final>10</preco_final>"));
  assert.ok(r.avisos.some((a) => a.includes("tag XML")));
});

test("yaml simples → csv e csv → yaml", () => {
  const csv = converter("- nome: Ana\n  cargo: design\n- nome: Bruno\n  cargo: suporte\n", "yaml", "csv");
  assert.equal(csv.saida, "nome,cargo\nAna,design\nBruno,suporte\n");
  const yaml = converter(csv.saida, "csv", "yaml");
  assert.ok(yaml.saida.startsWith("- nome: Ana\n  cargo: design\n"));
});

test("tsv separa por tabulação", () => {
  const r = converter("a\tb\n1\t2\n", "tsv", "csv");
  assert.equal(r.saida, "a,b\n1,2\n");
});

test("lote: falha de um arquivo não derruba os outros", () => {
  const { resultados, resumo } = converterLote(
    [
      { nome: "ok.json", conteudo: '[{"a":1}]' },
      { nome: "ruim.json", conteudo: "[{" },
      { nome: "sem-formato.xyz", conteudo: "oi" },
    ],
    "csv",
  );
  assert.equal(resumo.convertidos, 1);
  assert.equal(resumo.falhas, 2);
  assert.equal(resultados[0].ok, true);
  assert.ok(resultados[1].erro?.includes("JSON inválido"));
});

test("formato desconhecido e conteúdo vazio dão erro claro", () => {
  assert.throws(() => validarFormato("pdf"), ErroConversao);
  assert.throws(() => converter("  ", "json", "csv"), ErroConversao);
  assert.equal(validarFormato("md"), "markdown");
  assert.equal(validarFormato("yml"), "yaml");
});
