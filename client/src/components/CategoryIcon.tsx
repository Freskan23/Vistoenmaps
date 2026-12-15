import {
  KeyRound, Wrench, Zap, Paintbrush, Sparkles, Hammer,
  HeartPulse, Ticket, UtensilsCrossed, Stethoscope, Dog,
  Pill, Brain, Dumbbell, Film, Drama, TreePine, Compass,
  Coffee, Pizza, Beer, Flower2, Car,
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
};

interface CategoryIconProps {
  iconName: string;
  className?: string;
}

export default function CategoryIcon({ iconName, className }: CategoryIconProps) {
  const Icon = iconMap[iconName];
  if (!Icon) return null;
  return <Icon className={className} />;
}
