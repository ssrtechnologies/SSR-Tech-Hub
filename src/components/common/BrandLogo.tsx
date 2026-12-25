import { siteConfig } from '../../data/siteConfig';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Renders the official transparent horizontal SSR Technologies logo
 * (/assets/aistudio/SSR_Technologies_Transparent_Logo_fa176622.png, 480x180 RGBA)
 * completely uncropped, preserving its exact proportions and true alpha transparency.
 */
export function BrandLogo({ variant = 'light', size = 'md', className = '' }: BrandLogoProps) {
  const heightClass =
    size === 'sm'
      ? 'h-7'
      : size === 'lg'
        ? 'h-12 sm:h-14'
        : 'h-9';

  if (variant === 'dark') {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 ${className}`}
      >
        <img
          src={siteConfig.logoUrl}
          alt="SSR Technologies"
          className="h-8 sm:h-9 w-auto max-w-none object-contain select-none pointer-events-none"
        />
      </span>
    );
  }

  return (
    <img
      src={siteConfig.logoUrl}
      alt="SSR Technologies"
      className={`${heightClass} w-auto max-w-none object-contain select-none pointer-events-none ${className}`}
    />
  );
}
