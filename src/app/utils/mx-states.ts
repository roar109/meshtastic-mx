import { MeshNode } from '../models/mesh.model';
import { nodeCoords } from './node-utils';

/** Estado de la República con su contorno simplificado (public/data/mx-states.json). */
export interface MxState {
  name: string;
  slug: string;
  iso: string;
  /** [lngMin, latMin, lngMax, latMax] */
  bbox: [number, number, number, number];
  /** Anillos exteriores [lng, lat]; un estado con islas tiene varios. */
  rings: [number, number][][];
}

export interface MxStatesFile {
  source: string;
  states: MxState[];
}

/** Región de un nodo: un estado o "fuera de México". */
export interface NodeRegion {
  slug: string;
  name: string;
}

/** Slug usado en la URL (?estado=fuera) para los nodos con posición fuera del país. */
export const OUTSIDE_MX = 'fuera';
export const OUTSIDE_MX_REGION: NodeRegion = { slug: OUTSIDE_MX, name: 'Fuera de México' };

function insideRing(lng: number, lat: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Estado que contiene el punto, o null si cae fuera de México. */
export function stateAt(states: readonly MxState[], lat: number, lng: number): MxState | null {
  for (const state of states) {
    const [x0, y0, x1, y1] = state.bbox;
    if (lng < x0 || lng > x1 || lat < y0 || lat > y1) continue;
    if (state.rings.some((ring) => insideRing(lng, lat, ring))) return state;
  }
  return null;
}

/** Región del nodo según su última posición; null si no comparte ubicación. */
export function nodeRegion(states: readonly MxState[], node: Pick<MeshNode, 'last_lat' | 'last_long'>): NodeRegion | null {
  const coords = nodeCoords(node);
  if (!coords) return null;
  const state = stateAt(states, coords.lat, coords.lng);
  return state ? { slug: state.slug, name: state.name } : OUTSIDE_MX_REGION;
}
