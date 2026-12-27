'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import type { ActionResult } from '@/lib/action-result';

type FormAction = (input: unknown) => Promise<ActionResult<string>>;

/** Submits a form's fields to a server action and shows what comes back. */
export function useActionForm(action: FormAction, successMessage: string, onSuccess?: () => void) {
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setErrors({});
    try {
      const result = await action(Object.fromEntries(new FormData(form)));
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        if (result.message) toast.error(result.message);
        return;
      }
      toast.success(successMessage);
      form.reset();
      onSuccess?.();
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setPending(false);
    }
  };

  return { errors, pending, onSubmit };
}
