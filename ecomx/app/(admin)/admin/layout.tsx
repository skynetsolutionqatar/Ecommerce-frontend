"use client";

import { useRef, useState } from "react";
import AdminAuthGuard from "@/components/admin/AdminAuthGuard";
import AdminThemeProvider from "@/components/admin/AdminThemeProvider";
import Navbar from "@/components/admin/main/Navbar";
import Sidebar from "@/components/admin/main/Sidebar";
import { useAdminTheme } from "@/hooks/useAdminTheme";
import "../../admin-globals.css";
import { Toaster } from "react-hot-toast";
import PushRegistration from "@/components/store/PushRegistration";

function AdminToaster() {
  const theme = useAdminTheme((state) => state.theme);

  return (
    <Toaster
      position="top-center"
      toastOptions={{
        style:
          theme === "dark"
            ? {
                background: "oklch(0.22 0.015 260)",
                color: "oklch(0.96 0 0)",
                border: "1px solid oklch(1 0 0 / 12%)",
              }
            : undefined,
      }}
    />
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  return (
    <AdminAuthGuard>
      <AdminThemeProvider>
        <div className="admin-layout-canvas flex h-screen w-full items-stretch gap-2 overflow-hidden p-2 md:gap-3 md:p-3">
          <div className="hidden min-h-0 shrink-0 self-stretch md:flex">
            <Sidebar />
          </div>

          {mobileNavOpen ? (
            <>
              <button
                type="button"
                aria-label="Close menu"
                className="fixed inset-0 z-[150] cursor-pointer bg-black/50 md:hidden"
                onClick={() => setMobileNavOpen(false)}
              />
              <div className="fixed inset-y-0 left-0 z-[160] md:hidden">
                <Sidebar mobile onNavigate={() => setMobileNavOpen(false)} />
              </div>
            </>
          ) : null}

          <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border/50 bg-card/90 shadow-[0_10px_40px_rgba(15,23,42,0.06)] ring-1 ring-border/40 backdrop-blur-sm dark:border-white/10 dark:bg-card/75">
            <div className="relative z-[100] h-16 shrink-0 border-b border-border/50 dark:border-white/10">
              <Navbar onMenuClick={() => setMobileNavOpen(true)} tone="surface" />
            </div>
            <main
              ref={mainRef}
              className="admin-main-surface min-h-0 flex-1 overflow-y-auto overflow-x-hidden"
            >
              {children}
            </main>
          </div>
        </div>
        <AdminToaster />
        <PushRegistration />
      </AdminThemeProvider>
    </AdminAuthGuard>
  );
}
