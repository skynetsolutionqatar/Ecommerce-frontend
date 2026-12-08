"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AdminMenuItem } from "@/components/admin/utils/SideSection";
import { ADMIN_ROUTES } from "@/lib/config";
import { useAdminMenuSections } from "@/hooks/useAdminMenuSections";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui.store";

type SidebarProps = {
  mobile?: boolean;
  onNavigate?: () => void;
};

const EXPANDED_CLASS = "w-[15.5rem]";
const COLLAPSED_CLASS = "w-[4.25rem]";

const ACTIVE_NAV =
  "bg-gradient-to-br from-[#0a255d] via-[#0f3068] to-[#163a7a] text-white shadow-[0_10px_24px_rgba(10,37,93,0.32)] dark:from-[#0d3278] dark:via-[#0a255d] dark:to-[#061a3d]";
const INACTIVE_NAV =
  "text-muted-foreground hover:bg-muted/80 hover:text-foreground dark:hover:bg-white/[0.06]";

function SidebarLabel({
  show,
  children,
  className,
}: {
  show: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "admin-sidebar-label inline-block max-w-[10.5rem] overflow-hidden whitespace-nowrap",
        show ? "opacity-100" : "max-w-0 opacity-0",
        className
      )}
      aria-hidden={!show}
    >
      {children}
    </span>
  );
}

