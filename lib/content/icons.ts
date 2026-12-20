/** Names an administrator may choose from. components/shared/icon.tsx maps each one to a component. */
export const ICON_NAMES = [
  "gem", "truck", "shield-check", "headset", "award", "handshake", "hand-coins", "chart", "bed", "building-2",
  "utensils", "cross", "shopping-cart", "graduation-cap", "leaf", "clock", "package", "sparkles", "factory",
  "store", "plane", "dumbbell", "users", "badge-check", "recycle", "map-pin", "trophy",
] as const;
export type IconName = (typeof ICON_NAMES)[number];
