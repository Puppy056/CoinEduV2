import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'inverted';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-8 rounded-lg text-sm',
  md: 'h-9 w-9 rounded-lg text-base',
  lg: 'h-10 w-10 rounded-xl text-lg',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  variant = 'default',
  className = '',
}) => {
  const colorClass =
    variant === 'inverted'
      ? 'bg-[#0B2F61] text-white ring-1 ring-[#0B2F61]'
      : 'bg-[#00B8DB] text-[#0B2F61] ring-1 ring-[#00B8DB]/40';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 select-none items-center justify-center font-brand font-extrabold tracking-tight ${colorClass} ${SIZE_CLASSES[size]} ${className}`}
    >
      CE
    </span>
  );
};
