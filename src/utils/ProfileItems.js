import { SHOW_CRYPTO_WALLET } from "../config/featureFlags";

/**
 * Outline icons in brand colours, inlined as SVG so they render in both themes.
 * (The old white CDN PNGs vanished on the light theme.)
 * Colours are picked for at least 3:1 contrast on both the light and dark sidebar.
 */
const VIOLET = "#8b5cf6"; // theme-ok: readable on both sidebars
const PINK = "#e11d74"; // theme-ok: readable on both sidebars

const svgIcon = (color, body) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='${color}' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${body}</svg>`
  );

const ICONS = {
  profile: svgIcon(
    VIOLET,
    "<path d='M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2'/><circle cx='12' cy='7' r='4'/>"
  ),
  addresses: svgIcon(
    PINK,
    "<path d='M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'/><circle cx='12' cy='10' r='3'/>"
  ),
  cart: svgIcon(
    VIOLET,
    "<circle cx='8' cy='21' r='1'/><circle cx='19' cy='21' r='1'/><path d='M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12'/>"
  ),
  wishlist: svgIcon(
    PINK,
    "<path d='M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z'/>"
  ),
  store: svgIcon(
    VIOLET,
    "<path d='M3 9l1.5-5h15L21 9'/><path d='M3 9h18v1a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z'/><path d='M5 12.5V21h14v-8.5'/><path d='M10 21v-5h4v5'/>"
  ),
  orders: svgIcon(
    VIOLET,
    "<path d='M16.5 9.4 7.55 4.24'/><path d='M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z'/><polyline points='3.29 7 12 12 20.71 7'/><line x1='12' y1='22' x2='12' y2='12'/>"
  ),
  wallet: svgIcon(
    VIOLET,
    "<path d='M20 7H5a2 2 0 0 1 0-4h14v4'/><path d='M3 5v14a2 2 0 0 0 2 2h16V7'/><path d='M16 14h.01'/>"
  ),
  bids: svgIcon(
    VIOLET,
    "<path d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/><polyline points='14 2 14 8 20 8'/><line x1='16' y1='13' x2='8' y2='13'/><line x1='16' y1='17' x2='8' y2='17'/>"
  ),
  jobs: svgIcon(
    VIOLET,
    "<path d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/><polyline points='14 2 14 8 20 8'/><path d='M12 18v-6'/><path d='M9 15h6'/>"
  ),
  proposals: svgIcon(VIOLET, "<path d='M22 2 11 13'/><path d='M22 2 15 22l-4-9-9-4 20-7z'/>"),
  ndas: svgIcon(
    VIOLET,
    "<path d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/><polyline points='14 2 14 8 20 8'/><path d='M10 12h4'/><path d='M12 10v4'/><path d='M9 16h6'/>"
  ),
  unlocks: svgIcon(
    PINK,
    "<rect x='3' y='11' width='18' height='11' rx='2' ry='2'/><path d='M7 11V7a5 5 0 0 1 10 0v4'/>"
  ),
};

const ALL_NAVIGATION_ITEMS = [
  {
    icon: ICONS.profile,
    label: "Profile",
    altText: "Profile icon"
  },
  {
    icon: ICONS.addresses,
    label: "Addresses",
    altText: "Saved addresses icon"
  },
  {
    icon: ICONS.cart,
    label: "Shopping Cart",
    altText: "Shopping Cart icon"
  },
  {
    icon: ICONS.wishlist,
    label: "Wishlist",
    altText: "Wishlist icon"
  },
  {
    icon: ICONS.store,
    label: "Store",
    altText: "My Store"
  },
  {
    icon: ICONS.orders,
    label: "Orders",
    isActive: true,
    altText: "My Order icon"
  },

  {
    icon: ICONS.wallet,
    label: "Wallet",
    altText: "My Wallet icon",
    feature: "cryptoWallet",
  },
  {
    icon: ICONS.bids,
    label: "My Bids",
    altText: "Products you requested and vendors' offers",
    route: "/my-bids"
  },
  {
    icon: ICONS.jobs,
    label: "My Jobs",
    altText: "GigHub jobs you posted and freelancers' proposals",
    route: "/gigs/jobs/mine"
  },
  {
    icon: ICONS.proposals,
    label: "My Proposals",
    altText: "Proposals you sent on GigHub jobs",
    route: "/gigs/jobs/proposals"
  }
];

/** Visible profile nav — Wallet stays in source, gated by SHOW_CRYPTO_WALLET. */
export const navigationItems = ALL_NAVIGATION_ITEMS.filter(
  (item) => item.feature !== "cryptoWallet" || SHOW_CRYPTO_WALLET
);

/** Appended in sidebar/header only when buyer has NDAs (route nav — does not shift profile tab indices). */
export const myNdasNavigationItem = {
  icon: ICONS.ndas,
  label: "Business Financials Requests",
  altText: "Business financials you unlocked by signing an NDA",
  route: "/my-ndas",
};

/** Always available — off-market deal unlocks (distinct from Business Financials / NDAs). */
export const myUnlocksNavigationItem = {
  icon: ICONS.unlocks,
  label: "Off-Market Unlocks",
  altText: "Off-market real estate deals you unlocked",
  route: "/my-unlocks",
};
