import { Shape } from '@/lib/shapes/types';
import { hexToRgba } from '@/lib/utils/hex-utils';

// ─── SVG helpers ──────────────────────────────────────────────────────────────

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Build a rotation transform string for SVG */
function rotationAttr(rotation: number | undefined, cx: number, cy: number): string {
  if (!rotation) return '';
  return ` transform="rotate(${rotation}, ${cx}, ${cy})"`;
}

/** Compute regular polygon vertex path */
function regularPolygonPath(cx: number, cy: number, sides: number, radius: number): string {
  const points: string[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = (Math.PI * 2 * i) / sides - Math.PI / 2;
    points.push(`${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`);
  }
  return points.join(' ');
}

/** Compute star vertex path (alternating outer/inner) */
function starPath(cx: number, cy: number, numPoints: number, outerRadius: number, innerRadius: number): string {
  const points: string[] = [];
  for (let i = 0; i < numPoints * 2; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (Math.PI * i) / numPoints - Math.PI / 2;
    points.push(`${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`);
  }
  return points.join(' ');
}

/** Build an SVG arrowhead marker definition */
function arrowMarkerDef(id: string, color: string): string {
  return `<marker id="${id}" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${color}" /></marker>`;
}

/** Convert a freehand points array [x1,y1,x2,y2,...] to an SVG path d */
function pointsToPathD(points: number[]): string {
  if (points.length < 2) return '';
  let d = `M ${points[0]} ${points[1]}`;
  for (let i = 2; i < points.length; i += 2) {
    d += ` L ${points[i]} ${points[i + 1]}`;
  }
  return d;
}

// ─── Shape serializers ────────────────────────────────────────────────────────

