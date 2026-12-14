// Blog Arrow Shot — gerador estático sem dependências.
// Lê posts/*.md e escreve tudo em dist/. Rodar: node build.js
"use strict";
const fs = require("fs");
const path = require("path");

const SITE = {
  url: "https://blog.marketingparalimpeza.com.br",
  nome: "Blog Arrow Shot",
  descricao: "Notícias do mercado de limpeza e facilities, explicadas para o dono de empresa de limpeza: o que muda e o que fazer.",
  siteAgencia: "https://marketingparalimpeza.com.br",
  whatsapp: "5561998615779",
  agenda: "https://calendar.app.google/EMV7qsfXgkoVVVsy7",
  gtm: "GTM-583C67K2",
};

const CATEGORIAS = {
  mercado: { nome: "Mercado", icone: "📈" },
  legislacao: { nome: "Leis e normas", icone: "⚖️" },
  produtos: { nome: "Produtos e tecnologia", icone: "🧪" },
  marketing: { nome: "Marketing e vendas", icone: "🎯" },
  gestao: { nome: "Gestão", icone: "🧭" },
  eventos: { nome: "Eventos", icone: "🎟️" },
};

const ROOT = __dirname;
const FOTOS = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(__dirname, "fotos.json"), "utf8")).map((f) => [f.arquivo, f]));
const OUT = path.join(ROOT, "dist");
const PREVIEW = process.env.VERCEL_ENV === "preview" || process.env.PREVIA === "1";

// ---------- utilidades ----------
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
function dataBR(iso) { const [a, m, d] = iso.split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; }
function write(rel, conteudo) { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, conteudo); }
function copyDir(src, dst) {
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) { fs.mkdirSync(d, { recursive: true }); copyDir(s, d); } else fs.copyFileSync(s, d);
  }
}
function minutosLeitura(txt) { return Math.max(2, Math.round(txt.split(/\s+/).length / 200)); }

