import { useEffect } from 'react';
import type { Product } from './types';

export const npr = (n: number) => `NPR ${n.toLocaleString('en-IN')}`;
export const discountOf = (p: Product) =>
  p.originalPrice && p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
export const teamOf = (p: Product) => p.club?.name ?? p.country?.name ?? '';

export function useSeo(title: string, description?: string, image?: string) {
  useEffect(() => {
    document.title = `${title} | JerseyTown`;
    const set = (attr: 'name' | 'property', key: string, value: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.append(el); }
      el.content = value;
    };
    set('property', 'og:title', document.title);
    set('property', 'og:url', location.href);
    if (description) { set('name', 'description', description); set('property', 'og:description', description); }
    set('property', 'og:image', image ? new URL(image, location.origin).href : '');
  }, [title, description, image]);
}
