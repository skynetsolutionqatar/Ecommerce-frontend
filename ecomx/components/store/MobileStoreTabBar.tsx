"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSlidingRect } from "@/hooks/useSlidingRect";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { useMobileTabBarReveal } from "@/hooks/useMobileTabBarReveal";
import { Home, ShoppingCart, Store, Tag, User } from "lucide-react";
import { ROUTES, shopUrl } from "@/lib/routes";
import { shopDealsUrl } from "@/lib/store/mobile-chrome";
import type { StoreUser } from "@/lib/types";

type TabKey = "home" | "shop" | "deals" | "account" | "cart";

function DealsFab({
  active,
  href,
  onNavigate,
}: {
  active: boolean;
  href: string;
  onNavigate?: () => void;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className="mobile-tab-bar__deals-link relative block shrink-0"
      aria-label="Deals"
      onClick={() => onNavigate?.()}
    >
      <motion.span
        aria-hidden
        className="mobile-tab-bar__deals-ripple absolute inset-0 rounded-full"
        initial={false}
        animate={
          reduceMotion
            ? { opacity: active ? 0.35 : 0, scale: 1 }
            : { opacity: [0, 0.45, 0], scale: [1, 1.45, 1.45] }
        }
        transition={
          reduceMotion
            ? { duration: 0.2 }
            : { duration: 1.7, repeat: Infinity, ease: "linear", times: [0, 0.18, 1] }
        }
      />
      <motion.span
        className="mobile-tab-bar__deals-fab relative flex shrink-0 items-center justify-center rounded-full box-border"
        animate={
          reduceMotion
            ? { y: 0, scaleY: 1, scaleX: 1 }
            : { y: [0, -8, 0, -2, 0], scaleY: [1, 1, 0.92, 1, 1], scaleX: [1, 1, 1.07, 1, 1] }
        }
        transition={
          reduceMotion
            ? { duration: 0.2 }
            : { duration: 1.7, repeat: Infinity, ease: "easeInOut", times: [0, 0.16, 0.3, 0.36, 1] }
        }
      >
        <Tag className="mobile-tab-bar__deals-icon shrink-0" strokeWidth={2.1} aria-hidden />
      </motion.span>
    </Link>
  );
}

function TabItem({
  label,
  active,
  href,
  onClick,
  onNavigate,
  icon,
  badge,
  tabKey,
  registerIcon,
}: {
  label: string;
  active: boolean;
  href?: string;
  onClick?: () => void;
  onNavigate?: () => void;
  icon: ReactNode;
  badge?: number;
  tabKey: TabKey;
  registerIcon: (key: TabKey, el: HTMLSpanElement | null) => void;
}) {
  const inner = (
    <>
      <span
        ref={(el) => registerIcon(tabKey, el)}
        className={`mobile-tab-bar__icon-wrap relative flex items-center justify-center rounded-full transition-colors ${
          active ? "mobile-tab-bar__icon-wrap--active" : "mobile-tab-bar__icon-wrap--idle"
        }`}
      >
        {icon}
        {badge != null && badge > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-0.5 text-[9px] font-black text-white">
            {badge > 9 ? "9+" : badge}
          </span>
        ) : null}
      </span>
      <span
        className={`mobile-tab-bar__label max-w-full truncate leading-tight ${
          active ? "mobile-tab-bar__label--active font-bold" : "mobile-tab-bar__label--idle font-semibold"
        }`}
      >
        {label}
      </span>
    </>
  );

  const className =
    "mobile-tab-bar__item flex min-w-0 flex-1 flex-col items-center justify-center";

  if (href) {
    return (
      <Link
        href={href}
        className={className}
        aria-current={active ? "page" : undefined}
        onClick={() => onNavigate?.()}
      >
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={`${className} border-0 bg-transparent`}>
      {inner}
    </button>
  );
}

