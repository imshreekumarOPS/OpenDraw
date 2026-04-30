/**
 * Simplifies a list of points using the Ramer-Douglas-Peucker algorithm.
 * @param points Flat array of coordinates [x1, y1, x2, y2, ...]
 * @param tolerance Smoothing tolerance (higher = more simplification)
 */
export function simplifyPoints(points: number[], tolerance: number = 1): number[] {
  if (points.length <= 4) return points;

  const pts = [];
  for (let i = 0; i < points.length; i += 2) {
    pts.push({ x: points[i], y: points[i + 1] });
  }

  const sqTolerance = tolerance * tolerance;

  function getSqDist(p1: { x: number; y: number }, p2: { x: number; y: number }) {
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    return dx * dx + dy * dy;
  }

  function getSqSegDist(p: { x: number; y: number }, p1: { x: number; y: number }, p2: { x: number; y: number }) {
    let x = p1.x;
    let y = p1.y;
    let dx = p2.x - x;
    let dy = p2.y - y;

    if (dx !== 0 || dy !== 0) {
      let t = ((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy);

      if (t > 1) {
        x = p2.x;
        y = p2.y;
      } else if (t > 0) {
        x += dx * t;
        y += dy * t;
      }
    }

    dx = p.x - x;
    dy = p.y - y;

    return dx * dx + dy * dy;
  }

  function simplifyDPStep(points: { x: number; y: number }[], first: number, last: number, sqTolerance: number, simplified: { x: number; y: number }[]) {
    let maxSqDist = sqTolerance;
    let index = -1;

    for (let i = first + 1; i < last; i++) {
      const sqDist = getSqSegDist(points[i], points[first], points[last]);

      if (sqDist > maxSqDist) {
        index = i;
        maxSqDist = sqDist;
      }
    }

    if (index !== -1) {
      if (index - first > 1) simplifyDPStep(points, first, index, sqTolerance, simplified);
      simplified.push(points[index]);
      if (last - index > 1) simplifyDPStep(points, index, last, sqTolerance, simplified);
    }
  }

  const simplified = [pts[0]];
  simplifyDPStep(pts, 0, pts.length - 1, sqTolerance, simplified);
  simplified.push(pts[pts.length - 1]);

  const result = [];
  for (const p of simplified) {
    result.push(p.x, p.y);
  }

  return result;
}

/**
 * Maps smoothing level (0, 1, 2) to RDP tolerance values.
 */
export function getSmoothingTolerance(level: number): number {
  switch (level) {
    case 0: return 0.1; // Low
    case 1: return 1.5; // Medium
    case 2: return 4.0; // High
    default: return 1.0;
  }
}

/**
 * Maps smoothing level to Konva tension values.
 */
export function getSmoothingTension(level: number): number {
  switch (level) {
    case 0: return 0;   // Low
    case 1: return 0.3; // Medium
    case 2: return 0.5; // High
    default: return 0.3;
  }
}
