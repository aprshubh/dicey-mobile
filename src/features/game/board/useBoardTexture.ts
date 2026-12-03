import { useEffect, useMemo } from 'react';
import { PixelRatio } from 'react-native';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import {
  Skia,
  createPicture,
  useTypeface,
  type SkImage,
  type SkPicture,
  type SkTypeface,
} from '@shopify/react-native-skia';
import { drawLudoBoard } from './drawLudoBoard';
import { drawSnlBoard } from './drawSnlBoard';

const MAX_CACHE_BYTES = 16 * 1024 * 1024;
const IDLE_CACHE_BYTES = 8 * 1024 * 1024;
const MAX_BOARD_PIXEL_RATIO = 3;
const SIZE_BUCKET_PX = 32;

interface CacheEntry {
  image: SkImage;
  bytes: number;
  refs: number;
}

const textureCache = new Map<string, CacheEntry>();
let totalCacheBytes = 0;

function estimateBytes(pixelSize: number): number {
  return pixelSize * pixelSize * 4;
}

function getCachedTexture(key: string): SkImage | undefined {
  const existing = textureCache.get(key);
  if (!existing) return undefined;
  // Refresh LRU order
  textureCache.delete(key);
  textureCache.set(key, existing);
  return existing.image;
}

function evictUnreferenced(limitBytes = MAX_CACHE_BYTES) {
  if (totalCacheBytes <= limitBytes) return;
  for (const [key, entry] of textureCache) {
    if (totalCacheBytes <= limitBytes) break;
    // Never dispose a texture that is currently referenced by a mounted board.
    if (entry.refs > 0) continue;
    entry.image.dispose();
    totalCacheBytes -= entry.bytes;
    textureCache.delete(key);
  }
}

function setCachedTexture(key: string, image: SkImage, pixelSize: number) {
  const bytes = estimateBytes(pixelSize);
  textureCache.set(key, { image, bytes, refs: 0 });
  totalCacheBytes += bytes;
  evictUnreferenced();
}

function retainTexture(key: string) {
  const entry = textureCache.get(key);
  if (entry) entry.refs += 1;
}

function releaseTexture(key: string) {
  const entry = textureCache.get(key);
  if (!entry) return;
  entry.refs = Math.max(0, entry.refs - 1);
  let anyReferenced = false;
  for (const cached of textureCache.values()) {
    if (cached.refs > 0) {
      anyReferenced = true;
      break;
    }
  }
  evictUnreferenced(anyReferenced ? MAX_CACHE_BYTES : IDLE_CACHE_BYTES);
}

function rasterizeBoard(
  snl: boolean,
  dark: boolean,
  angle: number,
  pixelSize: number,
  typeface: SkTypeface | null,
): SkImage | null {
  const surface = Skia.Surface.MakeOffscreen(pixelSize, pixelSize);
  if (!surface) return null;

  const canvas = surface.getCanvas();
  const scale = pixelSize / 600;
  canvas.save();
  canvas.scale(scale, scale);
  if (snl) {
    drawSnlBoard(canvas, dark, typeface);
  } else {
    drawLudoBoard(canvas, dark, angle);
  }
  canvas.restore();
  surface.flush();

  const snapshot = surface.makeImageSnapshot();
  const nonTexture = snapshot.makeNonTextureImage();
  if (nonTexture !== snapshot) {
    snapshot.dispose();
  }
  surface.dispose();
  return nonTexture;
}

/**
 * Renders the Ludo or Snakes & Ladders vector board into a bucketed Skia
 * offscreen texture and keeps mounted textures retained against LRU eviction.
 */
export function useBoardTexture(
  snl: boolean,
  dark: boolean,
  angle: number,
  size: number,
): { image: SkImage | null; picture: SkPicture | null } {
  const typeface = useTypeface(SpaceGrotesk_700Bold);
  const pixelRatio = Math.min(Math.max(PixelRatio.get(), 1), MAX_BOARD_PIXEL_RATIO);
  const rawPixelSize = Math.max(0, Math.round(size * pixelRatio));
  const pixelSize =
    rawPixelSize > 0 ? Math.ceil(rawPixelSize / SIZE_BUCKET_PX) * SIZE_BUCKET_PX : 0;
  const normalizedAngle = snl ? 0 : ((angle % 360) + 360) % 360;
  const key =
    pixelSize > 0 && (!snl || typeface)
      ? `${snl ? 'snl' : 'ludo'}:${dark ? 1 : 0}:${normalizedAngle}:${pixelSize}`
      : null;

  const result = useMemo(() => {
    if (!key || pixelSize <= 0) return { image: null, picture: null };

    const cached = getCachedTexture(key);
    if (cached) return { image: cached, picture: null };

    const image = rasterizeBoard(snl, dark, normalizedAngle, pixelSize, typeface);
    if (image) {
      setCachedTexture(key, image, pixelSize);
      return { image, picture: null };
    }

    // Fallback to direct vector SkPicture if offscreen surface is unavailable
    const picture = createPicture(
      (canvas) => {
        const scale = size / 600;
        canvas.save();
        canvas.scale(scale, scale);
        if (snl) {
          drawSnlBoard(canvas, dark, typeface);
        } else {
          drawLudoBoard(canvas, dark, normalizedAngle);
        }
        canvas.restore();
      },
      Skia.XYWHRect(0, 0, size, size),
    );
    return { image: null, picture };
  }, [key, snl, dark, normalizedAngle, pixelSize, size, typeface]);

  useEffect(() => {
    if (!key || !result.image) return;
    retainTexture(key);
    return () => releaseTexture(key);
  }, [key, result.image]);

  return result;
}
