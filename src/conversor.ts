// conversor.ts — núcleo do ARA 653 Conversor de Formatos.
// Conversões REAIS e locais entre formatos de texto/dados:
// JSON, CSV, TSV, tabela Markdown, tabela HTML, XML simples e
// YAML simples (lista de mapas escalares). O modelo interno é uma
// tabela (colunas + linhas de texto); o que não cabe nela vira
// aviso explícito de perda, nunca silêncio. Zero dependências.

export const VERSAO = "1.0.0";
export const FORMATOS = ["json", "csv", "tsv", "markdown", "html", "xml", "yaml"] as const;
export type Formato = (typeof FORMATOS)[number];

export class ErroConversao extends Error {}

export interface Tabela {
  colunas: string[];
  linhas: Array<Record<string, string>>;
}

export interface ResultadoConversao {
  de: Formato;
  para: Formato;
  saida: string;
  colunas: string[];
  linhas: number;
  bytesEntrada: number;
  bytesSaida: number;
  avisos: string[];
}

export interface ItemLote {
  nome: string;
  conteudo: string;
  de?: string;
}

export interface ResultadoItemLote {
  nome: string;
  ok: boolean;
  de?: Formato;
  para: Formato;
  linhas?: number;
  bytesEntrada: number;
  bytesSaida?: number;
  avisos: string[];
  erro?: string;
  saida?: string;
}

export function validarFormato(valor: unknown): Formato {
  const v = String(valor ?? "").toLowerCase().trim();
  const apelidos: Record<string, Formato> = {
    md: "markdown",
    yml: "yaml",
    htm: "html",
  };
  const f = apelidos[v] ?? v;
  if ((FORMATOS as readonly string[]).includes(f)) return f as Formato;
  throw new ErroConversao(
    `formato desconhecido: ${JSON.stringify(valor)} (use ${FORMATOS.join(", ")})`,
  );
}

export function formatoDoNome(nome: string): Formato | undefined {
  const ext = nome.toLowerCase().split(".").pop() ?? "";
  try {
    return validarFormato(ext);
  } catch {
    return undefined;
  }
}

/** Mascara segredos óbvios em qualquer texto de saída/erro. */
export function mascararSegredos(texto: string): string {
  return texto
    .replace(/(token|senha|password|secret|api[_-]?key)\s*[:=]\s*\S+/gi, "$1=••••")
    .replace(/Bearer\s+\S+/g, "Bearer ••••");
}

// ---------- leitura (parse) ----------

function celulaTexto(valor: unknown, avisos: string[], coluna: string): string {
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "object") {
    avisos.push(`coluna "${coluna}": valor aninhado virou texto JSON (estrutura perdida)`);
    return JSON.stringify(valor);
  }
  return String(valor);
}

function tabelaDeObjetos(objetos: Array<Record<string, unknown>>, avisos: string[]): Tabela {
  const colunas: string[] = [];
  for (const obj of objetos) {
    for (const chave of Object.keys(obj)) {
      if (!colunas.includes(chave)) colunas.push(chave);
    }
  }
  const linhas = objetos.map((obj) => {
    const linha: Record<string, string> = {};
    for (const coluna of colunas) linha[coluna] = celulaTexto(obj[coluna], avisos, coluna);
    return linha;
  });
  return { colunas, linhas };
}

export function lerJson(conteudo: string, avisos: string[]): Tabela {
  let dados: unknown;
  try {
    dados = JSON.parse(conteudo);
  } catch {
    throw new ErroConversao("JSON inválido");
  }
  if (Array.isArray(dados)) {
    if (dados.length === 0) return { colunas: [], linhas: [] };
    if (dados.every((d) => typeof d === "object" && d !== null && !Array.isArray(d))) {
      return tabelaDeObjetos(dados as Array<Record<string, unknown>>, avisos);
    }
    avisos.push("lista de valores simples virou tabela de uma coluna (valor)");
    return {
      colunas: ["valor"],
      linhas: dados.map((d) => ({ valor: celulaTexto(d, avisos, "valor") })),
    };
  }
  if (typeof dados === "object" && dados !== null) {
    avisos.push("objeto único virou tabela chave/valor");
    const obj = dados as Record<string, unknown>;
    return {
      colunas: ["chave", "valor"],
      linhas: Object.entries(obj).map(([chave, valor]) => ({
        chave,
        valor: celulaTexto(valor, avisos, chave),
      })),
    };
  }
  throw new ErroConversao("JSON precisa ser lista de objetos ou objeto");
}

