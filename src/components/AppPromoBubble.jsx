import React, { useCallback, useEffect, useId, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { PS_MOTION } from "../lib/motion-tokens";
import { WEB_APP_URL } from "../utils/envUrls";

const KEY = "ps-app-promo";
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;
const SHOW_AFTER_MS = 3000;

/** Pages where a promo would interrupt a task (paying, signing in) or a result screen. */
const QUIET_PREFIXES = [
  "/checkout",
  "/cart",
  "/signin",
  "/signup",
  "/forgotPassword",
  "/auth",
  "/success",
  "/payment_failed",
  "/summary",
  "/identity",
  "/nda-payment-return",
  "/visit-payment-return",
  "/gigs/orders",
];

function isQuietPath(pathname) {
  return QUIET_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Should the bubble be offered at all? Storage failures mean "yes, once per page load". */
function isDue() {
  try {
    // A brand-new account gets its welcome first; one popup at a time.
    if (localStorage.getItem("ps-welcome") === "pending") return false;
    const raw = localStorage.getItem(KEY);
    if (!raw) return true;
    const saved = JSON.parse(raw);
    if (saved?.done) return false;
    return !(saved?.snoozeUntil && Date.now() < saved.snoozeUntil);
  } catch {
    return true;
  }
}

function save(value) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    /* storage unavailable: it simply shows again on the next page load */
  }
}

/**
 * The header logo, plus a one-time speech bubble pointing at it: "network on PinkSurfing", with a link
 * into the web app (app.pinksurfing.com, which the Android and iPhone apps also load). It appears once,
 * a few seconds after the first page; closing it snoozes it for 14 days, opening the app retires it.
 * Non-modal: it never takes focus or blocks the page.
 */
export default function LogoWithAppPromo({ logoSrc, suppressed = false }) {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const titleId = useId();
  const [due, setDue] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isDue()) return undefined;
    const t = window.setTimeout(() => setDue(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(t);
  }, []);

  const open = due && !dismissed && !suppressed && !isQuietPath(pathname);

  const close = useCallback(() => {
    setDismissed(true);
    save({ snoozeUntil: Date.now() + SNOOZE_MS });
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const openApp = () => {
    setDismissed(true);
    save({ done: true });
  };

  return (
    <div className="relative flex-shrink-0">
      <Link to="/" className="block rounded-xl" aria-label="PinkSurfing home">
        <img
          src={logoSrc}
          className={`w-10 h-10 rounded-xl object-cover ring-1 transition-shadow duration-ps-normal ease-ps-standard ${
            open ? "ring-2 ring-ps-primary" : "ring-[var(--ps-brd)]"
          }`}
          alt="PinkSurfing"
        />
      </Link>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="dialog"
            aria-modal="false"
            aria-labelledby={titleId}
            className="absolute left-0 top-full z-50 mt-3 w-[min(320px,calc(100vw-32px))] origin-top-left"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: PS_MOTION.scale.initial, y: -PS_MOTION.distance.small }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              transition: { duration: PS_MOTION.duration.normal, ease: PS_MOTION.easing.enter },
            }}
            exit={{
              opacity: 0,
              ...(reduce ? {} : { scale: PS_MOTION.scale.subtle }),
              transition: { duration: PS_MOTION.duration.fast, ease: PS_MOTION.easing.exit },
            }}
          >
            {/* Caret pointing up at the logo (centred under its 40px width). */}
            <span
              aria-hidden
              className="absolute left-[14px] -top-[6px] h-3 w-3 rotate-45 rounded-[2px] border-l border-t border-ps-border bg-ps-raised"
            />
            <div className="relative rounded-ps-btn border border-ps-border bg-ps-raised p-4 pr-3 text-left shadow-[var(--ps-shadow-2)]">
              <div className="flex items-start gap-3">
                <img src={logoSrc} alt="" className="mt-0.5 h-7 w-7 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p id={titleId} className="text-ps-body font-semibold text-ps-fg">
                    Network on PinkSurfing
                  </p>
                  <p className="mt-1 text-ps-body-sm leading-relaxed text-ps-fg2">
                    Chat, meet and get paid by the people you buy from. Works on the web, Android and iPhone.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className="-mr-1 -mt-2 inline-flex min-h-ps-hit min-w-ps-hit shrink-0 items-center justify-center rounded-full text-ps-fg2 hover:bg-ps-hover hover:text-ps-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ps-focus"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-3 flex items-center gap-2 pl-10">
                <a
                  href={WEB_APP_URL}
                  target="_blank"
                  rel="noopener"
                  onClick={openApp}
                  className="inline-flex min-h-ps-hit items-center justify-center rounded-ps-btn bg-ps-action px-4 text-ps-body-sm font-semibold text-ps-on-action transition-transform duration-ps-instant active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ps-focus focus-visible:ring-offset-2 focus-visible:ring-offset-ps-raised"
                >
                  Open the app
                  <span className="sr-only"> (opens a new tab)</span>
                </a>
                <button
                  type="button"
                  onClick={close}
                  className="inline-flex min-h-ps-hit items-center justify-center rounded-ps-btn px-3 text-ps-body-sm font-medium text-ps-fg2 hover:text-ps-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ps-focus"
                >
                  Not now
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
