import { customAlphabet } from 'nanoid';

// No I, O, 0, 1 to avoid ambiguity
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const generate = customAlphabet(ALPHABET, 6);

export function generateRoomCode(): string {
  return generate();
}

export function isValidRoomCode(code: string): boolean {
  return /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/.test(code.toUpperCase());
}