/** CSV/TSV com aspas (RFC 4180 simplificado): campos entre aspas
 *  podem conter o separador, quebras de linha e aspas dobradas. */
export function lerDelimitado(conteudo: string, separador: string): Tabela {
  const registros: string[][] = [];
  let campo = "";
  let registro: string[] = [];
  let emAspas = false;
  const texto = conteudo.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (emAspas) {
      if (c === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else emAspas = false;
      } else campo += c;
    } else if (c === '"' && campo === "") {
      emAspas = true;
    } else if (c === separador) {
      registro.push(campo);
      campo = "";
    } else if (c === "\n") {
      registro.push(campo);
      campo = "";
      registros.push(registro);
      registro = [];
    } else campo += c;
  }
  if (campo !== "" || registro.length > 0) {
    registro.push(campo);
    registros.push(registro);
  }
  const uteis = registros.filter((r) => !(r.length === 1 && r[0] === ""));
  if (uteis.length === 0) throw new ErroConversao("arquivo vazio, sem cabeçalho");
  const colunas = uteis[0].map((c, i) => c.trim() || `coluna_${i + 1}`);
  const linhas = uteis.slice(1).map((r) => {
    const linha: Record<string, string> = {};
    colunas.forEach((coluna, i) => {
      linha[coluna] = r[i] ?? "";
    });
    return linha;
  });
  return { colunas, linhas };
}

export function lerMarkdown(conteudo: string): Tabela {
  const linhasTexto = conteudo
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("|"));
  if (linhasTexto.length < 2) throw new ErroConversao("tabela Markdown não encontrada");
  const celulas = (l: string): string[] =>
    l
      .replace(/^\||\|$/g, "")
      .split(/(?<!\\)\|/)
      .map((c) => c.trim().replace(/\\\|/g, "|"));
  const colunas = celulas(linhasTexto[0]);
  const corpo = linhasTexto.slice(1).filter((l) => !/^\|?[\s:|-]+\|?$/.test(l));
  const linhas = corpo.map((l) => {
    const cs = celulas(l);
    const linha: Record<string, string> = {};
    colunas.forEach((coluna, i) => {
      linha[coluna] = cs[i] ?? "";
    });
    return linha;
  });
  return { colunas, linhas };
}

function decodificarEntidades(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

export function lerHtml(conteudo: string): Tabela {
  const linhasHtml = [...conteudo.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => m[1]);
  if (linhasHtml.length === 0) throw new ErroConversao("nenhuma linha <tr> encontrada no HTML");
  const celulasDe = (linha: string, tag: string): string[] =>
    [...linha.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "gi"))].map((m) =>
      decodificarEntidades(m[1].replace(/<[^>]+>/g, "")).trim(),
    );
  let colunas = celulasDe(linhasHtml[0], "th");
  let corpo = linhasHtml.slice(1);
  if (colunas.length === 0) {
    colunas = celulasDe(linhasHtml[0], "td").map((_, i) => `coluna_${i + 1}`);
    corpo = linhasHtml;
  }
  const linhas = corpo.map((l) => {
    const cs = celulasDe(l, "td");
    const linha: Record<string, string> = {};
    colunas.forEach((coluna, i) => {
      linha[coluna] = cs[i] ?? "";
    });
    return linha;
  });
  return { colunas, linhas };
}

export function lerXml(conteudo: string, avisos: string[]): Tabela {
  const semPrologo = conteudo.replace(/<\?xml[\s\S]*?\?>/, "").trim();
  const raiz = semPrologo.match(/^<([\w-]+)[^>]*>([\s\S]*)<\/\1>\s*$/);
  if (!raiz) throw new ErroConversao("XML simples esperado: <raiz><registro>…</registro></raiz>");
  const registros = [...raiz[2].matchAll(/<([\w-]+)[^>]*>([\s\S]*?)<\/\1>/g)];
  if (registros.length === 0) throw new ErroConversao("nenhum registro encontrado no XML");
  const objetos: Array<Record<string, unknown>> = registros.map((r) => {
    const obj: Record<string, unknown> = {};
    for (const campo of r[2].matchAll(/<([\w-]+)[^>]*>([\s\S]*?)<\/\1>/g)) {
      if (/<[\w-]+/.test(campo[2])) {
        avisos.push(`campo "${campo[1]}": XML aninhado virou texto (estrutura perdida)`);
      }
      obj[campo[1]] = decodificarEntidades(campo[2].replace(/<[^>]+>/g, "")).trim();
    }
    return obj;
  });
  return tabelaDeObjetos(objetos, avisos);
}

