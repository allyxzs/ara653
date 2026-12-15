// main.ts — CLI do ARA 653 Conversor de Formatos.
//
//   bin/ara653 demo [--json]
//   bin/ara653 converter <arquivo> --para csv [--de json] [--saida arq]
//   bin/ara653 lote <manifesto.json> --para markdown [--destino pasta]
//   bin/ara653 grafico [arquivo]
//   bin/ara653 serve [--porta 6530]
//
// O manifesto do lote é {"arquivos":[{"nome":"a.json","conteudo":"…"}]}
// ou {"arquivos":[{"caminho":"exemplo/produtos.json"}]} (caminho local
// indicado por você). Sem --destino, o lote só relata; com --destino,
// grava cada convertido na pasta indicada. Nada sai da máquina.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { executarDemo, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO } from "./servidor.ts";
import {
  converter,
  converterLote,
  formatoDoNome,
  mascararSegredos,
  validarFormato,
  ErroConversao,
  VERSAO,
  FORMATOS,
} from "./conversor.ts";
import type { ItemLote } from "./conversor.ts";

export { VERSAO };

const AJUDA = `ARA 653 · Conversor de Formatos ${VERSAO}
Um estojo de adaptadores: cada formato encaixa no outro, localmente.

Converte arquivos em lote entre formatos de texto/dados
(${FORMATOS.join(", ")}) sem sair desta máquina. O que não
sobrevive à conversão (tipos, aninhamento, quebras de linha) é
avisado no relatório — nunca escondido.

Uso:
  ./bin/ara653 demo                       demonstração offline
  ./bin/ara653 demo --json                a mesma demo em JSON
  ./bin/ara653 converter exemplo/produtos.json --para csv
  ./bin/ara653 converter arq.csv --para json --saida arq.json
  ./bin/ara653 lote exemplo/lote.json --para markdown
  ./bin/ara653 lote exemplo/lote.json --para csv --destino convertidos/
  ./bin/ara653 grafico                    imprime assets/grafico.svg
  ./bin/ara653 grafico arq.svg            grava o gráfico em arq.svg
  ./bin/ara653 serve                      estojo web em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara653 --version                  versão
  ./bin/ara653 help                       esta ajuda

Sem --de, o formato de origem vem da extensão do arquivo.
XML e YAML são as versões simples (registros/lista de mapas
escalares); documento complexo gera erro claro, não chute.
`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

function posicionais(args: string[]): string[] {
  const comValor = new Set(["--para", "--de", "--saida", "--destino", "--porta"]);
  const r: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (comValor.has(args[i])) i++;
    else if (!args[i].startsWith("--")) r.push(args[i]);
  }
  return r;
}

function lerItensDoManifesto(caminho: string): ItemLote[] {
  let dados: unknown;
  try {
    dados = JSON.parse(readFileSync(caminho, "utf8"));
  } catch {
    throw new ErroConversao(`manifesto inválido ou ilegível: ${caminho}`);
  }
  const arquivos = (dados as { arquivos?: unknown }).arquivos;
  if (!Array.isArray(arquivos)) {
    throw new ErroConversao('manifesto precisa de {"arquivos":[...]}');
  }
  return arquivos.map((bruto) => {
    const item = bruto as { nome?: string; conteudo?: string; caminho?: string; de?: string };
    if (item.caminho) {
      return {
        nome: item.nome ?? basename(item.caminho),
        conteudo: readFileSync(item.caminho, "utf8"),
        de: item.de,
      };
    }
    if (item.nome && typeof item.conteudo === "string") {
      return { nome: item.nome, conteudo: item.conteudo, de: item.de };
    }
    throw new ErroConversao('cada arquivo do manifesto precisa de "caminho" ou "nome"+"conteudo"');
  });
}

