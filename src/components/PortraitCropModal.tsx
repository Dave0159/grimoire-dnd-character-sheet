'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Crop, Loader2, RotateCcw, X } from 'lucide-react';
import {
  PORTRAIT_ZOOM_MAX,
  PORTRAIT_ZOOM_MIN,
  PORTRAIT_ZOOM_STEP,
  centeredCropOffset,
  clampCropOffset,
  computeCropMetrics,
  encodePortraitImage,
  zoomCrop,
} from '@/lib/portrait';
import { ModalShell } from './sheet/ModalShell';

interface Props {
  file: File;
  onCancel: () => void;
  onApply: (dataUrl: string) => Promise<void> | void;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
}

const MAX_PREVIEW = 300;

/**
 * Interactive 1:1 crop dialog built on Pointer Events, without a crop library.
 * The chosen square is rendered to a 320x320 canvas and compressed before saving.
 */
export function PortraitCropModal({ file, onCancel, onApply }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [viewport, setViewport] = useState(MAX_PREVIEW);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<DragState | null>(null);

  // ModalShell owns a mount-only Escape handler, so keep the latest values in refs.
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;
  const busyRef = useRef(saving);
  busyRef.current = saving;
  const handleClose = useCallback(() => {
    if (!busyRef.current) cancelRef.current();
  }, []);

  // One object URL per file. Revoke it when the dialog closes or the file changes.
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    setDims(null);
    setError('');
    imageRef.current = null;
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  // Load the real image element for canvas drawing and read its natural size.
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      if (cancelled) return;
      if (!image.naturalWidth || !image.naturalHeight) {
        setError('Could not read that image. Try another file.');
        return;
      }
      imageRef.current = image;
      setDims({ w: image.naturalWidth, h: image.naturalHeight });
    };
    image.onerror = () => {
      if (!cancelled) setError('Could not open that image. Try another file.');
    };
    image.src = url;
    return () => {
      cancelled = true;
    };
  }, [url]);

  // Track the real on-screen size of the square preview so pointer math stays exact.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const width = el.getBoundingClientRect().width;
      if (width > 0) setViewport(width);
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Start at 1x, centered, whenever the image size or preview size changes.
  useEffect(() => {
    if (!dims) return;
    const base = computeCropMetrics(dims.w, dims.h, 1, 0, 0, viewport);
    setZoom(1);
    setOffset(centeredCropOffset(base.displayWidth, base.displayHeight, viewport));
  }, [dims, viewport]);

  const metrics = dims ? computeCropMetrics(dims.w, dims.h, zoom, offset.x, offset.y, viewport) : null;

  function changeZoom(nextZoom: number) {
    if (!dims) {
      setZoom(nextZoom);
      return;
    }
    const next = zoomCrop(dims.w, dims.h, zoom, nextZoom, offset.x, offset.y, viewport);
    setZoom(next.zoom);
    setOffset({ x: next.offsetX, y: next.offsetY });
  }

  function resetCrop() {
    if (!dims) {
      setZoom(1);
      return;
    }
    const base = computeCropMetrics(dims.w, dims.h, 1, 0, 0, viewport);
    setZoom(1);
    setOffset(centeredCropOffset(base.displayWidth, base.displayHeight, viewport));
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!metrics || saving) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: metrics.offsetX,
      originY: metrics.offsetY,
    };
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !metrics) return;
    const next = clampCropOffset(
      metrics.displayWidth,
      metrics.displayHeight,
      viewport,
      drag.originX + (event.clientX - drag.startX),
      drag.originY + (event.clientY - drag.startY),
    );
    setOffset((previous) => (previous.x === next.x && previous.y === next.y ? previous : next));
  }

  function handlePointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  async function apply() {
    if (!metrics || !imageRef.current || saving) return;
    setSaving(true);
    setError('');
    try {
      const dataUrl = encodePortraitImage(imageRef.current, metrics.source);
      await onApply(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save that portrait. Try another image.');
      setSaving(false);
    }
  }

  return (
    <ModalShell
      eyebrow="Portrait"
      title="Crop Portrait"
      icon={<Crop className="h-4 w-4" aria-hidden="true" />}
      onClose={handleClose}
      maxWidth="md"
    >
      <div className="flex flex-col items-center gap-3">
        <div
          ref={stageRef}
          role="application"
          aria-label="Crop area. Drag the image to choose the square. Use the zoom slider to change the focus."
          className="relative aspect-square w-full max-w-[300px] cursor-grab touch-none select-none overflow-hidden rounded-lg bg-stone-800 shadow-inner active:cursor-grabbing"
          style={{ touchAction: 'none' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          {url && metrics ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt=""
              draggable={false}
              className="pointer-events-none absolute max-w-none select-none"
              style={{
                width: metrics.displayWidth,
                height: metrics.displayHeight,
                left: metrics.offsetX,
                top: metrics.offsetY,
              }}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-xs text-stone-300">
              {error ? 'Image failed to load' : 'Loading image…'}
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 border-2 border-white/85" aria-hidden="true" />
          {showGrid && metrics ? (
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <span className="absolute inset-y-0 left-1/3 w-px bg-white/45" />
              <span className="absolute inset-y-0 left-2/3 w-px bg-white/45" />
              <span className="absolute inset-x-0 top-1/3 h-px bg-white/45" />
              <span className="absolute inset-x-0 top-2/3 h-px bg-white/45" />
            </div>
          ) : null}
        </div>

        {error ? (
          <p role="alert" className="w-full max-w-[300px] rounded-md border border-crimson/25 bg-crimson-soft px-3 py-2 text-sm text-crimson-ink">
            {error}
          </p>
        ) : null}

        <div className="w-full max-w-[300px]">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.1em] text-ink/65">
            <label htmlFor="portrait-zoom">Zoom</label>
            <span className="tabular-nums">{zoom.toFixed(1)}×</span>
          </div>
          <input
            id="portrait-zoom"
            type="range"
            min={PORTRAIT_ZOOM_MIN}
            max={PORTRAIT_ZOOM_MAX}
            step={PORTRAIT_ZOOM_STEP}
            value={zoom}
            disabled={!dims || saving}
            onChange={(event) => changeZoom(Number(event.target.value))}
            aria-valuetext={`${zoom.toFixed(1)} times`}
            className="mt-1 w-full accent-crimson"
          />
          <div className="flex items-center justify-between text-[10px] font-semibold text-ink/40" aria-hidden="true">
            <span>1×</span>
            <span>3×</span>
          </div>
          <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-ink/65">
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(event) => setShowGrid(event.target.checked)}
              className="accent-crimson"
            />
            Show 3×3 grid
          </label>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink/45">
            Drag the image to move the square. The preview is saved as a square 320×320 image.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-crimson/10 pt-3">
        <button type="button" onClick={resetCrop} disabled={!dims || saving} className="btn btn-outline min-h-10">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset
        </button>
        <button type="button" onClick={handleClose} disabled={saving} className="btn btn-ghost min-h-10">
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </button>
        <button type="button" onClick={() => void apply()} disabled={!dims || saving || !!error} className="btn btn-crimson min-h-10">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Crop className="h-4 w-4" aria-hidden="true" />}
          {saving ? 'Compressing…' : 'Apply & Save'}
        </button>
      </div>
    </ModalShell>
  );
}
