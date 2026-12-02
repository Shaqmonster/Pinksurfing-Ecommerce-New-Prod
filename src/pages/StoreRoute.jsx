import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { authContext } from "../context/authContext";
import { navigationItems } from "../utils/ProfileItems";

// Profile tab that holds the shopper's own store (Profile > Store).
const PROFILE_STORE_TAB = Math.max(
  0,
  navigationItems.findIndex((item) => item.label === "Store")
);

/**
 * /my-store has no page of its own. Signed-in users land on Profile > Store;
 * guests go to sign-in first.
 */
export default function StoreRoute() {
  const { authToken } = useContext(authContext);

  if (!authToken) return <Navigate to="/signin" replace />;
  return <Navigate to="/profile" replace state={{ fromTab: PROFILE_STORE_TAB }} />;
}
