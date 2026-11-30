import { BRAND_LOGO, BRAND_LOGO_AUTH, BRAND_LOGO_FOOTER } from "@/lib/images";

interface BrandLogoProps {
  className?: string;
  imgClassName?: string;
  height?: number;
  alt?: string;
  priority?: boolean;
  /**
   * default — full-color on light backgrounds
   * light — full-color transparent logo on dark backgrounds (mobile menu)
   * footer — transparent PNG, full brand colors on dark footer
   */
  variant?: "default" | "light" | "footer" | "auth";
  /** Width-led sizing for auth headers — height follows art (no fixed vertical box). */
  preferredWidth?: number;
}

/** Matches `public/images/skynet-logo.png` canvas (480×339). */
const LOGO_ASPECT = 480 / 339;

export default function BrandLogo({
  className = "",
  imgClassName = "",
  height = 32,
  alt = "Skynet Solution",
  priority = false,
  variant = "default",
  preferredWidth,
}: BrandLogoProps) {
  const src =
    variant === "auth"
      ? BRAND_LOGO_AUTH
      : variant === "footer" || variant === "light"
        ? BRAND_LOGO_FOOTER
        : BRAND_LOGO;

  const variantClass =
    variant === "light" || variant === "footer"
      ? "object-left drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]"
      : "object-center";

  if (preferredWidth != null) {
    const w = preferredWidth;
    const h = Math.round(w / LOGO_ASPECT);
    return (
      <span className={`inline-flex max-w-full leading-none ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          width={w}
          height={h}
          className={`block h-auto w-full max-w-full object-contain ${variantClass} ${imgClassName}`}
          style={{ maxWidth: w }}
          fetchPriority={priority ? "high" : undefined}
          draggable={false}
        />
      </span>
    );
  }

  const width = Math.round(height * LOGO_ASPECT);

  return (
    <span className={`inline-flex items-center leading-none ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={`block w-auto max-w-full object-contain ${variantClass} ${imgClassName}`}
        style={{ height, maxHeight: height, aspectRatio: `${480} / ${339}` }}
        fetchPriority={priority ? "high" : undefined}
        draggable={false}
      />
    </span>
  );
}