/** YAML simples: lista de mapas com escalares (`- chave: valor`). */
export function lerYaml(conteudo: string): Tabela {
  const objetos: Array<Record<string, unknown>> = [];
  let atual: Record<string, unknown> | undefined;
  for (const bruta of conteudo.split("\n")) {
    const linha = bruta.replace(/\s+$/, "");
    if (!linha.trim() || linha.trim().startsWith("#")) continue;
    const item = linha.match(/^-\s+(.*)$/);
    const par = (item ? item[1] : linha.trim()).match(/^([\wÀ-ÿ -]+):\s*(.*)$/);
    if (item) {
      atual = {};
      objetos.push(atual);
    }
    if (!par || !atual) {
      throw new ErroConversao(
        "YAML simples esperado: lista de mapas (- chave: valor), sem aninhamento",
      );
    }
    let valor = par[2].trim();
    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1);
    }
    atual[par[1].trim()] = valor;
  }
  if (objetos.length === 0) throw new ErroConversao("nenhum item encontrado no YAML");
  const avisos: string[] = [];
  return tabelaDeObjetos(objetos, avisos);
}

export function ler(conteudo: string, de: Formato, avisos: string[]): Tabela {
  switch (de) {
    case "json":
      return lerJson(conteudo, avisos);
    case "csv":
      return lerDelimitado(conteudo, ",");
    case "tsv":
      return lerDelimitado(conteudo, "\t");
    case "markdown":
      return lerMarkdown(conteudo);
    case "html":
      return lerHtml(conteudo);
    case "xml":
      return lerXml(conteudo, avisos);
    case "yaml":
      return lerYaml(conteudo);
  }
}

// ---------- escrita (serialize) ----------

function inferirTipo(texto: string): unknown {
  if (texto === "") return null;
  if (texto === "true") return true;
  if (texto === "false") return false;
  if (/^-?\d+$/.test(texto) && String(Number(texto)) === texto) return Number(texto);
  if (/^-?\d+\.\d+$/.test(texto)) return Number(texto);
  return texto;
}

function escaparDelimitado(valor: string, separador: string): string {
  if (valor.includes(separador) || valor.includes('"') || valor.includes("\n")) {
    return `"${valor.replace(/"/g, '""')}"`;
  }
  return valor;
}

function escaparHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function tagXml(coluna: string, avisos: string[]): string {
  const tag = coluna
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "_")
    .replace(/^(\d)/, "_$1");
  if (tag !== coluna) avisos.push(`coluna "${coluna}" virou a tag XML <${tag}>`);
  return tag || "campo";
}

