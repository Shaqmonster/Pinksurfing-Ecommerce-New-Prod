import React, { createContext, useState, useEffect, useRef, useCallback } from "react";
import { useCookies } from "react-cookie";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  clearClientAuthStorage,
  ensureSession,
  fetchCustomerProfile,
  getAccessToken,
  getRefreshToken,
  isSsoLoggedOutGlobally,
  persistAuthSession,
  refreshAccessToken,
  setRuntimeAuthToken,
  signOut,
  startTokenRefreshScheduler,
  syncReactAuthCookies,
  getResolvedAccessToken,
  hasRefreshCapability,
  shouldRefreshAccessToken,
  isSsoTokenMaintenanceUrl,
  AUTH_BOOTSTRAP_TIMEOUT_MS,
} from "../utils/authSession";

import { notify } from "../lib/notify";
export const authContext = createContext();

const Loader = () => (
  <div className="fixed inset-0 flex items-center justify-center bg-ps-bg bg-opacity-50 z-50">
    <img
      src="/loading.svg"
      alt="loading"
      className="w-[50px] h-[50px] sm:w-[70px] sm:h-[70px] object-contain"
    />
  </div>
);

export const AuthProvider = ({ children }) => {
  const [cookies, setCookie] = useCookies(["access_token", "refresh_token"]);
  const navigate = useNavigate();
  const [authToken, setAuthToken] = useState("");
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [currency, setCurrency] = useState("$");
  const [shopHeading, setShopHeading] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [isRatingFormOpen, setIsRatingFormOpen] = useState(false);
  const [openDrawer, setOpenDrawer] = useState(true);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isFirstSearch, setIsFirstSearch] = useState(true);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isMobileCategoryOpen, setIsMobileCategoryOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSingleOrderFormOpen, setIsSingleOrderFormOpen] = useState(false);
  const [singleOrderProduct, setSingleOrderProduct] = useState({});
  const [isVendorFormOpen, setIsVendorFormOpen] = useState(false);
  const [isProfilePopupOpen, setIsProfilePopupOpen] = useState(false);
  const [isAddressFormOpen, setIsAddressFormOpen] = useState(false);
  const [isUserWalletOpen, setIsUserWalletOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [pendingChatConversation, setPendingChatConversation] = useState(null);
  const [pendingChatParticipantEmail, setPendingChatParticipantEmail] = useState(null);

  const profileLoadRef = useRef(null);

  const clearSession = useCallback(() => {
    clearClientAuthStorage(setCookie);
    setRuntimeAuthToken("");
    setAuthToken("");
    setUser(null);
  }, [setCookie]);

  /** Same for email/password and Google: sync SSO → marketplace Customer, then load profile. */
  const hydrateUser = useCallback(async (access) => {
    try {
      const profile = await fetchCustomerProfile(access);
      if (profile?.id) {
        setUser(profile);
        return profile;
      }
    } catch (error) {
      console.error("Profile load failed:", error?.response?.status || error);
    }
    return null;
  }, []);

  const establishSession = useCallback(
    async (access, refresh, { waitForProfile = true } = {}) => {
      if (!access) {
        clearSession();
        return false;
      }

      persistAuthSession(access, refresh);
      syncReactAuthCookies(access, refresh, setCookie);
      setRuntimeAuthToken(access);
      setAuthToken(access);

      if (!profileLoadRef.current) {
        profileLoadRef.current = hydrateUser(access).finally(() => {
          profileLoadRef.current = null;
        });
      }
      // Sign-in flows wait for the profile; app start doesn't (retest N2.5): pages render as
      // soon as the token is known and `user` fills in when the profile arrives.
      if (waitForProfile) await profileLoadRef.current;
      return true;
    },
    [clearSession, hydrateUser, setCookie]
  );

  const login = useCallback(
    async (access, refresh) => establishSession(access, refresh),
    [establishSession]
  );

  const Logout = async () => {
    try {
      const token = getAccessToken() || cookies.access_token;
      await signOut(token, setCookie);
      clearSession();
      notify.success("You’re signed out.");
      navigate("/");
    } catch (error) {
      console.error("Logout error:", error);
      clearSession();
      navigate("/");
    }
  };

  const openChatWithConversation = (conversation) => {
    setPendingChatParticipantEmail(null);
    if (conversation) setPendingChatConversation(conversation);
    setIsChatOpen(true);
  };

  const openChatWithParticipantEmail = (email) => {
    if (!email) return;
    setPendingChatConversation(null);
    setPendingChatParticipantEmail(String(email).trim());
    setIsChatOpen(true);
  };

  const openChatInbox = () => {
    setPendingChatConversation(null);
    setPendingChatParticipantEmail(null);
    setIsChatOpen(true);
  };

  const closeChat = () => {
    setIsChatOpen(false);
    setPendingChatConversation(null);
    setPendingChatParticipantEmail(null);
  };


  useEffect(() => {
    const responseInterceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        const status = error.response?.status;

        // Never retry a failed refresh/logout through refresh: refreshAccessToken() would
        // return the in-flight promise that is awaiting this very request and hang forever.
        if (
          status !== 401 ||
          !originalRequest ||
          originalRequest._retry ||
          originalRequest.skipAuthRefresh ||
          isSsoTokenMaintenanceUrl(originalRequest.url)
        ) {
          return Promise.reject(error);
        }
        originalRequest._retry = true;
        try {
          const newAccess = await refreshAccessToken();
          syncReactAuthCookies(newAccess, getRefreshToken(), setCookie);
          setRuntimeAuthToken(newAccess);
          setAuthToken(newAccess);
          originalRequest.headers = originalRequest.headers ?? {};
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          return axios(originalRequest);
        } catch {
          clearSession();
          return Promise.reject(error);
        }
      }
    );

    return () => {
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, [clearSession, setCookie]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        if (isSsoLoggedOutGlobally()) {
          if (!cancelled) clearSession();
          return;
        }
        // Safety net: never leave the app on the start-up loader, whatever the auth calls do.
        let timeoutId;
        const session = await Promise.race([
          ensureSession(),
          new Promise((resolve) => {
            timeoutId = setTimeout(() => {
              console.warn("Auth bootstrap timed out; continuing as guest.");
              resolve(null);
            }, AUTH_BOOTSTRAP_TIMEOUT_MS);
          }),
        ]).finally(() => clearTimeout(timeoutId));
        if (cancelled) return;
        if (session?.access) {
          await establishSession(session.access, session.refresh, { waitForProfile: false });
        }
      } catch (error) {
        console.error("Auth bootstrap failed:", error);
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) setAuthReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [clearSession, establishSession]);

  useEffect(() => {
    if (!authReady) return undefined;

    const applyRefreshedAccess = (access) => {
      if (!access) return;
      syncReactAuthCookies(access, getRefreshToken(), setCookie);
      setRuntimeAuthToken(access);
      setAuthToken(access);
    };

    return startTokenRefreshScheduler(applyRefreshedAccess);
  }, [authReady, setCookie]);

  useEffect(() => {
    if (!authReady) return undefined;

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (isSsoLoggedOutGlobally()) {
        if (authToken) clearSession();
        return;
      }

      const token = getResolvedAccessToken();
      if (token && !shouldRefreshAccessToken(token)) {
        if (!authToken) {
          void establishSession(token, getRefreshToken() || undefined);
        }
        return;
      }

      if (!token && !hasRefreshCapability()) return;

      void (async () => {
        try {
          const newAccess = await refreshAccessToken();
          await establishSession(newAccess, getRefreshToken() || undefined);
        } catch {
          if (authToken) clearSession();
        }
      })();
    };

    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [authReady, authToken, clearSession, establishSession]);

  if (!authReady) {
    return <Loader />;
  }

  return (
    <authContext.Provider
      value={{
        authToken,
        authReady,
        isAuthenticated: Boolean(authToken),
        setAuthToken,
        login,
        openDrawer,
        currency,
        setCurrency,
        setOpenDrawer,
        isFirstSearch,
        setIsFirstSearch,
        category,
        setCategory,
        user,
        setUser,
        search,
        setSearch,
        shopHeading,
        setShopHeading,
        isRatingFormOpen,
        setIsRatingFormOpen,
        isVendorFormOpen,
        setIsVendorFormOpen,
        isProfilePopupOpen,
        setIsProfilePopupOpen,
        isCartOpen,
        setIsCartOpen,
        isWishlistOpen,
        setIsWishlistOpen,
        setIsUserWalletOpen,
        isAddressFormOpen,
        setIsAddressFormOpen,
        isProfileOpen,
        setIsProfileOpen,
        isMobileCategoryOpen,
        setIsMobileCategoryOpen,
        isOrdersOpen,
        setIsOrdersOpen,
        isSingleOrderFormOpen,
        setIsSingleOrderFormOpen,
        singleOrderProduct,
        setSingleOrderProduct,
        Logout,
        isChatOpen,
        setIsChatOpen,
        pendingChatConversation,
        setPendingChatConversation,
        pendingChatParticipantEmail,
        setPendingChatParticipantEmail,
        openChatWithConversation,
        openChatWithParticipantEmail,
        openChatInbox,
        closeChat,
      }}
    >
      {children}
    </authContext.Provider>
  );
};
