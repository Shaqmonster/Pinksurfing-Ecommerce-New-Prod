import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/**
 * Slim buy bar for phones and tablets, shown once the page's own buy buttons have scrolled away.
 * Hidden from md up, where the buy column sits beside the photo and stays in view.
 */
export default function MobileBuyBar({ visible, name, price, label, onAction }) {
  const reduceMotion = useReducedMotion();
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-x-0 bottom-0 z-40 border-t border-ps-border bg-[color-mix(in_srgb,var(--ps-surf)_92%,transparent)] backdrop-blur-xl md:hidden"
          initial={reduceMotion ? { opacity: 0 } : { y: "100%" }}
          animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { y: "100%" }}
          transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
        >
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-6">
            <div className="min-w-0 flex-1">
              <p className="truncate text-ps-body-sm text-ps-meta">{name}</p>
              <p className="text-ps-title-lg font-semibold tabular-nums text-ps-fg">{price}</p>
            </div>
            <button
              type="button"
              onClick={onAction}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-ps-btn bg-ps-primary px-6 text-[0.9375rem] font-semibold text-ps-on-action shadow-[0_10px_24px_-12px_color-mix(in_srgb,var(--ps-primary)_70%,transparent)] transition-colors duration-ps-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ps-focus"
            >
              {label}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
