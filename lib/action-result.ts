import { z } from 'zod';

export type ActionResult<Field extends string = never> =
  | { ok: true }
  | { ok: false; message?: string; fieldErrors?: Partial<Record<Field, string>> };

export function firstFieldErrors<T>(error: z.ZodError<T>): Partial<Record<keyof T & string, string>> {
  const { fieldErrors } = z.flattenError(error);
  return Object.fromEntries(
    Object.entries(fieldErrors as Record<string, string[] | undefined>).map(([field, messages]) => [
      field,
      messages?.[0],
    ]),
  ) as Partial<Record<keyof T & string, string>>;
}