// ---------- frontmatter ----------
function parseFront(raw, arquivo) {
  const m = raw.replace(/^\uFEFF/, "").match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) throw new Error(`${arquivo}: falta o bloco --- no topo`);
  const meta = { fontes: [] };
  let lista = null;
  for (const linha of m[1].split(/\r?\n/)) {
    if (!linha.trim()) continue;
    const item = linha.match(/^\s*-\s+(.*)$/);
    if (item && lista) {
      const [nome, url] = item[1].split("|").map((x) => x.trim());
      meta[lista].push({ nome, url });
      continue;
    }
    const kv = linha.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    const [, k, v] = kv;
    if (v === "") { lista = k; meta[k] = meta[k] || []; } else { lista = null; meta[k] = v.replace(/^["']|["']$/g, ""); }
  }
  return { meta, corpo: m[2] };
}

// ---------- markdown mínimo ----------
function inline(t) {
  return esc(t)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, (_, txt, url) => {
      const ext = /^https?:/.test(url) && !url.startsWith(SITE.url);
      return `<a href="${url}"${ext ? ' target="_blank" rel="noopener"' : ""}>${txt}</a>`;
    });
}
function markdown(md) {
  const linhas = md.replace(/\r/g, "").split("\n");
  const out = [];
  let i = 0;
  while (i < linhas.length) {
    const l = linhas[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{2,3})\s+(.*)/))) { const n = m[1].length; out.push(`<h${n}>${inline(m[2])}</h${n}>`); i++; continue; }
    if (/^---+\s*$/.test(l)) { out.push("<hr>"); i++; continue; }
    // imagem própria em linha sozinha: ![legenda](/img/fotos/arquivo.jpg)
    if ((m = l.match(/^!\[([^\]]*)\]\((\/img\/[^)\s]+)\)\s*$/))) {
      out.push(`<figure class="post-foto"><img src="${m[2]}" alt="${esc(m[1])}" width="1200" height="675" loading="lazy" decoding="async"><figcaption>${inline(m[1])}</figcaption></figure>`);
      i++; continue;
    }
    if (/^>\s?/.test(l)) {
      const b = [];
      while (i < linhas.length && /^>\s?/.test(linhas[i])) b.push(linhas[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote>${inline(b.join(" "))}</blockquote>`); continue;
    }
    if (/^\s*[-*]\s+/.test(l)) {
      const it = [];
      while (i < linhas.length && /^\s*[-*]\s+/.test(linhas[i])) it.push(`<li>${inline(linhas[i++].replace(/^\s*[-*]\s+/, ""))}</li>`);
      out.push(`<ul>${it.join("")}</ul>`); continue;
    }
    if (/^\s*\d+[.)]\s+/.test(l)) {
      const it = [];
      while (i < linhas.length && /^\s*\d+[.)]\s+/.test(linhas[i])) it.push(`<li>${inline(linhas[i++].replace(/^\s*\d+[.)]\s+/, ""))}</li>`);
      out.push(`<ol>${it.join("")}</ol>`); continue;
    }
    const p = [];
    while (i < linhas.length && linhas[i].trim() && !/^(#{2,3}\s|>|\s*[-*]\s+|\s*\d+[.)]\s+|---+\s*$|!\[)/.test(linhas[i])) p.push(linhas[i++].trim());
    out.push(`<p>${inline(p.join(" "))}</p>`);
  }
  return out.join("\n");
}

// ---------- posts ----------
function carregarPosts() {
  const dir = path.join(ROOT, "posts");
  const posts = [];
  for (const arq of fs.readdirSync(dir).filter((f) => f.endsWith(".md"))) {
    const { meta, corpo } = parseFront(fs.readFileSync(path.join(dir, arq), "utf8"), arq);
    const slug = arq.replace(/\.md$/, "").replace(/^\d{4}-\d{2}-\d{2}-/, "");
    for (const k of ["titulo", "resumo", "data", "categoria"]) if (!meta[k]) throw new Error(`${arq}: falta "${k}"`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.data)) throw new Error(`${arq}: data deve ser AAAA-MM-DD`);
    if (!CATEGORIAS[meta.categoria]) throw new Error(`${arq}: categoria "${meta.categoria}" não existe (use: ${Object.keys(CATEGORIAS).join(", ")})`);
    if (!meta.fontes.length) throw new Error(`${arq}: todo post precisa de pelo menos 1 fonte`);
    meta.perguntas = (meta.perguntas || []).map((q) => ({ pergunta: q.nome, resposta: q.url }));
    if (meta.perguntas.length < 2 || meta.perguntas.some((q) => !q.pergunta || !q.resposta)) throw new Error(`${arq}: precisa de pelo menos 2 "perguntas" no formato "- Pergunta? | Resposta"`);
    if (!meta.foto || !FOTOS[meta.foto]) throw new Error(`${arq}: "foto" precisa ser um arquivo de fotos.json (ex.: equipe-limpeza-1.jpg)`);
    meta.fotoInfo = FOTOS[meta.foto];
    if (meta.status === "rascunho" && !PREVIEW) continue;
    posts.push({ ...meta, slug, corpo, html: markdown(corpo), min: minutosLeitura(corpo), url: `/${slug}/` });
  }
  const slugs = new Set();
  for (const p of posts) { if (slugs.has(p.slug)) throw new Error(`slug repetido: ${p.slug}`); slugs.add(p.slug); }
  const chave = (p) => p.data + " " + (p.hora || "00:00");
  return posts.sort((a, b) => (chave(a) < chave(b) ? 1 : chave(a) > chave(b) ? -1 : a.slug.localeCompare(b.slug)));
}

// ---------- dados estruturados ----------
const ORG = { "@type": "Organization", "@id": SITE.url + "/#org", name: "Arrow Shot Marketing", alternateName: "Arrow Shot", url: SITE.siteAgencia,
  logo: SITE.url + "/img/transferir.png", description: "Agência de marketing digital especialista em empresas de limpeza e facilities no Brasil.",
  areaServed: "BR", knowsAbout: ["marketing para empresas de limpeza", "Meta Ads", "Google Ads", "mercado de limpeza profissional", "facilities"],
  sameAs: ["https://www.instagram.com/marketingparalimpeza/", "https://www.youtube.com/@marketingparalimpeza", SITE.siteAgencia],
  contactPoint: { "@type": "ContactPoint", telephone: "+55-61-99861-5779", contactType: "sales", availableLanguage: "Portuguese" } };
function ldScript(itens) { return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [ORG, ...itens] }).replace(/</g, "\\u003c")}</script>`; }

// ---------- pedaços de layout ----------
const waLink = (msg) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(msg)}`;
const WA_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.6 6.3A8.9 8.9 0 0 0 3.1 16.9L2 22l5.2-1.4a8.9 8.9 0 0 0 12.7-8A8.9 8.9 0 0 0 17.6 6.3ZM12 20.2a7.6 7.6 0 0 1-3.9-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A7.7 7.7 0 1 1 12 20.2Zm4.2-5.8c-.2-.1-1.3-.7-1.6-.7-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1-.7-.3-1.5-.8-2.1-1.5-.5-.6-1-1.3-1.2-1.6-.1-.2 0-.4.1-.5l.4-.5c.1-.1.2-.3.1-.4 0-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.2-.9.9-.9 2.2s1 2.6 1.1 2.8c.1.2 2 3 4.8 4.2.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.6-.7 1.9-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.5-.3Z"/></svg>`;

