import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { IoAdd, IoChevronBack, IoChevronForward, IoClose, IoRemove } from "react-icons/io5";

const MAX_SCALE = 4;
const TAP_ZOOM = 2.5;
const SWIPE_DISTANCE = 60;
const CLOSE_DISTANCE = 110;
const SPRING = { type: "spring", stiffness: 420, damping: 42, mass: 0.9 };

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

let pendingHistoryBack = null;

const FOCUSABLE = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

/**
 * Full-screen product image viewer.
 * Pinch, double-tap, wheel or the +/- buttons zoom; drag pans a zoomed image; swipe sideways
 * changes image; swipe down, Esc, the close button or the browser/OS back gesture closes it.
 * Focus stays inside while open and returns to the opener when it closes.
 */
export default function ProductImageViewer({ open, images, index, onIndexChange, onClose, title }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && images.length > 0 && (
        <ViewerDialog
          images={images}
          index={clamp(index, 0, images.length - 1)}
          onIndexChange={onIndexChange}
          onClose={onClose}
          title={title}
        />
      )}
    </AnimatePresence>,
    document.body
  );
}

function ViewerDialog({ images, index, onIndexChange, onClose, title }) {
  const reduceMotion = useReducedMotion();
  const dialogRef = useRef(null);
  const stageRef = useRef(null);
  const imgRef = useRef(null);
  const closeRef = useRef(null);
  const pointers = useRef(new Map());
  const gesture = useRef({ mode: "none" });
  const lastTap = useRef({ t: 0, x: 0, y: 0 });
  const navigating = useRef(false);
  const closedByHistory = useRef(false);

  const scale = useMotionValue(1);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const opacity = useMotionValue(1);
  const [zoomed, setZoomed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [enterDir, setEnterDir] = useState(0);

  const count = images.length;
  const current = images[index];

  const run = useCallback(
    (mv, to, opts) => animate(mv, to, reduceMotion ? { duration: 0 } : opts || SPRING),
    [reduceMotion]
  );

  // ── Geometry ──
  const bounds = useCallback((s) => {
    const stage = stageRef.current;
    const img = imgRef.current;
    if (!stage || !img) return { x: 0, y: 0 };
    // offsetWidth ignores transforms, so this is the fitted (scale 1) size.
    return {
      x: Math.max(0, (img.offsetWidth * s - stage.clientWidth) / 2),
      y: Math.max(0, (img.offsetHeight * s - stage.clientHeight) / 2),
    };
  }, []);

  const pointFromCenter = useCallback((clientX, clientY) => {
    const r = stageRef.current.getBoundingClientRect();
    return { px: clientX - (r.left + r.width / 2), py: clientY - (r.top + r.height / 2) };
  }, []);

  const zoomTo = useCallback(
    (nextScale, clientX, clientY, animated = true) => {
      const s = scale.get();
      const ns = clamp(nextScale, 1, MAX_SCALE);
      let nx = 0;
      let ny = 0;
      if (ns > 1) {
        const { px, py } =
          clientX == null ? { px: 0, py: 0 } : pointFromCenter(clientX, clientY);
        // Keep the point under the cursor/finger where it is.
        nx = px - (px - x.get()) * (ns / s);
        ny = py - (py - y.get()) * (ns / s);
        const b = bounds(ns);
        nx = clamp(nx, -b.x, b.x);
        ny = clamp(ny, -b.y, b.y);
      }
      if (animated) {
        run(scale, ns);
        run(x, nx);
        run(y, ny);
      } else {
        scale.set(ns);
        x.set(nx);
        y.set(ny);
      }
      setZoomed(ns > 1.01);
    },
    [bounds, pointFromCenter, run, scale, x, y]
  );

  const resetZoom = useCallback(
    (animated = true) => {
      if (animated) {
        run(scale, 1);
        run(x, 0);
        run(y, 0);
      } else {
        scale.set(1);
        x.set(0);
        y.set(0);
      }
      setZoomed(false);
    },
    [run, scale, x, y]
  );

  // ── Navigation ──
  const go = useCallback(
    async (dir) => {
      if (count < 2 || navigating.current) return;
      navigating.current = true;
      const next = (index + dir + count) % count;
      if (!reduceMotion) {
        const width = stageRef.current?.clientWidth || 600;
        await Promise.all([
          animate(x, -dir * width * 0.35, { duration: 0.14, ease: [0.4, 0, 1, 1] }),
          animate(opacity, 0, { duration: 0.14, ease: [0.4, 0, 1, 1] }),
        ]);
      }
      scale.set(1);
      x.set(0);
      y.set(0);
      opacity.set(1);
      setZoomed(false);
      setEnterDir(dir);
      onIndexChange(next);
      navigating.current = false;
    },
    [count, index, onIndexChange, opacity, reduceMotion, scale, x, y]
  );

  // Image changed (button, key, swipe or the page's thumbnails): a new image starts unzoomed.
  useLayoutEffect(() => {
    setLoaded(Boolean(imgRef.current?.complete && imgRef.current?.naturalWidth));
  }, [current]);

  // ── Close: Esc / buttons / back gesture ──
  const requestClose = useCallback(() => {
    // We pushed a history entry on open; going back pops it and the popstate handler closes us.
    if (window.history.state?.psImageViewer) window.history.back();
    else onClose();
  }, [onClose]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    // StrictMode runs this effect twice; reuse the entry instead of stacking two.
    if (pendingHistoryBack) {
      clearTimeout(pendingHistoryBack);
      pendingHistoryBack = null;
    }
    closedByHistory.current = false;
    if (!window.history.state?.psImageViewer) {
      window.history.pushState({ ...(window.history.state || {}), psImageViewer: true }, "");
    }
    const onPop = () => {
      closedByHistory.current = true;
      onCloseRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      // Closed some other way (route change, unmount) while our entry is still on top.
      if (closedByHistory.current) return;
      pendingHistoryBack = setTimeout(() => {
        pendingHistoryBack = null;
        if (window.history.state?.psImageViewer) window.history.back();
      }, 0);
    };
  }, []);

  // Scroll lock without shifting the page behind the scrim.
  useEffect(() => {
    const html = document.documentElement;
    const prev = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter };
    html.style.scrollbarGutter = "stable";
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev.overflow;
      html.style.scrollbarGutter = prev.gutter;
    };
  }, []);

  // Initial focus + restore focus to the opener.
  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (opener && typeof opener.focus === "function") opener.focus({ preventScroll: true });
    };
  }, []);

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      requestClose();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomTo(scale.get() * 1.5);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      zoomTo(scale.get() / 1.5);
    } else if (e.key === "0") {
      e.preventDefault();
      resetZoom();
    } else if (e.key === "Tab") {
      // Focus trap.
      const nodes = Array.from(dialogRef.current?.querySelectorAll(FOCUSABLE) || []);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  // Wheel / trackpad pinch zoom (needs a non-passive listener to stop the page zooming).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025));
      zoomTo(scale.get() * factor, e.clientX, e.clientY, false);
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [scale, zoomTo]);

  // ── Pointer gestures ──
  const startPinch = () => {
    const [a, b] = Array.from(pointers.current.values());
    const mid = pointFromCenter((a.x + b.x) / 2, (a.y + b.y) / 2);
    gesture.current = {
      mode: "pinch",
      dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      scale: scale.get(),
      x: x.get(),
      y: y.get(),
      mid,
      moved: true,
    };
  };

  const startSingle = (p, target) => {
    gesture.current = {
      mode: scale.get() > 1.01 ? "pan" : "swipe",
      sx: p.x,
      sy: p.y,
      x: x.get(),
      y: y.get(),
      t: performance.now(),
      axis: null,
      moved: false,
      onImage: target === imgRef.current,
    };
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest("button")) return;
    try {
      stageRef.current.setPointerCapture(e.pointerId);
    } catch {
      /* pointer already gone; the gesture still works without capture */
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) startPinch();
    else if (pointers.current.size === 1) startSingle({ x: e.clientX, y: e.clientY }, e.target);
  };

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;

    if (g.mode === "pinch" && pointers.current.size >= 2) {
      const [a, b] = Array.from(pointers.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = pointFromCenter((a.x + b.x) / 2, (a.y + b.y) / 2);
      const ns = clamp((g.scale * dist) / g.dist, 1, MAX_SCALE);
      let nx = mid.px - (g.mid.px - g.x) * (ns / g.scale);
      let ny = mid.py - (g.mid.py - g.y) * (ns / g.scale);
      const bd = bounds(ns);
      nx = clamp(nx, -bd.x, bd.x);
      ny = clamp(ny, -bd.y, bd.y);
      scale.set(ns);
      x.set(nx);
      y.set(ny);
      return;
    }

    const dx = e.clientX - g.sx;
    const dy = e.clientY - g.sy;
    if (!g.moved && Math.hypot(dx, dy) > 6) g.moved = true;
    if (!g.moved) return;

    if (g.mode === "pan") {
      const bd = bounds(scale.get());
      x.set(clamp(g.x + dx, -bd.x, bd.x));
      y.set(clamp(g.y + dy, -bd.y, bd.y));
    } else if (g.mode === "swipe") {
      if (!g.axis) g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (g.axis === "x") {
        x.set(count > 1 ? dx : dx * 0.25);
      } else if (dy > 0) {
        y.set(dy);
        opacity.set(clamp(1 - dy / 500, 0.4, 1));
      }
    }
  };

  const onPointerUp = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    const g = gesture.current;

    if (g.mode === "pinch") {
      if (scale.get() <= 1.01) resetZoom();
      else setZoomed(true);
      // One finger still down: carry on as a pan from here.
      const rest = Array.from(pointers.current.values())[0];
      if (rest) startSingle(rest, null);
      else gesture.current = { mode: "none" };
      return;
    }

    const dx = e.clientX - g.sx;
    const dy = e.clientY - g.sy;
    const dt = Math.max(1, performance.now() - g.t);
    gesture.current = { mode: "none" };

    if (!g.moved) {
      // Tap. Double tap on the image toggles zoom; a tap on the backdrop closes.
      const now = performance.now();
      const lt = lastTap.current;
      if (g.onImage && now - lt.t < 300 && Math.hypot(e.clientX - lt.x, e.clientY - lt.y) < 30) {
        lastTap.current = { t: 0, x: 0, y: 0 };
        if (scale.get() > 1.01) resetZoom();
        else zoomTo(TAP_ZOOM, e.clientX, e.clientY);
        return;
      }
      lastTap.current = { t: now, x: e.clientX, y: e.clientY };
      if (!g.onImage && scale.get() <= 1.01) requestClose();
      return;
    }

    if (g.mode === "swipe") {
      const vx = dx / dt;
      if (g.axis === "x" && count > 1 && (Math.abs(dx) > SWIPE_DISTANCE || Math.abs(vx) > 0.5)) {
        go(dx < 0 ? 1 : -1);
      } else if (g.axis === "y" && (dy > CLOSE_DISTANCE || dy / dt > 0.6)) {
        requestClose();
      } else {
        run(x, 0);
        run(y, 0);
        run(opacity, 1);
      }
    }
  };

  const fade = reduceMotion ? { duration: 0.12 } : { duration: 0.22, ease: [0.2, 0, 0, 1] };
  const btn =
    "inline-flex h-11 w-11 items-center justify-center rounded-full bg-ink/10 text-ink backdrop-blur-md transition-colors duration-ps-fast hover:bg-ink/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ps-cyan)] disabled:opacity-35 disabled:hover:bg-ink/10";

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={title ? `Images of ${title}` : "Product images"}
      onKeyDown={onKeyDown}
      className="on-media fixed inset-0 z-[120] flex flex-col text-ink"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={fade}
    >
      {/* The scrim is dark in both themes so photos read true. */}
      <div className="absolute inset-0" style={{ background: "rgba(8, 7, 12, 0.97)" /* theme-ok */ }} aria-hidden="true" />

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-3 pt-[max(12px,env(safe-area-inset-top))] pb-2 sm:px-5">
        <p className="min-w-0 truncate pl-2 text-ps-body-sm text-ink/70">
          {count > 1 && (
            <span className="mr-3 font-semibold tabular-nums text-ink">
              {index + 1} / {count}
            </span>
          )}
          <span className="hidden sm:inline">{title}</span>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className={btn}
            onClick={() => zoomTo(scale.get() / 1.5)}
            disabled={!zoomed}
            aria-label="Zoom out"
            data-no-press
          >
            <IoRemove size={20} />
          </button>
          <button
            type="button"
            className={btn}
            onClick={() => zoomTo(zoomed ? scale.get() * 1.5 : TAP_ZOOM)}
            aria-label="Zoom in"
            data-no-press
          >
            <IoAdd size={20} />
          </button>
          <button
            ref={closeRef}
            type="button"
            className={btn}
            onClick={requestClose}
            aria-label="Close image viewer"
            data-no-press
          >
            <IoClose size={22} />
          </button>
        </div>
      </div>

      {/* Stage */}
      <div
        ref={stageRef}
        className="relative z-0 flex-1 touch-none select-none overflow-hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <motion.div
          key={current}
          className="absolute inset-0 flex items-center justify-center p-4 sm:p-10"
          initial={
            reduceMotion
              ? { opacity: 0 }
              : enterDir
                ? { opacity: 0, x: enterDir * 48 }
                : { opacity: 0, scale: 0.96 }
          }
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={reduceMotion ? { duration: 0.12 } : { duration: 0.26, ease: [0, 0, 0.2, 1] }}
        >
          {!loaded && (
            <span
              className="absolute h-8 w-8 animate-spin rounded-full border-2 border-ink/25 border-t-ink"
              aria-hidden="true"
            />
          )}
          <motion.img
            ref={imgRef}
            src={current}
            alt={count > 1 ? `${title || "Product"}, image ${index + 1} of ${count}` : title || "Product image"}
            draggable={false}
            onLoad={() => setLoaded(true)}
            className={`max-h-full max-w-full object-contain ${loaded ? "" : "invisible"}`}
            style={{ x, y, scale, opacity, cursor: zoomed ? "grab" : "zoom-in" }}
          />
        </motion.div>

        {count > 1 && (
          <>
            <button
              type="button"
              className={`${btn} absolute left-3 top-1/2 z-10 -translate-y-1/2 sm:left-5 sm:h-12 sm:w-12`}
              onClick={() => go(-1)}
              aria-label="Previous image"
              data-no-press
            >
              <IoChevronBack size={22} />
            </button>
            <button
              type="button"
              className={`${btn} absolute right-3 top-1/2 z-10 -translate-y-1/2 sm:right-5 sm:h-12 sm:w-12`}
              onClick={() => go(1)}
              aria-label="Next image"
              data-no-press
            >
              <IoChevronForward size={22} />
            </button>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {count > 1 && (
        <div className="relative z-10 flex justify-center gap-2 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => {
                if (i === index) return;
                resetZoom(false);
                setEnterDir(i > index ? 1 : -1);
                onIndexChange(i);
              }}
              aria-label={`Show image ${i + 1} of ${count}`}
              aria-current={i === index ? "true" : undefined}
              className={`h-12 w-12 overflow-hidden rounded-lg bg-ink/5 transition duration-ps-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ps-cyan)] ${
                i === index ? "ring-2 ring-ink" : "opacity-55 hover:opacity-90"
              }`}
              data-no-press
            >
              <img src={src} alt="" className="h-full w-full object-contain" draggable={false} />
            </button>
          ))}
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {count > 1 ? `Image ${index + 1} of ${count}` : ""}
      </p>
    </motion.div>
  );
}
