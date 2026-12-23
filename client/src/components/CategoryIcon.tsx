import {
  KeyRound, Wrench, Zap, Paintbrush, Sparkles, Hammer,
  HeartPulse, Ticket, UtensilsCrossed, Stethoscope, Dog,
  Pill, Brain, Dumbbell, Film, Drama, TreePine, Compass,
  Coffee, Pizza, Beer, Flower2, Car, Church, Baby, Briefcase,
  Megaphone, Palette, Grid3x3, Brush, Music, Home, Bug, Sailboat, Sofa, GraduationCap,
  Store, Scissors, PartyPopper, Truck, Sun, Thermometer, Shirt, Plug, Trees, Package,
  Blinds, ShieldAlert, Waves, Ruler, Printer, Laptop, HeartHandshake, ArrowUpDown, Camera, ShieldCheck,
  PawPrint, Building2, Trophy, ShoppingBasket, Gem, Search, Leaf,
} from "lucide-react";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  KeyRound,
  Wrench,
  Zap,
  Paintbrush,
  Sparkles,
  Hammer,
  HeartPulse,
  Ticket,
  UtensilsCrossed,
  Stethoscope,
  Dog,
  Pill,
  Brain,
  Dumbbell,
  Film,
  Drama,
  TreePine,
  Compass,
  Coffee,
  Pizza,
  Beer,
  Flower2,
  Car,
  Church,
  Baby,
  Briefcase,
  Megaphone, Palette, Grid3x3, Brush, Music, Home, Bug, Sailboat,
  Sofa, GraduationCap, Store, Scissors, PartyPopper, Truck, Sun, Thermometer,
  Shirt, Plug, Trees, Package, Blinds, ShieldAlert, Waves, Ruler,
  Printer, Laptop, HeartHandshake, ArrowUpDown, Camera, ShieldCheck, PawPrint, Building2,
  Trophy, ShoppingBasket, Gem, Search, Leaf,
};

interface CategoryIconProps {
  iconName: string;
  className?: string;
}

export default function CategoryIcon({ iconName, className }: CategoryIconProps) {
  const Icon = iconMap[iconName];
  if (!Icon) return <Store className={className} />;
  return <Icon className={className} />;
}
