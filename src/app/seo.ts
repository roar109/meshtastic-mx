import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const SITE_NAME = 'Meshtastic México';
export const SITE_URL = 'https://meshtastic-mx.vercel.app';
export const DEFAULT_DESCRIPTION =
  'Comunidad Meshtastic en México: red mesh LoRa descentralizada, mapa de nodos en vivo, guías para empezar y proyectos.';

/**
 * Título, descripción, Open Graph y URL canónica de cada ruta, a partir de `title` y `data.description`
 * en app.routes.ts. Corre también en el prerender, así que el HTML estático ya trae los metadatos.
 */
@Injectable({ providedIn: 'root' })
export class SeoTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const pageTitle = this.buildTitle(snapshot);
    const fullTitle = pageTitle ? `${pageTitle} · ${SITE_NAME}` : `${SITE_NAME} — Red mesh comunitaria`;
    const description = deepestDescription(snapshot.root) ?? DEFAULT_DESCRIPTION;
    // Sin query params: /network?rol=ROUTER y /network son la misma página para los buscadores.
    const path = snapshot.url.split(/[?#]/)[0];
    const url = SITE_URL + (path === '/' ? '/' : path);

    this.title.setTitle(fullTitle);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.setCanonical(url);
  }

  private setCanonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }
}

/** La descripción de la ruta más profunda que la defina (una guía gana sobre /guides). */
function deepestDescription(route: ActivatedRouteSnapshot): string | undefined {
  let description: string | undefined;
  for (let current: ActivatedRouteSnapshot | null = route; current; current = current.firstChild) {
    const value = current.data['description'];
    if (typeof value === 'string') description = value;
  }
  return description;
}
