import React from 'react';

export type TactileVariant = 'bamboo' | 'honey' | 'coral' | 'cream' | 'ghost';
export type TactileSize = 'sm' | 'md' | 'lg';

interface TactileButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: TactileVariant;
  size?: TactileSize;
  active?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<TactileVariant, string> = {
  bamboo:
    'bg-bamboo-500 text-white border-2 border-bamboo-600 border-b-4 hover:bg-bamboo-400 active:border-b-2 active:translate-y-[2px]',
  honey:
    'bg-honey-500 text-ink-900 border-2 border-honey-600 border-b-4 hover:bg-honey-400 active:border-b-2 active:translate-y-[2px]',
  coral:
    'bg-coral-500 text-white border-2 border-coral-600 border-b-4 hover:bg-coral-400 active:border-b-2 active:translate-y-[2px]',
  cream:
    'bg-white text-ink-900 border-2 border-cream-300 border-b-4 hover:bg-cream-50 active:border-b-2 active:translate-y-[2px]',
  ghost:
    'bg-cream-100 text-ink-700 border-2 border-cream-300 border-b-4 hover:bg-cream-200/70 active:border-b-2 active:translate-y-[2px]',
};

const SIZE_CLASSES: Record<TactileSize, string> = {
  sm: 'min-h-[40px] px-3.5 py-2 text-xs rounded-2xl gap-1.5',
  md: 'min-h-[44px] px-4 py-2.5 text-sm rounded-2xl gap-2',
  lg: 'min-h-[50px] px-6 py-3 text-base rounded-2xl gap-2.5',
};

export const TactileButton: React.FC<TactileButtonProps> = ({
  variant = 'bamboo',
  size = 'md',
  active = false,
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const activeRing = active
    ? 'ring-2 ring-offset-2 ring-bamboo-500/60 ring-offset-cream-50'
    : '';

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-bold tracking-tight whitespace-nowrap cursor-pointer transition-all duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${activeRing} ${fullWidth ? 'w-full min-w-0' : 'shrink-0'} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
