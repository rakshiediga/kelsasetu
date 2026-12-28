import React from 'react';
import {
  Wrench,
  Zap,
  Hammer,
  Paintbrush,
  Wind,
  Sparkles,
  Layers,
  Flame,
  Briefcase,
  Sprout,
  PlusCircle,
} from 'lucide-react';

interface CategoryIconProps {
  icon: string;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ icon, className = 'w-5 h-5' }) => {
  switch (icon) {
    case 'wrench':
      return <Wrench className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'hammer':
      return <Hammer className={className} />;
    case 'paintbrush':
      return <Paintbrush className={className} />;
    case 'wind':
      return <Wind className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'sprout':
      return <Sprout className={className} />;
    case 'other':
      return <PlusCircle className={className} />;
    default:
      return <Briefcase className={className} />;
  }
};
