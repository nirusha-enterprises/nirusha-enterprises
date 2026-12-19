/** Simple glyphs for the four social profiles (Lucide no longer ships brand icons). */
const PATHS = {
  facebook: <path fill="currentColor" d="M13.6 21v-8h2.7l.4-3.2h-3.1V7.8c0-.9.3-1.5 1.6-1.5h1.6V3.4c-.3 0-1.3-.1-2.4-.1-2.400 0-4 1.400-4 4.100v2.400H7.700V13h2.700v8z" />,
  instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="4" y="4" width="16" height="16" rx="4.500" />
      <circle cx="12" cy="12" r="3.700" />
      <circle cx="16.700" cy="7.300" r=".6" fill="currentColor" strokeWidth="1" />
    </g>
  ),
  youtube: <path fill="currentColor" fillRule="evenodd" d="M6 5.500h12a3.500 3.500 0 0 1 3.500 3.500v6a3.500 3.500 0 0 1-3.500 3.500H6A3.500 3.500 0 0 1 2.500 15V9A3.500 3.500 0 0 1 6 5.500zm4 3.600v5.800l5-2.900z" />,
  linkedin: <path fill="currentColor" d="M4.200 9.300h3.300V20H4.200zM5.850 4a1.950 1.950 0 1 1 0 3.900 1.950 1.950 0 0 1 0-3.900zM9.700 9.300h3.150v1.500c.5-.9 1.600-1.800 3.300-1.800 3.400 0 4 2.200 4 5.100V20h-3.300v-5.200c0-1.300 0-2.900-1.750-2.900s-2.050 1.400-2.050 2.800V20H9.700z" />,
};

export type SocialName = keyof typeof PATHS;
export function SocialIcon({ name }: { name: SocialName }) {
  return <svg viewBox="0 0 24 24" aria-hidden>{PATHS[name]}</svg>;
}