function SidebarProfile({ expanded }: { expanded: boolean }) {
  const { user } = useAuth();
  const initials = (user?.name?.trim() || user?.email || "?")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={cn(
        "shrink-0 border-t border-border/60 dark:border-white/10",
        expanded ? "px-2.5 py-3" : "flex justify-center px-0 py-2.5"
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2.5",
          expanded &&
            "w-full rounded-2xl bg-muted/40 px-2 py-2 dark:bg-white/[0.04]"
        )}
      >
        <span
          className={cn(
            "flex shrink-0 items-center justify-center bg-[#0a255d] text-xs font-bold text-white",
            expanded ? "h-9 w-9 rounded-full" : "h-9 w-9 rounded-xl shadow-md"
          )}
        >
          {initials}
        </span>
        {expanded ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{user?.name || "Admin"}</p>
            <p className="truncate text-[11px] text-muted-foreground">{user?.email || "Signed in"}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function Sidebar({ mobile = false, onNavigate }: SidebarProps) {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useUiStore((s) => s.toggleSidebarCollapsed);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const pathname = usePathname();
  const sections = useAdminMenuSections();

  const isExpanded = mobile || !collapsed;

  const isPathActive = (basePath: string) =>
    pathname === basePath || pathname.startsWith(`${basePath}/`);

  const isSubMenuActive = (subMenu: NonNullable<AdminMenuItem["subMenu"]>) =>
    subMenu.some((sub) => isPathActive(sub.path));

  const routeOpenMenu = useMemo(() => {
    for (const section of sections) {
      for (const item of section.items) {
        if (item.subMenu && isSubMenuActive(item.subMenu)) {
          return item.name;
        }
      }
    }
    return null;
  }, [sections, pathname]);

  useEffect(() => {
    setOpenMenu(routeOpenMenu);
  }, [routeOpenMenu]);

  const toggleMenu = (menuName: string) => {
    setOpenMenu((prev) => (prev === menuName ? null : menuName));
  };

  const handleParentClick = (item: AdminMenuItem) => {
    if (!item.subMenu?.length) return;
    if (!mobile && collapsed) {
      toggleSidebarCollapsed();
      setOpenMenu(item.name);
      return;
    }
    toggleMenu(item.name);
  };

  const handleNavigate = () => {
    onNavigate?.();
  };

  const rail = !mobile && collapsed;
  const navItemBase = cn(
    "relative flex items-center text-sm font-medium transition-[background-color,box-shadow,color] duration-200",
    rail
      ? "mx-auto h-10 w-10 justify-center rounded-xl p-0"
      : "h-11 w-full gap-2.5 rounded-2xl px-3"
  );

  return (
    <aside
      data-collapsed={rail ? "true" : undefined}
      className={cn(
        "admin-sidebar flex h-full min-h-0 shrink-0 flex-col self-stretch overflow-hidden rounded-2xl border border-border/60 bg-card/95 text-foreground shadow-[0_12px_40px_rgba(15,23,42,0.08)] backdrop-blur-md",
        "dark:border-white/10 dark:bg-card/90 dark:shadow-[0_16px_48px_rgba(0,0,0,0.35)]",
        mobile ? "h-screen w-[min(280px,88vw)] rounded-none rounded-r-2xl" : collapsed ? COLLAPSED_CLASS : EXPANDED_CLASS
      )}
    >
      <div
        className={cn(
          "relative flex shrink-0 items-center border-b border-border/50 dark:border-white/10",
          rail ? "h-[4.5rem] justify-center px-0" : "h-[4.25rem] justify-between gap-1 px-2"
        )}
      >
        <Link
          href={ADMIN_ROUTES.dashboard}
          onClick={handleNavigate}
          className={cn(
            "admin-sidebar-brand flex items-center border-0 bg-transparent no-underline",
            rail ? "justify-center p-0" : "min-h-[2.5rem] min-w-0 flex-1 justify-start p-1"
          )}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0a255d] text-sm font-bold text-white shadow-md">
            S
          </span>
          {isExpanded ? (
            <h1 className="ml-2 min-w-0 leading-tight">
              <span className="block text-sm font-bold tracking-tight text-foreground">Skynet™</span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Admin
              </span>
            </h1>
          ) : null}
        </Link>

        {mobile ? (
          <button
            type="button"
            onClick={handleNavigate}
            aria-label="Close menu"
            className="absolute right-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X size={20} />
          </button>
        ) : isExpanded ? (
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label="Collapse sidebar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <PanelLeftClose size={20} />
          </button>
        ) : null}
      </div>

      <nav
        className={cn(
          "admin-sidebar-nav min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-3",
          rail ? "px-1.5" : "px-2.5 py-4"
        )}
      >
        <div className={cn(rail ? "space-y-1" : "space-y-6")}>
          {sections.map((section, sectionIndex) => (
            <div key={section.title}>
              {isExpanded ? (
                <div className="mb-2.5 h-5 overflow-hidden px-1">
                  <SidebarLabel show>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/85">
                      {section.title}
                    </span>
                  </SidebarLabel>
                </div>
              ) : sectionIndex > 0 ? (
                <div className="my-1.5 flex justify-center" aria-hidden>
                  <span className="h-px w-6 bg-border/80" />
                </div>
              ) : null}

              <ul className={cn(rail ? "space-y-1.5" : "space-y-1")}>
                {section.items.map((item) => {
                  const hasSubMenu = Boolean(item.subMenu?.length);
                  const isParentActive = hasSubMenu
                    ? isSubMenuActive(item.subMenu!)
                    : isPathActive(item.path || "");
                  const isMenuOpen = openMenu === item.name;
                  const activeClasses = isParentActive ? ACTIVE_NAV : INACTIVE_NAV;

                  return (
                    <li key={item.name}>
                      {hasSubMenu ? (
                        <>
                          <button
                            type="button"
                            title={!isExpanded ? item.name : undefined}
                            onClick={() => handleParentClick(item)}
                            className={cn(navItemBase, activeClasses)}
                          >
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center [&_svg]:h-[18px] [&_svg]:w-[18px]">
                              {item.icon}
                            </span>
                            <SidebarLabel show={isExpanded} className="min-w-0 flex-1 truncate text-left">
                              {item.name}
                            </SidebarLabel>
                            {isExpanded ? (
                              isMenuOpen ? (
                                <ChevronDown size={14} className="shrink-0 opacity-70" />
                              ) : (
                                <ChevronRight size={14} className="shrink-0 opacity-70" />
                              )
                            ) : null}
                          </button>

                          {isExpanded && isMenuOpen && item.subMenu ? (
                            <ul className="ml-2 mt-1 space-y-0.5 rounded-xl bg-muted/35 p-1 dark:bg-white/[0.04]">
                              {item.subMenu.map((sub) => {
                                const isActive = isPathActive(sub.path);
                                return (
                                  <li key={sub.path}>
                                    <Link
                                      href={sub.path}
                                      onClick={handleNavigate}
                                      className={cn(
                                        "flex h-9 items-center gap-2 rounded-lg px-2.5 text-[12px] font-medium transition-colors",
                                        isActive
                                          ? "bg-background text-foreground shadow-sm dark:bg-white/10"
                                          : "text-muted-foreground hover:bg-background/80 hover:text-foreground"
                                      )}
                                    >
                                      {sub.icon}
                                      <span className="truncate">{sub.name}</span>
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : null}
                        </>
                      ) : (
                        <Link
                          href={item.path || "#"}
                          title={!isExpanded ? item.name : undefined}
                          onClick={handleNavigate}
                          className={cn(
                            navItemBase,
                            isPathActive(item.path || "") ? ACTIVE_NAV : INACTIVE_NAV
                          )}
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center [&_svg]:h-[18px] [&_svg]:w-[18px]">
                            {item.icon}
                          </span>
                          <SidebarLabel show={isExpanded} className="truncate">
                            {item.name}
                          </SidebarLabel>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className="shrink-0">
        {rail ? (
          <div className="flex justify-center pb-1 pt-2">
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label="Expand sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <PanelLeftOpen size={20} />
            </button>
          </div>
        ) : null}
        <SidebarProfile expanded={isExpanded} />
      </div>
    </aside>
  );
}