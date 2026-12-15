// servidor.ts — HTTP local do ARA 653, só em 127.0.0.1:6530.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { executarDemo } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";
import {
  converter,
  converterLote,
  validarFormato,
  ErroConversao,
  VERSAO,
} from "./conversor.ts";
import type { ItemLote } from "./conversor.ts";

export const PORTA_PADRAO = 6530;
const LIMITE_CORPO = 2 * 1024 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
  });
  res.end(corpo);
}

async function lerJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new ErroConversao("corpo da requisição grande demais");
    pedacos.push(buffer);
  }
  let dados: unknown;
  try {
    dados = JSON.parse(Buffer.concat(pedacos).toString("utf8"));
  } catch {
    throw new ErroConversao("corpo não é JSON válido");
  }
  if (typeof dados !== "object" || dados === null) {
    throw new ErroConversao("corpo precisa ser um objeto JSON");
  }
  return dados as Record<string, unknown>;
}

export function criarServidor(): Server {
  const demo = executarDemo();
  return createServer(async (req, res) => {
    const caminho = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    try {
      if (caminho === "/") {
        if (req.method !== "GET") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        const html = paginaHtml(demo);
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-length": Buffer.byteLength(html),
          "cache-control": "no-store",
        });
        return res.end(html);
      }
      if (caminho === "/api/health") {
        return responderJson(res, 200, { ok: true, agente: "ara653", porta: PORTA_PADRAO, versao: VERSAO });
      }
      if (caminho === "/api/demo") {
        return responderJson(res, 200, { ok: true, ...demo });
      }
      if (caminho === "/api/converter") {
        if (req.method !== "POST") return responderJson(res, 405, { ok: false, erro: "use POST /api/converter" });
        const corpo = await lerJson(req);
        const para = validarFormato(corpo.para ?? "csv");
        if (Array.isArray(corpo.itens)) {
          const itens = corpo.itens as ItemLote[];
          return responderJson(res, 200, { ok: true, ...converterLote(itens, para) });
        }
        const conteudo = String(corpo.conteudo ?? "");
        const de = validarFormato(corpo.de ?? "json");
        return responderJson(res, 200, { ok: true, ...converter(conteudo, de, para) });
      }
      return responderJson(res, 404, { ok: false, erro: `rota não encontrada: ${caminho}` });
    } catch (erro) {
      if (erro instanceof ErroConversao) {
        return responderJson(res, 400, { ok: false, erro: erro.message });
      }
      return responderJson(res, 500, { ok: false, erro: "erro interno" });
    }
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 653 · Conversor de Formatos em http://127.0.0.1:${porta}/`);
    console.log("Estojo de adaptadores aberto. Ctrl+C para fechar o zíper.");
  });
  return servidor;
}
