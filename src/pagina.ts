// pagina.ts — UI-objeto do ARA 653: um estojo de adaptadores de
// tomada de viagem aberto, com zíper, elásticos e plugues de vários
// países (tipos A, C, G, I, N), um para cada formato de destino.
// Clicar num plugue escolhe o destino; "encaixar" converte de verdade
// pela API local e carimba o resultado como um carimbo de passaporte.

import type { Demo } from "./demo.ts";

const PLUGUES: Array<{ formato: string; tipo: string; pais: string; pinos: string }> = [
  { formato: "json", tipo: "A", pais: "EUA", pinos: "▮ ▮" },
  { formato: "csv", tipo: "C", pais: "Europa", pinos: "● ●" },
  { formato: "tsv", tipo: "G", pais: "Reino Unido", pinos: "▬ ▮ ▮" },
  { formato: "markdown", tipo: "I", pais: "Austrália", pinos: "╱ ╲ │" },
  { formato: "html", tipo: "N", pais: "Brasil", pinos: "● ● ●" },
  { formato: "xml", tipo: "F", pais: "Alemanha", pinos: "● ● ◠" },
  { formato: "yaml", tipo: "J", pais: "Suíça", pinos: "● ● ●" },
];

export function paginaHtml(demo: Demo): string {
  const plugues = PLUGUES.map(
    (p) => `<button class="plugue" data-formato="${p.formato}" aria-pressed="false">
      <span class="pinos">${p.pinos}</span>
      <b>${p.formato}</b>
      <small>tipo ${p.tipo} · ${p.pais}</small>
    </button>`,
  ).join("\n");
  const s = demo.loteParaCsv.resumo;
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARA 653 — Conversor de Formatos</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:Georgia,'Times New Roman',serif;color:#26303a;min-height:100vh;
background:repeating-linear-gradient(45deg,#33424f 0 14px,#2c3944 14px 28px)}
header{text-align:center;color:#f2e8d5;padding:22px 12px 4px}
h1{margin:0;font-size:32px;letter-spacing:1px}
.sub{margin:4px 0 0;color:#cdbf9f;font-style:italic}
.estojo{max-width:1060px;margin:16px auto 30px;background:#46586a;border:6px solid #22303c;
border-radius:26px;padding:0 0 20px;box-shadow:0 22px 44px #0009;position:relative}
.ziper{height:26px;border-bottom:4px dashed #c9a86a;border-radius:20px 20px 0 0;
background:repeating-linear-gradient(90deg,#22303c 0 10px,#c9a86a 10px 16px);position:relative}
.ziper::after{content:"◉";position:absolute;right:34px;top:14px;color:#e8d9ae;font-size:22px}
.etiqueta{position:absolute;top:44px;left:26px;background:#f2e8d5;color:#5d4a26;border:2px dashed #b08d4f;
border-radius:6px;padding:5px 12px;transform:rotate(-3deg);font-size:13px}
.plugues{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:14px;
padding:52px 26px 6px}
.plugue{background:linear-gradient(#fdfbf5,#e9e2cf);border:3px solid #22303c;border-radius:16px;
padding:14px 6px 10px;cursor:pointer;font:inherit;color:#26303a;position:relative;
box-shadow:inset 0 -8px 0 #d8cdb0,0 5px 8px #0006}
.plugue::before{content:"";position:absolute;left:8px;right:8px;top:44%;height:9px;
background:#a33b2e;opacity:.75;border-radius:4px}
.plugue .pinos{display:block;font-size:21px;letter-spacing:3px;color:#6b6f75;margin-bottom:12px}
.plugue b{display:block;font-size:19px;text-transform:uppercase;letter-spacing:1px}
.plugue small{color:#7a6a4a}
.plugue[aria-pressed="true"]{outline:4px solid #e0a32e;transform:translateY(-5px)}
.bolsos{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:16px 26px 0}
@media(max-width:760px){.bolsos{grid-template-columns:1fr}}
.bolso{background:#f7f2e7;border:3px solid #22303c;border-radius:14px;padding:16px;
box-shadow:inset 0 0 0 4px #e4d9bd}
.bolso h2{margin:0 0 10px;font-size:18px;text-transform:uppercase;letter-spacing:1px}
textarea,select{width:100%;font-family:ui-monospace,monospace;font-size:13px;border:2px solid #8a7a55;
border-radius:8px;background:#fffdf6;padding:9px}
textarea{min-height:150px}
pre{background:#fffdf6;border:2px solid #8a7a55;border-radius:8px;padding:10px;overflow:auto;
font-size:12.5px;min-height:150px;margin:0;white-space:pre-wrap}
button.acao{background:#a33b2e;color:#fdf6e3;border:3px solid #6e2115;border-radius:10px;
padding:10px 18px;font:inherit;font-weight:bold;cursor:pointer;margin-top:10px}
button.acao:hover{background:#bc4636}
.carimbo{display:inline-block;border:3px double #2e6f8e;color:#2e6f8e;border-radius:8px;
padding:3px 12px;transform:rotate(-2deg);text-transform:uppercase;letter-spacing:2px;font-weight:bold}
.avisos{color:#8a5a12;font-size:13.5px}
.placar{text-align:center;color:#f2e8d5;padding:14px 10px 0;font-style:italic}
label{font-size:13px;color:#5a5648;display:block;margin:8px 0 4px}
</style></head><body>
<header><h1>🔌 Conversor de Formatos</h1>
<p class="sub">ARA 653 · arquivos convertidos em lote entre formatos — 127.0.0.1:6530, nada sai da máquina</p></header>
<section class="estojo" aria-label="Estojo de adaptadores de viagem aberto">
<div class="ziper"></div>
<div class="etiqueta">estojo do viajante · 7 adaptadores</div>
<div class="plugues" role="group" aria-label="Formato de destino">${plugues}</div>
<div class="bolsos">
<section class="bolso"><h2>Bolso de entrada</h2>
<label for="de">Formato de origem</label>
<select id="de"><option>json</option><option>csv</option><option>tsv</option>
<option>markdown</option><option>html</option><option>xml</option><option>yaml</option></select>
<label for="conteudo">Cole o conteúdo</label>
<textarea id="conteudo">[{"sku":"CAM-01","nome":"Camiseta, básica","preco":59.9,"estoque":120},{"sku":"CAL-02","nome":"Calça jeans","preco":189.9,"estoque":45}]</textarea>
<button class="acao" id="converter">Encaixar adaptador e converter</button>
<p class="avisos" id="avisos"></p></section>
<section class="bolso"><h2>Bolso de saída</h2>
<p><span class="carimbo" id="carimbo">aguardando embarque</span></p>
<pre id="saida">Escolha um plugue (destino) e converta. Perdas de conversão são avisadas, nunca escondidas.</pre>
</section>
</div>
<p class="placar">Demo offline: ${s.convertidos}/${s.arquivos} arquivos convertidos para CSV · ${s.linhas} linhas · ${s.avisos} avisos de perda · 1 arquivo quebrado falhou sem derrubar o lote</p>
</section>
<script>
let destino='csv';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function marcar(){document.querySelectorAll('.plugue').forEach(b=>
 b.setAttribute('aria-pressed',String(b.dataset.formato===destino)))}
document.querySelectorAll('.plugue').forEach(b=>b.onclick=()=>{destino=b.dataset.formato;marcar()});
marcar();
document.getElementById('converter').onclick=async()=>{
 const corpo={conteudo:document.getElementById('conteudo').value,
  de:document.getElementById('de').value,para:destino};
 const r=await fetch('/api/converter',{method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify(corpo)});
 const d=await r.json();
 if(d.erro){document.getElementById('saida').textContent='⚠️ '+d.erro;
  document.getElementById('carimbo').textContent='plugue não encaixou';return}
 document.getElementById('saida').textContent=d.saida;
 document.getElementById('carimbo').textContent=d.de+' → '+d.para+' · '+d.linhas+' linhas';
 document.getElementById('avisos').innerHTML=d.avisos.map(a=>'⚠ '+esc(a)).join('<br>');
};
</script></body></html>
`;
}
