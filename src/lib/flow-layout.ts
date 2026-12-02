import type { Flow } from './schema';

export type Box = { id: string; x: number; y: number; w: number; h: number };
export type Edge = { from: string; to: string; d: string; feedback: boolean };
export type Layout = { width: number; height: number; boxes: Box[]; edges: Edge[] };

/**
 * Layered layout: a node's layer is its longest distance from a source.
 * Layers run left→right on desktop and top→bottom on mobile; edges are
 * Manhattan routes; feedback edges return outside the diagram.
 */
export function layoutFlow(flow: Flow, vertical: boolean): Layout {
  const H = 56;
  const gapMain = vertical ? 44 : 60;
  const gapCross = vertical ? 12 : 28;

  const depth = new Map(flow.nodes.map((n) => [n.id, 0]));
  for (let i = 0; i < flow.nodes.length; i++)
    for (const [a, b] of flow.edges) depth.set(b, Math.max(depth.get(b)!, depth.get(a)! + 1));
  const layers: string[][] = [];
  for (const n of flow.nodes) (layers[depth.get(n.id)!] ??= []).push(n.id);

  // On mobile a layer of three must still fit a 335px column.
  const widest = Math.max(...layers.map((l) => l.length));
  const W = vertical ? Math.min(150, (324 - (widest - 1) * gapCross) / widest) : 172;
  const size = vertical ? W : H;
  const extent = (k: number) => k * size + (k - 1) * gapCross;
  const cross = Math.max(...layers.map((l) => extent(l.length)));
  const boxes: Box[] = layers.flatMap((l, i) =>
    l.map((id, j) => {
      const c = (cross - extent(l.length)) / 2 + j * (size + gapCross);
      return vertical
        ? { id, x: c, y: i * (H + gapMain), w: W, h: H }
        : { id, x: i * (W + gapMain), y: c, w: W, h: H };
    }),
  );
  const at = new Map(boxes.map((b) => [b.id, b]));

  let width = Math.max(...boxes.map((b) => b.x + b.w));
  let height = Math.max(...boxes.map((b) => b.y + b.h));
  const edges: Edge[] = flow.edges.map(([from, to]) => {
    const a = at.get(from)!;
    const b = at.get(to)!;
    const d = vertical
      ? `M${a.x + a.w / 2} ${a.y + a.h}V${(a.y + a.h + b.y) / 2}H${b.x + b.w / 2}V${b.y}`
      : `M${a.x + a.w} ${a.y + a.h / 2}H${(a.x + a.w + b.x) / 2}V${b.y + b.h / 2}H${b.x}`;
    return { from, to, d, feedback: false };
  });
  for (const [from, to] of flow.feedback) {
    const a = at.get(from)!;
    const b = at.get(to)!;
    if (vertical) {
      const x = width + 28;
      edges.push({
        from,
        to,
        d: `M${a.x + a.w} ${a.y + a.h / 2}H${x}V${b.y + b.h / 2}H${b.x + b.w}`,
        feedback: true,
      });
      width = x;
    } else {
      const y = height + 40;
      edges.push({
        from,
        to,
        d: `M${a.x + a.w / 2} ${a.y + a.h}V${y}H${b.x + b.w / 2}V${b.y + b.h}`,
        feedback: true,
      });
      height = y;
    }
  }
  return { width, height, boxes, edges };
}
