/**
 * Central place for environment-aware URLs.
 * Set VITE_ENV=production in .env for the live deployment.
 */
const isProd = import.meta.env.VITE_ENV === "production";

/** Pinksurfing customer storefront base URL */
export const STOREFRONT_BASE = isProd
  ? "https://pinksurfing.com"
  : "https://dev.pinksurfing.com";

/** Pinksurfing vendor portal base URL */
export const VENDOR_PORTAL_BASE = isProd
  ? "https://vendors.pinksurfing.com"
  : "https://dev-vendors.pinksurfing.com";

/** Build a store link for a given slug */
export const storeUrl = (slug) => `${STOREFRONT_BASE}/store/${slug}`;

/**
 * The PinkSurfing chat app on the web. The Android and iPhone apps load this same address, so one link
 * reaches everyone until the native store listings ship.
 */
export const WEB_APP_URL = "https://app.pinksurfing.com";

/** Store listings for the native apps. Empty until they ship; fill in { label, href } entries then. */
export const APP_STORE_LINKS = [];
