export const passportPath = (code: string) => `/passport/${code}`;

/** Reads a code from a scanned passport link or typed text. Returns null for anything else. */
export function parsePassportCode(input: string): string | null {
  const text = input.trim();
  const candidate = text.match(/\/passport\/([^/?#]+)/)?.[1] ?? text.replace(/[\s-]/g, '');
  return /^[2-9A-HJKMNP-Z]{12}$/i.test(candidate) ? candidate.toUpperCase() : null;
}
