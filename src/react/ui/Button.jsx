import React from 'react';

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
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-md transition-all focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer';

  const variants = {
    default: 'bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary-hover border border-border',
    destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive-hover shadow-sm',
    outline: 'border border-border bg-background hover:bg-muted text-foreground',
    ghost: 'hover:bg-muted text-foreground',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs gap-1.5',
    default: 'h-9 px-4 py-2 text-sm gap-2',
    lg: 'h-11 px-6 text-base gap-2 font-semibold',
    icon: 'h-9 w-9 p-0'
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`btn-ui btn-${variant} btn-size-${size} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
