// Gera um site estático para cada pasta em clientes/<slug>/ a partir do dados.json.
// Uso:  node gerar.mjs            (gera todas)
//       node gerar.mjs <slug>     (gera só uma)
// Saída: sites/<slug>/index.html + estilo.css + imagens/  (pasta autocontida, pronta pra subir em qualquer hospedagem)

import fs from "node:fs";
import path from "node:path";

const raiz = path.dirname(new URL(import.meta.url).pathname);
const pastaClientes = path.join(raiz, "clientes");
const pastaSites = path.join(raiz, "sites");
const css = fs.readFileSync(path.join(raiz, "modelo", "estilo.css"), "utf8");

// ---------- utilidades ----------
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const paragrafos = (t = "") => String(t).split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p.trim())}</p>`).join("\n");

function hexParaRgb(hex) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const rgbParaHex = (rgb) => "#" + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const misturar = (a, b, t) => rgbParaHex(hexParaRgb(a).map((v, i) => v + (hexParaRgb(b)[i] - v) * t));
function luminancia(hex) {
  const [r, g, b] = hexParaRgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function linkZap(numero, mensagem, ddi = "55") {
  let n = String(numero || "").replace(/\D/g, "");
  if (!n.startsWith(ddi)) n = ddi + n;
  return `https://wa.me/${n}?text=${encodeURIComponent(mensagem || "")}`;
}

const iconeZap = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.7.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8h0c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4C2.7 15.6 2.2 13.8 2.2 12 2.2 6.6 6.6 2.2 12 2.2c2.6 0 5.1 1 6.9 2.9 1.8 1.8 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8zm8.4-18.2C18.1 1.3 15.1 0 12 0 5.4 0 .1 5.3.1 11.9c0 2.1.6 4.2 1.6 6L0 24l6.3-1.7c1.8 1 3.7 1.5 5.7 1.5 6.6 0 11.9-5.3 11.9-11.9 0-3.2-1.2-6.2-3.5-8.3z"/></svg>`;

// Traço em forma de arco de sobrancelha, desenhado como um fio
const fio = `<svg class="fio" viewBox="0 0 320 40" fill="none" aria-hidden="true"><path d="M2 34 C 70 6, 170 -2, 230 10 S 300 28, 318 32" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M14 33 C 80 10, 165 4, 226 14" stroke="currentColor" stroke-width=".75" stroke-linecap="round" opacity=".55"/></svg>`;

// Imagem provisória quando a cliente ainda não mandou a foto
function provisoria(destino, nome, rotulo, w, h, cor) {
  const arquivo = `provisoria-${nome}.svg`;
  const fundo = misturar(cor, "#ffffff", 0.82);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${fundo}"/><path d="M${w * 0.2} ${h * 0.55} C ${w * 0.4} ${h * 0.4}, ${w * 0.65} ${h * 0.38}, ${w * 0.82} ${h * 0.5}" stroke="${cor}" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/><text x="50%" y="${h * 0.68}" text-anchor="middle" font-family="sans-serif" font-size="${Math.round(w / 22)}" fill="${cor}" opacity=".75">${esc(rotulo)}</text></svg>`;
  fs.writeFileSync(path.join(destino, "imagens", arquivo), svg);
  return `imagens/${arquivo}`;
}

