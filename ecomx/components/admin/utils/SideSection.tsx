"use client";

import type { ReactNode } from "react";
import {
  LayoutDashboard,
  Layers,
  Package,
  Users,
  Tag,
  ShoppingCart,
  ClipboardList,
  BarChart3,
  Ticket,
  Star,
  Boxes,
  Settings,
  Building2,
  FileBarChart,
  HelpCircle,
  ScrollText,
  Ban,
  Cookie,
  Truck,
  Footprints,
  Images,
  MessageCircle,
} from "lucide-react";
import { ADMIN_ROUTES } from "@/lib/config";
import { REPORT_MENU } from "@/lib/admin/reports.config";

export interface AdminMenuItem {
  name: string;
  path?: string;
  icon: ReactNode;
  subMenu?: { name: string; path: string; icon?: ReactNode }[];
}

export interface AdminMenuSection {
  title: string;
  items: AdminMenuItem[];
}

export const platformAdminSection: AdminMenuSection = {
  title: "PLATFORM",
  items: [
    {
      name: "Stores",
      icon: <Building2 size={18} />,
      subMenu: [
        {
          name: "Tenants",
          path: ADMIN_ROUTES.tenants,
          icon: <Building2 size={16} />,
        },
      ],
    },
  ],
};

export const adminSections: AdminMenuSection[] = [
  {
    title: "MAIN",
    items: [
      {
        name: "Dashboard",
        path: ADMIN_ROUTES.dashboard,
        icon: <LayoutDashboard size={18} />,
      },
    ],
  },
  {
    title: "CATALOG",
    items: [
      {
        name: "Catalog",
        icon: <Layers size={18} />,
        subMenu: [
          {
            name: "Products",
            path: ADMIN_ROUTES.products,
            icon: <Package size={16} />,
          },
          {
            name: "Categories",
            path: ADMIN_ROUTES.categories,
            icon: <Tag size={16} />,
          },
        ],
      },
    ],
  },
  {
    title: "SALES",
    items: [
      {
        name: "Sales",
        icon: <ShoppingCart size={18} />,
        subMenu: [
          {
            name: "Orders",
            path: ADMIN_ROUTES.orders,
            icon: <ClipboardList size={16} />,
          },
          {
            name: "Customers",
            path: ADMIN_ROUTES.customers,
            icon: <Users size={16} />,
          },
          {
            name: "Guest activity",
            path: ADMIN_ROUTES.guestActivity,
            icon: <Footprints size={16} />,
          },
        ],
      },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      {
        name: "Operations",
        icon: <Boxes size={18} />,
        subMenu: [
          {
            name: "Inventory",
            path: ADMIN_ROUTES.inventory,
            icon: <BarChart3 size={16} />,
          },
          {
            name: "Coupons",
            path: ADMIN_ROUTES.coupons,
            icon: <Ticket size={16} />,
          },
          {
            name: "Reviews",
            path: ADMIN_ROUTES.reviews,
            icon: <Star size={16} />,
          },
        ],
      },
    ],
  },
  {
    title: "REPORTS",
    items: [
      {
        name: "Reports",
        icon: <FileBarChart size={18} />,
        subMenu: REPORT_MENU.map((report) => ({
          name: report.name,
          path: report.path,
          icon: (() => {
            const Icon = report.icon;
            return <Icon size={16} />;
          })(),
        })),
      },
    ],
  },
  {
    title: "SETTINGS",
    items: [
      {
        name: "General Settings",
        icon: <Settings size={18} />,
        subMenu: [
          {
            name: "Company",
            path: ADMIN_ROUTES.company,
            icon: <Building2 size={16} />,
          },
          {
            name: "Hero slider",
            path: ADMIN_ROUTES.heroSliders,
            icon: <Images size={16} />,
          },
          {
            name: "Delivery zones",
            path: ADMIN_ROUTES.delivery,
            icon: <Truck size={16} />,
          },
          {
            name: "Order alerts",
            path: ADMIN_ROUTES.orderAlerts,
            icon: <MessageCircle size={16} />,
          },
          {
            name: "FAQ",
            path: ADMIN_ROUTES.faq,
            icon: <HelpCircle size={16} />,
          },
          {
            name: "Terms & Conditions",
            path: ADMIN_ROUTES.terms,
            icon: <ScrollText size={16} />,
          },
          {
            name: "Cancellation Policy",
            path: ADMIN_ROUTES.cancellationPolicy,
            icon: <Ban size={16} />,
          },
          {
            name: "Cookie Policy",
            path: ADMIN_ROUTES.cookiePolicy,
            icon: <Cookie size={16} />,
          },
          // { name: "Tenants", path: ADMIN_ROUTES.tenants, icon: <Settings size={16} /> },
        ],
      },
    ],
  },
];
