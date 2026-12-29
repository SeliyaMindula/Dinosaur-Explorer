/* eslint-disable no-console */
/**
 * Runs after `react-scripts build` (see the "build" script in package.json).
 *
 * GitHub Pages is static hosting, so to make every page indexable and give
 * link previews the right title and image, this writes a real HTML file per
 * route, e.g. build/dinosaurs/triceratops/index.html. Each one is the normal
 * app shell with that page's <head> tags (title, description, canonical, Open
 * Graph, Twitter, JSON-LD) and a readable summary inside #root, which React
 * replaces as soon as it starts.
 *
 * It also writes:
 * - build/404.html: the app shell, so any other path still boots the app;
 * - build/sitemap.xml and build/robots.txt.
 *
 * Page metadata comes from src/seo/meta.ts, the same module the browser uses.
 */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const BUILD = path.join(ROOT, 'build');
process.env.PUBLIC_URL = process.env.PUBLIC_URL || '/Dinosaur-Explorer';

// Load the app's TypeScript modules (pure data/helpers) by transpiling on require.
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019, esModuleInterop: true, resolveJsonModule: true },
    fileName: filename,
  });
  module._compile(outputText, filename);
};

const meta = require(path.join(ROOT, 'src/seo/meta.ts'));
const lib = require(path.join(ROOT, 'src/lib/dinosaurs.ts'));
const images = require(path.join(ROOT, 'src/lib/images.ts'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const link = (p, text) => `<a href="${esc(meta.absoluteUrl(p))}">${esc(text)}</a>`;

function headTags(page) {
  const url = meta.absoluteUrl(page.path);
  const tags = [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}"/>`,
    `<meta name="robots" content="${page.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}"/>`,
    page.noindex ? '' : `<link rel="canonical" href="${esc(url)}"/>`,
    `<meta property="og:site_name" content="${esc(meta.SITE.name)}"/>`,
    `<meta property="og:locale" content="${meta.SITE.locale}"/>`,
    `<meta property="og:type" content="${page.type}"/>`,
    `<meta property="og:title" content="${esc(page.title)}"/>`,
    `<meta property="og:description" content="${esc(page.description)}"/>`,
    `<meta property="og:url" content="${esc(url)}"/>`,
    `<meta property="og:image" content="${esc(page.image)}"/>`,
    `<meta property="og:image:alt" content="${esc(page.imageAlt)}"/>`,
    `<meta name="twitter:card" content="summary_large_image"/>`,
    `<meta name="twitter:title" content="${esc(page.title)}"/>`,
    `<meta name="twitter:description" content="${esc(page.description)}"/>`,
    `<meta name="twitter:image" content="${esc(page.image)}"/>`,
    `<meta name="twitter:image:alt" content="${esc(page.imageAlt)}"/>`,
  ];
  for (const p of page.preload || []) {
    tags.push(`<link rel="preload" as="image" type="image/webp" href="${esc(process.env.PUBLIC_URL + '/' + p.href)}"${p.media ? ` media="${esc(p.media)}"` : ''} fetchpriority="high"/>`);
  }
  if (page.jsonLd.length) {
    const json = JSON.stringify(page.jsonLd.length === 1 ? page.jsonLd[0] : page.jsonLd).replace(/</g, '\\u003c');
    tags.push(`<script type="application/ld+json" id="page-jsonld">${json}</script>`);
  }
  return tags.filter(Boolean).join('');
}

const NAV = `<nav>${link('/', 'Home')} · ${link('/encyclopedia/', 'Encyclopedia')} · ${link('/world/', 'Prehistoric World')} · ${link('/compare/', 'Compare')} · ${link('/about/', 'About')}</nav>`;

function dinoList(list) {
  return `<ul>${list.map((d) => `<li>${link(meta.dinosaurPath(d), d.name)}: ${esc(d.period)}, ${esc(d.diet.toLowerCase())}</li>`).join('')}</ul>`;
}

function creditHtml(src) {
  const c = images.imageCredit(src);
  if (!c) return '';
  return `<p><small>Image: “${esc(c.description || c.title)}” by ${esc(c.author)}, <a href="${esc(c.licenseUrl)}" rel="license">${esc(c.license)}</a>, via <a href="${esc(c.source)}">Wikimedia Commons</a>${c.changes ? '. ' + esc(c.changes) : ''}.</small></p>`;
}

/** Readable, crawlable summary of the page (replaced by the React app on load). */
function bodyContent(page) {
  const all = lib.getAllDinosaurs();
  const parts = [NAV];
  const slug = page.path.match(/^\/dinosaurs\/([^/]+)\/$/)?.[1];
  if (slug) {
    const d = lib.getDinosaur(slug);
    const facts = [
      ['Period', d.period],
      ['Diet', d.diet],
      ['Height', d.height],
      ['Length', d.length],
      ['Weight', d.weight],
      ['Top speed', d.speed],
      ['Habitat', d.habitat],
      ['Discovery', d.discovery],
    ].filter(([, v]) => v);
    parts.push(
      `<h1>${esc(d.name)}</h1>`,
      `<img src="${esc(d.imageUrl)}" alt="${esc(d.name)}" width="640" height="360" loading="lazy"/>`,
      creditHtml(d.imageUrl),
      `<p>${esc(d.description)}</p>`,
      `<dl>${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`
    );
    if (d.source) parts.push(`<p>Source: <a href="${esc(d.source.url)}" rel="noopener">${esc(d.source.title)}</a></p>`);
    if (d.funFacts?.length) parts.push(`<h2>Facts</h2><ul>${d.funFacts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`);
    const related = lib.getRelatedDinosaurs(d);
    if (related.length) parts.push(`<h2>Related</h2>${dinoList(related)}`);
  } else if (page.path === '/encyclopedia/') {
    parts.push(`<h1>Dinosaur Encyclopedia</h1><p>${esc(page.description)}</p>`, dinoList(all));
  } else if (page.path === '/') {
    parts.push(`<h1>Dinosaur Explorer</h1><p>${esc(page.description)}</p>`, `<h2>Browse the encyclopedia</h2>`, dinoList(all));
  } else {
    parts.push(`<h1>${esc(page.title.split(' | ')[0])}</h1><p>${esc(page.description)}</p>`);
  }
  return `<div class="prerender">${parts.join('')}</div>`;
}

function render(shell, page, withBody) {
  let html = shell
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace(/<meta name="robots"[^>]*>/g, '')
    .replace(/<link rel="canonical"[^>]*>/g, '')
    .replace(/<meta (property|name)="(og|twitter):[^"]*"[^>]*>/g, '')
    .replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, '');
  html = html.replace('</head>', headTags(page) + '</head>');
  if (withBody) html = html.replace('<div id="root"></div>', `<div id="root">${bodyContent(page)}</div>`);
  return html;
}