// ---------- geração ----------
function gerar(slug) {
  const origem = path.join(pastaClientes, slug);
  const d = JSON.parse(fs.readFileSync(path.join(origem, "dados.json"), "utf8"));
  const destino = path.join(pastaSites, slug);
  fs.rmSync(destino, { recursive: true, force: true });
  fs.mkdirSync(path.join(destino, "imagens"), { recursive: true });

  // copia as imagens enviadas
  const pastaImgs = path.join(origem, "imagens");
  const existentes = new Set(fs.existsSync(pastaImgs) ? fs.readdirSync(pastaImgs) : []);
  for (const f of existentes) fs.copyFileSync(path.join(pastaImgs, f), path.join(destino, "imagens", f));

  const cor = d.cores?.marca || "#6e3b4e";
  const img = (arquivo, nomeProv, rotulo, w = 800, h = 1000) =>
    arquivo && existentes.has(arquivo) ? `imagens/${arquivo}` : provisoria(destino, nomeProv, rotulo, w, h, cor);

  const zap = (msg) => linkZap(d.contato.whatsapp, msg || d.contato.mensagem_whatsapp, d.contato.ddi || "55");
  const T = { agendar: "Agendar", ...(d.textos || {}) };
  const semProvisoria = d.provisorias === false;
  const destaque = d.cores?.destaque || "#1f9d55";
  const marcaEscura = misturar(cor, "#000000", 0.22);
  const contraste = luminancia(cor) > 0.45 ? "#2a1f1c" : "#ffffff";
  const pele = d.cores?.fundo_suave || misturar(cor, "#ffffff", 0.9);

  const s = d.secoes || {};
  const nav = [
    ["servicos", "Serviços", d.servicos?.length],
    ["como-funciona", "Como funciona", d.etapas?.length],
    ["resultados", "Resultados", d.resultados?.length],
    ["sobre", "Sobre mim", true],
    ["duvidas", "Dúvidas", d.perguntas?.length],
    ["onde", (d.textos && d.textos.onde) || "Onde atendo", true],
  ].filter((n) => n[2]);

  const logo = d.marca.logo && existentes.has(d.marca.logo)
    ? `<img src="imagens/${esc(d.marca.logo)}" alt="${esc(d.marca.nome_studio)}">`
    : `<span>${esc(d.marca.nome_topo || d.marca.nome_studio)}</span>`;

  const servicosHtml = (d.servicos || []).map((sv, i) => `
        <article class="servico${!sv.imagem && semProvisoria ? " servico--sem-foto" : ""}">
          ${!sv.imagem && semProvisoria ? "" : `<img src="${img(sv.imagem, `servico-${i + 1}`, sv.nome, 600, 600)}" alt="${esc(sv.nome)}" loading="lazy" width="180" height="180">`}
          <div>
            <h3>${esc(sv.nome)}</h3>
            <p>${esc(sv.descricao)}</p>
            <dl>
              ${sv.duracao ? `<div><dt>Duração</dt><dd>${esc(sv.duracao)}</dd></div>` : ""}
              ${sv.durabilidade ? `<div><dt>Dura</dt><dd>${esc(sv.durabilidade)}</dd></div>` : ""}
              ${sv.preco ? `<div><dt>Valor</dt><dd>${esc(sv.preco)}</dd></div>` : ""}
            </dl>
          </div>
          <a class="servico__link" href="${zap(`Olá! Vi seu site e quero saber mais sobre ${sv.nome}.`)}" target="_blank" rel="noopener">Quero esse</a>
        </article>`).join("");

  const etapasHtml = (d.etapas || []).map((e) => `
        <li><h3>${esc(e.titulo)}</h3><p>${esc(e.texto)}</p></li>`).join("");

  const resultadosHtml = (d.resultados || []).map((r, i) => `
        <figure>
          <img src="${img(r.imagem, `resultado-${i + 1}`, "Antes e depois", 800, 800)}" alt="${esc(r.legenda || "Resultado")}" loading="lazy" width="400" height="400">
          ${r.legenda ? `<figcaption>${esc(r.legenda)}</figcaption>` : ""}
        </figure>`).join("");

  const depoimentosHtml = (d.depoimentos || []).map((dp) => `
        <blockquote><p>“${esc(dp.texto)}”</p><footer>${esc(dp.nome)}</footer></blockquote>`).join("");

  const perguntasHtml = (d.perguntas || []).map((p) => `
        <details><summary>${esc(p.pergunta)}</summary><p>${esc(p.resposta)}</p></details>`).join("");

  const numerosHtml = (d.sobre.numeros || []).map((n) => `<li><strong>${esc(n.valor)}</strong><span>${esc(n.rotulo)}</span></li>`).join("");
  const formacoesHtml = (d.sobre.formacoes || []).map((f) => `<li>${esc(f)}</li>`).join("");

  const end = d.contato.endereco;
  const mostrarEnd = end && d.contato.mostrar_endereco !== false;
  const mapa = mostrarEnd && d.contato.mapa !== false ? `https://www.google.com/maps?q=${encodeURIComponent(end)}&output=embed` : "";
  const ano = new Date().getFullYear();

  const html = `<!DOCTYPE html>
<html lang="${esc(d.idioma || "pt-BR")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.seo?.titulo || `${d.marca.nome_studio}${d.marca.cidade ? ` | ${d.marca.cidade}` : ""}`)}</title>
<meta name="description" content="${esc(d.seo?.descricao || d.abertura.texto)}">
<meta property="og:title" content="${esc(d.seo?.titulo || d.marca.nome_studio)}">
<meta property="og:description" content="${esc(d.seo?.descricao || d.abertura.texto)}">
${d.sobre.foto ? `<meta property="og:image" content="imagens/${esc(d.sobre.foto)}">` : ""}
${d.marca.favicon && existentes.has(d.marca.favicon) ? `<link rel="icon" href="imagens/${esc(d.marca.favicon)}">` : ""}
<link rel="stylesheet" href="estilo.css">
<style>:root{--destaque:${destaque};--destaque-contraste:${luminancia(destaque) > 0.45 ? "#2a1f1c" : "#ffffff"};--marca:${cor};--marca-escura:${marcaEscura};--marca-contraste:${contraste};--pele:${pele};}</style>
</head>
<body>

<header class="topo">
  <div class="container">
    <a class="topo__logo" href="#inicio" aria-label="${esc(d.marca.nome_studio)}, início">${logo}</a>
    <nav aria-label="Seções">${nav.map(([id, rot]) => `<a href="#${id}">${rot}</a>`).join("")}</nav>
    <a class="botao" href="${zap()}" target="_blank" rel="noopener">${iconeZap}<span>${esc(T.agendar)}</span></a>
  </div>
</header>

<main id="inicio">
  <section class="abertura">
    <div class="container">
      ${d.abertura.foto_no_topo ? `<img class="abertura__foto" src="${img(d.abertura.foto, "retrato", "Sua foto aqui")}" alt="${esc(d.marca.nome_profissional)}" width="200" height="250" fetchpriority="high">` : ""}
      ${d.marca.logo && existentes.has(d.marca.logo) ? `<img class="abertura__logo" src="imagens/${esc(d.marca.logo)}" alt="${esc(d.marca.nome_studio)}">` : ""}
      <p class="abertura__nome">${esc(d.marca.nome_profissional)}, ${esc(d.marca.especialidade)}${d.marca.cidade ? ` em ${esc(d.marca.cidade)}` : ""}</p>
      <h1>${esc(d.abertura.titulo)}</h1>
      ${fio}
      <p class="abertura__texto">${esc(d.abertura.texto)}</p>
      <a class="botao botao--destaque" href="${zap()}" target="_blank" rel="noopener">${iconeZap}${esc(d.abertura.botao || "Agendar minha avaliação")}</a>
      ${d.abertura.selo ? `<p class="abertura__selo">${d.abertura.selo.destaque ? `<strong>${esc(d.abertura.selo.destaque)}</strong>` : ""}${esc(d.abertura.selo.texto || "")}</p>` : ""}
    </div>
  </section>

  ${d.servicos?.length ? `<section class="secao secao--pele" id="servicos">
    <div class="container">
      <div class="secao__topo">
        <h2>${esc(s.servicos_titulo || "Serviços")}</h2>
        ${s.servicos_intro ? `<p class="intro">${esc(s.servicos_intro)}</p>` : ""}
      </div>
      <div class="servicos">${servicosHtml}
      </div>
    </div>
  </section>` : ""}

  ${d.etapas?.length ? `<section class="secao" id="como-funciona">
    <div class="container">
      <div class="secao__topo">
        <h2>${esc(s.etapas_titulo || "Como funciona o atendimento")}</h2>
        ${s.etapas_intro ? `<p class="intro">${esc(s.etapas_intro)}</p>` : ""}
      </div>
      <ol class="etapas">${etapasHtml}
      </ol>
    </div>
  </section>` : ""}

  ${d.resultados?.length ? `<section class="secao secao--pele" id="resultados">
    <div class="container">
      <div class="secao__topo">
        <h2>${esc(s.resultados_titulo || "Resultados")}</h2>
        ${s.resultados_intro ? `<p class="intro">${esc(s.resultados_intro)}</p>` : ""}
      </div>
      <div class="galeria">${resultadosHtml}
      </div>
      ${d.contato.instagram ? `<p style="margin-top:2rem"><a href="https://instagram.com/${esc(d.contato.instagram.replace("@", ""))}" target="_blank" rel="noopener">Mais resultados no Instagram ${esc(d.contato.instagram)}</a></p>` : ""}
    </div>
  </section>` : ""}

  <section class="secao" id="sobre">
    <div class="container sobre${!d.sobre.foto && semProvisoria ? " sobre--sem-foto" : ""}">
      ${!d.sobre.foto && semProvisoria ? "" : `<img src="${img(d.sobre.foto, "sobre", "Foto no studio")}" alt="${esc(d.marca.nome_profissional)}" loading="lazy" width="640" height="800">`}
      <div class="sobre__texto">
        <h2>${esc(d.sobre.titulo || `Prazer, sou ${d.marca.nome_profissional}`)}</h2>
        ${paragrafos(d.sobre.texto)}
        ${numerosHtml ? `<ul class="numeros">${numerosHtml}</ul>` : ""}
        ${formacoesHtml ? `<h3 style="font-size:1.2rem;margin-bottom:.75rem">Formações</h3><ul class="formacoes">${formacoesHtml}</ul>` : ""}
      </div>
    </div>
  </section>

  ${d.depoimentos?.length ? `<section class="secao secao--pele" id="depoimentos">
    <div class="container">
      <div class="secao__topo"><h2>${esc(s.depoimentos_titulo || "O que dizem as clientes")}</h2></div>
      <div class="depoimentos">${depoimentosHtml}
      </div>
    </div>
  </section>` : ""}

  ${d.perguntas?.length ? `<section class="secao" id="duvidas">
    <div class="container">
      <div class="secao__topo"><h2>${esc(s.perguntas_titulo || "Dúvidas frequentes")}</h2></div>
      <div class="perguntas">${perguntasHtml}
      </div>
    </div>
  </section>` : ""}

  <section class="secao secao--pele" id="onde">
    <div class="container local">
      <div>
        <h2>${esc(T.onde || "Onde atendo")}</h2>
        <dl>
          ${mostrarEnd ? `<dt>Endereço</dt><dd>${esc(end)}</dd>` : (d.marca.cidade || d.contato.local_texto) ? `<dt>Local</dt><dd>${esc(d.contato.local_texto || `Atendimento em ${d.marca.cidade}. O endereço é enviado no agendamento.`)}</dd>` : ""}
          ${d.contato.horario ? `<dt>${esc(T.horario || "Horário")}</dt><dd>${esc(d.contato.horario)}</dd>` : ""}
          <dt>WhatsApp</dt><dd><a href="${zap()}" target="_blank" rel="noopener">${esc(d.contato.whatsapp_exibicao || d.contato.whatsapp)}</a></dd>
          ${d.contato.instagram ? `<dt>Instagram</dt><dd><a href="https://instagram.com/${esc(d.contato.instagram.replace("@", ""))}" target="_blank" rel="noopener">${esc(d.contato.instagram)}</a></dd>` : ""}
        </dl>
        <a class="botao" href="${zap()}" target="_blank" rel="noopener">${iconeZap}${esc(T.agendar_zap || "Agendar pelo WhatsApp")}</a>
      </div>
      ${mapa ? `<iframe src="${mapa}" title="Mapa: ${esc(end)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>` : ""}
    </div>
  </section>

  <section class="secao final">
    <div class="container">
      <h2>${esc(d.final?.titulo || "Vamos cuidar do seu olhar?")}</h2>
      ${d.final?.texto ? `<p>${esc(d.final.texto)}</p>` : ""}
      <a class="botao" href="${zap()}" target="_blank" rel="noopener">${iconeZap}${esc(d.final?.botao || "Agendar minha avaliação")}</a>
    </div>
  </section>
</main>

<footer class="rodape">
  <div class="container">
    <p>© ${ano} ${esc(d.marca.nome_studio)}${d.marca.cnpj ? `. CNPJ ${esc(d.marca.cnpj)}` : ""}</p>
    ${d.contato.instagram ? `<a href="https://instagram.com/${esc(d.contato.instagram.replace("@", ""))}" target="_blank" rel="noopener">${esc(d.contato.instagram)}</a>` : ""}
  </div>
</footer>

<a class="zap-fixo" href="${zap()}" target="_blank" rel="noopener" aria-label="Conversar no WhatsApp">${iconeZap}</a>

</body>
</html>
`;

  fs.writeFileSync(path.join(destino, "index.html"), html);
  fs.writeFileSync(path.join(destino, "estilo.css"), css);
  fs.cpSync(path.join(raiz, "modelo", "fontes"), path.join(destino, "fontes"), { recursive: true });
  return { slug, nome: d.marca.nome_studio };
}

// ---------- execução ----------
const alvo = process.argv[2];
const slugs = alvo ? [alvo] : fs.readdirSync(pastaClientes).filter((f) => fs.existsSync(path.join(pastaClientes, f, "dados.json")));
fs.mkdirSync(pastaSites, { recursive: true });
const gerados = slugs.map(gerar);

// página interna de índice (não indexada) para navegar pelos sites na Vercel
const todos = fs.readdirSync(pastaSites).filter((f) => fs.existsSync(path.join(pastaSites, f, "index.html")));
fs.writeFileSync(path.join(pastaSites, "index.html"), `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Seu Site Pronto</title><style>body{font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1.5rem;color:#2a1f1c}a{display:block;padding:.6rem 0;border-bottom:1px solid #e2d6d0}</style></head><body><h1>Seu Site Pronto</h1><p>${todos.length} site(s) gerado(s).</p>${todos.map((t) => `<a href="${t}/">${t}</a>`).join("")}</body></html>`);

for (const g of gerados) console.log(`✓ sites/${g.slug}/  (${g.nome})`);