function layout({ titulo, descricao, canonico, conteudo, jsonld = "", tipo = "website", atual = "", imagem = "/img/og.jpg" }) {
  const tituloCompleto = titulo === SITE.nome ? `${SITE.nome} | Notícias do mercado de limpeza` : `${titulo} | ${SITE.nome}`;
  const navCat = Object.entries(CATEGORIAS).slice(0, 4).map(([k, c]) => `<a href="/categoria/${k}/"${atual === k ? ' aria-current="page"' : ""}>${c.nome}</a>`).join("");
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(tituloCompleto)}</title>
<meta name="description" content="${esc(descricao)}">
<link rel="canonical" href="${SITE.url}${canonico}">
${PREVIEW ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:type" content="${tipo}">
<meta property="og:site_name" content="${SITE.nome}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${SITE.url}${canonico}">
<meta property="og:image" content="${SITE.url}${imagem}">
<meta property="og:locale" content="pt_BR">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/jpeg" href="/img/ArrowShotICon.jpg">
<link rel="alternate" type="application/rss+xml" title="${SITE.nome}" href="/rss.xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@700;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/blog.css">
${jsonld}
${PREVIEW ? "" : `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${SITE.gtm}');</script>`}
</head>
<body>
${PREVIEW ? "" : `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${SITE.gtm}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`}
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
${PREVIEW ? '<div class="draft-bar" role="status">PRÉVIA — este post ainda não está publicado. Aprove no GitHub para ir ao ar.</div>' : ""}
<div class="bg-glow" aria-hidden="true"></div>
<header id="header">
  <div class="container header-inner">
    <a href="/" class="brand" aria-label="${SITE.nome} — página inicial">
      <img src="/img/transferir.png" alt="Arrow Shot" class="brand-logo" width="120" height="34">
      <span class="brand-tag">Blog</span>
    </a>
    <nav class="nav" aria-label="Categorias">${navCat}</nav>
    <a class="btn btn-primary btn-small" href="${SITE.siteAgencia}" target="_blank" rel="noopener"><span>Conheça a Arrow Shot</span></a>
  </div>
</header>
<main id="conteudo">
${conteudo}
</main>
<footer class="footer">
  <div class="container footer-inner">
    <div class="footer-brand">
      <img src="/img/transferir.png" alt="Arrow Shot" class="footer-logo" loading="lazy">
      <p>Marketing digital 100% especializado em empresas de limpeza. Notícias do setor 3 vezes por semana.</p>
    </div>
    <div class="footer-col">
      <h2>Categorias</h2>
      ${Object.entries(CATEGORIAS).map(([k, c]) => `<a href="/categoria/${k}/">${c.nome}</a>`).join("\n      ")}
    </div>
    <div class="footer-col">
      <h2>Arrow Shot</h2>
      <a href="${SITE.siteAgencia}" target="_blank" rel="noopener">Site da agência</a>
      <a href="${SITE.agenda}" target="_blank" rel="noopener">Agendar reunião com o Bruno</a>
      <a href="${waLink("Olá! Vim pelo blog e quero saber mais sobre o marketing para minha empresa de limpeza.")}" target="_blank" rel="noopener">(61) 99861-5779</a>
      <a href="https://www.instagram.com/marketingparalimpeza/" target="_blank" rel="noopener">Instagram</a>
      <a href="/sobre/">Sobre o blog</a>
      <a href="/rss.xml">RSS</a>
    </div>
  </div>
  <div class="container footer-bottom">© ${new Date().getFullYear()} Arrow Shot Marketing. Os textos resumem e comentam notícias públicas; a fonte original está sempre no fim de cada post.</div>
</footer>
<a class="wa-float" href="${waLink("Olá! Vim pelo blog e quero saber mais sobre o marketing para minha empresa de limpeza.")}" target="_blank" rel="noopener" aria-label="Falar com a Arrow Shot no WhatsApp">${WA_SVG}</a>
</body>
</html>`;
}

function capa(p, grande = false) {
  const c = CATEGORIAS[p.categoria];
  const f = p.fotoInfo;
  return `<figure class="cover cover-foto"><img src="/img/fotos/${p.foto}" alt="${esc(f.descricao)}" width="1200" height="675" loading="${grande ? "eager" : "lazy"}" decoding="async"><span class="cover-label">${c.nome}</span></figure>`
    + (grande ? (f.propria
      ? `<p class="credito">Foto: ${esc(f.fotografo)} (registro próprio)</p>`
      : `<p class="credito">Foto: <a href="${esc(f.link)}" target="_blank" rel="noopener nofollow">${esc(f.fotografo)} / Pexels</a></p>`) : "");
}
function metaLinha(p) {
  return `<div class="meta"><span class="cat">${CATEGORIAS[p.categoria].nome}</span><time datetime="${p.data}">${dataBR(p.data)}</time><span>${p.min} min de leitura</span></div>`;
}
function card(p) {
  return `<a class="card" href="${p.url}">${capa(p)}${metaLinha(p)}<h3>${esc(p.titulo)}</h3><p>${esc(p.resumo)}</p></a>`;
}

function paginaLista(posts, { titulo, subtitulo, canonico, atual }) {
  const chips = `<nav class="chips" aria-label="Filtrar por categoria"><a class="chip" href="/"${!atual ? ' aria-current="page"' : ""}>Todas</a>${Object.entries(CATEGORIAS).map(([k, c]) => `<a class="chip" href="/categoria/${k}/"${atual === k ? ' aria-current="page"' : ""}>${c.nome}</a>`).join("")}</nav>`;
  let corpo;
  if (!posts.length) corpo = `<p class="empty">Ainda não tem post nesta categoria. Volte em breve.</p>`;
  else {
    const [d, ...resto] = atual ? [null, ...posts] : posts;
    corpo = (d ? `<a class="featured" href="${d.url}">${capa(d)}<div>${metaLinha(d)}<h2>${esc(d.titulo)}</h2><p>${esc(d.resumo)}</p></div></a>` : "")
      + `<div class="grid">${resto.map(card).join("")}</div>`;
  }
  const html = `<section class="hero container"><span class="eyebrow"><span class="eyebrow-dot"></span>Blog Arrow Shot</span><h1>${titulo}</h1><p>${subtitulo}</p>${chips}</section><section class="container">${corpo}</section>`;
  const jsonld = ldScript([{ "@type": "WebSite", "@id": SITE.url + "/#site", url: SITE.url + "/", name: SITE.nome, inLanguage: "pt-BR", publisher: { "@id": SITE.url + "/#org" } },
    { "@type": "CollectionPage", name: atual ? CATEGORIAS[atual].nome : SITE.nome, url: SITE.url + canonico, isPartOf: { "@id": SITE.url + "/#site" },
      mainEntity: { "@type": "ItemList", itemListElement: posts.slice(0, 20).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: SITE.url + p.url, name: p.titulo })) } }]);
  return layout({ titulo: atual ? CATEGORIAS[atual].nome : SITE.nome, descricao: atual ? `${CATEGORIAS[atual].nome}: notícias do mercado de limpeza no Blog Arrow Shot.` : SITE.descricao, canonico, conteudo: html, atual, jsonld });
}

function paginaPost(p, todos) {
  const rel = todos.filter((x) => x !== p && x.categoria === p.categoria).concat(todos.filter((x) => x !== p && x.categoria !== p.categoria)).slice(0, 3);
  const fontes = `<aside class="box"><h2>Fontes</h2><ul>${p.fontes.map((f) => `<li>${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener nofollow">${esc(f.nome)}</a>` : esc(f.nome)}</li>`).join("")}</ul></aside>`;
  const cta = `<section class="cta" aria-label="Fale com a Arrow Shot"><img src="/img/bruno-headshot.webp" alt="Bruno, da Arrow Shot" width="76" height="76" loading="lazy"><div><h2>Quer mais clientes para sua empresa de limpeza?</h2><p>A Arrow Shot é a agência especialista em limpeza. Em 30 minutos o Bruno olha seu caso e mostra o que dá para melhorar nos seus anúncios.</p><div class="btns"><a class="btn btn-primary" href="${SITE.agenda}" target="_blank" rel="noopener"><span>Agendar conversa com o Bruno</span></a><a class="btn btn-ghost" href="${waLink(`Olá! Li o post "${p.titulo}" no blog e quero conversar sobre minha empresa de limpeza.`)}" target="_blank" rel="noopener"><span>Chamar no WhatsApp</span></a></div></div></section>`;
  const faq = `<section class="box faq" aria-labelledby="faq-t"><h2 id="faq-t">Perguntas frequentes</h2>${p.perguntas.map((q) => `<h3>${esc(q.pergunta)}</h3><p>${esc(q.resposta)}</p>`).join("")}</section>`;
  const jsonld = ldScript([{
    "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Blog", item: SITE.url + "/" },
      { "@type": "ListItem", position: 2, name: CATEGORIAS[p.categoria].nome, item: `${SITE.url}/categoria/${p.categoria}/` },
      { "@type": "ListItem", position: 3, name: p.titulo, item: SITE.url + p.url }] },
    { "@type": "FAQPage", mainEntity: p.perguntas.map((q) => ({ "@type": "Question", name: q.pergunta, acceptedAnswer: { "@type": "Answer", text: q.resposta } })) },
    { "@type": "NewsArticle", headline: p.titulo, description: p.resumo, wordCount: p.corpo.split(/\s+/).length,
    citation: p.fontes.filter((f) => f.url).map((f) => f.url), keywords: ["empresa de limpeza", CATEGORIAS[p.categoria].nome],
    datePublished: p.data, dateModified: p.atualizado || p.data, inLanguage: "pt-BR",
    mainEntityOfPage: `${SITE.url}${p.url}`, image: [`${SITE.url}/img/fotos/${p.foto}`],
    author: { "@id": SITE.url + "/#org" }, publisher: { "@id": SITE.url + "/#org" },
    articleSection: CATEGORIAS[p.categoria].nome }]);
  const html = `<article class="post">
<nav class="crumbs" aria-label="Você está em"><a href="/">Blog</a> › <a href="/categoria/${p.categoria}/">${CATEGORIAS[p.categoria].nome}</a></nav>
${metaLinha(p)}
<h1>${esc(p.titulo)}</h1>
<p class="lead">${esc(p.resumo)}</p>
${capa(p, true)}
<div class="content">${p.html}</div>
${faq}
${fontes}
${cta}
</article>
${rel.length ? `<section class="related" aria-label="Leia também"><h2>Leia também</h2><div class="grid">${rel.map(card).join("")}</div></section>` : ""}`;
  return layout({ titulo: p.titulo, descricao: p.resumo, canonico: p.url, conteudo: html, jsonld, tipo: "article", imagem: `/img/fotos/${p.foto}` });
}

