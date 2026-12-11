// Branching 8-tier Salt Archipelago sea-chart generator connecting outer shoals to the Salt Sovereign.
import { NODE_META, NODE_TYPES } from './config.js';

const ROW_LAYOUTS = [
  { count: 3, types: [NODE_TYPES.COMBAT, NODE_TYPES.COMBAT, NODE_TYPES.COMBAT] },
  { count: 3, types: [NODE_TYPES.EVENT, NODE_TYPES.COMBAT, NODE_TYPES.EVENT] },
  { count: 3, types: [NODE_TYPES.SHOP, NODE_TYPES.ELITE, NODE_TYPES.COMBAT] },
  { count: 3, types: [NODE_TYPES.CAMP, NODE_TYPES.COMBAT, NODE_TYPES.EVENT] },
  { count: 3, types: [NODE_TYPES.ELITE, NODE_TYPES.TREASURE, NODE_TYPES.SHOP] },
  { count: 3, types: [NODE_TYPES.COMBAT, NODE_TYPES.EVENT, NODE_TYPES.COMBAT] },
  { count: 2, types: [NODE_TYPES.CAMP, NODE_TYPES.CAMP] },
  { count: 1, types: [NODE_TYPES.BOSS] },
];

const REGION_NAMES = [
  'Salt Shoals',
  'Driftwood Reach',
  'Corsair Channel',
  'Mistbound Keys',
  'Barnacle Trench',
  'Siren Strait',
  'Last Anchorage',
  'Sovereign Maelstrom',
];

export function generateArchipelagoMap(rng) {
  const rows = [];
  const allNodes = new Map();

  for (let r = 0; r < ROW_LAYOUTS.length; r += 1) {
    const layout = ROW_LAYOUTS[r];
    const types = r === 0 || r === 6 || r === 7 ? [...layout.types] : rng.shuffle(layout.types);
    const rowNodes = [];

    for (let c = 0; c < layout.count; c += 1) {
      const id = `n_${r}_${c}`;
      const baseX = layout.count === 1 ? 0.5 : layout.count === 2 ? (c === 0 ? 0.34 : 0.66) : 0.2 + c * 0.3;
      const jitterX = layout.count === 1 ? 0 : (rng.next() - 0.5) * 0.06;
      const jitterY = r === 0 || r === 7 ? 0 : (rng.next() - 0.5) * 0.025;
      const node = {
        id,
        row: r,
        col: c,
        type: types[c],
        label: NODE_META[types[c]].label,
        region: REGION_NAMES[r],
        x: Math.max(0.16, Math.min(0.84, baseX + jitterX)),
        y: 0.94 - (r / (ROW_LAYOUTS.length - 1)) * 0.88 + jitterY * 0.4,
        next: [],
        visited: false,
        cleared: false,
      };
      rowNodes.push(node);
      allNodes.set(id, node);
    }
    rows.push(rowNodes);
  }

  // Connect adjacent rows cleanly without crossing tangles and ensure every node is reachable.
  for (let r = 0; r < rows.length - 1; r += 1) {
    const current = rows[r];
    const upper = rows[r + 1];

    if (upper.length === 1) {
      for (const node of current) node.next.push(upper[0].id);
      continue;
    }

    if (current.length === 3 && upper.length === 2) {
      current[0].next.push(upper[0].id);
      current[1].next.push(upper[0].id, upper[1].id);
      current[2].next.push(upper[1].id);
      continue;
    }

    // 3 -> 3 connections: straight lane plus one clean diagonal branch
    for (let c = 0; c < current.length; c += 1) {
      current[c].next.push(upper[c].id);
      if (c === 0 && rng.next() < 0.7) current[c].next.push(upper[1].id);
      if (c === 1) {
        if (rng.next() < 0.55) current[c].next.push(upper[0].id);
        if (rng.next() < 0.55) current[c].next.push(upper[2].id);
      }
      if (c === 2 && rng.next() < 0.7) current[c].next.push(upper[1].id);
    }

    // Deduplicate next lists
    for (const node of current) {
      node.next = [...new Set(node.next)];
    }
  }

  return {
    rows,
    nodes: allNodes,
    currentNodeId: null,
    visitedPath: [],
    totalTiers: rows.length,
  };
}

export function getSelectableNodeIds(map) {
  if (!map.currentNodeId) {
    return new Set(map.rows[0].map((n) => n.id));
  }
  const curr = map.nodes.get(map.currentNodeId);
  if (!curr) return new Set();
  return new Set(curr.next);
}

export function getNodeById(map, nodeId) {
  return map.nodes.get(nodeId) ?? null;
}

export function markNodeVisited(map, nodeId) {
  const node = map.nodes.get(nodeId);
  if (!node) return;
  node.visited = true;
  map.currentNodeId = nodeId;
  if (!map.visitedPath.includes(nodeId)) {
    map.visitedPath.push(nodeId);
  }
}

export function markNodeCleared(map, nodeId) {
  const node = map.nodes.get(nodeId);
  if (node) node.cleared = true;
}
