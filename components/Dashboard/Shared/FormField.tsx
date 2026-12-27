import React, { useId } from 'react';

const inputClass = (error?: string) =>
  `w-full p-2.5 bg-green-50 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm text-gray-700 ${
    error ? 'border-red-500' : 'border-gray-300'
  }`;

export const primaryButton =
  'inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2 text-base font-medium text-white shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
export const secondaryButton =
  'rounded-lg border border-green-300 text-green-700 bg-green-50 hover:bg-green-200 text-xs sm:text-sm px-3 py-1.5 transition-colors disabled:opacity-60';

interface FieldProps {
  label: string;
  error?: string;
  className?: string;
}

function Field({
  label,
  error,
  className = '',
  children,
}: FieldProps & { children: (props: { id: string; className: string; 'aria-invalid': boolean }) => React.ReactNode }) {
  const id = useId();
  return (
    <div className={`text-left ${className}`}>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      {children({ id, className: inputClass(error), 'aria-invalid': !!error })}
      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
    </div>
  );
}

export function TextField({
  label,
  error,
  className,
  ...input
}: FieldProps & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className'>) {
  return (
    <Field label={label} error={error} className={className}>
      {(props) => <input type="text" {...input} {...props} />}
    </Field>
  );
}

export function TextAreaField({
  label,
  error,
  className,
  ...input
}: FieldProps & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'>) {
  return (
    <Field label={label} error={error} className={className}>
      {(props) => <textarea rows={3} {...input} {...props} />}
    </Field>
  );
}

export function SelectField({
  label,
  error,
  className,
  children,
  ...input
}: FieldProps & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'className'>) {
  return (
    <Field label={label} error={error} className={className}>
      {(props) => (
        <select {...input} {...props}>
          {children}
        </select>
      )}
    </Field>
  );
}
