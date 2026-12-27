/**
 * Build-time SEO & AEO static artifact generator for Brew House Cafe.
 *
 * Usage:
 *  - `node scripts/generate-seo.mjs --public`
 *      Generates `public/sitemap.xml`, `public/llms.txt`, and `public/llms-full.txt`
 *  - `node scripts/generate-seo.mjs --dist`
 *      Prerenders per-route static HTML files (`dist/index.html`, `dist/menu.html`,
 *      `dist/catering.html`, `dist/visit.html`, `dist/reserve.html`, `dist/table.html`,
 *      `dist/legal.html`) with exact route title, description, canonical, OG/Twitter tags,
 *      JSON-LD structured data, and semantic <noscript> content for zero-JS & AI crawlers.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ROUTE_SEO,
  buildBaseGraphSchema,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildNoscriptHtml,
  buildRouteSchemas,
  buildSitemapXml,
  toAbsoluteUrl,
} from '../lib/seoConfig.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(__dirname, '..');
const publicDir = path.join(clientDir, 'public');
const distDir = path.join(clientDir, 'dist');

function escapeAttr(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function generatePublicFiles() {
  fs.mkdirSync(publicDir, { recursive: true });
  const today = new Date().toISOString().slice(0, 10);

  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), buildSitemapXml(today), 'utf8');
  fs.writeFileSync(path.join(publicDir, 'llms.txt'), buildLlmsTxt(), 'utf8');
  fs.writeFileSync(path.join(publicDir, 'llms-full.txt'), buildLlmsFullTxt(), 'utf8');

  console.log('[seo] Updated public/sitemap.xml, public/llms.txt, public/llms-full.txt');
}

function renderRouteHtml(templateHtml, route) {
  const canonicalUrl = toAbsoluteUrl(route.path);
  const ogTitle = route.ogTitle || route.title;
  const ogDesc = route.ogDescription || route.description;
  const baseSchemaJson = JSON.stringify(buildBaseGraphSchema());
  const routeSchemaTags = buildRouteSchemas(route.path)
    .map(
      (schema) =>
        `    <script type="application/ld+json" data-bh-route-schema="true">${JSON.stringify(schema)}</script>`,
    )
    .join('\n');
  const noscriptBlock = `<!-- SEO:NOSCRIPT:START -->\n    <noscript>${buildNoscriptHtml(route.path)}</noscript>\n    <!-- SEO:NOSCRIPT:END -->`;

  let html = templateHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeText(route.title)}</title>`);
  html = html.replace(
    /<meta name="description" content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeAttr(route.description)}" />`,
  );
  html = html.replace(
    /<meta name="robots" content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${escapeAttr(route.robots)}" />`,
  );
  html = html.replace(
    /<link rel="canonical" href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`,
  );
  html = html.replace(
    /<link rel="alternate" hreflang="en-PK" href="[^"]*"\s*\/?>/i,
    `<link rel="alternate" hreflang="en-PK" href="${escapeAttr(canonicalUrl)}" />`,
  );
  html = html.replace(
    /<link rel="alternate" hreflang="en" href="[^"]*"\s*\/?>/i,
    `<link rel="alternate" hreflang="en" href="${escapeAttr(canonicalUrl)}" />`,
  );
  html = html.replace(
    /<link rel="alternate" hreflang="x-default" href="[^"]*"\s*\/?>/i,
    `<link rel="alternate" hreflang="x-default" href="${escapeAttr(canonicalUrl)}" />`,
  );

  // Open Graph
  html = html.replace(
    /<meta property="og:title" content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeAttr(ogTitle)}" />`,
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeAttr(ogDesc)}" />`,
  );
  html = html.replace(
    /<meta property="og:url" content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`,
  );
  html = html.replace(
    /<meta property="og:image" content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeAttr(route.image)}" />`,
  );
  html = html.replace(
    /<meta property="og:image:alt" content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:alt" content="${escapeAttr(route.imageAlt)}" />`,
  );

  // Twitter
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeAttr(route.title)}" />`,
  );
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeAttr(route.description)}" />`,
  );
  html = html.replace(
    /<meta name="twitter:image" content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeAttr(route.image)}" />`,
  );
  html = html.replace(
    /<meta name="twitter:image:alt" content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image:alt" content="${escapeAttr(route.imageAlt)}" />`,
  );

  // Keep base entity graph synchronized with seoConfig.js
  html = html.replace(
    /<script type="application\/ld\+json" id="bh-base-schema">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" id="bh-base-schema">${baseSchemaJson}</script>`,
  );

  // Inject route-specific JSON-LD schemas
  html = html.replace(
    /<!-- SEO:ROUTE-SCHEMAS:START -->[\s\S]*?<!-- SEO:ROUTE-SCHEMAS:END -->/,
    `<!-- SEO:ROUTE-SCHEMAS:START -->\n${routeSchemaTags}\n    <!-- SEO:ROUTE-SCHEMAS:END -->`,
  );

  // Inject route-specific semantic <noscript> summary
  html = html.replace(
    /<!-- SEO:NOSCRIPT:START -->[\s\S]*?<!-- SEO:NOSCRIPT:END -->/,
    noscriptBlock,
  );

  return html;
}

function generateDistRouteHtml() {
  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Missing built template at ${indexPath}. Run vite build first.`);
  }
  const templateHtml = fs.readFileSync(indexPath, 'utf8');
  const routes = Object.values(ROUTE_SEO);

  for (const route of routes) {
    const rendered = renderRouteHtml(templateHtml, route);
    if (route.path === '/') {
      fs.writeFileSync(indexPath, rendered, 'utf8');
    } else {
      const slug = route.path.replace(/^\/+/, '');
      const flatOut = path.join(distDir, `${slug}.html`);
      fs.writeFileSync(flatOut, rendered, 'utf8');
    }
  }

  console.log(
    `[seo] Prerendered ${routes.length} static route HTML files in dist/: ${routes
      .map((r) => (r.path === '/' ? 'index.html' : `${r.path.slice(1)}.html`))
      .join(', ')}`,
  );
}

const args = new Set(process.argv.slice(2));
const runAll = args.size === 0;
if (runAll || args.has('--public')) generatePublicFiles();
if (runAll || args.has('--dist')) generateDistRouteHtml();
