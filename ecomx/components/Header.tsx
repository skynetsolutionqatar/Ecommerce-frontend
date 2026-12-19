"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Truck, Lock, ShieldCheck, Headphones } from "lucide-react";
import * as Icons from "./Icons";
import type { CartItem, WishlistItem, StoreUser } from "@/lib/types";
import Avatar from "./Avatar";
import BrandLogo from "./BrandLogo";
import StoreAccountMenu from "@/components/store/StoreAccountMenu";
import { useClientTheme } from "./ThemeProvider";
import { Colors, type, tw } from "@/lib/theme";
import { ADMIN_ROUTES, canAccessAdminPanel } from "@/lib/config";
import { ROUTES } from "@/lib/routes";
import {
  shouldHideHeaderOnAccount,
  shouldHideStoreHeaderOnMobile,
} from "@/lib/store/mobile-chrome";
import { useAuthStore } from "@/store/auth.store";
import { usePublicDeliverySettings } from "@/hooks/useDeliverySettings";
import { getDeliveryPromoText } from "@/lib/store/delivery-promo";
import { useCategories, STORE_CATEGORY_QUERY } from "@/hooks/useCategories";
import { CategoryIcons, resolveCategoryIcon } from "@/lib/store/category-icons";
import type { ApiCategory } from "@/types/category.types";

interface HeaderProps {
  cart: CartItem[];
  wishlist: WishlistItem[];
  onCartOpen: () => void;
  onWishlistOpen: () => void;
  onSearchOpen: () => void;
  onLoginOpen: () => void;
  /** Optional — defaults to `onLoginOpen` (desktop modal handles register). */
  onRegisterOpen?: () => void;
  onLogout?: () => void;
  user?: StoreUser | null;
  onCategorySelect?: (category: ApiCategory) => void;
}

const CATEGORY_STRIP_HEIGHT = 56;
const CATEGORY_STRIP_COMPACT_HEIGHT = 34;
const SCROLL_TOP_THRESHOLD = 24;
const SCROLL_DIRECTION_DELTA = 16;

const MOBILE_NAV_LINKS = [
  { label: "Products", href: ROUTES.shop },
  { label: "Solutions", href: ROUTES.shop },
  { label: "Deals", href: ROUTES.shop },
  { label: "Support", href: ROUTES.shop },
  { label: "Orders", href: ROUTES.orders },
];

const mobileCategoryChipClass =
  "flex w-full min-w-0 flex-col items-center gap-0.5 rounded-lg border border-gray-200 bg-white px-1 py-1.5 text-center text-[10px] font-medium leading-tight text-gray-700";

