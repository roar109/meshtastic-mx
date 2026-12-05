// Función de Vercel: GET /api/nodes
//
// MeshView entrega como máximo 200 nodos por petición, así que la lista completa de México
// son ~6 peticiones. Esta función las hace en paralelo, recorta cada nodo a los campos que usa
// el sitio y deja la respuesta en la caché del CDN de Vercel: todos los visitantes comparten
// una sola consulta a MeshView por minuto en lugar de hacer 6 cada uno.
//
// En desarrollo (ng serve) esta ruta no existe y MeshService pagina directamente contra /mesh-api.

const MESHVIEW_NODES = 'https://my.meshview.world/mexico/api/nodes';
const PAGE_SIZE = 200;
const MAX_PAGES = 50;

const FIELDS = [
  'id',
  'node_id',
  'long_name',
  'short_name',
  'hw_model',
  'firmware',
  'role',
  'last_lat',
  'last_long',
  'channel',
  'is_mqtt_gateway',
  'first_seen_us',
  'last_seen_us',
];

async function fetchPage(page) {
  const response = await fetch(`${MESHVIEW_NODES}?limit=${PAGE_SIZE}&page=${page}`, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`MeshView respondió ${response.status} en la página ${page}`);
  return response.json();
}

function pick(node) {
  const out = {};
  for (const key of FIELDS) out[key] = node[key] ?? null;
  return out;
}

export async function GET() {
  try {
    const first = await fetchPage(1);
    const pageCount = Math.min(MAX_PAGES, Math.max(1, Math.ceil(first.total / PAGE_SIZE)));
    const rest = await Promise.all(Array.from({ length: pageCount - 1 }, (_, i) => fetchPage(i + 2)));
    const pages = [first, ...rest];

    // Si la red creció entre la primera petición y las demás, seguir mientras haya más.
    let last = pages[pages.length - 1];
    while (last.has_next && pages.length < MAX_PAGES) {
      last = await fetchPage(last.page + 1);
      pages.push(last);
    }

    // Al paginar una lista que cambia en vivo, un nodo puede aparecer en dos páginas.
    const byId = new Map();
    for (const node of pages.flatMap((p) => p.nodes)) {
      const existing = byId.get(node.node_id);
      if (!existing || node.last_seen_us > existing.last_seen_us) byId.set(node.node_id, pick(node));
    }
    const nodes = [...byId.values()];

    return Response.json(
      { nodes, total: nodes.length, fetched_at: Date.now() },
      {
        headers: {
          // 60 s frescos en el CDN; hasta 5 min sirviendo la copia anterior mientras se renueva.
          'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
        },
      },
    );
  } catch (error) {
    console.error('api/nodes:', error);
    return Response.json(
      { error: 'No se pudo consultar MeshView' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
