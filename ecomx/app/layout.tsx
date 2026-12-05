import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import ThemeProvider from "@/components/ThemeProvider";
import QueryProvider from "@/components/QueryProvider";
import AuthInitializer from "@/components/AuthInitializer";
import UTMTracker from "@/components/UTMTracker";
import { getClientConfig } from "@/config/clients";
import { urbanist } from "@/lib/fonts";
import {
  mobileAppearanceHtmlStyle,
  readAppearancePreferenceFromCookie,
  resolveAppearanceForRequest,
} from "@/lib/store/mobile-appearance-server";
import { MOBILE_APPEARANCE_KEY } from "@/lib/store/mobile-appearance";
import { MOBILE_APPEARANCE_BOOTSTRAP_SCRIPT } from "@/lib/store/mobile-appearance-bootstrap";
import { MOBILE_VIEWPORT_BOOTSTRAP_SCRIPT } from "@/lib/store/mobile-viewport-bootstrap";
import { themeToCssProperties } from "@/lib/theme-css";
import "./globals.css";

const client = getClientConfig();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  /** Pinch-zoom in stays allowed (a11y); this stops phones shrinking the page below 1x when something overflows. */
  minimumScale: 1,
  viewportFit: "cover",
  /** `overlays-content` avoids iOS Safari shrinking the layout viewport (strip-on-left bug). */
  interactiveWidget: "overlays-content",
  themeColor: "#0a255d",
  colorScheme: "light",
};

export const metadata: Metadata = {
  title: `${client.name} — POS & IT Hardware Store Qatar`,
  description: "Shop POS systems, printers, scanners, and atACC ERP solutions from Skynet Solution Qatar. Qatar VAT certified. Free installation.",
  keywords: "POS Qatar, Skynet, atACC ERP, thermal printer, barcode scanner, Doha",
  applicationName: client.name,
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    title: `${client.name} — POS & IT Hardware`,
    description: "Qatar's trusted POS and ERP partner since 2012.",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const appearancePref = readAppearancePreferenceFromCookie(
    cookieStore.get(MOBILE_APPEARANCE_KEY)?.value
  );
  const effectiveAppearance = resolveAppearanceForRequest(
    appearancePref,
    headerStore.get("sec-ch-prefers-color-scheme")
  );

  return (
    <html
      lang="en"
      className={`h-full ${urbanist.variable}`}
      data-client={client.id}
      data-store-appearance={effectiveAppearance}
      suppressHydrationWarning
      style={{
        ...themeToCssProperties(client.theme),
        ...mobileAppearanceHtmlStyle(effectiveAppearance),
      }}
    >
      <body
        suppressHydrationWarning
        className={`${urbanist.className} app-body flex min-h-full min-h-[100dvh] flex-col overflow-x-hidden bg-[#f1f3f6] font-sans antialiased`}
      >
        <script
          id="mobile-appearance-bootstrap"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: MOBILE_APPEARANCE_BOOTSTRAP_SCRIPT }}
        />
        <script
          id="mobile-viewport-bootstrap"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: MOBILE_VIEWPORT_BOOTSTRAP_SCRIPT }}
        />
        <QueryProvider>
          <AuthInitializer>
            <ThemeProvider clientId={client.id}>
              <UTMTracker />
              {children}
            </ThemeProvider>
          </AuthInitializer>
        </QueryProvider>
      </body>
    </html>
  );
}