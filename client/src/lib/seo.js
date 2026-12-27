/**
 * Runtime SEO & AEO head manager for React routes.
 * Keeps title, description, robots, canonical, Open Graph, Twitter Cards,
 * and route-specific JSON-LD schemas synchronized on every navigation.
 */

import { useEffect } from 'react';
import {
  BUSINESS,
  ROUTE_SEO,
  SITE_URL,
  buildRouteSchemas,
  toAbsoluteUrl,
} from '../../lib/seoConfig.js';

function upsertMeta(attr, key, content) {
  if (typeof document === 'undefined' || !content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href, extraAttrs = {}) {
  if (typeof document === 'undefined' || !href) return;
  const selector = Object.entries(extraAttrs).reduce(
    (acc, [k, v]) => `${acc}[${k}="${v}"]`,
    `link[rel="${rel}"]`,
  );
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    for (const [k, v] of Object.entries(extraAttrs)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertRouteSchemas(schemas = []) {
  if (typeof document === 'undefined') return;
  const existing = document.head.querySelectorAll('script[data-bh-route-schema="true"]');
  existing.forEach((node) => node.remove());

  for (const schema of schemas) {
    if (!schema) continue;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-bh-route-schema', 'true');
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  }
}

export function applyPageSeo({
  pathname = '/',
  title,
  description,
  canonicalPath,
  image,
  imageAlt,
  robots,
  type = 'website',
  schemas,
} = {}) {
  if (typeof document === 'undefined') return;

  const routePreset = ROUTE_SEO[pathname] || null;
  const finalTitle = title || routePreset?.title || `${BUSINESS.fullName} — ${BUSINESS.tagline}`;
  const finalDesc = description || routePreset?.description || BUSINESS.description;
  const finalRobots =
    robots ||
    routePreset?.robots ||
    'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const finalCanonical = toAbsoluteUrl(canonicalPath || routePreset?.path || pathname);
  const finalImage = toAbsoluteUrl(image || routePreset?.image || BUSINESS.defaultOgImage);
  const finalImageAlt = imageAlt || routePreset?.imageAlt || BUSINESS.fullName;

  document.title = finalTitle;

  upsertMeta('name', 'description', finalDesc);
  upsertMeta('name', 'robots', finalRobots);

  upsertLink('canonical', finalCanonical);
  upsertLink('alternate', finalCanonical, { hreflang: 'en-PK' });
  upsertLink('alternate', finalCanonical, { hreflang: 'en' });
  upsertLink('alternate', finalCanonical, { hreflang: 'x-default' });

  upsertMeta('property', 'og:type', type || routePreset?.type || 'website');
  upsertMeta('property', 'og:site_name', BUSINESS.fullName);
  upsertMeta('property', 'og:locale', 'en_PK');
  upsertMeta('property', 'og:title', routePreset?.ogTitle && !title ? routePreset.ogTitle : finalTitle);
  upsertMeta('property', 'og:description', routePreset?.ogDescription && !description ? routePreset.ogDescription : finalDesc);
  upsertMeta('property', 'og:url', finalCanonical);
  upsertMeta('property', 'og:image', finalImage);
  upsertMeta('property', 'og:image:alt', finalImageAlt);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', finalTitle);
  upsertMeta('name', 'twitter:description', finalDesc);
  upsertMeta('name', 'twitter:image', finalImage);
  upsertMeta('name', 'twitter:image:alt', finalImageAlt);

  const routeSchemas = schemas !== undefined ? schemas : buildRouteSchemas(pathname);
  upsertRouteSchemas(routeSchemas);
}

export function usePageSeo(config) {
  const key = JSON.stringify({
    pathname: config?.pathname,
    title: config?.title,
    description: config?.description,
    canonicalPath: config?.canonicalPath,
    image: config?.image,
    robots: config?.robots,
  });

  useEffect(() => {
    if (!config) return;
    applyPageSeo(config);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

export { SITE_URL, ROUTE_SEO };
