import {
  Award, BadgeCheck, BedDouble, Building2, ChartColumnIncreasing, Clock, Cross, Dumbbell, Factory, Gem, GraduationCap,
  HandCoins, Handshake, Headset, Leaf, MapPin, Package, Plane, Recycle, ShieldCheck, ShoppingCart, Sparkles, Store,
  Trophy, Truck, Users, Utensils, type LucideIcon,
} from "lucide-react";
import type { IconName } from "@/lib/content/icons";

const ICONS: Record<IconName, LucideIcon> = {
  gem: Gem, truck: Truck, "shield-check": ShieldCheck, headset: Headset, award: Award, handshake: Handshake,
  "hand-coins": HandCoins, chart: ChartColumnIncreasing, bed: BedDouble, "building-2": Building2, utensils: Utensils,
  cross: Cross, "shopping-cart": ShoppingCart, "graduation-cap": GraduationCap, leaf: Leaf, clock: Clock,
  package: Package, sparkles: Sparkles, factory: Factory, store: Store, plane: Plane, dumbbell: Dumbbell,
  users: Users, "badge-check": BadgeCheck, recycle: Recycle, "map-pin": MapPin, trophy: Trophy,
};

/** `gold` paints the strokes with the gradient defined once by <GoldDefs /> in the website layout. */
export function Icon({ name, gold, className }: { name: string; gold?: boolean; className?: string }) {
  const Component = ICONS[name as IconName] ?? Sparkles;
  return (
    <Component
      aria-hidden
      className={className}
      {...(gold ? { stroke: "url(#gold-stroke)", fill: "url(#gold-tint)", strokeWidth: 1.5 } : {})}
    />
  );
}

export function GoldDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <defs>
        <linearGradient id="gold-stroke" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#cfa354" />
          <stop offset="1" stopColor="#96692a" />
        </linearGradient>
        <linearGradient id="gold-tint" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e9c584" stopOpacity="0.85" />
          <stop offset="1" stopColor="#c5963f" stopOpacity="0.55" />
        </linearGradient>
      </defs>
    </svg>
  );
}
