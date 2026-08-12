import React from 'react';

interface BadgeProps {
  content: string | number;
  type?: 'info' | 'warning' | 'danger' | 'success';
}

export const Badge: React.FC<BadgeProps> = ({ content, type = 'info' }) => {
  const typeStyles = {
    info: 'bg-slate-100 text-slate-700 border-slate-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200/60',
    danger: 'bg-rose-50 text-rose-700 border-rose-200/60',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200/60',
  };

  return (
    <span
      className={`inline-flex items-center justify-center px-2 py-0.5 text-xs font-medium rounded-full border whitespace-nowrap leading-none transition-colors ${typeStyles[type]}`}
    >
      {content}
    </span>
  );
};
