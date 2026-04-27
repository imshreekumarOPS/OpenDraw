/**
 * Converts a hex color (and optional opacity) to an rgba string.
 * Supports #RRGGBB and #RRGGBBAA formats.
 */
export function hexToRgba(hex: string, opacity: number = 1): string {
  if (hex === 'transparent') return 'transparent';
  
  // If it's already an 8-digit hex (#RRGGBBAA), use that instead of the separate opacity
  if (hex.length === 9) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const a = parseInt(hex.slice(7, 9), 16) / 255;
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  // Handle #RRGGBB
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
