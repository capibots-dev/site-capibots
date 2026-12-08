import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { createHash } from "crypto";
import type { Plugin } from "vite";
import { componentTagger } from "lovable-tagger";
import { DEFAULT_IMAGE, postMeta, staticRoutes } from "./src/lib/pageMeta";
import { indexMeta, indexStaticBody, releaseJsonLd, releaseMeta, releasesPublicados, releaseStaticBody } from "./src/lib/imprensa";

const SITE_URL = "https://capibots.com.br";

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Os rastreadores do WhatsApp, Facebook e Instagram não executam JavaScript, então as meta tags
// de cada post precisam estar no HTML. Depois do build, gera dist/blog/<id>/index.html a partir do
// index.html, trocando título, descrição e imagem. Posts com data futura não ganham página: a
// agenda deles continua valendo e eles não vazam pela meta tag.
type Post = {
  id: string; title: string; excerpt: string; date: string; image: string; category: string;
};

// Posts já publicados; os de data futura ficam de fora de tudo que é gerado no build
const publishedPosts = () => {
  const posts = JSON.parse(fs.readFileSync(path.resolve(__dirname, "src/data/blog.json"), "utf-8")) as Post[];
  const today = new Date().toISOString().slice(0, 10);
  return posts.filter((p) => p.date <= today).sort((a, b) => b.date.localeCompare(a.date));
};

const pageMetaTags = (): Plugin => {
  let outDir = "dist";
  return {
    name: "page-meta-tags",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const template = fs.readFileSync(path.join(outDir, "index.html"), "utf-8");

      const pages = [
        ...publishedPosts().map((post) => ({ route: `/blog/${post.id}`, meta: postMeta(post) })),
        ...staticRoutes(),
      ].map((p) => ({ ...p, body: undefined as string | undefined, jsonLd: undefined as object | undefined }));

      // Sala de Imprensa: o texto do release e o JSON-LD já vão no HTML (RNF03)
      pages.push(
        { route: "/imprensa", meta: indexMeta, body: indexStaticBody(), jsonLd: undefined },
        ...releasesPublicados().map((r) => ({
          route: `/imprensa/${r.slug}`, meta: releaseMeta(r), body: releaseStaticBody(r), jsonLd: releaseJsonLd(r),
        })),
      );

      // CapLingo: só para quem abre o link (prévia no WhatsApp etc.) ver o nome e o ícone do app, e não os do site.
      // Fica fora do sitemap e continua noindex.
      pages.push({
        route: "/caplingo",
        meta: { title: "CapLingo", description: "Jogos para treinar as perguntas da banca.", image: "/caplingo/icone-512.png", noindex: true },
        body: undefined,
        jsonLd: undefined,
      });

      for (const { route, meta, body, jsonLd } of pages) {
        const url = `${SITE_URL}${route}`;
        const image = `${SITE_URL}${encodeURI(meta.image ?? DEFAULT_IMAGE)}`;
        const isArticle = meta.type === "article";
        const description = escapeHtml(meta.description);
        const tags = [
          `<title>${escapeHtml(meta.title)}</title>`,
          `<meta name="description" content="${description}" />`,
          `<link rel="canonical" href="${url}" />`,
          `<meta property="og:title" content="${escapeHtml(meta.title.replace(/ \| Capibots$/, ""))}" />`,
          `<meta property="og:description" content="${description}" />`,
          `<meta property="og:type" content="${isArticle ? "article" : "website"}" />`,
          `<meta property="og:url" content="${url}" />`,
          `<meta property="og:image" content="${image}" />`,
          `<meta property="og:locale" content="pt_BR" />`,
          ...(meta.noindex ? [`<meta name="robots" content="noindex" />`] : []),
          ...(meta.publishedTime ? [`<meta property="article:published_time" content="${meta.publishedTime}" />`] : []),
          `<meta name="twitter:card" content="${isArticle && meta.image ? "summary_large_image" : "summary"}" />`,
          `<meta name="twitter:image" content="${image}" />`,
          ...(jsonLd ? [`<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`] : []),
        ].join("\n    ");

        const html = template
          .replace(/<title>[\s\S]*?<\/title>\s*/, "")
          .replace(/<meta name="description"[^>]*>\s*/, "")
          .replace(/<link rel="canonical"[^>]*>\s*/, "")
          .replace(/<meta property="og:[^>]*>\s*/g, "")
          .replace(/<meta name="twitter:(card|image)"[^>]*>\s*/g, "")
          .replace("</head>", `    ${tags}\n  </head>`)
          .replace(/(<link rel="icon" href=")[^"]*("[^>]*>)/g, (m) => (route === "/caplingo" ? '<link rel="icon" href="/caplingo/icone-192.png" type="image/png">' : m))
          .replace('<html lang="pt-BR">', () => (route === "/caplingo" ? '<html lang="pt-BR" class="caplingo">' : '<html lang="pt-BR">'))
          .replace(/(<link rel="apple-touch-icon" href=")[^"]*(")/, (m, a, b) => (route === "/caplingo" ? `${a}/caplingo/apple-touch-icon.png${b}` : m))
          .replace('<div id="root"></div>', () => `<div id="root">${body ?? ""}</div>`);

        const dir = path.join(outDir, route);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, "index.html"), html);
      }
    },
  };
};


// CapLingo offline: preenche public/caplingo-sw.js (copiado para dist/) com a versão do build e a lista de arquivos
// que o jogo precisa (página, JS, CSS, ícones, avatares, fotos e animações), para o aparelho guardar tudo.
const caplingoOffline = (): Plugin => {
  let outDir = "dist";
  const listar = (dir: string, base: string): string[] =>
    fs.existsSync(dir)
      ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listar(path.join(dir, e.name), `${base}/${e.name}`) : [`${base}/${e.name}`]))
      : [];
  return {
    name: "caplingo-offline",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const arquivo = path.join(outDir, "caplingo-sw.js");
      if (!fs.existsSync(arquivo)) return;
      const lista = [
        "/caplingo/",
        ...listar(path.join(outDir, "assets"), "/assets").filter((f) => /\.(js|css)$/.test(f)),
        ...listar(path.join(outDir, "caplingo"), "/caplingo").filter((f) => f !== "/caplingo/index.html"),
        ...listar(path.join(outDir, "images", "caplingo"), "/images/caplingo"),
      ].map((f) => encodeURI(f));
      const versao = createHash("sha1").update(lista.join("\n")).update(fs.readFileSync(path.join(outDir, "caplingo", "index.html"))).digest("hex").slice(0, 10);
      const texto = fs
        .readFileSync(arquivo, "utf-8")
        .replace("__VERSAO__", versao)
        .replace("/*__ARQUIVOS__*/ []", JSON.stringify(lista));
      fs.writeFileSync(arquivo, texto);
    },
  };
};