export default function MobileStoreTabBar({
  cartCount,
  cartOpen,
  onCartOpen,
  onCartClose,
  user: _user,
  onLoginOpen: _onLoginOpen,
}: {
  cartCount: number;
  cartOpen: boolean;
  onCartOpen: () => void;
  onCartClose: () => void;
  user?: StoreUser | null;
  onLoginOpen: () => void;
}) {
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();
  const reduceMotion = useReducedMotion();
  /** Keep tab bar fixed — auto hide on scroll caused layout jitter on account/shop. */
  const { visible: barVisible } = useMobileTabBarReveal(true);
  const dealsActive = pathname === ROUTES.shop && searchParams.get("deals") === "1";

  const activeTab = (): TabKey => {
    if (cartOpen) return "cart";
    if (dealsActive) return "deals";
    if (pathname === ROUTES.home) return "home";
    if (pathname === ROUTES.shop && !dealsActive) return "shop";
    if (pathname.startsWith(ROUTES.account) || pathname.startsWith(ROUTES.orders)) return "account";
    return "home";
  };

  const active = activeTab();
  const iconRefs = useRef<Partial<Record<TabKey, HTMLSpanElement | null>>>({});
  // Deals has its own raised button: keep the last tab target so the oval fades in place.
  const [slideTab, setSlideTab] = useState<TabKey>(active === "deals" ? "home" : active);
  if (active !== "deals" && active !== slideTab) setSlideTab(active);
  const getTarget = useCallback(() => iconRefs.current[slideTab] ?? null, [slideTab]);
  const { rect, animate } = useSlidingRect(getTarget, slideTab);
  const registerIcon = useCallback((key: TabKey, el: HTMLSpanElement | null) => {
    iconRefs.current[key] = el;
  }, []);
  const showBar = reduceMotion || barVisible;

  const dismissCartOverlay = useCallback(() => {
    if (cartOpen) onCartClose();
  }, [cartOpen, onCartClose]);

  const handleCartTab = useCallback(() => {
    if (cartOpen) onCartClose();
    else onCartOpen();
  }, [cartOpen, onCartClose, onCartOpen]);

  const routeKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const key = `${pathname}?${searchKey}`;
    if (routeKeyRef.current === null) {
      routeKeyRef.current = key;
      return;
    }
    if (routeKeyRef.current !== key) {
      routeKeyRef.current = key;
      onCartClose();
    }
  }, [pathname, searchKey, onCartClose]);

  useEffect(() => {
    const shell = document.querySelector(".store-shell--mobile-web");
    if (!shell) return;
    shell.setAttribute("data-mobile-tab-bar", showBar ? "visible" : "hidden");
    return () => {
      shell.removeAttribute("data-mobile-tab-bar");
    };
  }, [showBar]);

  const iconStroke = (isActive: boolean) => (isActive ? 2 : 1.7);

  return (
    <motion.nav
      aria-label="Store"
      aria-hidden={!showBar}
      initial={false}
      animate={{ opacity: showBar ? 1 : 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="mobile-store-tab-bar pointer-events-none fixed inset-x-0 bottom-0 z-[152] md:hidden"
    >
      <div
        className={`mobile-tab-bar__outer pb-[max(8px,env(safe-area-inset-bottom,0px))] ${
          showBar ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        <div className="mobile-tab-bar__deals-slot pointer-events-none absolute inset-x-0 z-30 flex justify-center">
          <div className="pointer-events-auto">
            <DealsFab active={active === "deals"} href={shopDealsUrl()} onNavigate={dismissCartOverlay} />
          </div>
        </div>
        <div className="mobile-tab-bar__shell relative overflow-visible rounded-full">
          <div className="mobile-tab-bar__row relative flex items-center px-1.5">
            <span
              aria-hidden
              className="mobile-tab-bar__highlight"
              data-animate={animate ? "true" : "false"}
              style={
                rect
                  ? {
                      transform: `translate3d(${rect.x + rect.w / 2 - 28}px, ${rect.y + rect.h / 2 - 19}px, 0)`,
                      opacity: active === "deals" ? 0 : 1,
                    }
                  : { opacity: 0 }
              }
            />
            <TabItem
              label="Home"
              active={active === "home"}
              tabKey="home"
              registerIcon={registerIcon}
              onNavigate={dismissCartOverlay}
              href={ROUTES.home}
              icon={
                <Home
                  className="mobile-tab-bar__icon"
                  strokeWidth={iconStroke(active === "home")}
                />
              }
            />
            <TabItem
              label="Shop"
              active={active === "shop"}
              tabKey="shop"
              registerIcon={registerIcon}
              onNavigate={dismissCartOverlay}
              href={shopUrl()}
              icon={
                <Store
                  className="mobile-tab-bar__icon"
                  strokeWidth={iconStroke(active === "shop")}
                />
              }
            />
            <p
              className="mobile-tab-bar__deals-label flex min-w-[3.25rem] flex-1 items-center justify-center text-center font-extrabold max-[380px]:min-w-[2.75rem]"
            >
              Deals
            </p>
            <TabItem
              label="Account"
              active={active === "account"}
              tabKey="account"
              registerIcon={registerIcon}
              onNavigate={dismissCartOverlay}
              href={ROUTES.account}
              icon={
                <User
                  className="mobile-tab-bar__icon"
                  strokeWidth={iconStroke(active === "account")}
                />
              }
            />
            <TabItem
              label="Cart"
              active={active === "cart"}
              tabKey="cart"
              registerIcon={registerIcon}
              onClick={handleCartTab}
              badge={cartCount}
              icon={
                <ShoppingCart
                  className="mobile-tab-bar__icon"
                  strokeWidth={iconStroke(active === "cart")}
                />
              }
            />
          </div>
        </div>
      </div>
    </motion.nav>
  );
}