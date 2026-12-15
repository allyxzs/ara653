import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const BIN = join(RAIZ, "bin", "ara653");

function rodar(...args: string[]): string {
  return execFileSync(BIN, args, { cwd: RAIZ, encoding: "utf8" });
}

test("--version e help", () => {
  assert.equal(rodar("--version").trim(), "ara653 1.0.0");
  assert.ok(rodar("help").includes("converter"));
});

test("demo pela CLI", () => {
  const saida = rodar("demo");
  assert.ok(saida.includes("3/4 convertidos"));
});

test("converter exemplo para csv", () => {
  const saida = rodar("converter", "exemplo/produtos.json", "--para", "csv");
  assert.ok(saida.startsWith("sku,nome,preco,estoque"));
  assert.ok(saida.includes('"Camiseta, básica"'));
});

test("lote do manifesto de exemplo", () => {
  const saida = rodar("lote", "exemplo/lote.json", "--para", "markdown");
  assert.ok(saida.includes("3/3 convertidos"));
});

test("grafico pela CLI é o svg determinístico", () => {
  const saida = rodar("grafico");
  assert.ok(saida.startsWith("<svg"));
  assert.equal(saida, rodar("grafico"));
});
