"use client";

import Image, { type ImageProps } from "next/image";

/* Nominal sizes for each image family. The CSS sizes every container, so these only feed the
   srcset and the aspect-ratio hint; the optimiser never upscales beyond the source file. */
export const IMG = {
  concept: { width: 600, height: 580 }, // *-c.jpg
  thumb: { width: 420, height: 400 }, // *-cs.jpg
  asIs: { width: 370, height: 233 },
  backdrop: { width: 1600, height: 1696 },
  stock: { width: 1600, height: 1067 },
} as const;

/** Marks the parent with `.img-missing` (a navy gradient) when the file can't load. */
const markMissing = (img: HTMLImageElement | null) => img?.parentElement?.classList.add("img-missing");

/**
 * next/image with the original site's missing-photo fallback. Use it for images that may not
 * exist yet (stock photos); property photos can use next/image directly.
 */
export function Photo({ alt, ...props }: ImageProps) {
  return (
    <Image
      {...props}
      alt={alt}
      ref={(img) => {
        // The image may have failed before React attached onError.
        if (img && img.complete && img.naturalWidth === 0 && img.currentSrc) markMissing(img);
      }}
      onError={(e) => markMissing(e.currentTarget)}
    />
  );
}
