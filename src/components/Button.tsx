import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'outline' | 'text';
  loading?: boolean;
};

/**
 * Same drawn buttons as the app: ink outline, rounded corners, a flat ink
 * shadow that presses in. The lab's primary is dark grey instead of mustard.
 */
export function Button({ variant = 'primary', loading, disabled, children, className = '', ...rest }: Props) {
  return (
    <button className={`btn btn-${variant} ${className}`} disabled={disabled || loading} {...rest}>
      {loading ? <span className="spinner" aria-label="Loading" /> : children}
    </button>
  );
}
