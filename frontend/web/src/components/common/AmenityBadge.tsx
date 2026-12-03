import React from 'react';
import { 
  Zap, 
  ShieldCheck, 
  Umbrella, 
  Sun, 
  Layers, 
  Lock, 
  Clock, 
  Lightbulb, 
  Car, 
  Sparkles,
  Accessibility
} from 'lucide-react';

interface AmenityBadgeProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'emerald' | 'blue' | 'gray' | 'outline';
  showIcon?: boolean;
}

export const getAmenityIcon = (name: string, size: number = 14) => {
  const lower = name.toLowerCase();
  if (lower.includes('ev') || lower.includes('electric') || lower.includes('charg')) {
    return <Zap size={size} className="text-emerald-500 shrink-0" />;
  }
  if (lower.includes('cctv') || lower.includes('camera') || lower.includes('security') || lower.includes('monitor')) {
    return <ShieldCheck size={size} className="text-blue-500 shrink-0" />;
  }
  if (lower.includes('covered') && !lower.includes('uncovered')) {
    return <Umbrella size={size} className="text-indigo-500 shrink-0" />;
  }
  if (lower.includes('uncovered') || lower.includes('open')) {
    return <Sun size={size} className="text-amber-500 shrink-0" />;
  }
  if (lower.includes('pave') || lower.includes('asphalt') || lower.includes('surface')) {
    return <Layers size={size} className="text-slate-500 shrink-0" />;
  }
  if (lower.includes('gate') || lower.includes('lock') || lower.includes('fence')) {
    return <Lock size={size} className="text-purple-500 shrink-0" />;
  }
  if (lower.includes('24') || lower.includes('clock') || lower.includes('access')) {
    return <Clock size={size} className="text-cyan-500 shrink-0" />;
  }
  if (lower.includes('lit') || lower.includes('light') || lower.includes('illum')) {
    return <Lightbulb size={size} className="text-yellow-500 shrink-0" />;
  }
  if (lower.includes('wheelchair') || lower.includes('accessib')) {
    return <Accessibility size={size} className="text-teal-500 shrink-0" />;
  }
  if (lower.includes('suv') || lower.includes('vehicle') || lower.includes('clearance')) {
    return <Car size={size} className="text-orange-500 shrink-0" />;
  }
  return <Sparkles size={size} className="text-emerald-500 shrink-0" />;
};

export const AmenityBadge: React.FC<AmenityBadgeProps> = ({ 
  name, 
  size = 'sm', 
  variant = 'gray',
  showIcon = true 
}) => {
  const sizeClasses = {
    sm: 'text-[11px] px-2.5 py-0.5 gap-1.5',
    md: 'text-xs px-3 py-1 gap-2',
    lg: 'text-sm px-3.5 py-1.5 gap-2.5'
  }[size];

  const variantClasses = {
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200/70',
    blue: 'bg-blue-50 text-blue-800 border-blue-200/70',
    gray: 'bg-gray-100 text-gray-700 border-gray-200/80',
    outline: 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
  }[variant];

  return (
    <span className={`inline-flex items-center font-medium rounded-lg border shadow-xs transition-all ${sizeClasses} ${variantClasses}`}>
      {showIcon && getAmenityIcon(name, size === 'sm' ? 12 : 14)}
      <span>{name}</span>
    </span>
  );
};
