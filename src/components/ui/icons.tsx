import {
  CakeSlice, ChefHat, Citrus, Coffee, Croissant, CupSoda, EggFried, Flame, Leaf, Nut, Salad, Sandwich,
  Sparkles, Sprout, UtensilsCrossed, WheatOff, type LucideIcon,
} from 'lucide-react';

// Icon keys stored in the database (categories.icon, dietary_labels.icon) → Lucide components.
const icons: Record<string, LucideIcon> = {
  'egg-fried': EggFried, coffee: Coffee, 'cup-soda': CupSoda, leaf: Leaf, citrus: Citrus, sandwich: Sandwich,
  'chef-hat': ChefHat, 'cake-slice': CakeSlice, croissant: Croissant, sparkles: Sparkles, sprout: Sprout,
  'wheat-off': WheatOff, nut: Nut, flame: Flame, salad: Salad,
};

export const iconKeys = Object.keys(icons);

export function iconFor(key: string | null | undefined): LucideIcon {
  return (key && icons[key]) || UtensilsCrossed;
}
