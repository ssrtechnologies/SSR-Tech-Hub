import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'outlineDark'
  | 'ghost'
  | 'white'
  | 'green'
  | 'cyan';
type ButtonSize = 'sm' | 'md' | 'lg';

interface SharedProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

type ButtonAsButton = SharedProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    to?: never;
    href?: never;
  };

type ButtonAsLink = SharedProps & {
  to: string;
  href?: never;
  onClick?: () => void;
};

type ButtonAsAnchor = SharedProps & {
  href: string;
  to?: never;
  target?: string;
  rel?: string;
  onClick?: () => void;
};

export type ButtonProps = ButtonAsButton | ButtonAsLink | ButtonAsAnchor;

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#04798C] text-white hover:bg-[#036272] active:bg-[#024E5B] border border-transparent shadow-sm',
  secondary:
    'bg-[#0F273B] text-white hover:bg-[#193A56] active:bg-[#091A28] border border-transparent shadow-sm',
  outline:
    'bg-white text-[#0F273B] border border-[#04798C]/40 hover:border-[#04798C] hover:text-[#04798C] hover:bg-[#F4F8FA]',
  outlineDark:
    'bg-transparent text-white border border-white/40 hover:bg-white/10 hover:border-white/70',
  ghost:
    'bg-transparent text-[#202020] hover:text-[#04798C] hover:bg-[#F4F8FA] border border-transparent',
  white:
    'bg-white text-[#0F273B] hover:bg-[#F4F8FA] border border-transparent shadow-sm',
  green:
    'bg-[#6BD38B] text-[#0F273B] hover:bg-[#58C479] border border-transparent shadow-sm',
  cyan:
    'bg-[#00ABC4] text-[#0F273B] hover:bg-[#0097AE] border border-transparent shadow-sm',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] px-4 py-2 text-sm',
  md: 'min-h-[44px] px-5 py-2.5 text-[15px]',
  lg: 'min-h-[48px] px-6 py-3 text-[15px]',
};

export function Button(props: ButtonProps) {
  const { variant = 'primary', size = 'md', className = '', children } = props;
  const classes = `inline-flex items-center justify-center gap-2 rounded-full font-semibold leading-none whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  if ('to' in props && props.to !== undefined) {
    return (
      <Link to={props.to} onClick={props.onClick} className={classes}>
        {children}
      </Link>
    );
  }

  if ('href' in props && props.href !== undefined) {
    return (
      <a
        href={props.href}
        target={props.target}
        rel={props.rel}
        onClick={props.onClick}
        className={classes}
      >
        {children}
      </a>
    );
  }

  const { variant: _v, size: _s, className: _c, children: _ch, ...rest } = props;
  return (
    <button type={rest.type || 'button'} className={classes} {...rest}>
      {children}
    </button>
  );
}
