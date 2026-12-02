import React, { useCallback, useEffect, useRef, useState } from "react";
import { IoChevronBack, IoChevronForward, IoExpandOutline } from "react-icons/io5";
import Skeleton from "../../ui/Skeleton";
import NoImagePlaceholder from "../../ui/NoImagePlaceholder";
import ProductImageViewer from "./ProductImageViewer";

const MIN_HOVER_ZOOM = 1.6;
const MAX_HOVER_ZOOM = 2.5;

function canHoverZoom() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Product photo gallery for the standard product page.
 *  - Desktop: the photo magnifies in place under the cursor (no pop-out panel); click opens the viewer.
 *  - Touch: swipe the photo to change image, tap to open the full-screen viewer (pinch to zoom there).
 *  - All photos are stacked and preloaded, so switching cross-fades with no blank frame or layout jump.
 */
export default function ProductGallery({ images, product }) {
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState({});
  const [failed, setFailed] = useState({});
  const [zoom, setZoom] = useState(0); // 0 = off, else the magnification
  const [viewerOpen, setViewerOpen] = useState(false);
  const stageRef = useRef(null);
  const imgRefs = useRef([]);
  const swipe = useRef(null);
  const suppressClick = useRef(false);
  const name = product?.name || "Product";
  const count = images.length;

  // New product: back to the first photo.
  const imagesKey = images.join("|");
  useEffect(() => {
    setIndex(0);
    setZoom(0);
    setLoaded({});
    setFailed({});
  }, [imagesKey]);

  const markLoaded = useCallback((i) => setLoaded((m) => (m[i] ? m : { ...m, [i]: true })), []);

  // Cached photos can finish before React attaches onLoad.
  const imgRef = (i) => (node) => {
    imgRefs.current[i] = node;
    if (node?.complete && node.naturalWidth > 0) markLoaded(i);
  };

  const select = useCallback(
    (i) => {
      setZoom(0);
      setIndex(((i % count) + count) % count);
    },
    [count]
  );

  // ── Desktop hover magnifier ──
  const setOrigin = (e) => {
    const r = stageRef.current.getBoundingClientRect();
    const ox = ((e.clientX - r.left) / r.width) * 100;
    const oy = ((e.clientY - r.top) / r.height) * 100;
    stageRef.current.style.setProperty("--zx", `${Math.min(100, Math.max(0, ox))}%`);
    stageRef.current.style.setProperty("--zy", `${Math.min(100, Math.max(0, oy))}%`);
  };

  const onPointerEnter = (e) => {
    if (e.pointerType !== "mouse" || !canHoverZoom()) return;
    const img = imgRefs.current[index];
    if (!img || !loaded[index] || failed[index]) return;
    // Only magnify when the file has more detail than what's on screen.
    const ratio = img.naturalWidth / Math.max(1, img.clientWidth);
    if (ratio < 1.15) return;
    setOrigin(e);
    setZoom(Math.min(MAX_HOVER_ZOOM, Math.max(MIN_HOVER_ZOOM, ratio)));
  };

  const onPointerMove = (e) => {
    if (e.pointerType === "mouse") {
      if (zoom) setOrigin(e);
      else onPointerEnter(e);
      return;
    }
    const s = swipe.current;
    if (s && !s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) s.moved = true;
  };

  // ── Touch swipe between photos ──
  const onPointerDown = (e) => {
    if (e.pointerType === "mouse") return;
    swipe.current = { x: e.clientX, y: e.clientY, moved: false };
  };

  const onPointerUp = (e) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || e.pointerType === "mouse") return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (count > 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      suppressClick.current = true;
      select(index + (dx < 0 ? 1 : -1));
    } else if (s.moved) {
      suppressClick.current = true;
    }
  };

  const openViewer = () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (!count || failed[index]) return;
    setZoom(0);
    setViewerOpen(true);
  };

  const onStageKeyDown = (e) => {
    if (count < 2) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      select(index + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      select(index - 1);
    }
  };

  const onThumbsKeyDown = (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (index + (e.key === "ArrowRight" ? 1 : -1) + count) % count;
    select(next);
    e.currentTarget.querySelectorAll("button")[next]?.focus();
  };

  const arrowBtn =
    "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-ps-border bg-[color-mix(in_srgb,var(--ps-surf)_90%,transparent)] text-ps-fg shadow-[var(--ps-shadow-2)] backdrop-blur transition-[opacity,background-color] duration-ps-fast ease-ps-standard hover:bg-ps-surface focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ps-focus [@media(hover:hover)]:flex opacity-0 group-hover:opacity-100";

  if (!count) {
    return (
      <div className="relative aspect-square overflow-hidden rounded-[20px] border border-ps-border bg-ps-surface">
        <NoImagePlaceholder product={product} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <div className="group relative">
        <button
          ref={stageRef}
          type="button"
          data-no-press
          onClick={openViewer}
          onKeyDown={onStageKeyDown}
          onPointerEnter={onPointerEnter}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setZoom(0)}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipe.current = null)}
          aria-label={
            count > 1
              ? `${name}, image ${index + 1} of ${count}. Open full screen`
              : `${name}. Open image full screen`
          }
          className={`relative block aspect-square w-full touch-pan-y overflow-hidden rounded-[20px] border border-ps-border bg-ps-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ps-focus focus-visible:ring-offset-2 focus-visible:ring-offset-ps-bg ${
            zoom ? "cursor-zoom-in" : "cursor-pointer"
          }`}
        >
          {!loaded[index] && !failed[index] && (
            <Skeleton className="absolute inset-0 h-full w-full" rounded="none" />
          )}

          {images.map((src, i) => {
            const active = i === index;
            return failed[i] ? (
              active && <NoImagePlaceholder key={src} product={product} note="Photo unavailable" />
            ) : (
              <img
                key={src}
                ref={imgRef(i)}
                src={src}
                alt={active ? (count > 1 ? `${name}, image ${i + 1} of ${count}` : name) : ""}
                aria-hidden={active ? undefined : true}
                draggable={false}
                decoding="async"
                onLoad={() => markLoaded(i)}
                onError={() => setFailed((m) => ({ ...m, [i]: true }))}
                className="absolute inset-0 h-full w-full select-none object-contain p-5 sm:p-8 ease-ps-standard"
                style={{
                  opacity: active && loaded[i] ? 1 : 0,
                  transform: active && zoom ? `scale(${zoom})` : "scale(1)",
                  transformOrigin: "var(--zx, 50%) var(--zy, 50%)",
                  transitionProperty: "opacity, transform",
                  transitionDuration: active && zoom ? "250ms, 320ms" : "250ms, 250ms",
                  willChange: active && zoom ? "transform" : undefined,
                }}
              />
            );
          })}

          {/* Affordance: quiet on rest, hidden while magnifying */}
          <span
            aria-hidden="true"
            className={`on-media pointer-events-none absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-ink backdrop-blur transition-opacity duration-ps-fast ${
              zoom ? "opacity-0" : "opacity-80 group-hover:opacity-100"
            }`}
          >
            <IoExpandOutline size={17} />
          </span>
        </button>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => select(index - 1)}
              aria-label="Previous image"
              className={`${arrowBtn} left-3`}
            >
              <IoChevronBack size={20} />
            </button>
            <button
              type="button"
              onClick={() => select(index + 1)}
              aria-label="Next image"
              className={`${arrowBtn} right-3`}
            >
              <IoChevronForward size={20} />
            </button>
            {/* Touch: position dots (thumbnails stay below) */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 [@media(hover:hover)]:hidden"
              aria-hidden="true"
            >
              {images.map((src, i) => (
                <span
                  key={src}
                  className={`h-1.5 rounded-full transition-all duration-ps-normal ${
                    i === index ? "w-4 bg-ps-primary" : "w-1.5 bg-ink/25"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {count > 1 && (
        <div
          role="group"
          aria-label="Choose a product image"
          onKeyDown={onThumbsKeyDown}
          className="flex gap-2.5 sm:gap-3"
        >
          {images.map((src, i) => {
            const active = i === index;
            return (
              <button
                key={src}
                type="button"
                onClick={() => select(i)}
                tabIndex={active ? 0 : -1}
                aria-label={`Show image ${i + 1} of ${count}`}
                aria-pressed={active}
                className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-ps-surface transition-[border-color,box-shadow] duration-ps-fast ease-ps-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ps-focus sm:h-[76px] sm:w-[76px] ${
                  active
                    ? "border-ps-primary shadow-[0_0_0_1px_var(--ps-primary)]"
                    : "border-ps-border hover:border-ps-border-strong"
                }`}
              >
                {failed[i] ? (
                  <span className="absolute inset-0 bg-ps-sunken" aria-hidden="true" />
                ) : (
                  <img
                    src={src}
                    alt=""
                    draggable={false}
                    loading="lazy"
                    className={`h-full w-full object-contain p-1.5 transition-opacity duration-ps-fast ${
                      active ? "opacity-100" : "opacity-70 hover:opacity-100"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      <ProductImageViewer
        open={viewerOpen}
        images={images.filter((_, i) => !failed[i])}
        index={Math.max(0, images.filter((_, i) => !failed[i]).indexOf(images[index]))}
        onIndexChange={(i) => select(images.indexOf(images.filter((_, j) => !failed[j])[i]))}
        onClose={() => setViewerOpen(false)}
        title={name}
      />
    </div>
  );
}
