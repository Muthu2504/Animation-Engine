/**
 * Automatic placement for a flowchart: nodes are layered by their longest path from the start,
 * ordered inside a layer by where their predecessors sit, and short layers are centred.
 * Back edges (loops) are ignored for layering so a cycle does not stretch the chart.
 */
export interface LayoutNode {
  id: string;
}

export interface LayoutEdge {
  from: string;
  to: string;
}

/** Returns each node's `{ row, col }`. `across`: layers run left to right. `down`: top to bottom. */
export const autoLayout = (
  nodes: LayoutNode[],
  edges: LayoutEdge[],
  direction: 'across' | 'down' = 'across',
): Map<string, { row: number; col: number }> => {
  const ids = nodes.map((n) => n.id);
  const known = new Set(ids);
  const out = new Map<string, string[]>(ids.map((id) => [id, []]));
  const hasIn = new Set<string>();
  for (const e of edges) {
    if (known.has(e.from) && known.has(e.to) && e.from !== e.to) {
      out.get(e.from)!.push(e.to);
      hasIn.add(e.to);
    }
  }

  // Depth-first from the sources; an edge into a node still on the stack is a back edge.
  const back = new Set<string>();
  const state = new Map<string, number>(); // 1 = on stack, 2 = done
  const visit = (id: string): void => {
    state.set(id, 1);
    for (const to of out.get(id)!) {
      if (state.get(to) === 1) back.add(`${id}>${to}`);
      else if (!state.has(to)) visit(to);
    }
    state.set(id, 2);
  };
  for (const id of ids.filter((i) => !hasIn.has(i)).concat(ids)) if (!state.has(id)) visit(id);

  const layer = new Map<string, number>(ids.map((id) => [id, 0]));
  for (let pass = 0; pass < ids.length; pass++) {
    let changed = false;
    for (const e of edges) {
      if (!known.has(e.from) || !known.has(e.to) || e.from === e.to || back.has(`${e.from}>${e.to}`)) continue;
      const next = layer.get(e.from)! + 1;
      if (next > layer.get(e.to)!) {
        layer.set(e.to, next);
        changed = true;
      }
    }
    if (!changed) break;
  }

  const depth = Math.max(0, ...layer.values()) + 1;
  const groups: string[][] = Array.from({ length: depth }, () => []);
  ids.forEach((id) => groups[layer.get(id)!].push(id));

  // One barycentre pass: order each layer by the average slot of its predecessors.
  const slotOf = new Map<string, number>();
  groups.forEach((g, li) => {
    if (li > 0) {
      const key = (id: string): number => {
        const preds = edges.filter((e) => e.to === id && layer.get(e.from)! < li).map((e) => slotOf.get(e.from) ?? 0);
        return preds.length ? preds.reduce((a, b) => a + b, 0) / preds.length : Number.MAX_SAFE_INTEGER;
      };
      g.sort((a, b) => key(a) - key(b));
    }
    g.forEach((id, i) => slotOf.set(id, i));
  });

  const widest = Math.max(...groups.map((g) => g.length));
  const result = new Map<string, { row: number; col: number }>();
  groups.forEach((g, li) => {
    const offset = (widest - g.length) / 2;
    g.forEach((id, i) => {
      const along = li;
      const across = offset + i;
      result.set(id, direction === 'across' ? { col: along, row: across } : { row: along, col: across });
    });
  });
  return result;
};
