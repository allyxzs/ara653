// grafico.ts — SVG determinístico gerado pelo próprio código a
// partir da demo: bytes de entrada × saída por arquivo do lote.

import { executarDemo } from "./demo.ts";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function gerarGrafico(): string {
  const demo = executarDemo();
  const itens = demo.loteParaCsv.resultados;
  const max = Math.max(...itens.map((r) => Math.max(r.bytesEntrada, r.bytesSaida ?? 0)), 1);
  const L = 760;
  const alturaItem = 52;
  const topo = 96;
  const H = topo + itens.length * alturaItem + 70;
  const x0 = 200;
  const larguraMax = 400;
  const partes: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}" role="img">`,
    `<rect width="${L}" height="${H}" fill="#f7f2e7"/>`,
    `<text x="32" y="40" font-family="Georgia, serif" font-size="24" fill="#26303a">ARA 653 · lote da demonstração (destino CSV)</text>`,
    `<text x="32" y="64" font-family="monospace" font-size="13" fill="#5a5648">${demo.loteParaCsv.resumo.convertidos}/${demo.loteParaCsv.resumo.arquivos} convertidos · ${demo.loteParaCsv.resumo.linhas} linhas · ${demo.loteParaCsv.resumo.avisos} avisos de perda</text>`,
  ];
  itens.forEach((r, i) => {
    const y = topo + i * alturaItem;
    const wE = Math.max(Math.round((r.bytesEntrada / max) * larguraMax), 2);
    partes.push(
      `<text x="${x0 - 12}" y="${y + 14}" text-anchor="end" font-family="monospace" font-size="13" fill="#26303a">${esc(r.nome)}</text>`,
      `<rect x="${x0}" y="${y}" width="${wE}" height="14" rx="3" fill="#8a7a55"/>`,
      `<text x="${x0 + wE + 8}" y="${y + 12}" font-family="monospace" font-size="12" fill="#5a5648">entra ${r.bytesEntrada} B</text>`,
    );
    if (r.ok && r.bytesSaida !== undefined) {
      const wS = Math.max(Math.round((r.bytesSaida / max) * larguraMax), 2);
      partes.push(
        `<rect x="${x0}" y="${y + 20}" width="${wS}" height="14" rx="3" fill="#2e6f8e"/>`,
        `<text x="${x0 + wS + 8}" y="${y + 32}" font-family="monospace" font-size="12" fill="#5a5648">sai ${r.bytesSaida} B (${r.de} → csv)</text>`,
      );
    } else {
      partes.push(
        `<text x="${x0}" y="${y + 32}" font-family="monospace" font-size="12" fill="#a31621">falhou: ${esc(r.erro ?? "")}</text>`,
      );
    }
  });
  const yRodape = topo + itens.length * alturaItem + 30;
  partes.push(
    `<text x="32" y="${yRodape}" font-family="monospace" font-size="13" fill="#5a5648">arquivos fictícios fixos · conversão 100% local · offline</text>`,
    "</svg>",
  );
  return partes.join("\n") + "\n";
}