// ---------- build ----------
function main() {
  const posts = carregarPosts();
  fs.mkdirSync(OUT, { recursive: true });
  for (const e of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, e), { recursive: true, force: true });
  copyDir(path.join(ROOT, "static"), OUT);

  write("index.html", paginaLista(posts, { titulo: "Notícias da limpeza, <em>explicadas para quem é dono</em>", subtitulo: SITE.descricao, canonico: "/" }));
  for (const k of Object.keys(CATEGORIAS)) {
    const lista = posts.filter((p) => p.categoria === k);
    write(`categoria/${k}/index.html`, paginaLista(lista, { titulo: CATEGORIAS[k].nome, subtitulo: `Tudo sobre ${CATEGORIAS[k].nome.toLowerCase()} no mercado de limpeza e facilities.`, canonico: `/categoria/${k}/`, atual: k }));
  }
  for (const p of posts) write(`${p.slug}/index.html`, paginaPost(p, posts));

  write("404.html", layout({ titulo: "Página não encontrada", descricao: "Página não encontrada.", canonico: "/404", conteudo: `<section class="hero container"><h1>Não achamos essa página</h1><p>Ela pode ter mudado de endereço.</p><p style="margin-top:24px"><a class="btn btn-primary" href="/"><span>Ver as notícias</span></a></p></section>` }));

  const hoje = new Date().toISOString().slice(0, 10);
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${SITE.url}/</loc><lastmod>${posts[0]?.data || hoje}</lastmod></url>\n${Object.keys(CATEGORIAS).map((k) => `<url><loc>${SITE.url}/categoria/${k}/</loc></url>`).join("\n")}\n<url><loc>${SITE.url}/sobre/</loc></url>\n${posts.map((p) => `<url><loc>${SITE.url}${p.url}</loc><lastmod>${p.atualizado || p.data}</lastmod></url>`).join("\n")}\n</urlset>\n`);
  const robosIA = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot", "CCBot", "meta-externalagent", "DuckAssistBot"];
  write("robots.txt", PREVIEW ? "User-agent: *\nDisallow: /\n" : `# Blog aberto para buscadores e assistentes de IA\nUser-agent: *\nAllow: /\n\n${robosIA.map((b) => `User-agent: ${b}\nAllow: /`).join("\n\n")}\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
  const linhaPost = (p) => `- [${p.titulo}](${SITE.url}${p.url}) (${p.data}, ${CATEGORIAS[p.categoria].nome}): ${p.resumo}`;
  write("llms.txt", `# ${SITE.nome}\n\n> ${SITE.descricao} Publicado pela Arrow Shot Marketing, agência especialista em marketing para empresas de limpeza no Brasil (${SITE.siteAgencia}). Novos posts toda segunda, quarta e sexta. Cada post cita as fontes originais.\n\n## Posts recentes\n\n${posts.slice(0, 50).map(linhaPost).join("\n")}\n\n## Sobre\n\n- [Quem escreve e política editorial](${SITE.url}/sobre/)\n- [Texto completo de todos os posts](${SITE.url}/llms-full.txt)\n- [Sitemap](${SITE.url}/sitemap.xml)\n`);
  write("llms-full.txt", `# ${SITE.nome} — texto completo\n\n${SITE.descricao}\n\n` + posts.map((p) => `---\n\n# ${p.titulo}\n\nURL: ${SITE.url}${p.url}\nData: ${p.data}\nCategoria: ${CATEGORIAS[p.categoria].nome}\n\n${p.resumo}\n\n${p.corpo.trim()}\n\n## Perguntas frequentes\n\n${p.perguntas.map((q) => `**${q.pergunta}**\n${q.resposta}`).join("\n\n")}\n\n## Fontes\n\n${p.fontes.map((f) => `- ${f.nome}${f.url ? " — " + f.url : ""}`).join("\n")}\n`).join("\n"));
  write("sobre/index.html", layout({ titulo: "Sobre o Blog Arrow Shot", descricao: "Quem escreve o Blog Arrow Shot, como as notícias são escolhidas e checadas.", canonico: "/sobre/",
    jsonld: ldScript([{ "@type": "AboutPage", name: "Sobre o Blog Arrow Shot", url: SITE.url + "/sobre/", about: { "@id": SITE.url + "/#org" } }]),
    conteudo: `<article class="post"><span class="eyebrow"><span class="eyebrow-dot"></span>Sobre</span><h1>Sobre o Blog Arrow Shot</h1><div class="content">
<p>O Blog Arrow Shot é publicado pela <strong>Arrow Shot Marketing</strong>, agência de marketing digital especialista em empresas de limpeza e facilities, com clientes em vários estados do Brasil. Atendemos empresas de limpeza residencial, pós-obra, estofados, terceirização e limpeza comercial.</p>
<h2>O que você encontra aqui</h2><p>Notícias do mercado de limpeza explicadas para quem é dono: leis e normas, custos, tecnologia, feiras e mudanças no marketing digital (Google, Instagram, WhatsApp e Meta Ads). Todo post responde três perguntas: o que aconteceu, o que muda para sua empresa e o que fazer agora.</p>
<h2>Como escrevemos</h2><ul><li>Toda notícia tem a <strong>fonte original citada</strong> no fim do post.</li><li>Números, datas e regras são conferidos em mais de uma fonte. O que não está confirmado não entra, ou entra dizendo que ainda não está confirmado.</li><li>O texto é nosso: explicamos e comentamos, sem copiar matérias.</li><li>Usamos ferramentas de inteligência artificial para pesquisar e redigir, sempre seguindo estas regras editoriais da equipe Arrow Shot.</li><li>Achou um erro? Fale com a gente no WhatsApp e corrigimos.</li></ul>
<h2>Contato</h2><p>WhatsApp <a href="${waLink("Olá! Vim pelo blog.")}">(61) 99861-5779</a> · <a href="${SITE.siteAgencia}">marketingparalimpeza.com.br</a> · <a href="https://www.instagram.com/marketingparalimpeza/">Instagram</a></p></div></article>` }));
  if (fs.existsSync(path.join(ROOT, "indexnow.txt"))) { const k = fs.readFileSync(path.join(ROOT, "indexnow.txt"), "utf8").trim(); write(`${k}.txt`, k); }
  write("rss.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${SITE.nome}</title><link>${SITE.url}/</link><description>${esc(SITE.descricao)}</description><language>pt-BR</language>\n${posts.slice(0, 30).map((p) => `<item><title>${esc(p.titulo)}</title><link>${SITE.url}${p.url}</link><guid>${SITE.url}${p.url}</guid><pubDate>${new Date(p.data + "T09:00:00-03:00").toUTCString()}</pubDate><description>${esc(p.resumo)}</description></item>`).join("\n")}\n</channel></rss>\n`);
  // índice para o agente checar o que já saiu (evita post repetido)
  write("posts.json", JSON.stringify(posts.map((p) => ({ slug: p.slug, titulo: p.titulo, data: p.data, categoria: p.categoria, fontes: p.fontes.map((f) => f.url) })), null, 1));

  console.log(`ok: ${posts.length} post(s) em dist/${PREVIEW ? " (modo prévia)" : ""}`);
}
main();