function main() {
  const shellPath = path.join(BUILD, 'index.html');
  if (!fs.existsSync(shellPath)) throw new Error('build/index.html not found: run react-scripts build first');
  const shell = fs.readFileSync(shellPath, 'utf8');
  if (!shell.includes('<div id="root"></div>')) throw new Error('Unexpected app shell: #root is not empty');

  const pages = meta.allPages();
  for (const page of pages) {
    const out = path.join(BUILD, page.path, 'index.html');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, render(shell, page, true));
  }
  fs.writeFileSync(path.join(BUILD, '404.html'), render(shell, meta.notFoundMeta(), false));

  const today = new Date().toISOString().slice(0, 10);
  const priority = (p) => (p === '/' ? '1.0' : p === '/encyclopedia/' || p === '/world/' ? '0.9' : p.startsWith('/dinosaurs/') ? '0.8' : '0.5');
  const sitemap =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    pages
      .map(
        (p) =>
          `  <url><loc>${esc(meta.absoluteUrl(p.path))}</loc><lastmod>${today}</lastmod><priority>${priority(p.path)}</priority>` +
          (p.path.startsWith('/dinosaurs/') ? `<image:image><image:loc>${esc(p.image)}</image:loc></image:image>` : '') +
          '</url>'
      )
      .join('\n') +
    '\n</urlset>\n';
  fs.writeFileSync(path.join(BUILD, 'sitemap.xml'), sitemap);
  fs.writeFileSync(path.join(BUILD, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${meta.absoluteUrl('/sitemap.xml')}\n`);

  console.log(`postbuild: wrote ${pages.length} pages, 404.html, sitemap.xml and robots.txt`);
}

main();
