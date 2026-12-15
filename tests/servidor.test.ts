import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { criarServidor } from "../src/servidor.ts";

let servidor: Server;
let base = "";

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address();
  base = `http://127.0.0.1:${typeof endereco === "object" && endereco ? endereco.port : 0}`;
});

after(() => servidor.close());

test("health responde agente e porta", async () => {
  const r = await fetch(`${base}/api/health`);
  const d = (await r.json()) as Record<string, unknown>;
  assert.equal(d.ok, true);
  assert.equal(d.agente, "ara653");
  assert.equal(d.porta, 6530);
});

test("página é o estojo de adaptadores", async () => {
  const r = await fetch(`${base}/`);
  const html = await r.text();
  assert.ok(html.includes("estojo"));
  assert.ok(html.includes("plugue"));
  assert.ok(html.includes("6530"));
});

test("demo pela API", async () => {
  const r = await fetch(`${base}/api/demo`);
  const d = (await r.json()) as { loteParaCsv: { resumo: Record<string, number> } };
  assert.equal(d.loteParaCsv.resumo.convertidos, 3);
});

test("POST converter json → csv", async () => {
  const r = await fetch(`${base}/api/converter`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ conteudo: '[{"a":1,"b":"x,y"}]', de: "json", para: "csv" }),
  });
  const d = (await r.json()) as { saida: string; linhas: number };
  assert.equal(d.linhas, 1);
  assert.ok(d.saida.includes('"x,y"'));
});

test("POST lote e erro de formato", async () => {
  const r = await fetch(`${base}/api/converter`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      itens: [{ nome: "a.json", conteudo: '[{"a":1}]' }],
      para: "markdown",
    }),
  });
  const d = (await r.json()) as { resumo: Record<string, number> };
  assert.equal(d.resumo.convertidos, 1);
  const ruim = await fetch(`${base}/api/converter`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ conteudo: "x", de: "pdf", para: "csv" }),
  });
  assert.equal(ruim.status, 400);
});
