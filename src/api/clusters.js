/**
 * Clusters from the API, merged with the orb-field layout that still lives in
 * src/data/clusters.js (pos/size per slot — a design concern, not data).
 * A cluster the layout doesn't know yet takes a free slot in order.
 */
import { CLUSTERS as LAYOUT } from "../data/clusters.js";
import { api } from "./client.js";
import { useApi } from "./hooks.js";

const layoutOf = ({ pos, size, posLg, sizeLg }) => ({ pos, size, posLg, sizeLg });

export function withLayout(clusters) {
  const byId = Object.fromEntries(LAYOUT.map((c) => [c.id, layoutOf(c)]));
  const free = LAYOUT.filter((c) => !clusters.some((x) => x.id === c.id)).map(layoutOf);
  return clusters.map((c, i) => ({
    ...c,
    ...(byId[c.id] ?? free.shift() ?? layoutOf(LAYOUT[i % LAYOUT.length])),
    // An orb unlocks once any of its words has been introduced in a lesson.
    locked: !c.started,
  }));
}

export function useClusters() {
  return useApi(() => api.get("/clusters").then(withLayout), []);
}
