import Image, { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import type { Media } from "@/lib/content/types";

type Props = {
  media: Media | null | undefined;
  sizes: string;
  className?: string;
  style?: CSSProperties;
  /** Overrides the media alt text; pass "" for decoration next to a visible label. */
  alt?: string;
  /** Crops around the focal point set in the media library. */
  fill?: boolean;
};

/** Image from the media library. Lazy-loaded, responsive, delivered as AVIF/WebP. */
export function CmsImage({ media, sizes, className, style, alt, fill = true }: Props) {
  if (!media) return null;
  return fill ? (
    <Image src={media.url} alt={alt ?? media.alt} fill sizes={sizes} className={className} style={{ objectFit: "cover", objectPosition: media.focal, ...style }} />
  ) : (
    <Image src={media.url} alt={alt ?? media.alt} width={media.width} height={media.height} sizes={sizes} className={className} style={style} />
  );
}

/** Art-directed image: the browser downloads only the version for its own screen size. */
export function CmsPicture({
  desktop, mobile, breakpoint = 768, position, mobilePosition, eager, alt, sizes = "100vw",
}: {
  desktop: Media | null;
  mobile?: Media | null;
  breakpoint?: number;
  position?: string;
  mobilePosition?: string;
  eager?: boolean;
  alt?: string;
  sizes?: string;
}) {
  const large = desktop ?? mobile;
  if (!large) return null;
  const small = mobile ?? large.mobile ?? large;
  const common = { sizes, quality: 85, fill: true as const };
  const { props: big } = getImageProps({ ...common, src: large.url, alt: alt ?? large.alt });
  const { props: img } = getImageProps({
    ...common,
    src: small.url,
    alt: alt ?? large.alt,
    ...(eager ? { loading: "eager" as const, fetchPriority: "high" as const } : {}),
  });
  return (
    <picture>
      <source media={`(min-width: ${breakpoint}px)`} srcSet={big.srcSet} sizes={sizes} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- props come from next/image */}
      <img
        {...img}
        className="art"
        style={{ ...img.style, objectFit: "cover", "--pos": position ?? large.focal, "--pos-m": mobilePosition ?? small.focal } as CSSProperties}
      />
    </picture>
  );
}
