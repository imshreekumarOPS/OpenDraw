export const USER_COLORS = [
  '#E11D48', // rose-600
  '#D97706', // amber-600
  '#059669', // emerald-600
  '#2563EB', // blue-600
  '#7C3AED', // violet-600
  '#DB2777', // pink-600
  '#4B5563', // gray-600
  '#EA580C', // orange-600
];

export const SHAPE_COLORS = [
  '#1E1E1E', // ink
  '#6965DB', // indigo
  '#F59E0B', // amber
  '#EF4444', // red
  '#10B981', // emerald
  '#3B82F6', // blue
  '#A855F7', // purple
  '#EC4899', // pink
  '#FEFCF8', // cream
  'transparent',
];

export const STICKY_COLORS = [
  '#fef08a', // yellow (amber-200)
  '#bfdbfe', // blue (blue-200)
  '#bbf7d0', // green (emerald-200)
  '#fbcfe8', // pink (pink-200)
  '#ffedd5', // orange (orange-200)
  '#e9d5ff', // purple (purple-200)
];

export function getRandomColor(): string {
  return USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)];
}

export function getContrastColor(hex: string): string {
  if (hex === 'transparent') return '#000000';
  
  // Simple heuristic for contrast
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 128 ? '#000000' : '#FFFFFF';
}
