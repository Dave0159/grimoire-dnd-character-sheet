/**
 * Portrait upload helpers.
 * The crop math at the top is pure so it can be tested in Node.
 * The canvas helpers only run in the browser.
 */

export const PORTRAIT_MAX_INPUT_BYTES = 5 * 1024 * 1024;
export const PORTRAIT_INPUT_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const PORTRAIT_OUTPUT_SIZE = 320;
export const PORTRAIT_MAX_CHARS = 140000;
export const PORTRAIT_INITIAL_QUALITY = 0.72;
export const PORTRAIT_MIN_QUALITY = 0.4;
export const PORTRAIT_QUALITY_STEP = 0.1;
export const PORTRAIT_ZOOM_MIN = 1;
export const PORTRAIT_ZOOM_MAX = 3;
export const PORTRAIT_ZOOM_STEP = 0.1;

export interface CropSourceRect {
  /** Left edge in original image pixels. */
  x: number;
  /** Top edge in original image pixels. */
  y: number;
  /** Square side in original image pixels. */
  size: number;
}

export interface CropMetrics {
  /** Size of the square crop preview in CSS pixels. */
  viewport: number;
  zoom: number;
  /** Displayed image size inside the preview, in CSS pixels. */
  displayWidth: number;
  displayHeight: number;
  /** Clamped top-left of the displayed image relative to the preview. */
  offsetX: number;
  offsetY: number;
  /** Area of the original image that fills the preview. */
  source: CropSourceRect;
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Returns a user-facing error, or null when the file can be cropped. */
export function validatePortraitFile(input: { type?: string | null; size?: number | null }): string | null {
  if (!input.type || !(PORTRAIT_INPUT_TYPES as readonly string[]).includes(input.type)) {
    return 'Choose a PNG, JPEG, or WebP image.';
  }
  const size = Number(input.size ?? 0);
  if (!Number.isFinite(size) || size <= 0) return 'That file is empty. Choose another image.';
  if (size > PORTRAIT_MAX_INPUT_BYTES) return 'That image is larger than 5 MB. Choose a smaller file.';
  return null;
}

/** Clamp the image offset so the crop square is always fully covered. */
export function clampCropOffset(
  displayWidth: number,
  displayHeight: number,
  viewport: number,
  x: number,
  y: number,
): { x: number; y: number } {
  const minX = Math.min(0, viewport - displayWidth);
  const minY = Math.min(0, viewport - displayHeight);
  return {
    x: clampNumber(x, minX, 0),
    y: clampNumber(y, minY, 0),
  };
}

/** Centered offset for an image that is already scaled to cover the viewport. */
export function centeredCropOffset(displayWidth: number, displayHeight: number, viewport: number): { x: number; y: number } {
  return {
    x: clampNumber((viewport - displayWidth) / 2, Math.min(0, viewport - displayWidth), 0),
    y: clampNumber((viewport - displayHeight) / 2, Math.min(0, viewport - displayHeight), 0),
  };
}

/**
 * Map the preview (zoom + offset) to a square area of the original image.
 * Zoom 1 means the shorter image side fills the preview exactly.
 */
export function computeCropMetrics(
  imageWidth: number,
  imageHeight: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
  viewport: number,
): CropMetrics {
  const safeW = Math.max(1, imageWidth);
  const safeH = Math.max(1, imageHeight);
  const safeViewport = Math.max(1, viewport);
  const safeZoom = clampNumber(zoom, PORTRAIT_ZOOM_MIN, PORTRAIT_ZOOM_MAX);
  const coverSide = Math.max(1, Math.min(safeW, safeH));
  // Display pixels per original image pixel.
  const scale = (safeViewport / coverSide) * safeZoom;
  const displayWidth = safeW * scale;
  const displayHeight = safeH * scale;
  const offset = clampCropOffset(displayWidth, displayHeight, safeViewport, offsetX, offsetY);
  const size = safeViewport / scale;
  return {
    viewport: safeViewport,
    zoom: safeZoom,
    displayWidth,
    displayHeight,
    offsetX: offset.x,
    offsetY: offset.y,
    source: {
      x: clampNumber(-offset.x / scale, 0, Math.max(0, safeW - size)),
      y: clampNumber(-offset.y / scale, 0, Math.max(0, safeH - size)),
      size,
    },
  };
}

/** Change zoom while keeping the centre of the crop on the same image point. */
export function zoomCrop(
  imageWidth: number,
  imageHeight: number,
  previousZoom: number,
  nextZoom: number,
  offsetX: number,
  offsetY: number,
  viewport: number,
): { zoom: number; offsetX: number; offsetY: number } {
  const previous = computeCropMetrics(imageWidth, imageHeight, previousZoom, offsetX, offsetY, viewport);
  const zoom = clampNumber(nextZoom, PORTRAIT_ZOOM_MIN, PORTRAIT_ZOOM_MAX);
  const ratio = zoom / previous.zoom;
  const rawX = previous.viewport / 2 - (previous.viewport / 2 - previous.offsetX) * ratio;
  const rawY = previous.viewport / 2 - (previous.viewport / 2 - previous.offsetY) * ratio;
  const next = computeCropMetrics(imageWidth, imageHeight, zoom, rawX, rawY, previous.viewport);
  return { zoom: next.zoom, offsetX: next.offsetX, offsetY: next.offsetY };
}

/** Quality ladder for compression: 0.72, 0.62, 0.52, 0.42, 0.40. */
export function portraitQualitySteps(): number[] {
  const steps: number[] = [];
  for (let q = PORTRAIT_INITIAL_QUALITY; q > PORTRAIT_MIN_QUALITY + 1e-9; q = Math.round((q - PORTRAIT_QUALITY_STEP) * 100) / 100) {
    steps.push(q);
  }
  steps.push(PORTRAIT_MIN_QUALITY);
  return steps;
}

/** True when the saved string looks like an inline image data URL of allowed size. */
export function isAvatarDataUrl(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('data:image/') && value.length <= PORTRAIT_MAX_CHARS;
}

export type PortraitMime = 'image/webp' | 'image/jpeg';

export function supportsWebpEncoding(): boolean {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

export function drawPortraitToCanvas(image: CanvasImageSource, source: CropSourceRect, mime: PortraitMime): HTMLCanvasElement {
  const size = PORTRAIT_OUTPUT_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not process that image. Try another browser.');
  if (mime === 'image/jpeg') {
    // JPEG has no alpha, so paint a white base for transparent PNG/WebP pixels.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, source.x, source.y, source.size, source.size, 0, 0, size, size);
  return canvas;
}

/**
 * Encode the cropped canvas to a Data URL under the character limit.
 * Quality drops by 0.1 per pass until 0.4. Throws when it is still too large.
 */
export function encodeCanvasToPortrait(canvas: HTMLCanvasElement, mime: PortraitMime, maxChars: number = PORTRAIT_MAX_CHARS): string {
  let last = '';
  for (const quality of portraitQualitySteps()) {
    last = canvas.toDataURL(mime, quality);
    if (last.length <= maxChars) return last;
  }
  throw new Error('This image is still too large after compression. Try a simpler image or zoom in for a smaller crop.');
}

/** Crop the chosen area and return a compressed `data:image/...;base64,...` string. */
export function encodePortraitImage(image: CanvasImageSource, source: CropSourceRect): string {
  const mime: PortraitMime = supportsWebpEncoding() ? 'image/webp' : 'image/jpeg';
  const canvas = drawPortraitToCanvas(image, source, mime);
  return encodeCanvasToPortrait(canvas, mime);
}
