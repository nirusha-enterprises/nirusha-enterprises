"use client";

import { useState } from "react";
import { CmsImage } from "@/components/shared/cms-image";
import type { Media } from "@/lib/content/types";

export function ProductGallery({ images, name }: { images: Media[]; name: string }) {
  const [index, setIndex] = useState(0);
  if (!images.length) return null;
  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-xl bg-sand"><CmsImage key={images[index].id} media={images[index]} sizes="(min-width: 1024px) 50vw, 100vw" /></div>
      {images.length > 1 && (
        <ul className="mt-3 flex gap-3">
          {images.map((m, i) => (
            <li key={m.id}>
              <button type="button" onClick={() => setIndex(i)} aria-label={`Show image ${i + 1} of ${name}`} aria-current={i === index}
                className="relative block size-20 overflow-hidden rounded-lg border-2 border-transparent opacity-75 transition aria-[current=true]:border-gold aria-[current=true]:opacity-100">
                <CmsImage media={m} sizes="80px" alt="" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
