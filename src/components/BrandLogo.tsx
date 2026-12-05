import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-8 rounded-lg text-[18px] leading-none',
  md: 'h-10 w-10 rounded-xl text-[22px] leading-none',
  lg: 'h-11 w-11 rounded-xl text-[25px] leading-none',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'lg', className = '' }) => {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 select-none items-center justify-center bg-cyan-500 pt-px font-display font-black tracking-tighter text-white shadow-sm ring-1 ring-cyan-300/40 ${SIZE_CLASSES[size]} ${className}`}
    >
      CE
    </span>
  );
};