export function escrever(tabela: Tabela, para: Formato, avisos: string[]): string {
  const { colunas, linhas } = tabela;
  switch (para) {
    case "json": {
      avisos.push("tipos inferidos do texto (números e booleanos voltam a ser tipos)");
      const objetos = linhas.map((linha) => {
        const obj: Record<string, unknown> = {};
        for (const coluna of colunas) obj[coluna] = inferirTipo(linha[coluna] ?? "");
        return obj;
      });
      return JSON.stringify(objetos, null, 2) + "\n";
    }
    case "csv":
    case "tsv": {
      const sep = para === "csv" ? "," : "\t";
      avisos.push("tudo vira texto: tipos (número/booleano/nulo) não sobrevivem");
      const linhasTexto = [
        colunas.map((c) => escaparDelimitado(c, sep)).join(sep),
        ...linhas.map((l) => colunas.map((c) => escaparDelimitado(l[c] ?? "", sep)).join(sep)),
      ];
      return linhasTexto.join("\n") + "\n";
    }
    case "markdown": {
      const cel = (v: string) => v.replace(/\|/g, "\\|").replace(/\n/g, " ");
      avisos.push("quebras de linha dentro de células viram espaço");
      return (
        [
          `| ${colunas.map(cel).join(" | ")} |`,
          `| ${colunas.map(() => "---").join(" | ")} |`,
          ...linhas.map((l) => `| ${colunas.map((c) => cel(l[c] ?? "")).join(" | ")} |`),
        ].join("\n") + "\n"
      );
    }
    case "html": {
      const cab = colunas.map((c) => `<th>${escaparHtml(c)}</th>`).join("");
      const corpo = linhas
        .map(
          (l) =>
            `    <tr>${colunas.map((c) => `<td>${escaparHtml(l[c] ?? "")}</td>`).join("")}</tr>`,
        )
        .join("\n");
      return `<table>\n  <thead><tr>${cab}</tr></thead>\n  <tbody>\n${corpo}\n  </tbody>\n</table>\n`;
    }
    case "xml": {
      const partes = ['<?xml version="1.0" encoding="UTF-8"?>', "<registros>"];
      for (const linha of linhas) {
        partes.push("  <registro>");
        for (const coluna of colunas) {
          const tag = tagXml(coluna, avisos);
          partes.push(`    <${tag}>${escaparHtml(linha[coluna] ?? "")}</${tag}>`);
        }
        partes.push("  </registro>");
      }
      partes.push("</registros>");
      return partes.join("\n") + "\n";
    }
    case "yaml": {
      avisos.push("YAML simples: só escalares, sem aninhamento nem âncoras");
      const escalar = (v: string) =>
        v === "" || /[:#\n]|^-/.test(v) ? JSON.stringify(v) : v;
      return (
        linhas
          .map((l) =>
            colunas
              .map((c, i) => `${i === 0 ? "- " : "  "}${c}: ${escalar(l[c] ?? "")}`)
              .join("\n"),
          )
          .join("\n") + "\n"
      );
    }
  }
}

// ---------- conversão ----------

export function converter(conteudo: string, de: Formato, para: Formato): ResultadoConversao {
  if (!conteudo.trim()) throw new ErroConversao("conteúdo vazio");
  const avisos: string[] = [];
  const tabela = ler(conteudo, de, avisos);
  const saida = escrever(tabela, para, avisos);
  return {
    de,
    para,
    saida,
    colunas: tabela.colunas,
    linhas: tabela.linhas.length,
    bytesEntrada: Buffer.byteLength(conteudo),
    bytesSaida: Buffer.byteLength(saida),
    avisos: [...new Set(avisos)],
  };
}

/** Lote: cada item converte ou falha sozinho; o relatório diz tudo. */
export function converterLote(
  itens: ItemLote[],
  para: Formato,
): { resultados: ResultadoItemLote[]; resumo: Record<string, number> } {
  const resultados: ResultadoItemLote[] = itens.map((item) => {
    const bytesEntrada = Buffer.byteLength(item.conteudo ?? "");
    try {
      const de = item.de ? validarFormato(item.de) : formatoDoNome(item.nome);
      if (!de) throw new ErroConversao(`não sei o formato de "${item.nome}" (informe "de")`);
      const r = converter(item.conteudo, de, para);
      return {
        nome: item.nome,
        ok: true,
        de,
        para,
        linhas: r.linhas,
        bytesEntrada,
        bytesSaida: r.bytesSaida,
        avisos: r.avisos,
        saida: r.saida,
      };
    } catch (erro) {
      return {
        nome: item.nome,
        ok: false,
        para,
        bytesEntrada,
        avisos: [],
        erro: mascararSegredos(erro instanceof Error ? erro.message : String(erro)),
      };
    }
  });
  const ok = resultados.filter((r) => r.ok);
  return {
    resultados,
    resumo: {
      arquivos: resultados.length,
      convertidos: ok.length,
      falhas: resultados.length - ok.length,
      linhas: ok.reduce((s, r) => s + (r.linhas ?? 0), 0),
      bytesEntrada: resultados.reduce((s, r) => s + r.bytesEntrada, 0),
      bytesSaida: ok.reduce((s, r) => s + (r.bytesSaida ?? 0), 0),
      avisos: resultados.reduce((s, r) => s + r.avisos.length, 0),
    },
  };
}
