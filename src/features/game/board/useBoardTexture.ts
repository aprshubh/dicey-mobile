import { useMemo } from 'react';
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

const MAX_CACHE_ENTRIES = 6;
const textureCache = new Map<string, SkImage>();

function getCachedTexture(key: string): SkImage | undefined {
  const existing = textureCache.get(key);
  if (!existing) return undefined;
  // Refresh LRU order
  textureCache.delete(key);
  textureCache.set(key, existing);
  return existing;
}

function setCachedTexture(key: string, image: SkImage) {
  if (textureCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = textureCache.keys().next().value;
    if (oldestKey !== undefined) {
      textureCache.get(oldestKey)?.dispose();
      textureCache.delete(oldestKey);
    }
  }
  textureCache.set(key, image);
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
 * Renders the Ludo or Snakes & Ladders vector board once at the device's exact
 * pixel density and caches the resulting Skia image for 120 FPS redraws.
 */
export function useBoardTexture(
  snl: boolean,
  dark: boolean,
  angle: number,
  size: number,
): { image: SkImage | null; picture: SkPicture | null } {
  const typeface = useTypeface(SpaceGrotesk_700Bold);
  const pixelRatio = Math.min(Math.max(PixelRatio.get(), 1), 4);
  const pixelSize = Math.max(0, Math.round(size * pixelRatio));
  const normalizedAngle = snl ? 0 : ((angle % 360) + 360) % 360;

  return useMemo(() => {
    if (pixelSize <= 0) return { image: null, picture: null };
    if (snl && !typeface) return { image: null, picture: null };

    const key = `${snl ? 'snl' : 'ludo'}:${dark ? 1 : 0}:${normalizedAngle}:${pixelSize}`;
    const cached = getCachedTexture(key);
    if (cached) return { image: cached, picture: null };

    const image = rasterizeBoard(snl, dark, normalizedAngle, pixelSize, typeface);
    if (image) {
      setCachedTexture(key, image);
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
  }, [snl, dark, normalizedAngle, pixelSize, size, typeface]);
}