const EXTENSAO: Record<string, string> = { markdown: "md", yaml: "yaml" };

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "-v":
      case "version":
        console.log(`ara653 ${VERSAO}`);
        return 0;
      case "demo": {
        const demo = executarDemo();
        if (args.includes("--json")) console.log(JSON.stringify({ ok: true, ...demo }, null, 2));
        else process.stdout.write(relatorioDemo(demo));
        return 0;
      }
      case "grafico": {
        const svg = gerarGrafico();
        const destino = posicionais(args)[0];
        if (destino) writeFileSync(destino, svg);
        else process.stdout.write(svg);
        return 0;
      }
      case "serve": {
        const portaBruta = opcao(args, "--porta");
        const porta = portaBruta === undefined ? PORTA_PADRAO : Number(portaBruta);
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          throw new ErroConversao(`porta inválida: ${portaBruta}`);
        }
        servir(porta);
        return 0;
      }
      case "converter": {
        const [arquivo] = posicionais(args);
        if (!arquivo) throw new ErroConversao("uso: converter <arquivo> --para <formato>");
        const para = validarFormato(opcao(args, "--para") ?? "csv");
        const de = opcao(args, "--de")
          ? validarFormato(opcao(args, "--de"))
          : formatoDoNome(arquivo);
        if (!de) throw new ErroConversao(`não sei o formato de "${arquivo}" (use --de)`);
        const r = converter(readFileSync(arquivo, "utf8"), de, para);
        for (const aviso of r.avisos) console.error(`⚠ ${aviso}`);
        const saida = opcao(args, "--saida");
        if (saida) {
          writeFileSync(saida, r.saida);
          console.log(
            `${mascararSegredos(arquivo)} (${de}) → ${mascararSegredos(saida)} (${para}): ` +
              `${r.linhas} linhas, ${r.bytesEntrada} → ${r.bytesSaida} bytes`,
          );
        } else {
          process.stdout.write(r.saida);
        }
        return 0;
      }
      case "lote": {
        const [manifesto] = posicionais(args);
        if (!manifesto) throw new ErroConversao("uso: lote <manifesto.json> --para <formato>");
        const para = validarFormato(opcao(args, "--para") ?? "csv");
        const itens = lerItensDoManifesto(manifesto);
        const { resultados, resumo } = converterLote(itens, para);
        const destino = opcao(args, "--destino");
        if (destino) mkdirSync(destino, { recursive: true });
        for (const r of resultados) {
          if (r.ok) {
            let gravado = "";
            if (destino && r.saida !== undefined) {
              const nomeSaida =
                basename(r.nome, extname(r.nome)) + "." + (EXTENSAO[para] ?? para);
              writeFileSync(join(destino, nomeSaida), r.saida);
              gravado = ` → ${join(destino, nomeSaida)}`;
            }
            console.log(
              `  ${r.nome.padEnd(22)} ${r.de} → ${para} · ${r.linhas} linhas · ` +
                `${r.bytesEntrada} → ${r.bytesSaida} bytes${gravado}`,
            );
            for (const aviso of r.avisos) console.log(`      ⚠ ${aviso}`);
          } else {
            console.log(`  ${r.nome.padEnd(22)} FALHOU: ${r.erro}`);
          }
        }
        console.log(
          `Resumo: ${resumo.convertidos}/${resumo.arquivos} convertidos · ${resumo.falhas} falha(s) · ` +
            `${resumo.linhas} linhas · ${resumo.bytesEntrada} → ${resumo.bytesSaida} bytes · ` +
            `${resumo.avisos} aviso(s) de perda` +
            (destino ? "" : " · (sem --destino: nada foi gravado)"),
        );
        return resumo.falhas > 0 ? 2 : 0;
      }
      default:
        console.error(`comando desconhecido: ${mascararSegredos(comando)}\n`);
        console.log(AJUDA);
        return 1;
    }
  } catch (erro) {
    if (erro instanceof ErroConversao) {
      console.error(`erro: ${mascararSegredos(erro.message)}`);
      return 1;
    }
    if (erro instanceof Error && "code" in erro) {
      console.error(`erro: ${mascararSegredos(erro.message)}`);
      return 1;
    }
    throw erro;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = executar(process.argv.slice(2));
}
