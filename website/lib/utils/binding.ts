import { Shape } from '../shapes/types';

export interface Binding {
  shapeId: string;
  ratioX: number;
  ratioY: number;
}

export function getPointFromBinding(binding: Binding, shape: Shape): { x: number, y: number } {
  let width = 0;
  let height = 0;
  let centerX = 0;
  let centerY = 0;

  if ('width' in shape && 'height' in shape) {
    width = shape.width;
    height = shape.height;
    centerX = shape.x + width / 2;
    centerY = shape.y + height / 2;
  } else if (shape.type === 'regularPolygon') {
    width = shape.radius * 2;
    height = shape.radius * 2;
    centerX = shape.x;
    centerY = shape.y;
  } else if (shape.type === 'star') {
    width = shape.outerRadius * 2;
    height = shape.outerRadius * 2;
    centerX = shape.x;
    centerY = shape.y;
  } else {
    return { x: shape.x, y: shape.y };
  }

  // Calculate local coordinates relative to center
  const lx = (binding.ratioX - 0.5) * width;
  const ly = (binding.ratioY - 0.5) * height;

  const rotation = shape.rotation || 0;
  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  return {
    x: centerX + lx * cos - ly * sin,
    y: centerY + lx * sin + ly * cos,
  };
}

export function findBestBinding(
  point: { x: number, y: number },
  shapes: Shape[],
  excludeId?: string
): Binding | null {
  const SNAP_THRESHOLD = 20;
  
  for (const shape of shapes) {
    if (shape.id === excludeId) continue;
    if (shape.type === 'arrow' || shape.type === 'line' || shape.type === 'pen' || shape.type === 'highlighter') continue;

    let width = 0;
    let height = 0;
    let centerX = 0;
    let centerY = 0;

    if ('width' in shape && 'height' in shape) {
      width = shape.width;
      height = shape.height;
      centerX = shape.x + width / 2;
      centerY = shape.y + height / 2;
    } else if (shape.type === 'regularPolygon') {
      width = shape.radius * 2;
      height = shape.radius * 2;
      centerX = shape.x;
      centerY = shape.y;
    } else if (shape.type === 'star') {
      width = shape.outerRadius * 2;
      height = shape.outerRadius * 2;
      centerX = shape.x;
      centerY = shape.y;
    } else {
      continue;
    }

    const left = -width / 2;
    const right = width / 2;
    const top = -height / 2;
    const bottom = height / 2;

    const rotation = shape.rotation || 0;
    const rad = (rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const rotatePoint = (lx: number, ly: number) => {
      return {
        x: centerX + lx * cos - ly * sin,
        y: centerY + lx * sin + ly * cos,
      };
    };

    // Check if point is near the shape boundary or inside (approximate with a circle or axis-aligned box for performance, then check points)
    const distToCenter = Math.hypot(point.x - centerX, point.y - centerY);
    const maxRadius = Math.max(width, height) / 2 + SNAP_THRESHOLD;

    if (distToCenter <= maxRadius) {
      // Snap to specific points: center of sides or center of shape
      const snapPoints = [
        { lx: 0, ly: top, rx: 0.5, ry: 0 },    // Top
        { lx: 0, ly: bottom, rx: 0.5, ry: 1 }, // Bottom
        { lx: left, ly: 0, rx: 0, ry: 0.5 },   // Left
        { lx: right, ly: 0, rx: 1, ry: 0.5 },  // Right
        { lx: 0, ly: 0, rx: 0.5, ry: 0.5 },    // Center
      ];

      for (const sp of snapPoints) {
        const absPoint = rotatePoint(sp.lx, sp.ly);
        const dist = Math.hypot(point.x - absPoint.x, point.y - absPoint.y);
        if (dist < SNAP_THRESHOLD) {
          return {
            shapeId: shape.id,
            ratioX: sp.rx,
            ratioY: sp.ry,
          };
        }
      }
    }
  }

  return null;
}