// Gera sitemap.xml e feed.xml (RSS) com os posts publicados na data do build. Posts agendados entram
// no sitemap e no feed no primeiro deploy depois da data deles.
const seoFiles = (): Plugin => {
  let outDir = "dist";
  return {
    name: "seo-files",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const posts = publishedPosts();
      const projects = JSON.parse(fs.readFileSync(path.resolve(__dirname, "src/data/projects.json"), "utf-8")) as { id: string }[];
      const today = new Date().toISOString().slice(0, 10);

      const urls: { loc: string; lastmod: string }[] = [
        { loc: "/", lastmod: today },
        { loc: "/sobre", lastmod: today },
        { loc: "/projetos", lastmod: today },
        ...projects.map((p) => ({ loc: `/projetos/${p.id}`, lastmod: today })),
        { loc: "/blog", lastmod: posts[0]?.date ?? today },
        { loc: "/capi-aprende", lastmod: today },
        { loc: "/contato", lastmod: today },
        ...staticRoutes().filter((r) => r.route.startsWith("/equipe/")).map((r) => ({ loc: r.route, lastmod: today })),
        ...posts.map((p) => ({ loc: `/blog/${p.id}`, lastmod: p.date })),
      ];
      const sitemap =
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        urls.map((u) => `  <url><loc>${SITE_URL}${encodeURI(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join("\n") +
        `\n</urlset>\n`;
      fs.writeFileSync(path.join(outDir, "sitemap.xml"), sitemap);

      // O Diário de Bordo não aparece no blog, então também fica fora do feed
      const items = posts
        .filter((p) => p.category !== "Diário de Bordo")
        .slice(0, 30)
        .map((p) => {
          const url = `${SITE_URL}/blog/${p.id}`;
          return (
            `    <item>\n      <title>${escapeHtml(p.title)}</title>\n      <link>${url}</link>\n` +
            `      <guid isPermaLink="true">${url}</guid>\n      <pubDate>${new Date(`${p.date}T12:00:00Z`).toUTCString()}</pubDate>\n` +
            `      <category>${escapeHtml(p.category)}</category>\n      <description>${escapeHtml(p.excerpt)}</description>\n    </item>`
          );
        })
        .join("\n");
      const feed =
        `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n` +
        `    <title>Capibots</title>\n    <link>${SITE_URL}/blog</link>\n` +
        `    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />\n` +
        `    <description>Notícias da equipe de robótica Capibots, de Uberlândia (MG).</description>\n    <language>pt-BR</language>\n` +
        `${items}\n  </channel>\n</rss>\n`;
      fs.writeFileSync(path.join(outDir, "feed.xml"), feed);
    },
  };
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    pageMetaTags(),
    seoFiles(),
    caplingoOffline(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
