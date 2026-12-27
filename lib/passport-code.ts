import { randomInt } from 'node:crypto';

// No 0/O or 1/I/L, so a code can be read off a tag and typed in.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** 31^12 possibilities, so passports can't be found by guessing codes. */
export const newPassportCode = (): string =>
  Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
