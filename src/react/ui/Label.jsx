import React from 'react';

export function Label({ className = '', children, required = false, hint = '', ...props }) {
  return (
    <label className={`label-ui ${className}`} {...props}>
      <span>{children}</span>
      {required && <span className="label-required">*</span>}
      {hint && <span className="label-hint">{hint}</span>}
    </label>
  );
}

export function Badge({ children, variant = 'default', className = '', ...props }) {
  return (
    <span className={`badge-ui badge-${variant} ${className}`} {...props}>
      {children}
    </span>
  );
}