function shapeToSvg(shape: Shape, defs: string[]): string {
  if (!shape) return '';
  const s = shape as any; // convenience cast

  // Guard: skip malformed shapes (e.g. raw Y.Map objects without a type)
  if (!s.type) return '';

  const strokeColor = s.stroke ? hexToRgba(s.stroke, s.strokeOpacity ?? 1) : '#000000';
  const fillColor = (s.fill && s.fill !== 'transparent') ? hexToRgba(s.fill, s.fillOpacity ?? 1) : 'none';

  switch (s.type) {
    // ── Rectangle ──────────────────────────────────────────────────────────
    case 'rect': {
      const rx = s.x;
      const ry = s.y;
      const w = s.width;
      const h = s.height;
      return `<rect x="${rx}" y="${ry}" width="${Math.abs(w)}" height="${Math.abs(h)}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${s.strokeWidth}"${rotationAttr(s.rotation, rx + w / 2, ry + h / 2)} />`;
    }

    // ── Ellipse ────────────────────────────────────────────────────────────
    case 'ellipse': {
      const cx = s.x + s.width / 2;
      const cy = s.y + s.height / 2;
      return `<ellipse cx="${cx}" cy="${cy}" rx="${Math.abs(s.width) / 2}" ry="${Math.abs(s.height) / 2}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${s.strokeWidth}"${rotationAttr(s.rotation, cx, cy)} />`;
    }

    // ── Line ───────────────────────────────────────────────────────────────
    case 'line': {
      const [x1, y1, x2, y2] = s.points;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${strokeColor}" stroke-width="${s.strokeWidth}" stroke-linecap="round" />`;
    }

    // ── Arrow ──────────────────────────────────────────────────────────────
    case 'arrow': {
      const markerId = `arrow-${s.id}`;
      defs.push(arrowMarkerDef(markerId, strokeColor));
      const [x1, y1, x2, y2] = s.points;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${strokeColor}" stroke-width="${s.strokeWidth}" stroke-linecap="round" marker-end="url(#${markerId})" />`;
    }

    // ── Pen / Highlighter ──────────────────────────────────────────────────
    case 'pen':
    case 'highlighter': {
      if (s.isEraser) return ''; // skip eraser strokes
      const d = pointsToPathD(s.points);
      const opacity = s.type === 'highlighter' ? 0.45 : 1;
      return `<path d="${d}" fill="none" stroke="${strokeColor}" stroke-width="${s.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}" />`;
    }

    // ── Text ───────────────────────────────────────────────────────────────
    case 'text': {
      const fontWeight = s.fontStyle?.includes('bold') ? 'bold' : 'normal';
      const fontStyleAttr = s.fontStyle?.includes('italic') ? 'italic' : 'normal';
      const textDecor = s.textDecoration === 'underline' ? ' text-decoration="underline"' : '';
      // SVG text doesn't wrap, so we emit each line separately
      const lines = (s.text || '').split('\n');
      const lineHeight = s.fontSize * 1.3;
      const textEls = lines.map(
        (line: string, i: number) =>
          `<tspan x="${s.x}" dy="${i === 0 ? 0 : lineHeight}">${escapeXml(line)}</tspan>`
      ).join('');
      return `<text x="${s.x}" y="${s.y + s.fontSize}" font-family="Inter, sans-serif" font-size="${s.fontSize}" font-weight="${fontWeight}" font-style="${fontStyleAttr}" fill="${strokeColor}"${textDecor}${rotationAttr(s.rotation, s.x, s.y)}>${textEls}</text>`;
    }

    // ── Image ──────────────────────────────────────────────────────────────
    case 'image': {
      return `<image href="${s.src}" x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}"${rotationAttr(s.rotation, s.x + s.width / 2, s.y + s.height / 2)} preserveAspectRatio="none" />`;
    }

    // ── Sticky Note ────────────────────────────────────────────────────────
    case 'sticky': {
      const bgFill = s.bgColor || '#fef08a';
      const textColor = isLightColor(bgFill) ? '#1a1a1a' : '#ffffff';
      const group = [
        `<g${rotationAttr(s.rotation, s.x + Math.abs(s.width) / 2, s.y + Math.abs(s.height) / 2)}>`,
        `  <rect x="${s.x}" y="${s.y}" width="${Math.abs(s.width)}" height="${Math.abs(s.height)}" rx="4" fill="${bgFill}" stroke="rgba(0,0,0,0.06)" stroke-width="1" />`,
        `  <text x="${s.x + Math.abs(s.width) / 2}" y="${s.y + Math.abs(s.height) / 2}" font-family="Inter, sans-serif" font-size="${s.fontSize}" fill="${textColor}" text-anchor="middle" dominant-baseline="central">${escapeXml(s.text || '')}</text>`,
        `</g>`,
      ];
      return group.join('\n');
    }

    // ── Regular Polygon ────────────────────────────────────────────────────
    case 'regularPolygon': {
      const pts = regularPolygonPath(s.x, s.y, s.sides, s.radius);
      return `<polygon points="${pts}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${s.strokeWidth}"${rotationAttr(s.rotation, s.x, s.y)} />`;
    }

    // ── Star ───────────────────────────────────────────────────────────────
    case 'star': {
      const pts = starPath(s.x, s.y, s.numPoints, s.outerRadius, s.innerRadius);
      return `<polygon points="${pts}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${s.strokeWidth}"${rotationAttr(s.rotation, s.x, s.y)} />`;
    }

    // ── Group ──────────────────────────────────────────────────────────────
    case 'group': {
      const children = (s.children || []).map((child: Shape) => shapeToSvg(child, defs)).join('\n');
      return `<g>${children}</g>`;
    }

    default:
      return '';
  }
}

/** Quick luminance check for sticky note text contrast */
function isLightColor(hex: string): boolean {
  if (hex === 'transparent') return true;
  const c = hex.replace('#', '');
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 128;
}

// ─── Bounding box calculator ──────────────────────────────────────────────────

function computeBounds(shapes: Shape[]): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const s of shapes) {
    if (!s) continue;
    const a = s as any;

    switch (a.type) {
      case 'rect':
      case 'image':
        minX = Math.min(minX, a.x);
        minY = Math.min(minY, a.y);
        maxX = Math.max(maxX, a.x + Math.abs(a.width));
        maxY = Math.max(maxY, a.y + Math.abs(a.height));
        break;
      case 'ellipse':
        minX = Math.min(minX, a.x);
        minY = Math.min(minY, a.y);
        maxX = Math.max(maxX, a.x + Math.abs(a.width));
        maxY = Math.max(maxY, a.y + Math.abs(a.height));
        break;
      case 'sticky':
        minX = Math.min(minX, a.x);
        minY = Math.min(minY, a.y);
        maxX = Math.max(maxX, a.x + Math.abs(a.width));
        maxY = Math.max(maxY, a.y + Math.abs(a.height));
        break;
      case 'line':
      case 'arrow':
        minX = Math.min(minX, a.points[0], a.points[2]);
        minY = Math.min(minY, a.points[1], a.points[3]);
        maxX = Math.max(maxX, a.points[0], a.points[2]);
        maxY = Math.max(maxY, a.points[1], a.points[3]);
        break;
      case 'pen':
      case 'highlighter':
        for (let i = 0; i < a.points.length; i += 2) {
          minX = Math.min(minX, a.points[i]);
          minY = Math.min(minY, a.points[i + 1]);
          maxX = Math.max(maxX, a.points[i]);
          maxY = Math.max(maxY, a.points[i + 1]);
        }
        break;
      case 'text':
        minX = Math.min(minX, a.x);
        minY = Math.min(minY, a.y);
        maxX = Math.max(maxX, a.x + (a.width || 200));
        maxY = Math.max(maxY, a.y + a.fontSize * 2);
        break;
      case 'regularPolygon':
        minX = Math.min(minX, a.x - a.radius);
        minY = Math.min(minY, a.y - a.radius);
        maxX = Math.max(maxX, a.x + a.radius);
        maxY = Math.max(maxY, a.y + a.radius);
        break;
      case 'star':
        minX = Math.min(minX, a.x - a.outerRadius);
        minY = Math.min(minY, a.y - a.outerRadius);
        maxX = Math.max(maxX, a.x + a.outerRadius);
        maxY = Math.max(maxY, a.y + a.outerRadius);
        break;
      case 'group':
        if (a.children?.length) {
          const childBounds = computeBounds(a.children);
          minX = Math.min(minX, childBounds.minX);
          minY = Math.min(minY, childBounds.minY);
          maxX = Math.max(maxX, childBounds.maxX);
          maxY = Math.max(maxY, childBounds.maxY);
        }
        break;
    }
  }

  // Fallback if no shapes
  if (!isFinite(minX)) { minX = 0; minY = 0; maxX = 800; maxY = 600; }
  return { minX, minY, maxX, maxY };
}

