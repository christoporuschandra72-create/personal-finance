import {
  Banknote,
  Briefcase,
  Car,
  Coffee,
  CreditCard,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  PiggyBank,
  Plane,
  PlusCircle,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  landmark: Landmark,
  wallet: Wallet,
  banknote: Banknote,
  'trending-up': TrendingUp,
  'credit-card': CreditCard,
  'piggy-bank': PiggyBank,
  smartphone: Smartphone,
  briefcase: Briefcase,
  laptop: Laptop,
  gift: Gift,
  'plus-circle': PlusCircle,
  utensils: Utensils,
  car: Car,
  'shopping-bag': ShoppingBag,
  zap: Zap,
  film: Film,
  'heart-pulse': HeartPulse,
  home: Home,
  'graduation-cap': GraduationCap,
  plane: Plane,
  coffee: Coffee,
  tag: Tag,
};

interface DynamicIconProps {
  name: string;
  className?: string;
}

export function DynamicIcon({ name, className = 'w-5 h-5' }: DynamicIconProps) {
  const Icon = ICON_MAP[name] ?? Tag;
  return <Icon className={className} />;
}
