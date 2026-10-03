import React from 'react';
import { cn } from '../lib/utils';

export function Button({
  children,
  variant = 'default',
  size = 'default',
  className = '',
  type = 'button',
  disabled = false,
  onClick,
  ...props
}) {
  const variants = {
    default: 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm active:scale-[0.98]',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border shadow-xs active:scale-[0.98]',
    destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm active:scale-[0.98]',
    outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground active:scale-[0.98]',
    ghost: 'hover:bg-accent hover:text-accent-foreground',
    link: 'text-primary underline-offset-4 hover:underline',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm active:scale-[0.98]'
  };

  const sizes = {
    default: 'h-9 px-4 py-2 text-sm gap-2',
    sm: 'h-8 rounded-md px-3 text-xs gap-1.5',
    lg: 'h-11 rounded-md px-8 text-base gap-2 font-medium',
    icon: 'h-9 w-9 p-0'
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer',
        variants[variant] || variants.default,
        sizes[size] || sizes.default,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
