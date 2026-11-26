import Link from 'next/link';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: [
    'bg-emerald-500 text-obsidian-950 font-semibold border border-emerald-400/60',
    'hover:bg-emerald-400 hover:shadow-[inset_0_0_0_1px_#C7B484,0_0_18px_rgba(46,224,111,0.38)]',
    'active:bg-emerald-500',
  ].join(' '),
  secondary: [
    'bg-obsidian-800/80 text-gold-300 font-medium border border-gold-500',
    'hover:border-gold-300 hover:text-white hover:shadow-[0_0_14px_rgba(199,180,132,0.22)]',
  ].join(' '),
  ghost: [
    'bg-transparent text-gold-400 font-medium border border-transparent',
    'hover:text-gold-300 hover:underline underline-offset-4',
  ].join(' '),
  destructive: [
    'bg-sin-red-700 text-white font-semibold border border-sin-red-500',
    'hover:bg-sin-red-500 hover:shadow-[0_0_14px_rgba(200,16,46,0.35)]',
  ].join(' '),
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[48px] px-5 py-2.5 text-[15px]',
  lg: 'min-h-[52px] px-6 py-3 text-[16px]',
};

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded-[2px] tracking-[0.01em] transition-all duration-[var(--motion-micro)] ease-[var(--ease-micro)] disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className)}
      {...props}
    >
      {children}
    </button>
  );
}

export interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function ButtonLink({
  href,
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={cn(BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className)}
      {...props}
    >
      {children}
    </Link>
  );
}
