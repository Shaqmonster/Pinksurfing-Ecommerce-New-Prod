import React, { useContext, useEffect } from "react";
import { Route, Routes, useLocation, Navigate, useParams } from "react-router-dom";
import Home from "./pages/Home";
import Signup from "./pages/Signup";
import Signin from "./pages/Signin";
import GoogleAuthComplete from "./pages/GoogleAuthComplete";
import ProductDetailPage from "./pages/ProductDetailPage";
import "react-toastify/dist/ReactToastify.css";
import Cart from "./components/Cart";
import CartRoute from "./pages/CartRoute";
import StoreRoute from "./pages/StoreRoute";
import Wishlist from "./components/Wishlist";
import { authContext } from "./context/authContext";
import Checkout from "./pages/Checkout";
import Orders from "./components/Orders";
// import CategoriesMobile from "./components/CategoriesMobile";
import SearchPage from "./pages/SearchPage";
import Shop from "./pages/Shop";
import VendorDetailsForm from "./components/VendorDetailsForm";
import ShopByCategory from "./pages/ShopByCategory";
import Filter from "./pages/FilterPage";
import SingleOrderForm from "./components/SingleOrderForm";
import ForgotPassword from "./pages/ForgotPassword";
import SubCategories from "./pages/SubCategories";
import Summary from "./pages/Summary";
import Completion from "./components/Completion";
import OrderConfirm from "./components/OrderConfirm";
import OrderFailed from "./components/OrderFailed";
import ShoppingMallNew from "./pages/ShoppingMallNew";
import { SHOW_CRYPTO_WALLET } from "./config/featureFlags";
const UserOnSiteWallet = SHOW_CRYPTO_WALLET
  ? React.lazy(() => import("./components/UserWallet"))
  : null;
import ProfilePage from "./pages/ProfilePage";
import ShopByStore from "./pages/ShopByStore";
import StoreProducts from "./pages/StoreProducts";
import NotFound from "./pages/404Page";
import ScrollToTop from "./components/ScrollToTop";
import Contact from "./pages/ContactUs";
import Footer from "./components/Footer";
import Header from "./components/Header";
import CategoryProducts from "./pages/CategoryProducts";
import ComingSoon from "./pages/ComingSoon";
import ShoppingMallwithStores from "./pages/ShoppingMallwithStores";
import CreateBidPage from "./pages/CreateBidPage";
import MyBidsPage from "./pages/MyBidsPage";
import BidsLandingPage from "./pages/bids/BidsLandingPage";
import BidsMarketplace from "./pages/bids/BidsMarketplace";
import BidRequestDetail from "./pages/bids/BidRequestDetail";
import MyOffersPage from "./pages/bids/MyOffersPage";
import RequestProductPage from "./pages/requests/RequestProductPage";
import RequestDetailPage from "./pages/requests/RequestDetailPage";

import GigsPage from "./pages/gigs/GigsPage";
import GigDetailPage from "./pages/gigs/GigDetailPage";
import CreateGigPage from "./pages/gigs/CreateGigPage";
import IdentityVerify from "./pages/IdentityVerify";
import MyGigOrders from "./pages/gigs/MyGigOrders";
import GigOrderSuccess from "./pages/gigs/GigOrderSuccess";
import GigOrderCancel from "./pages/gigs/GigOrderCancel";
import GigHubLanding from "./pages/gigs/GigHubLanding";
import GigHubDashboard from "./pages/gigs/GigHubDashboard";
import GigHubSellerDashboard from "./pages/gigs/GigHubSellerDashboard";
import ChatMessagesRedirect from "./pages/gigs/ChatMessagesRedirect";
import GigOrderDetail from "./pages/gigs/GigOrderDetail";
import VisitPaymentReturn from "./pages/VisitPaymentReturn";
import NdaPaymentReturn from "./pages/NdaPaymentReturn";
import MyNdas from "./pages/MyNdas";
import DealsHomePage from "./pages/DealsHomePage";
import OffMarketDealDetail from "./pages/OffMarketDealDetail";
import DealUnlockReturn from "./pages/DealUnlockReturn";
import MyUnlocks from "./pages/MyUnlocks";
import DealSupplySubmit from "./pages/DealSupplySubmit";
import DealsErrorBoundary from "./components/deals/DealsErrorBoundary";

// /bids/requests/:id moved to /gigs/jobs/:id.
function LegacyJobRedirect() {
  const { id } = useParams();
  return <Navigate to={`/gigs/jobs/${id}`} replace />;
}

