import type { MetadataRoute } from "next";

/**
 * Minimal manifest for **Safari / iOS web push** (Apple requires icons + scope when the
 * site is added to the Home Screen). The storefront stays a normal website in the browser;
 * this file does not ship a separate installable product alongside Android.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SKYNET Store",
    short_name: "SKYNET",
    description: "Skynet Solution Qatar — POS and IT hardware store.",
    start_url: "/",
    scope: "/",
    id: "/",
    display: "standalone",
    background_color: "#0E2A5E",
    theme_color: "#0a255d",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}