// ─── Public export function ───────────────────────────────────────────────────

/**
 * Serialize an array of shapes into a self-contained SVG string.
 * All vector shapes are preserved as true SVG elements (rect, ellipse, path, etc.).
 * Images are embedded as data URLs.
 */
export function shapesToSvg(shapes: Shape[]): string {
  const padding = 32;
  const bounds = computeBounds(shapes);
  const width = bounds.maxX - bounds.minX + padding * 2;
  const height = bounds.maxY - bounds.minY + padding * 2;

  const defs: string[] = [];
  const elements = shapes
    .filter((s) => s && !(s as any).isEraser)
    .map((s) => shapeToSvg(s, defs))
    .filter(Boolean);

  const svgParts = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${bounds.minX - padding} ${bounds.minY - padding} ${width} ${height}" width="${width}" height="${height}">`,
    `<defs>`,
    `  <style>@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&amp;display=swap');</style>`,
    ...defs.map((d) => `  ${d}`),
    `</defs>`,
    `<!-- Background -->`,
    `<rect x="${bounds.minX - padding}" y="${bounds.minY - padding}" width="${width}" height="${height}" fill="#FEFCF8" />`,
    `<!-- Shapes -->`,
    ...elements,
    `</svg>`,
  ];

  return svgParts.join('\n');
}

/**
 * Export shapes as an SVG file and trigger browser download.
 */
export function exportShapesAsSvg(shapes: Shape[], roomCode: string): void {
  const svg = shapesToSvg(shapes);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `lanboard-${roomCode}-${new Date().getTime()}.svg`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