function App() {
  const {
    isCartOpen,
    openDrawer,
    isWishlistOpen,
    isVendorFormOpen,
    isSingleOrderFormOpen,
    isMobileCategoryOpen,
    authToken,
  } = useContext(authContext);

  const location = useLocation();
  const hideHeaderFooter =
    location.pathname === "/signup" ||
    location.pathname === "/signin" ||
    location.pathname === "/forgotPassword" ||
    location.pathname === "/auth/google/complete";

  // Site footer on public browse surfaces (not auth/checkout/payment returns)
  const hideFooterPaths = [
    "/signup",
    "/signin",
    "/forgotPassword",
    "/auth/google/complete",
    "/checkout",
    "/success",
    "/payment_failed",
    "/completion",
    "/visit-payment-return",
    "/nda-payment-return",
    "/deal-unlock-return",
  ];
  const showFooter = !hideFooterPaths.some(
    (p) => location.pathname === p || location.pathname.startsWith(p + "/")
  );

  return (
    <main>
      <ScrollToTop />
      {!hideHeaderFooter && <Header />}
      <Routes>
        {/* Auth routes — redirect to home if already logged in */}
        <Route path="/signup" element={authToken ? <Navigate to="/" replace /> : <Signup />} />
        <Route path="/signin" element={authToken ? <Navigate to="/" replace /> : <Signin />} />
        <Route path="/auth/google/complete" element={<GoogleAuthComplete />} />
        <Route path="/forgotPassword" element={authToken ? <Navigate to="/" replace /> : <ForgotPassword />} />

        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/" element={<Home />} />
        <Route path="/search" element={<SearchPage />} />
        {/* <Route path="/shoppingMall/:category" element={<ShoppingMallNew />} /> */}
        <Route path="/shoppingMall" element={<ShoppingMallwithStores />} />
        <Route path="/shopByCategory" element={<ShopByCategory />} />
        <Route path="/shopByStore" element={<ShopByStore />} />
        <Route path="/store/:slug" element={<StoreProducts />} />
        <Route path="/subCategories" element={<SubCategories />} />
        <Route path="/category/:slug/:subSlug?" element={<CategoryProducts />} />
        <Route path="/coming-soon" element={<ComingSoon />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/cart" element={<CartRoute />} />
        <Route path="/my-store" element={<StoreRoute />} />
        <Route path="/summary/:orderId" element={<Summary />} />
        <Route
          path="/product/productDetail/:slug"
          element={<ProductDetailPage />}
        />
        <Route path="/visit-payment-return" element={<VisitPaymentReturn />} />
        <Route path="/nda-payment-return" element={<NdaPaymentReturn />} />
        <Route path="/deal-unlock-return" element={<DealUnlockReturn />} />
        <Route
          path="/deals"
          element={
            <DealsErrorBoundary>
              <DealsHomePage />
            </DealsErrorBoundary>
          }
        />
        <Route
          path="/deals/submit/:token"
          element={
            <DealsErrorBoundary>
              <DealSupplySubmit />
            </DealsErrorBoundary>
          }
        />
        <Route
          path="/deals/:slug"
          element={
            <DealsErrorBoundary>
              <OffMarketDealDetail />
            </DealsErrorBoundary>
          }
        />
        <Route
          path="/my-unlocks"
          element={
            <DealsErrorBoundary>
              <MyUnlocks />
            </DealsErrorBoundary>
          }
        />
        <Route path="/my-ndas" element={<MyNdas />} />
        <Route path="/success" element={<OrderConfirm />} />
        <Route path="/payment_failed" element={<OrderFailed />} />
        <Route path="/completion" element={<Completion />} />
        <Route
          path="/userwallet"
          element={
            SHOW_CRYPTO_WALLET && UserOnSiteWallet ? (
              <React.Suspense fallback={null}>
                <UserOnSiteWallet />
              </React.Suspense>
            ) : (
              <Navigate to="/profile" replace />
            )
          }
        />
        <Route path="/contact" element={<Contact />} />
        {/* Bids: product requests (buyer asks for an item, vendors send offers) */}
        <Route path="/request-product" element={<RequestProductPage />} />
        <Route path="/my-bids" element={<MyBidsPage type="product" />} />
        <Route path="/my-bids/:id" element={<RequestDetailPage />} />
        {/* Jobs: freelance work inside GigHub (freelancers send proposals, poster hires) */}
        <Route path="/gigs/jobs" element={<BidsMarketplace />} />
        <Route path="/gigs/jobs/about" element={<BidsLandingPage />} />
        <Route path="/gigs/jobs/post" element={<CreateBidPage />} />
        <Route path="/gigs/jobs/mine" element={<MyBidsPage type="job" />} />
        <Route path="/gigs/jobs/proposals" element={<MyOffersPage />} />
        <Route path="/gigs/jobs/:id" element={<BidRequestDetail />} />
        {/* Old job URLs */}
        <Route path="/create-bid" element={<Navigate to="/gigs/jobs/post" replace />} />
        <Route path="/bids" element={<Navigate to="/gigs/jobs/about" replace />} />
        <Route path="/bids/marketplace" element={<Navigate to="/gigs/jobs" replace />} />
        <Route path="/bids/requests/:id" element={<LegacyJobRedirect />} />
        <Route path="/bids/my-offers" element={<Navigate to="/gigs/jobs/proposals" replace />} />
        {/* GigHub integrated routes */}
        <Route path="/gighub" element={<GigHubLanding />} />
        <Route path="/gighub/dashboard" element={<GigHubDashboard />} />
        <Route path="/gighub/seller" element={<GigHubSellerDashboard />} />
        <Route path="/gighub/messages" element={<ChatMessagesRedirect />} />
        {/* Escrow playground is a private/dev tool — redirect away from public crawl */}
        <Route path="/gighub/escrow" element={<Navigate to="/gighub" replace />} />

        {/* Gigs routes — static paths before dynamic :id */}
        <Route path="/gigs" element={<GigsPage />} />
        <Route path="/identity/verify" element={<IdentityVerify />} />
        <Route path="/gigs/create" element={<CreateGigPage />} />
        <Route path="/gigs/orders" element={<MyGigOrders />} />
        <Route path="/gigs/orders/success" element={<GigOrderSuccess />} />
        <Route path="/gigs/orders/cancel" element={<GigOrderCancel />} />
        <Route path="/gigs/orders/:id" element={<GigOrderDetail />} />
        <Route path="/gigs/:id/:slug" element={<GigDetailPage />} />
        <Route path="/gigs/:id" element={<GigDetailPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {showFooter && <Footer />}
    </main>
  );
}

export default App;
