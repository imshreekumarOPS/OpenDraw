export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type AlignType = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
export type DistributeType = 'horizontal' | 'vertical';

export function calculateAlignment(
  type: AlignType,
  boxes: BoundingBox[]
): number {
  switch (type) {
    case 'left':
      return Math.min(...boxes.map((b) => b.x));
    case 'center': {
      const minX = Math.min(...boxes.map((b) => b.x));
      const maxX = Math.max(...boxes.map((b) => b.x + b.width));
      return minX + (maxX - minX) / 2;
    }
    case 'right':
      return Math.max(...boxes.map((b) => b.x + b.width));
    case 'top':
      return Math.min(...boxes.map((b) => b.y));
    case 'middle': {
      const minY = Math.min(...boxes.map((b) => b.y));
      const maxY = Math.max(...boxes.map((b) => b.y + b.height));
      return minY + (maxY - minY) / 2;
    }
    case 'bottom':
      return Math.max(...boxes.map((b) => b.y + b.height));
    default:
      return 0;
  }
}

export function getNewPositionAfterAlign(
  type: AlignType,
  box: BoundingBox,
  alignValue: number
): { x?: number; y?: number } {
  switch (type) {
    case 'left':
      return { x: alignValue };
    case 'center':
      return { x: alignValue - box.width / 2 };
    case 'right':
      return { x: alignValue - box.width };
    case 'top':
      return { y: alignValue };
    case 'middle':
      return { y: alignValue - box.height / 2 };
    case 'bottom':
      return { y: alignValue - box.height };
    default:
      return {};
  }
}

export function calculateDistribution(
  type: DistributeType,
  boxes: { id: string; box: BoundingBox }[]
): { id: string; x?: number; y?: number }[] {
  if (boxes.length < 3) return [];

  const sorted = [...boxes].sort((a, b) =>
    type === 'horizontal' ? a.box.x - b.box.x : a.box.y - b.box.y
  );

  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  if (type === 'horizontal') {
    const totalWidth = last.box.x - first.box.x;
    const count = sorted.length - 1;
    const step = totalWidth / count;

    return sorted.map((item, index) => ({
      id: item.id,
      x: first.box.x + step * index,
    }));
  } else {
    const totalHeight = last.box.y - first.box.y;
    const count = sorted.length - 1;
    const step = totalHeight / count;

    return sorted.map((item, index) => ({
      id: item.id,
      y: first.box.y + step * index,
    }));
  }
}
