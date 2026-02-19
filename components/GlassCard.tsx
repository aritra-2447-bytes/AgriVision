import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
  overflowVisible?: boolean;
  style?: React.CSSProperties;
}

export const GlassCard: React.FC<GlassCardProps> = ({ 
  children, 
  className = '', 
  noPadding = false,
  overflowVisible = false,
  style
}) => {
  return (
    <div 
      style={style}
      className={`
        relative
        ${overflowVisible ? 'overflow-visible' : 'overflow-hidden'}
        transition-all duration-300
        
        /* Light Mode Styles */
        bg-white/60
        border-white/60
        text-stone-800
        shadow-sm
        hover:bg-white/70
        
        /* Dark Mode Styles */
        dark:bg-black/40
        dark:border-white/10
        dark:text-white
        dark:shadow-lg
        dark:hover:bg-black/50

        backdrop-blur-xl 
        border 
        rounded-2xl
        
        ${noPadding ? '' : 'p-5'}
        ${className}
      `}
    >
      <div className={`relative z-10 h-full ${overflowVisible ? '' : ''}`}>
        {children}
      </div>
    </div>
  );
};