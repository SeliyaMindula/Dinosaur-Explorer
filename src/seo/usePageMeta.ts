import { useEffect } from 'react';
import { absoluteUrl, PageMeta } from './meta';

const LD_ID = 'page-jsonld';

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

/** Applies a page's title, description, canonical URL, social tags and JSON-LD to <head>. */
export function applyPageMeta(meta: PageMeta) {
  const url = absoluteUrl(meta.path);
  document.title = meta.title;
  setMeta('name', 'description', meta.description);
  setMeta('name', 'robots', meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large');
  if (meta.noindex) document.head.querySelector('link[rel="canonical"]')?.remove();
  else setCanonical(url);
  setMeta('property', 'og:type', meta.type);
  setMeta('property', 'og:title', meta.title);
  setMeta('property', 'og:description', meta.description);
  setMeta('property', 'og:url', url);
  setMeta('property', 'og:image', meta.image);
  setMeta('property', 'og:image:alt', meta.imageAlt);
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', meta.title);
  setMeta('name', 'twitter:description', meta.description);
  setMeta('name', 'twitter:image', meta.image);
  setMeta('name', 'twitter:image:alt', meta.imageAlt);

  document.getElementById(LD_ID)?.remove();
  if (meta.jsonLd.length) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = LD_ID;
    script.text = JSON.stringify(meta.jsonLd.length === 1 ? meta.jsonLd[0] : meta.jsonLd);
    document.head.appendChild(script);
  }
}

/** Keeps <head> in sync with the current page (the static HTML has the same values). */
export function usePageMeta(meta: PageMeta) {
  const key = meta.path + meta.title;
  useEffect(() => {
    applyPageMeta(meta);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
