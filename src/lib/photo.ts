import type { ImageMetadata } from 'astro';

/**
 * JSON keeps a root-relative photo path; the file lives in src/assets/{images,school,logos} so
 * Astro can emit optimized, base-path-aware variants.
 */
const images = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/{images,school,logos}/*.{jpg,jpeg,png,webp,svg}',
  {
    eager: true,
  },
);

export function resolvePhoto(jsonPath: string): ImageMetadata {
  const name = jsonPath.split('/').pop();
  const hit = Object.entries(images).find(([p]) => p.endsWith(`/${name}`));
  if (!hit) throw new Error(`photo ${jsonPath} not found in src/assets`);
  return hit[1].default;
}
