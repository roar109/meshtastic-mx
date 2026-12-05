# Análisis de mejoras v2 — Meshtastic México

> **Fecha:** 13 de octubre de 2026
> **Base:** `master` en `283a1aa`, después de fusionar [PR #3](https://github.com/mastero101/meshtastic-mx/pull/3) (red en vivo, página por nodo y rediseño).
> **Fuentes:** el código, el sitio en producción (https://meshtastic-mx.vercel.app), la API de MeshView consultada hoy y `npm audit`.
> **Documento anterior:** [ANALISIS_PROYECTO.md](ANALISIS_PROYECTO.md).

## Índice
1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Avance sobre el análisis anterior](#2-avance-sobre-el-análisis-anterior)
3. [Lo que dicen los datos de la red](#3-lo-que-dicen-los-datos-de-la-red)
4. [Errores y deuda pendientes](#4-errores-y-deuda-pendientes)
5. [Seguridad y dependencias](#5-seguridad-y-dependencias)
6. [Rendimiento e infraestructura](#6-rendimiento-e-infraestructura)
7. [SEO y accesibilidad](#7-seo-y-accesibilidad)
8. [Mejoras visuales y de UX](#8-mejoras-visuales-y-de-ux)
9. [Funciones nuevas](#9-funciones-nuevas)
10. [Calidad de código](#10-calidad-de-código)
11. [Hoja de ruta](#11-hoja-de-ruta)

---

## 1. Resumen ejecutivo

El sitio ya muestra la red real. Hay estadísticas en vivo, filtros en la URL, una página por nodo y modo oscuro. Lo más urgente ahora está fuera de la interfaz.

**Las cinco prioridades:**

| # | Qué | Por qué |
|---|-----|---------|
| 1 | **Actualizar Angular 19 → 22** | La rama 19 ya no recibe soporte y `npm audit` reporta vulnerabilidades altas en `@angular/core`, `common` y `compiler`. Ninguna se puede corregir sin cambiar de versión mayor (§5). |
| 2 | **Separar los nodos activos de los inactivos** | El 64 % de los 1,164 nodos (748) no se ha visto en más de 30 días. Las cifras destacadas y el mapa parecen más grandes de lo que es la red hoy (§3). |
| 3 | **Un endpoint propio con caché para los nodos** | Cada visitante de `/network` hace 6 peticiones a MeshView por minuto (~370 KB sin comprimir) y nada se cachea (`X-Vercel-Cache: MISS`). Una función en Vercel podría unirlas en una respuesta compartida (§6). |
| 4 | **SEO básico** | Todas las páginas se llaman `MeshtasticMx`, no tienen descripción y el HTML dice `lang="en"`. Además, `robots.txt` y `sitemap.xml` devuelven el HTML de la app (§7). |
| 5 | **Corregir los errores heredados de formularios y contenido** | El formulario de Proyectos sigue mostrando éxito cuando el envío falla. Hay 20 enlaces `href="#"` y "Próximos eventos" muestra un evento pasado (§4). |

---

## 2. Avance sobre el análisis anterior

| Tema del análisis v1 | Estado |
|----------------------|--------|
| XSS en popups del mapa, paginación, doble `!`, estado en línea, batería 101 | ✅ Resuelto |
| Suscripción del router sin cancelar en Guías | ✅ Resuelto |
| Refresco que borraba la vista, condición de carrera en el detalle, búsqueda sólo en la página actual | ✅ Resuelto (nueva página de Red) |
| Estadísticas en vivo, filtros en URL, página por nodo, gráficas de telemetría | ✅ Resuelto |
| Sistema de diseño, modo oscuro, iconos, menú móvil accesible, `:focus-visible`, `rel="noopener"` | ✅ Resuelto |
| CSS de Leaflet duplicado, fuentes con `@import`, catálogo de hardware en el constructor | ✅ Resuelto |
| Errores de contenido en "Comprar nodo" y acentos | ✅ Resuelto |
| Error de envío mostrado como éxito (Proyectos) | ❌ Pendiente |
| Formulario de registro a eventos (código muerto, `console.log`) | ❌ Pendiente |
| Evento pasado en "Próximos eventos" | ❌ Pendiente |
| Filtros de proyectos sin lógica | ❌ Pendiente |
| `lang="en"`, títulos, descripción, Open Graph, sitemap | ❌ Pendiente |
| Página 404, estado inicial de `/guides`, enlace "Saltar al contenido" | ❌ Pendiente |
| Iframes de meshmap.net en Inicio y Proyectos | ❌ Pendiente |
| Contenido en JSON, ESLint, CI, tests, README | ❌ Pendiente |
| Actualizar Angular | ❌ Pendiente, y ahora urgente (§5) |

---

## 3. Lo que dicen los datos de la red

Consulté los 1,164 nodos de la API de MeshView (6 páginas). La composición explica varias decisiones de diseño:

| Dato | Valor | Consecuencia en el sitio |
|------|-------|--------------------------|
| Nodos vistos en los últimos 7 días | **196** | Es la cifra real de la red hoy. |
| Nodos sin verse en más de 30 días | **748 (64 %)** | Inflan "Nodos registrados", la lista y el mapa. |
| Nodos con `firmware` vacío | **1,164 (100 %)** | En la página de nodo, "Firmware: No reportado" siempre aparece y no aporta nada. |
| Nodos con `is_mqtt_gateway = true` | **0** | La chip "Gateway MQTT" nunca se muestra. |
| Nodos sin rol (`role = null`) | **791 (68 %)** | "Sin rol" es la opción más común del filtro y la chip más repetida. |
| Nodos sin modelo de hardware | **293 (25 %)** | Muchas tarjetas muestran el icono genérico. |
| Canal `LongFast` | **1,150 (99 %)** | Mostrar el canal en cada tarjeta casi no aporta. |
| Hardware más usado | Heltec V3 (201), RAK4631 (121), Heltec V4 (104), T1000-E (69), Seeed Solar Node (40), Wio Tracker L1 (40) | Es buen contenido para la guía "Comprar nodo" (§9). |

**Propuestas:**
- **Cifra destacada:** "Nodos activos (7 días)" como número principal, con "registrados" como dato secundario. Es lo que la gente quiere saber: cuánta red hay hoy.
- **Mapa:** mostrar por defecto los activos en los últimos 30 días, con un interruptor "Incluir inactivos". Si se muestran, que sea con marcadores más tenues.
- **Lista:** el filtro de actividad por defecto puede seguir en "Todos", pero ordenado por última actividad (ya lo está). Conviene sumar un aviso: "748 nodos llevan más de 30 días sin reportar".
- **Página de nodo:** ocultar las filas o chips sin datos (Firmware, Gateway MQTT, "Sin rol") en lugar de mostrar "No reportado". Si MeshView empieza a enviar firmware, la fila reaparece sola.

---

## 4. Errores y deuda pendientes

### 4.1 🟠 El envío fallido se muestra como éxito
**Dónde:** [projects.component.ts:71-77](src/app/pages/projects/projects.component.ts:71)

El bloque `error` hace `isSubmitted = true` y `projectForm.reset()`. Si Formspree falla, la persona ve "¡Gracias!" y pierde lo que escribió.
**Solución:** mostrar un mensaje de error con "Reintentar" y conservar los datos. Conviene también agregar un campo honeypot contra spam.

### 4.2 🟠 Registro a eventos sin funcionar
**Dónde:** [community.component.ts:113-205](src/app/pages/community/community.component.ts:113)

- `showRegistration()` no se llama desde ninguna plantilla.
- `onSubmit()` sólo hace `console.log`, pero el mensaje de éxito promete un correo de confirmación.
- Hay 4 `console.log` en producción y otro en Proyectos.

**Solución:** enlazar a un formulario externo (Luma o Google Forms) o eliminar el código.

### 4.3 🟡 "Próximos eventos" muestra el evento del 17 de febrero de 2026
**Dónde:** [community.component.ts:87](src/app/pages/community/community.component.ts:87), [community.component.html:122](src/app/pages/community/community.component.html:122) (horario escrito a mano)

**Solución:** separar los eventos en próximos y pasados comparando con la fecha actual, y mostrar un estado vacío del tipo "¿Organizas uno? Escríbenos". Mover los eventos a `events.json` (§10).

### 4.4 🟡 Enlaces que no llevan a ningún lado
20 `href="#"`: 10 en [community.component.html](src/app/pages/community/community.component.html) (grupos locales y recursos) y 10 en [projects.component.html](src/app/pages/projects/projects.component.html) ("Ver detalles"). Los filtros de categoría de Proyectos tampoco hacen nada.
**Solución:** quitar los botones sin destino o enlazar a algo real. Implementar los filtros con un `signal` o quitarlos.

### 4.5 🟡 Rutas inexistentes
`'**' → redirectTo: ''` ([app.routes.ts](src/app/app.routes.ts)): `/no-existe` lleva a Inicio sin avisar.
**Solución:** una página 404 con buscador de nodos y enlaces a las secciones.

### 4.6 🟡 `/guides` muestra un área vacía
Debajo de las tarjetas, el `router-outlet` no tiene contenido.
**Solución:** redirigir a `/guides/que-es-meshtastic` o mostrar un "Empieza aquí" con el orden sugerido de lectura.

### 4.7 🟢 Código muerto
- `SafeUrlPipe` sin uso ([pipes/safe-url.pipe.ts](src/app/pipes/safe-url.pipe.ts)).
- El comentario "reemplazar `TU_ENDPOINT_ID`" en Proyectos, aunque el endpoint ya está configurado.
- `(control as any).controls` en Proyectos y `http.get<any>` del firmware en [mesh.service.ts](src/app/services/mesh.service.ts).

---

## 5. Seguridad y dependencias

### 5.1 🔴 Angular 19 sin soporte y con vulnerabilidades
- Instalado: `@angular/*` **19.2.x**. Actual: **22.2.2**. La rama 19 terminó su soporte LTS en 2026, y 19.2.25 es su última versión.
- `npm audit --omit=dev`: **14 vulnerabilidades (2 críticas, 7 altas, 5 moderadas)**. Las de Angular incluyen dos evasiones de sanitización que permiten XSS (`@angular/core` y `@angular/compiler`) y dos problemas en `HttpTransferCache` (`@angular/common`). **Todas afectan a ≤ 19.2.25**, así que sólo se corrigen saltando de versión mayor.
- Las 2 críticas son de `proxy-addr`, una dependencia de Express. En Vercel el sitio se sirve como archivos estáticos y prerenderizados, así que `server.ts` no está expuesto en producción. Aun así, conviene actualizar porque `npm run serve:ssr` lo usa.

**Plan:** `ng update` paso a paso (19 → 20 → 21 → 22), corriendo `ng build` en cada salto.
- El código nuevo ya usa signals, `inject()`, control flow y `afterNextRender`, así que la migración debería ser ligera.
- Aprovechar el salto para pasar a **zoneless** (`provideZonelessChangeDetection`) y quitar `zone.js`.
- Cambiar Karma por el runner de tests vigente del CLI.

### 5.2 🟡 Cabeceras de seguridad
Producción sólo envía `Strict-Transport-Security`. Agregar en `vercel.json`:

```json
"headers": [{
  "source": "/(.*)",
  "headers": [
    { "key": "X-Content-Type-Options", "value": "nosniff" },
    { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
    { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" },
    { "key": "X-Frame-Options", "value": "SAMEORIGIN" }
  ]
}]
```

Después vendría una `Content-Security-Policy` en modo `Report-Only`, que debe permitir:
- `cdnjs.cloudflare.com` (Font Awesome);
- `fonts.googleapis.com` y `fonts.gstatic.com`;
- `flasher.meshtastic.org` (imágenes de placas);
- los mosaicos de OSM y CARTO;
- `formspree.io`;
- `meshmap.net` (iframes);
- el script inline del tema, con un hash.

---

## 6. Rendimiento e infraestructura

### 6.1 🟠 Seis peticiones por visitante por minuto, sin caché
- `/network` pide las 6 páginas de nodos al entrar y otra vez cada 60 s (~63 KB sin comprimir cada una).
- Las respuestas llegan con `Cache-Control: max-age=0` y `X-Vercel-Cache: MISS`, así que cada visitante golpea MeshView directamente.

**Propuesta:** una función de Vercel `api/nodes` que:
1. pida las 6 páginas en paralelo (las URLs son predecibles: `page=1..ceil(total/200)`);
2. recorte cada nodo a los campos que usa el sitio;
3. responda con `Cache-Control: s-maxage=60, stale-while-revalidate=120`.

Resultado:
- **1 petición** en lugar de 6 por visitante.
- **Una sola consulta a MeshView por minuto** para todos los visitantes.
- Una respuesta más ligera y más amable con un servicio comunitario que no es nuestro.

El mismo patrón sirve para `/stats` y para los totales.

### 6.2 🟡 Iframes de meshmap.net en Inicio y Proyectos
- Cargan un sitio completo de terceros.
- No siguen el modo oscuro.
- En Proyectos atrapan el scroll de la rueda del ratón, cosa que se notó durante las pruebas.

**Solución:** usar el `MeshMapComponent` propio, que ya tiene leyenda, tema y popups seguros, con los nodos activos. Si se quiere conservar meshmap.net, ponerlo detrás de un botón "Cargar mapa interactivo".

### 6.3 🟢 Otros
- **Agrupar marcadores:** 692 marcadores en canvas funcionan bien, pero en CDMX se enciman al alejar el mapa. `leaflet.markercluster`, o un agrupado simple por cuadrícula, mejoraría la lectura.
- **Telemetría:** se piden 200 lecturas fijas. Un selector "24 h / 7 días" daría control y pediría menos datos.
- **Servidor Express:** `server.ts` duplica los proxies de `vercel.json` y `proxy.conf.json`. Hay que documentar cuál se usa en cada entorno, o quitar el servidor si no se va a usar SSR en producción.

---

## 7. SEO y accesibilidad

### 7.1 🟠 SEO
| Problema | Evidencia | Solución |
|----------|-----------|----------|
| Mismo `<title>` en todas las páginas | `MeshtasticMx` (sólo la página de nodo lo cambia) | Usar `title` en cada ruta de [app.routes.ts](src/app/app.routes.ts) y una `TitleStrategy` con el sufijo " · Meshtastic México". |
| Sin `meta description` ni Open Graph | No hay ninguna en producción | Un `SeoService` con `Meta` por ruta y una imagen OG de 1200×630. Así, al compartir en Telegram o WhatsApp aparece una vista previa. |
| `lang="en"` | [index.html:2](src/index.html:2) | Cambiar a `lang="es-MX"`; también afecta a los lectores de pantalla. |
| `robots.txt` y `sitemap.xml` devuelven HTML | Responden 200 con la app, por la reescritura que manda todo a la app | Crear `public/robots.txt` y `public/sitemap.xml` (las 11 rutas prerenderizadas). Los archivos estáticos se sirven antes que la reescritura. |
| Páginas de nodo invisibles para buscadores y vistas previas | Se renderizan sólo en el navegador | Opción ligera: un título y una descripción genéricos. Opción completa: SSR en Vercel sólo para `/network/node/:id`, o una función que inserte las metas OG del nodo. |
| Contenido duplicado | "¿Qué es Meshtastic?" aparece en Inicio, Acerca de y en la guía | Dejar el texto completo en la guía y resumirlo con un enlace en las otras dos. |

### 7.2 🟡 Accesibilidad pendiente
- Enlace "Saltar al contenido" como primer elemento enfocable.
- El modal de eventos de Comunidad sigue siendo un `div`. Cambiarlo por `<dialog>` nativo, con Escape y foco atrapado.
- Los marcadores del mapa no se pueden usar con teclado. La lista de nodos es la alternativa accesible, y conviene decirlo con un texto visible junto al mapa, por ejemplo "¿Prefieres una lista? Ver pestaña Nodos".
- Revisar con un lector de pantalla las gráficas de telemetría. Ya tienen `aria-label` y tabla; falta probarlas.

---

## 8. Mejoras visuales y de UX

| Dónde | Propuesta |
|-------|-----------|
| **Inicio** | Cambiar el iframe por el mapa propio y una cifra protagonista ("196 nodos activos esta semana"), que es la prueba más fuerte de que la comunidad existe. |
| **Red, móvil** | El quinto indicador (Paquetes) queda solo en la última fila (2 + 2 + 1). Que ocupe las 2 columnas: así la gráfica de barras gana ancho. |
| **Red, tarjetas** | Ocultar la chip "Sin rol" (68 % de los nodos) y el canal cuando sea `LongFast`. Destacar sólo lo que distingue al nodo: rol si lo tiene, batería, última actividad. |
| **Red, mapa** | Atenuar los nodos inactivos o esconderlos por defecto (§3). Sumar un control "Centrar en mi ubicación", que con permiso del navegador ayuda a encontrar nodos cercanos. |
| **Página de nodo** | Ocultar las filas vacías, agregar un selector de rango en las gráficas y mostrar "Nodos cercanos" (los 5 más próximos por distancia). Este último invita a explorar y ayuda a quien busca con quién enlazarse. |
| **Comunidad** | Mapa de grupos locales con el mismo componente. Tarjetas de grupo con enlace real a Telegram o sin botón. Eventos pasados en una sección aparte, en gris. |
| **Proyectos** | Quitar o marcar los proyectos de ejemplo (AgroMesh, VineMesh…) que no tienen enlaces. Un proyecto real con foto vale más que cinco de muestra. |
| **Guías** | Navegación "← Anterior / Siguiente →" con progreso (1/5) y una pantalla inicial con el orden sugerido. |
| **Global** | Página 404 con el mismo hero y un buscador de nodos. |

---

## 9. Funciones nuevas

Todas usan datos que la API de MeshView ya entrega (verificado hoy):

| Función | Datos | Valor |
|---------|-------|-------|
| **Enlaces reales entre nodos** | Paquetes de traceroute (`portnum=70`), que sí llegan | Dibujar en el mapa las rutas observadas: quién alcanza a quién y por cuántos saltos. Es lo que más ayuda a decidir dónde poner un repetidor. |
| **Rastro de trackers** | Posiciones históricas (`portnum=3`) | En la página de nodo de los T1000-E (69) y los nodos con rol TRACKER (23), dibujar el recorrido de las últimas horas. |
| **"Lo más usado en México"** | `hw_model` de todos los nodos | Gráfica de barras en la guía "Comprar nodo" (Heltec V3, RAK4631, Heltec V4…). Es una recomendación respaldada por la comunidad real. |
| **Nodos por estado** | Coordenadas + GeoJSON de estados (punto en polígono, sin servicios externos) | Ranking por estado, páginas `/red/estado/:slug` y un enlace natural a cada grupo local. |
| **Salud del canal** | `channel_utilization` y `air_util_tx` de la telemetría | Promedio de la red y aviso cuando una zona pasa de ~25 % de uso del canal (congestión). Educa sobre buenas prácticas (por ejemplo, no usar ROUTER sin necesidad). |
| **Seguir nodos** | `localStorage` | Una estrella en la página de nodo y una pestaña "Mis nodos" en `/network`. Más adelante, aviso cuando un nodo seguido deja de reportar. |
| **Widget para grupos locales** | `/stats` y nodos filtrados por zona | Un `<iframe>` o una imagen SVG con "X nodos activos en Mérida" que los grupos peguen en su sitio o Telegram. |
| **Guías sin conexión (PWA)** | — | `@angular/pwa` con caché de las guías: se pueden consultar justo cuando no hay internet. |

---

## 10. Calidad de código

| Área | Estado | Recomendación |
|------|--------|---------------|
| **Tests** | Los specs generados no se actualizaron con el rediseño. El de `AppComponent` sigue esperando "Hello, meshtastic-mx". La lógica nueva no tiene pruebas. | Tests unitarios para [node-utils.ts](src/app/utils/node-utils.ts) (`batteryInfo`, `nodeStatus`, `parseTelemetry`, `displayId`) y para la paginación de `MeshService`. Son funciones puras y fáciles de probar. Un e2e con Playwright: "abrir /network → filtrar → abrir nodo → volver". |
| **CI** | No hay | GitHub Actions: `npm ci`, `ng build`, tests y `npm audit --omit=dev --audit-level=high` en cada PR. Vercel ya da el preview. |
| **Lint y formato** | No hay | `ng add @angular-eslint/schematics` + Prettier. |
| **Contenido** | Eventos, proyectos, grupos y placas escritos en el código | Mover a `src/assets/data/*.json` tipados, para que la comunidad pueda contribuir con un PR sin tocar Angular. |
| **README** | Es el del CLI | Explicar qué es, cómo levantarlo, de dónde vienen los datos, cómo contribuir y cómo se despliega. Incluir la lección de `cleanUrls` (las reescrituras van sin `.html`). |
| **Proxies** | Tres lugares (`vercel.json`, `proxy.conf.json`, `server.ts`) | Documentarlos juntos o reducirlos con la función de §6.1. |

---

## 11. Hoja de ruta

### Fase 1 — Correcciones rápidas (1-2 días)
- [ ] Error real en el formulario de Proyectos (§4.1).
- [ ] Quitar el registro a eventos falso y los `console.log` (§4.2).
- [ ] Separar eventos próximos y pasados (§4.3).
- [ ] Quitar o completar los 20 `href="#"` (§4.4).
- [ ] `lang="es-MX"`, títulos por ruta, `meta description`, `robots.txt`, `sitemap.xml` (§7.1).
- [ ] Página 404 y estado inicial de `/guides` (§4.5, §4.6).
- [ ] Ocultar las filas y chips sin datos en la página de nodo y en las tarjetas (§3).
- [ ] Cabeceras de seguridad básicas (§5.2).

### Fase 2 — Seguridad y base técnica (1 semana)
- [ ] `ng update` 19 → 22 y zoneless (§5.1).
- [ ] CI en GitHub Actions + tests de `node-utils` (§10).
- [ ] ESLint, Prettier y README.

### Fase 3 — Red más honesta y ligera (1 semana)
- [ ] Función `api/nodes` con caché compartida (§6.1).
- [ ] "Activos 7 días" como cifra principal; inactivos atenuados u ocultos en el mapa (§3).
- [ ] Mapa propio en Inicio y Proyectos en lugar de los iframes (§6.2).
- [ ] Agrupar marcadores y selector de rango en telemetría (§6.3).

### Fase 4 — Funciones para la comunidad (continuo)
- [ ] Enlaces por traceroute en el mapa (§9).
- [ ] Ranking de hardware en "Comprar nodo".
- [ ] Nodos por estado y páginas por grupo local.
- [ ] Rastro de trackers, "Seguir nodos" y widget para grupos.
- [ ] Contenido en JSON y PWA.
