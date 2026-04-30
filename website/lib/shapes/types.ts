import { z } from 'zod';

/** Hex color (e.g. "#FF0000") or the literal "transparent". */
export const hexColor = z
  .string()
  .regex(/^(#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{8}|transparent)$/);

/** Allowed tool/shape identifiers. */
export const ShapeType = z.enum([
  'pen', 'highlighter', 'rect', 'ellipse', 'line', 'arrow', 'text', 'image', 'sticky',
  'regularPolygon', 'star', 'group', 'mermaid',
]);
export type ShapeType = z.infer<typeof ShapeType>;

export const ShapeStrokeWidth = z.union([
  z.literal(1), z.literal(2), z.literal(4), z.literal(8), z.literal(12), z.literal(16), z.literal(24), z.literal(32),
]);
export type ShapeStrokeWidth = z.infer<typeof ShapeStrokeWidth>;

/** Base fields shared by every shape. */
const ShapeBase = z.object({
  id:          z.string().min(1).max(30),
  type:        ShapeType,
  x:           z.number(),
  y:           z.number(),
  rotation:    z.number().default(0),
  stroke:      hexColor,
  strokeWidth: ShapeStrokeWidth,
  strokeOpacity: z.number().min(0).max(1).optional().default(1),
  fill:        hexColor.optional(),
  fillOpacity: z.number().min(0).max(1).optional().default(1),
  createdBy:   z.string().min(1).max(30),
  createdAt:   z.number().int().positive(),
  isEraser:     z.boolean().optional(),
});

/** Full discriminated union for Shape. */
export const ShapeSchema = z.discriminatedUnion('type', [
  ShapeBase.extend({
    type: z.literal('pen'),
    points: z.array(z.number()).min(4),            // [x1,y1,x2,y2,...]
    smoothing: z.number().optional(),
  }),
  ShapeBase.extend({
    type: z.literal('highlighter'),
    points: z.array(z.number()).min(4),
    smoothing: z.number().optional(),
  }),
  ShapeBase.extend({
    type: z.literal('rect'),
    width:  z.number().positive(),
    height: z.number().positive(),
  }),
  ShapeBase.extend({
    type: z.literal('ellipse'),
    width:  z.number().positive(),
    height: z.number().positive(),
  }),
  ShapeBase.extend({
    type: z.literal('line'),
    points: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  }),
  ShapeBase.extend({
    type: z.literal('arrow'),
    points: z.tuple([z.number(), z.number(), z.number(), z.number()]),
    startBinding: z.object({
      shapeId: z.string(),
      ratioX: z.number(),
      ratioY: z.number(),
    }).optional(),
    endBinding: z.object({
      shapeId: z.string(),
      ratioX: z.number(),
      ratioY: z.number(),
    }).optional(),
  }),
  ShapeBase.extend({
    type: z.literal('text'),
    text:     z.string().max(5000),
    fontSize: z.number().int().min(8).max(144),
    width:    z.number().positive(),               // text box width
    fontStyle: z.string().optional(), // 'normal', 'bold', 'italic', 'bold italic'
    textDecoration: z.string().optional(), // 'none', 'underline'
  }),
  ShapeBase.extend({
    type: z.literal('image'),
    /** Phase 1: data URL. Phase 2: Supabase Storage URL. */
    src:    z.string().max(3_000_000),             // ~2MB base64
    width:  z.number().positive(),
    height: z.number().positive(),
  }),
  ShapeBase.extend({
    type: z.literal('sticky'),
    text:     z.string().max(5000),
    fontSize: z.number().int().min(8).max(144),
    width:    z.number().positive(),
    height:   z.number().positive(),
    bgColor:  hexColor,
  }),
  ShapeBase.extend({
    type: z.literal('regularPolygon'),
    sides: z.number().min(3).max(20),
    radius: z.number().positive(),
  }),
  ShapeBase.extend({
    type: z.literal('star'),
    numPoints: z.number().min(3).max(20),
    innerRadius: z.number().positive(),
    outerRadius: z.number().positive(),
  }),
  ShapeBase.extend({
    type: z.literal('group'),
    // children: z.array(z.lazy(() => ShapeSchema)), // Zod lazy for recursion
    // For now, simpler: an array of shapes
    children: z.array(z.any()), 
    width: z.number().optional(), // Cached bounding box
    height: z.number().optional(),
  }),
  ShapeBase.extend({
    type: z.literal('mermaid'),
    code: z.string().max(10000),
    width: z.number().positive(),
    height: z.number().positive(),
  }),
]);

export type Shape = z.infer<typeof ShapeSchema>;

export type PenShape = Extract<Shape, { type: 'pen' }>;
export type HighlighterShape = Extract<Shape, { type: 'highlighter' }>;
export type RectShape = Extract<Shape, { type: 'rect' }>;
export type EllipseShape = Extract<Shape, { type: 'ellipse' }>;
export type LineShape = Extract<Shape, { type: 'line' }>;
export type ArrowShape = Extract<Shape, { type: 'arrow' }>;
export type TextShape = Extract<Shape, { type: 'text' }>;
export type ImageShape = Extract<Shape, { type: 'image' }>;
export type StickyShape = Extract<Shape, { type: 'sticky' }>;
export type RegularPolygonShape = Extract<Shape, { type: 'regularPolygon' }>;
export type StarShape = Extract<Shape, { type: 'star' }>;
export type GroupShape = Extract<Shape, { type: 'group' }>;
export type MermaidShape = Extract<Shape, { type: 'mermaid' }>;
