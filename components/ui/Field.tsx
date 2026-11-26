import {
  forwardRef,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface FieldProps {
  children: ReactNode;
  className?: string;
}

export function Field({ children, className }: FieldProps) {
  return <div className={cn('flex flex-col gap-1.5', className)}>{children}</div>;
}

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  requiredMark?: boolean;
}

export function Label({ children, requiredMark, className, ...props }: LabelProps) {
  return (
    <label className={cn('text-[14px] font-medium text-gold-300', className)} {...props}>
      {children}
      {requiredMark && (
        <span aria-hidden="true" className="ml-1 text-warning">
          *
        </span>
      )}
    </label>
  );
}

export interface FieldErrorProps {
  id?: string;
  message?: string;
  lightSurface?: boolean;
}

export function FieldError({ id, message, lightSurface = false }: FieldErrorProps) {
  if (!message) return null;

  return (
    <p
      id={id}
      role="alert"
      className={cn(
        'inline-flex items-center gap-2 rounded-[2px] px-2.5 py-1.5 text-[13px] font-medium',
        lightSurface
          ? 'text-sin-red-500'
          : 'border border-sin-red-500 bg-obsidian-950 text-white',
      )}
    >
      <AlertCircle className="h-4 w-4 shrink-0 text-sin-red-500" strokeWidth={1.5} aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

const CONTROL_BASE =
  'w-full min-h-[44px] rounded-[2px] border bg-obsidian-950 px-3.5 py-2.5 text-[16px] text-white placeholder:text-gold-400/60 transition-colors duration-[var(--motion-micro)] ease-[var(--ease-micro)] disabled:opacity-50';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { hasError = false, className, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        CONTROL_BASE,
        hasError ? 'border-sin-red-500' : 'border-obsidian-600 focus:border-emerald-400',
        className,
      )}
      {...props}
    />
  );
});

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { hasError = false, className, children, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        CONTROL_BASE,
        hasError ? 'border-sin-red-500' : 'border-obsidian-600 focus:border-emerald-400',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { hasError = false, className, rows = 4, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={hasError || undefined}
      className={cn(
        CONTROL_BASE,
        'min-h-[96px] resize-y',
        hasError ? 'border-sin-red-500' : 'border-obsidian-600 focus:border-emerald-400',
        className,
      )}
      {...props}
    />
  );
});

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, className, id, ...props },
  ref,
) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px] text-white',
        className,
      )}
    >
      <input
        ref={ref}
        id={id}
        type="checkbox"
        className="h-5 w-5 shrink-0 cursor-pointer rounded-[2px] border border-gold-500 bg-obsidian-950 accent-emerald-500"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
});

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { label, className, id, ...props },
  ref,
) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px] text-white',
        className,
      )}
    >
      <input
        ref={ref}
        id={id}
        type="radio"
        className="h-5 w-5 shrink-0 cursor-pointer border border-gold-500 bg-obsidian-950 accent-emerald-500"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
});
