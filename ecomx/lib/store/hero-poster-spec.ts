/** Storefront mobile hero carousel — keep in sync with `MobileHomeHeroSlider`. */
export const MOBILE_HERO_CAROUSEL_INSET_PX = 16;

/** Reference phone viewport (most common dev preview width). */
export const MOBILE_HERO_POSTER_REF_VIEWPORT_PX = 390;

/** Live card width: viewport minus horizontal padding (`px-4` ×2). */
export const MOBILE_HERO_POSTER_DISPLAY_WIDTH_PX =
  MOBILE_HERO_POSTER_REF_VIEWPORT_PX - MOBILE_HERO_CAROUSEL_INSET_PX * 2;

export const HERO_POSTER_DESKTOP_WIDTH = 1920;
export const HERO_POSTER_DESKTOP_HEIGHT = 620;
export const HERO_POSTER_DESKTOP_ASPECT = HERO_POSTER_DESKTOP_WIDTH / HERO_POSTER_DESKTOP_HEIGHT;

export const HERO_POSTER_MOBILE_WIDTH = 1080;
export const HERO_POSTER_MOBILE_HEIGHT = 1350;
export const HERO_POSTER_MOBILE_ASPECT = HERO_POSTER_MOBILE_WIDTH / HERO_POSTER_MOBILE_HEIGHT;

export function mobileHeroPosterDisplayHeight(displayWidthPx: number): number {
  return Math.round(displayWidthPx / HERO_POSTER_MOBILE_ASPECT);
}

export const MOBILE_HERO_POSTER_DISPLAY_HEIGHT_PX = mobileHeroPosterDisplayHeight(
  MOBILE_HERO_POSTER_DISPLAY_WIDTH_PX
);

export const HERO_POSTER_DESKTOP_SIZE = `${HERO_POSTER_DESKTOP_WIDTH} × ${HERO_POSTER_DESKTOP_HEIGHT} px`;
export const HERO_POSTER_MOBILE_SIZE = `${HERO_POSTER_MOBILE_WIDTH} × ${HERO_POSTER_MOBILE_HEIGHT} px`;

export const HERO_POSTER_MOBILE_STOREFRONT_SIZE = `${MOBILE_HERO_POSTER_DISPLAY_WIDTH_PX} × ${MOBILE_HERO_POSTER_DISPLAY_HEIGHT_PX} px`;

export const HERO_POSTER_MOBILE_ADMIN_HINT = `Upload ${HERO_POSTER_MOBILE_SIZE} (4∶5, @3×). Renders full width on phone (~${MOBILE_HERO_POSTER_DISPLAY_WIDTH_PX}px wide, ${MOBILE_HERO_POSTER_DISPLAY_HEIGHT_PX}px tall) with no crop.`;