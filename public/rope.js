// A pinned Verlet chain. The displacement from the last step carries velocity.
function crosses(a, b, c, d) {
  const side = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

export function makeRope(segments = 24) {
  let points;
  let length;
  return (start, end, width, height, instant, compact = false) => {
    const span = Math.hypot(end.x - start.x, end.y - start.y);
    const clearance = Math.max(4, height - (start.y + end.y) / 2);
    const sag = Math.min(clearance * .74, compact ? 31 : 94, Math.max(14, span * .27));
    // A shallow arc only needs a little excess line. Respect the floor before solving.
    const slack = Math.max(3, Math.min(100, 2.35 * sag ** 2 / Math.max(span, 1)));
    const targetLength = (span + slack) / segments;
    const shapeAtRest = () => {
      points = Array.from({ length: segments + 1 }, (_, index) => {
        const t = index / segments;
        const x = start.x + (end.x - start.x) * t;
        const y = Math.min(height, start.y + (end.y - start.y) * t + Math.sin(t * Math.PI) * sag);
        return { x, y, px: x, py: y };
      });
      length = targetLength;
    };
    if (!points || instant) shapeAtRest();
    Object.assign(points[0], start);
    Object.assign(points[segments], end);
    if (!instant) {
      length += (targetLength - length) * .12;
      for (let i = 1; i < segments; i++) {
        const p = points[i];
        const x = p.x;
        const y = p.y;
        p.x += (x - p.px) * .88;
        p.y += (y - p.py) * .88 + (compact ? .22 : .53);
        p.px = x;
        p.py = y;
      }
      for (let pass = 0; pass < 14; pass++) {
        for (let i = 0; i < segments; i++) {
          const a = points[i];
          const b = points[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distance = Math.hypot(dx, dy) || 1;
          const share = (distance - length) / distance * (i === 0 || i === segments - 1 ? 1 : .5);
          if (i > 0) {
            a.x = Math.max(5, Math.min(width - 5, a.x + dx * share));
            a.y = Math.max(5, Math.min(height, a.y + dy * share));
          }
          if (i < segments - 1) {
            b.x = Math.max(5, Math.min(width - 5, b.x - dx * share));
            b.y = Math.max(5, Math.min(height, b.y - dy * share));
          }
        }
      }
      // Rapid reversals can fold the chain across itself. Release that fold before drawing.
      loop: for (let a = 0; a < segments - 2; a++) {
        for (let b = a + 2; b < segments; b++) {
          if (crosses(points[a], points[a + 1], points[b], points[b + 1])) {
            shapeAtRest();
            break loop;
          }
        }
      }
    }
    const first = points[0];
    const last = points[segments];
    Object.assign(first, start);
    Object.assign(last, end);
    let path = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
    for (let i = 1; i < segments; i++) {
      const a = points[i];
      const b = points[i + 1];
      path += ` Q ${a.x.toFixed(1)} ${a.y.toFixed(1)} ${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}`;
    }
    return path + ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  };
}
