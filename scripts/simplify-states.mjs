// Simplifica el GeoJSON de estados (geoBoundaries / INEGI) a un JSON compacto para el sitio.
// Fuente: https://github.com/wmgeolab/geoBoundaries/raw/90a1d52/releaseData/gbOpen/MEX/ADM1/geoBoundaries-MEX-ADM1_simplified.geojson
// Licencia de los datos: CC BY 3.0 IGO (INEGI 2020).
// Uso: node scripts/simplify-states.mjs <entrada.geojson> public/data/mx-states.json [tolerancia en grados, 0.01 ≈ 1 km]
import { readFileSync, writeFileSync } from 'node:fs';
const [, , input, output, tolArg] = process.argv;
const TOL = Number(tolArg ?? 0.01);
const src = JSON.parse(readFileSync(input, 'utf8'));

function dp(points, tol) {
  if (points.length <= 3) return points;
  const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a], [bx, by] = points[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-12;
    let max = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i];
      const d = Math.abs(dy * px - dx * py + bx * ay - by * ax) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return points.filter((_, i) => keep[i]);
}
// Un anillo cerrado empieza y termina en el mismo punto: se parte en el punto más lejano.
function dpRing(ring, tol) {
  const [x0, y0] = ring[0];
  let far = 1, max = 0;
  for (let i = 1; i < ring.length - 1; i++) { const d = Math.hypot(ring[i][0] - x0, ring[i][1] - y0); if (d > max) { max = d; far = i; } }
  return [...dp(ring.slice(0, far + 1), tol).slice(0, -1), ...dp(ring.slice(far), tol)];
}
const area = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return Math.abs(s / 2); };
const round = (v) => Math.round(v * 1000) / 1000;
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Nombres cortos habituales (el INEGI usa los oficiales largos).
const SHORT = { 'Michoacan de Ocampo': 'Michoacán', 'Nuevo Leon': 'Nuevo León', 'Queretaro de Arteaga': 'Querétaro', 'San Luis Potosi': 'San Luis Potosí', 'Yucatan': 'Yucatán', 'Mexico': 'Estado de México', 'Coahuila de Zaragoza': 'Coahuila', 'Michoacán de Ocampo': 'Michoacán', 'Veracruz de Ignacio de la Llave': 'Veracruz', 'Distrito Federal': 'Ciudad de México', 'México': 'Estado de México' };

const states = src.features.map((f) => {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const rings = [];
  for (const poly of polys) {
    const outer = poly[0];
    if (area(outer) < 0.002) continue; // islotes de < ~20 km²
    const simple = dpRing(outer, TOL).map(([x, y]) => [round(x), round(y)]);
    if (simple.length >= 4) rings.push(simple);
  }
  const name = SHORT[f.properties.shapeName] ?? f.properties.shapeName;
  const all = rings.flat();
  const bbox = [Math.min(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[0])), Math.max(...all.map((p) => p[1]))];
  return { name, slug: slug(name), iso: f.properties.shapeISO, bbox, rings };
}).sort((a, b) => a.name.localeCompare(b.name, 'es'));

writeFileSync(output, JSON.stringify({
  source: 'INEGI 2020 vía geoBoundaries (gbOpen MEX ADM1), CC BY 3.0 IGO. Simplificado.',
  states,
}));
console.log(states.length, 'estados', states.map((s) => `${s.name}(${s.rings.length})`).join(', '));