export default function Header({
  cart,
  wishlist,
  onCartOpen,
  onWishlistOpen,
  onSearchOpen,
  onLoginOpen,
  onRegisterOpen,
  onLogout,
  user,
  onCategorySelect,
}: HeaderProps) {
  const handleRegisterOpen = onRegisterOpen ?? onLoginOpen;
  const router = useRouter();
  const pathname = usePathname() ?? ROUTES.home;
  const hideOnMobileHome = shouldHideStoreHeaderOnMobile(pathname);
  const hideOnAccount = shouldHideHeaderOnAccount(pathname);
  const headerVisibilityClass = hideOnAccount
    ? "max-lg:hidden"
    : hideOnMobileHome
    ? "max-md:hidden"
    : "";
  const authRole = useAuthStore((s) => s.user?.role);
  const showAdminPanel = canAccessAdminPanel(authRole);
  const { client } = useClientTheme();
  const { data: deliverySettings } = usePublicDeliverySettings();
  const deliveryPromoText = getDeliveryPromoText(deliverySettings);
  const { data } = useCategories(STORE_CATEGORY_QUERY);
  const categories = data?.categories ?? [];

  const goTo = (href: string) => router.push(href);

  const categoriesLoading = !data;
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  /** Desktop category strip: expanded (icon + label) vs compact (labels only on scroll down). */
  const [catStripExpanded, setCatStripExpanded] = useState(true);
  const [hintIdx, setHintIdx] = useState(0);
  const [visible, setVisible] = useState(true);
  const [catDropOpen, setCatDropOpen] = useState(false);
  const lastScrollY = useRef(0);
  const swapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const searchHints = useMemo(
    () =>
      categories.length > 0
        ? categories.map((c) => c.name)
        : ["products", "brands"],
    [categories]
  );

  const handleCategoryClick = (category: ApiCategory) => {
    if (onCategorySelect) {
      onCategorySelect(category);
    } else {
      goTo(`${ROUTES.shop}?category=${encodeURIComponent(category._id)}`);
    }
    setCatDropOpen(false);
    setMobileOpen(false);
  };

  useEffect(() => {
    if (searchHints.length === 0) return;
    const interval = setInterval(() => {
      setVisible(false);
      swapTimerRef.current = setTimeout(() => {
        setHintIdx((i) => (i + 1) % searchHints.length);
        setVisible(true);
      }, 550);
    }, 2500);
    return () => {
      clearInterval(interval);
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
    };
  }, [searchHints.length]);

  useEffect(() => {
    const node = headerRef.current;
    if (!node) return;

    const syncHeaderHeight = () => {
      requestAnimationFrame(() => {
        document.documentElement.style.setProperty(
          "--header-height",
          `${Math.ceil(node.getBoundingClientRect().height)}px`
        );
      });
    };

    syncHeaderHeight();
    const observer = new ResizeObserver(syncHeaderHeight);
    observer.observe(node);
    window.addEventListener("resize", syncHeaderHeight);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncHeaderHeight);
    };
  }, []);

  useEffect(() => {
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const nearBottom =
        y + window.innerHeight >= document.documentElement.scrollHeight - 100;

      if (y <= SCROLL_TOP_THRESHOLD) {
        setScrolled(false);
        setCatStripExpanded(true);
      } else {
        setScrolled(true);
        if (!nearBottom) {
          const delta = y - lastScrollY.current;
          if (delta > SCROLL_DIRECTION_DELTA) {
            setCatStripExpanded(false);
          } else if (delta < -SCROLL_DIRECTION_DELTA) {
            setCatStripExpanded(true);
          }
        }
      }
      lastScrollY.current = y;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("overflow-hidden", mobileOpen);
    return () => document.body.classList.remove("overflow-hidden");
  }, [mobileOpen]);

  return (
    <>
      <div
        ref={headerRef}
        className={`fixed left-0 right-0 top-0 z-[150] ${headerVisibilityClass}`}
      >
        {/* ── Top Promo Bar ── */}
        <div
          className="hidden overflow-hidden py-1 md:block"
          style={{ background: `${Colors.base_color}` }}
        >
          <div
            className={`${tw.storeContainer} flex flex-nowrap items-center justify-between gap-2`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-4 text-[11px] text-white/85 md:gap-5 md:text-[11px] sm:text-[12px]">
              <span className="flex min-w-0 items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate whitespace-nowrap">
                  {deliveryPromoText}
                </span>
              </span>
              <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                Secure Payments
              </span>
              <span className="hidden shrink-0 items-center gap-1.5 md:flex">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                Official Warranty
              </span>
              <span className="hidden shrink-0 items-center gap-1.5 lg:flex">
                <Headphones className="h-3.5 w-3.5 shrink-0" />
                Expert Support
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[10px] text-white/85 sm:gap-3 sm:text-[12px] md:text-[11px]">
              <button
                type="button"
                className="flex items-center gap-0.5 border-0 bg-transparent cursor-pointer transition-colors hover:text-white sm:gap-1"
              >
                English ▾
              </button>
              <span
                className="hidden text-white/85 min-[360px]:inline"
                aria-hidden
              >
                |
              </span>
              <button
                type="button"
                className="flex items-center gap-0.5 border-0 bg-transparent cursor-pointer transition-colors hover:text-white sm:gap-1"
              >
                QAR ▾
              </button>
            </div>
          </div>
        </div>

        {/* ── Main Header ── */}
        <div
          className="border-b border-gray-200 bg-white"
          style={{
            boxShadow: scrolled
              ? "0 2px 12px rgba(0,0,0,0.08)"
              : "0 1px 3px rgba(0,0,0,0.04)",
          }}
        >
          <div
            className={`${tw.storeContainer} flex min-w-0 items-center gap-1.5 py-1.5 sm:gap-3 md:gap-4`}
          >
            <motion.button
              type="button"
              onClick={() => goTo(ROUTES.home)}
              className="flex shrink-0 cursor-pointer items-center border-0 bg-transparent p-0"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
            >
              <span className="sm:hidden">
                <BrandLogo
                  height={36}
                  priority
                  alt={client.name}
                  imgClassName="max-w-[78px]"
                />
              </span>
              <span className="hidden sm:inline-flex">
                <BrandLogo
                  height={68}
                  priority
                  alt={client.name}
                  imgClassName="max-w-[200px]"
                />
              </span>
            </motion.button>

            {/* All Categories Dropdown */}
            <div className="relative hidden shrink-0 md:block">
              <motion.button
                type="button"
                onClick={() => setCatDropOpen((v) => !v)}
                className="flex items-center gap-2 rounded-md px-3 py-2 font-label text-[12.5px] font-semibold text-white whitespace-nowrap"
                style={{ background: `${Colors.base_color}` }}
                whileHover={{ background: "#334155" }}
                whileTap={{ scale: 0.97 }}
              >
                <Icons.Menu />
                All Categories
                <motion.span
                  animate={{ rotate: catDropOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Icons.ChevronDown />
                </motion.span>
              </motion.button>
              <AnimatePresence>
                {catDropOpen && (
                  <motion.div
                    className="absolute top-full left-0 z-50 mt-1 max-h-[360px] w-[220px] overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-2xl"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.16 }}
                    onMouseLeave={() => setCatDropOpen(false)}
                  >
                    {categoriesLoading ? (
                      <p className="px-4 py-3 text-[12px] text-gray-400">
                        Loading...
                      </p>
                    ) : categories.length > 0 ? (
                      categories.map((cat) => (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() => handleCategoryClick(cat)}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[12.5px] font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-0 bg-transparent cursor-pointer transition-colors"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center text-gray-500">
                            {resolveCategoryIcon(cat.name)}
                          </span>
                          {cat.name}
                        </button>
                      ))
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          goTo(ROUTES.shop);
                          setCatDropOpen(false);
                        }}
                        className="flex w-full px-4 py-2.5 text-left text-[12.5px] font-medium text-gray-700 hover:bg-blue-50 border-0 bg-transparent cursor-pointer"
                      >
                        Browse all products
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Search */}
            <motion.button
              type="button"
              onClick={onSearchOpen}
              className="flex h-8 min-w-0 flex-1 items-center gap-1 overflow-hidden rounded-md border border-gray-200 bg-white px-1.5 text-left transition-all hover:border-blue-400 hover:ring-1 hover:ring-blue-400 cursor-text sm:h-auto sm:gap-2 sm:px-3 sm:py-2"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-white sm:h-9 sm:w-10 sm:rounded-md [&_svg]:h-3.5 [&_svg]:w-3.5 sm:[&_svg]:h-5 sm:[&_svg]:w-5"
                style={{ background: `${Colors.base_color}` }}
              >
                <Icons.Search />
              </span>
              <span className="hidden min-w-0 flex-1 items-center text-[12.5px] text-gray-400 min-[400px]:flex sm:flex">
                <span className="shrink-0 max-sm:hidden sm:inline">
                  Search for{" "}
                </span>
                <span
                  className="ml-0.5 inline-block truncate font-medium text-gray-500 transition-opacity duration-500 sm:ml-1"
                  style={{ opacity: visible ? 1 : 0 }}
                >
                  {searchHints[hintIdx]}
                </span>
                <span className="shrink-0 max-sm:hidden sm:inline">...</span>
              </span>
              <span className="min-w-0 flex-1 truncate text-[11px] text-gray-400 min-[400px]:hidden sm:hidden">
                Search
              </span>
            </motion.button>

            <div className="hidden shrink-0 md:block">
              <StoreAccountMenu
                user={user}
                wishlistCount={wishlist.length}
                onLoginOpen={onLoginOpen}
                onRegisterOpen={handleRegisterOpen}
                onLogout={onLogout}
                onWishlistOpen={onWishlistOpen}
              />
            </div>

            <motion.button
              type="button"
              onClick={onCartOpen}
              className="relative hidden h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-md border border-gray-200 bg-transparent font-label text-[12px] font-medium text-gray-700 hover:bg-gray-50 transition-all md:flex md:h-auto md:w-auto md:px-3 md:py-2 [&_svg]:h-[18px] [&_svg]:w-[18px] md:[&_svg]:h-5 md:[&_svg]:w-5"
              whileTap={{ scale: 0.97 }}
              aria-label={`Cart${cartCount > 0 ? `, ${cartCount} items` : ""}`}
            >
              <Icons.Bag />
              <span className="hidden lg:inline">Cart</span>
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-black text-white sm:-right-1.5 sm:-top-1.5 sm:h-4 sm:w-4"
                  >
                    {cartCount > 9 ? "9+" : cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>

        {/* ── Category icon strip ── */}
        <motion.div
          className="hidden overflow-hidden border-b border-gray-200 bg-white md:block"
          initial={false}
          animate={{
            height: catStripExpanded
              ? CATEGORY_STRIP_HEIGHT
              : CATEGORY_STRIP_COMPACT_HEIGHT,
          }}
          transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
        >
          <div
            className={`${tw.storeContainer} w-full min-w-0 overflow-x-auto overscroll-x-contain ${tw.scrollbarHide}`}
          >
            <div
              className={`flex w-max min-w-full items-center scroll-smooth sm:gap-3 md:gap-4 lg:gap-5 ${
                catStripExpanded ? "items-stretch gap-2 py-1.5" : "gap-1 py-0.5"
              }`}
            >
              {categoriesLoading ? (
                <span className="col-span-full px-3 py-2 text-[11px] text-gray-400">
                  Loading categories...
                </span>
              ) : categories.length > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => goTo(ROUTES.shop)}
                    className={`group flex shrink-0 items-center justify-center border-0 bg-transparent cursor-pointer transition-transform hover:-translate-y-px active:scale-95 ${
                      catStripExpanded
                        ? "w-[4.75rem] flex-col gap-0.5 px-1 py-1 sm:w-[5.25rem]"
                        : "rounded-md px-2.5 py-1"
                    }`}
                  >
                    <span
                      className={`flex shrink-0 items-center justify-center text-gray-600 transition-all duration-200 group-hover:text-blue-600 ${
                        catStripExpanded
                          ? "h-6 w-6 md:h-5 md:w-5"
                          : "h-0 w-0 overflow-hidden opacity-0"
                      }`}
                    >
                      {CategoryIcons.More}
                    </span>
                    <span
                      className={`min-w-0 truncate font-label font-medium text-gray-600 transition-colors group-hover:text-blue-600 ${
                        catStripExpanded
                          ? "w-full text-center text-[11px] leading-tight md:text-[9px]"
                          : "max-w-[7.5rem] text-[11px] leading-none md:text-[10px]"
                      }`}
                    >
                      All Categories
                    </span>
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => handleCategoryClick(cat)}
                      className={`group flex shrink-0 items-center justify-center border-0 bg-transparent cursor-pointer transition-[transform,max-height,opacity] hover:-translate-y-px active:scale-95 ${
                        catStripExpanded
                          ? "w-[4.75rem] flex-col gap-0.5 px-1 py-1 sm:w-[5.25rem]"
                          : "rounded-md px-2.5 py-1"
                      }`}
                    >
                      <span
                        className={`flex shrink-0 items-center justify-center text-gray-600 transition-all duration-200 group-hover:text-blue-600 ${
                          catStripExpanded
                            ? "h-6 w-6 md:h-5 md:w-5"
                            : "h-0 w-0 overflow-hidden opacity-0"
                        }`}
                      >
                        {resolveCategoryIcon(cat.name)}
                      </span>
                      <span
                        className={`min-w-0 truncate font-label font-medium text-gray-600 transition-colors group-hover:text-blue-600 ${
                          catStripExpanded
                            ? "w-full text-center text-[11px] leading-tight md:text-[9px]"
                            : "max-w-[7.5rem] text-[11px] leading-none md:text-[10px]"
                        }`}
                      >
                        {cat.name}
                      </span>
                    </button>
                  ))}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => goTo(ROUTES.shop)}
                  className="group col-span-full flex w-full flex-col items-center gap-0.5 border-0 bg-transparent px-1 py-1 cursor-pointer"
                >
                  <span className="flex h-6 w-6 md:h-5 md:w-5 items-center justify-center text-gray-600">
                    {CategoryIcons.More}
                  </span>
                  <span className="font-label text-[11px] md:text-[9px] text-gray-600">
                    Shop All
                  </span>
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── Mobile Drawer ── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-[300] bg-black/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              className="fixed bottom-0 left-0 top-0 z-[310] flex w-[min(300px,85vw)] flex-col overflow-y-auto bg-white"
              style={{
                boxShadow: "4px 0 40px rgba(0,0,0,0.18)",
                borderRadius: "0 24px 24px 0",
              }}
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
            >
              <div
                className="flex items-center justify-between px-5 py-4"
                style={{ background: "#0f172a" }}
              >
                <button
                  type="button"
                  onClick={() => {
                    goTo(ROUTES.home);
                    setMobileOpen(false);
                  }}
                  className="border-0 bg-transparent p-0 text-left cursor-pointer"
                >
                  <BrandLogo
                    height={40}
                    variant="footer"
                    alt={client.name}
                    imgClassName="max-w-[160px] object-left"
                  />
                </button>
                <motion.button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/15 text-white"
                  whileTap={{ scale: 0.9 }}
                >
                  <Icons.X />
                </motion.button>
              </div>

              {categories.length > 0 && (
                <div className="border-b border-gray-100 p-3">
                  <p
                    className={`mb-1.5 px-0.5 ${type.eyebrow} text-[10px] text-gray-400`}
                  >
                    CATEGORIES
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {categories.map((cat) => (
                      <button
                        key={cat._id}
                        type="button"
                        onClick={() => handleCategoryClick(cat)}
                        className={mobileCategoryChipClass}
                      >
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center text-gray-500 [&_svg]:h-3.5 [&_svg]:w-3.5">
                          {resolveCategoryIcon(cat.name)}
                        </span>
                        <span className="line-clamp-2 w-full min-w-0">
                          {cat.name}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        goTo(ROUTES.shop);
                        setMobileOpen(false);
                      }}
                      className="col-span-3 flex w-full min-w-0 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-[10px] font-medium text-gray-700"
                    >
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center text-gray-500 [&_svg]:h-3.5 [&_svg]:w-3.5">
                        {CategoryIcons.More}
                      </span>
                      <span className="truncate">More Categories</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="border-b border-gray-100 p-4 md:hidden">
                <button
                  type="button"
                  onClick={() => {
                    onCartOpen();
                    setMobileOpen(false);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-800"
                >
                  <Icons.Bag />
                  Cart
                  {cartCount > 0 ? ` (${cartCount})` : ""}
                </button>
              </div>

              <nav className="flex-1 p-4">
                <p
                  className={`mb-2 px-1 ${type.eyebrow} text-[11px] text-gray-400`}
                >
                  NAVIGATION
                </p>
                {MOBILE_NAV_LINKS.map((item) => (
                  <motion.button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      goTo(item.href);
                      setMobileOpen(false);
                    }}
                    className="mb-1 flex w-full items-center justify-between rounded-2xl border border-transparent px-4 py-3 text-left font-label text-[14px] font-semibold text-gray-800"
                    whileHover={{
                      background: "#f3f4f6",
                      borderColor: "#e5e7eb",
                    }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {item.label}
                    <span className="text-gray-500 text-sm">›</span>
                  </motion.button>
                ))}
              </nav>

              <div className="border-t border-gray-100 p-4 pb-8">
                {user ? (
                  <>
                    <div className="mb-3 flex items-center gap-3 rounded-2xl border border-gray-200 bg-[#f0f5ff] p-3">
                      <Avatar
                        name={user.name}
                        size={40}
                        imageUrl={user.avatarUrl}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-label text-[13px] font-bold text-gray-900">
                          {user.name}
                        </div>
                        <div className="truncate font-label text-[12px] md:text-[10.5px] text-gray-500">
                          {user.email}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onWishlistOpen();
                        setMobileOpen(false);
                      }}
                      className="mb-1 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold text-gray-800 hover:bg-gray-50"
                    >
                      <span className="flex items-center gap-2">
                        <Icons.Heart filled={wishlist.length > 0} />
                        My Wishlist
                        {wishlist.length > 0 ? (
                          <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {wishlist.length > 9 ? "9+" : wishlist.length}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-gray-400">›</span>
                    </button>
                    {[
                      { label: "My Profile", href: ROUTES.account },
                      { label: "My Orders", href: ROUTES.orders },
                      {
                        label: "My Addresses",
                        href: `${ROUTES.account}?section=addresses`,
                      },
                      {
                        label: "Change Password",
                        href: `${ROUTES.account}?section=password`,
                      },
                    ].map((item) => (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => {
                          goTo(item.href);
                          setMobileOpen(false);
                        }}
                        className="mb-1 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold text-gray-800 hover:bg-gray-50"
                      >
                        {item.label}
                        <span className="text-gray-400">›</span>
                      </button>
                    ))}
                    {showAdminPanel ? (
                      <button
                        type="button"
                        onClick={() => {
                          goTo(ADMIN_ROUTES.dashboard);
                          setMobileOpen(false);
                        }}
                        className="mb-1 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold hover:bg-gray-50"
                        style={{ color: Colors.base_color }}
                      >
                        Admin panel
                        <span className="text-gray-400">›</span>
                      </button>
                    ) : null}
                    <motion.button
                      type="button"
                      onClick={() => {
                        onLogout?.();
                        setMobileOpen(false);
                      }}
                      className="mt-2 w-full rounded-xl border border-red-200 py-2.5 font-label text-[13px] font-bold text-red-600"
                      whileTap={{ scale: 0.98 }}
                    >
                      Logout
                    </motion.button>
                  </>
                ) : (
                  <div className="flex flex-col gap-2">
                    <motion.button
                      type="button"
                      onClick={() => {
                        onLoginOpen();
                        setMobileOpen(false);
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 font-label text-[13.5px] font-bold text-white shadow"
                      style={{ background: "#0f172a" }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <Icons.LogIn /> Sign in
                    </motion.button>
                    <motion.button
                      type="button"
                      onClick={() => {
                        handleRegisterOpen();
                        setMobileOpen(false);
                      }}
                      className="flex w-full items-center justify-center rounded-2xl border border-gray-300 py-3 font-label text-[13px] font-semibold text-gray-800"
                      whileTap={{ scale: 0.97 }}
                    >
                      Create account
                    </motion.button>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
