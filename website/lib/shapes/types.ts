import { z } from 'zod';

/** Hex color (e.g. "#FF0000") or the literal "transparent". */
export const hexColor = z
  .string()
  .regex(/^(#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{8}|transparent)$/);

/** Allowed tool/shape identifiers. */
export const ShapeType = z.enum([
  'pen', 'rect', 'ellipse', 'line', 'arrow', 'text', 'image',
]);
export type ShapeType = z.infer<typeof ShapeType>;

export const ShapeStrokeWidth = z.union([
  z.literal(1), z.literal(2), z.literal(4), z.literal(8),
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
  fill:        hexColor.optional(),
  fillOpacity: z.number().min(0).max(1).default(1),
  createdBy:   z.string().min(1).max(30),
  createdAt:   z.number().int().positive(),
  isEraser:    z.boolean().optional(),
});

/** Full discriminated union for Shape. */
export const ShapeSchema = z.discriminatedUnion('type', [
  ShapeBase.extend({
    type: z.literal('pen'),
    points: z.array(z.number()).min(4),            // [x1,y1,x2,y2,...]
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
  }),
  ShapeBase.extend({
    type: z.literal('text'),
    text:     z.string().max(5000),
    fontSize: z.number().int().min(8).max(144),
    width:    z.number().positive(),               // text box width
  }),
  ShapeBase.extend({
    type: z.literal('image'),
    /** Phase 1: data URL. Phase 2: Supabase Storage URL. */
    src:    z.string().max(3_000_000),             // ~2MB base64
    width:  z.number().positive(),
    height: z.number().positive(),
  }),
]);

export type Shape = z.infer<typeof ShapeSchema>;

export type PenShape = Extract<Shape, { type: 'pen' }>;
export type RectShape = Extract<Shape, { type: 'rect' }>;
export type EllipseShape = Extract<Shape, { type: 'ellipse' }>;
export type LineShape = Extract<Shape, { type: 'line' }>;
export type ArrowShape = Extract<Shape, { type: 'arrow' }>;
export type TextShape = Extract<Shape, { type: 'text' }>;
export type ImageShape = Extract<Shape, { type: 'image' }>;
