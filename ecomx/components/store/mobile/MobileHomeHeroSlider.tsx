"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import StoreImage from "@/components/StoreImage";
import {
  formatHeroTitle,
  getEyebrowBadgeStyle,
  getHeroImageClass,
  getHeroSurfaceStyle,
  getSlideAccent,
  HERO_MOBILE_IMAGE_AREA,
  HERO_MOBILE_IMAGE_FRAME,
  resolveHeroContentImage,
  resolveHeroPosterMobileImage,
} from "@/lib/store/hero-utils";
import { formatPrice } from "@/lib/utils";
import {
  HERO_POSTER_MOBILE_ASPECT,
  MOBILE_HERO_CAROUSEL_INSET_PX,
} from "@/lib/store/hero-poster-spec";
import type { HeroSlide } from "@/types/storefront.types";

const GUTTER = MOBILE_HERO_CAROUSEL_INSET_PX;
const GAP = 12;
const AUTO_MS = 5200;
const POSTER_ASPECT = HERO_POSTER_MOBILE_ASPECT;
const CONTENT_SLIDE_MIN_H = 328;

function mobilePosterSrc(slide: HeroSlide): string {
  if (!slide.isPoster) return "";
  return resolveHeroPosterMobileImage(slide);
}

/** Match mobile poster asset ratio (1080×1350) so full width does not crop the artwork. */
function posterSlideHeight(cardWidth: number): number {
  if (cardWidth <= 0) return 360;
  return Math.round(cardWidth / POSTER_ASPECT);
}

function contentSlideHeight(cardWidth: number): number {
  if (cardWidth <= 0) return CONTENT_SLIDE_MIN_H;
  return Math.max(CONTENT_SLIDE_MIN_H, Math.min(Math.round(cardWidth * 0.94), 380));
}

function slideHeight(slide: HeroSlide, cardWidth: number): number {
  return mobilePosterSrc(slide) ? posterSlideHeight(cardWidth) : contentSlideHeight(cardWidth);
}

function MobileHeroContentSlide({
  slide,
  index,
  onPress,
}: {
  slide: HeroSlide;
  index: number;
  onPress: () => void;
}) {
  const ac = getSlideAccent(index, slide.slideKind, slide);
  const badge = getEyebrowBadgeStyle(slide.eyebrow, ac);
  const surface = getHeroSurfaceStyle(ac, slide.surfaceColor);
  const contentImg = resolveHeroContentImage(slide, index);
  const title = formatHeroTitle(slide.title, 16);

  return (
    <button
      type="button"
      onClick={onPress}
      className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border-0 p-0 text-left"
      style={{ ...surface, boxShadow: "0 10px 18px rgba(14,27,51,0.1), 0 0 0 1px rgba(0,0,0,0.05)" }}
    >
      <div className="relative z-10 min-w-0 shrink-0 px-3 pb-0 pt-3">
        {slide.eyebrow ? (
          <span
            className="mb-1.5 inline-flex rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em]"
            style={{ background: badge.bg, color: badge.color, borderColor: badge.border }}
          >
            {slide.eyebrow}
          </span>
        ) : null}
        <h2 className="line-clamp-2 font-display text-[15px] font-bold leading-[1.22] text-gray-950">
          {title.replace(/\n/g, " ")}
        </h2>
        {slide.price != null && slide.price > 0 ? (
          <p className="mt-1.5 text-[17px] font-extrabold tabular-nums text-gray-900">
            {formatPrice(slide.price)}
          </p>
        ) : null}
        {slide.sub ? (
          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-600">{slide.sub}</p>
        ) : null}
        <span
          className="mt-2 inline-flex rounded-full px-4 py-2 text-[11px] font-bold text-white"
          style={{
            background: `linear-gradient(135deg, ${ac.color} 0%, ${ac.neon} 100%)`,
            boxShadow: `0 4px 14px ${ac.glow}`,
          }}
        >
          {slide.cta?.trim() || "Shop now"}
        </span>
      </div>
      <div className={`${HERO_MOBILE_IMAGE_AREA} relative z-[2] mt-auto flex shrink-0 items-center justify-center px-3 pb-3`}>
        <div className={`${HERO_MOBILE_IMAGE_FRAME} flex items-center justify-center`}>
          <StoreImage
            src={contentImg}
            alt=""
            width={520}
            height={460}
            priority={index === 0}
            blend={false}
            fit="limit"
            className={getHeroImageClass()}
            style={{ background: "transparent", maxHeight: "100%", width: "auto", height: "100%" }}
          />
        </div>
      </div>
    </button>
  );
}

/** App home hero: snap carousel, neighbors scale down while scrolling, auto-advances. */
export default function MobileHomeHeroSlider({
  slides,
  loading,
  onPress,
}: {
  slides: HeroSlide[];
  loading?: boolean;
  onPress: (slide: HeroSlide) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const indexRef = useRef(0);
  const pausedRef = useRef(false);
  const [index, setIndex] = useState(0);
  const [cardWidth, setCardWidth] = useState(0);
  const interval = cardWidth + GAP;
  const activeHeight = useMemo(() => {
    if (!slides.length || cardWidth <= 0) return CONTENT_SLIDE_MIN_H;
    return Math.max(...slides.map((s) => slideHeight(s, cardWidth)));
  }, [slides, cardWidth]);

  const applyScale = useCallback(
    (left: number) => {
      if (!interval) return;
      cardRefs.current.forEach((node, i) => {
        if (!node) return;
        const dist = Math.min(Math.abs(left - i * interval) / interval, 1);
        node.style.transform = `scale(${1 - dist * 0.07})`;
        node.style.opacity = String(1 - dist * 0.1);
      });
    },
    [interval]
  );

  const scrollToIndex = useCallback(
    (next: number, animated = true) => {
      const el = scrollerRef.current;
      if (!el || !interval) return;
      const clamped = Math.max(0, Math.min(slides.length - 1, next));
      el.scrollTo({ left: clamped * interval, behavior: animated ? "smooth" : "auto" });
      indexRef.current = clamped;
      setIndex(clamped);
    },
    [interval, slides.length]
  );

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const measure = () => {
      setCardWidth(Math.max(0, el.clientWidth - GUTTER * 2));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [loading, slides.length]);

  useEffect(() => {
    if (cardWidth > 0) applyScale(scrollerRef.current?.scrollLeft ?? 0);
  }, [applyScale, cardWidth, slides.length]);

  useEffect(() => {
    if (slides.length < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      const next = (indexRef.current + 1) % slides.length;
      scrollToIndex(next);
    }, AUTO_MS);
    return () => window.clearInterval(id);
  }, [scrollToIndex, slides.length]);

  if (loading) {
    return (
      <div className="px-4">
        <div className="animate-pulse rounded-2xl bg-gray-200" style={{ height: activeHeight }} />
      </div>
    );
  }
  if (!slides.length) return null;

  return (
    <div className="flex flex-col gap-2.5" aria-label="Featured products">
      <div className="relative">
        <div
          ref={scrollerRef}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={(event) => {
            const left = event.currentTarget.scrollLeft;
            applyScale(left);
            if (!interval) return;
            const next = Math.max(0, Math.min(slides.length - 1, Math.round(left / interval)));
            if (next !== indexRef.current) {
              indexRef.current = next;
              setIndex(next);
            }
          }}
          onPointerDown={() => {
            pausedRef.current = true;
          }}
          onPointerUp={() => {
            pausedRef.current = false;
          }}
        >
          {slides.map((slide, i) => {
            const poster = mobilePosterSrc(slide);
            const height = slideHeight(slide, cardWidth);
            const posterBg = slide.surfaceColor?.trim() || "#0a255d";
            return (
              <div
                key={slide.id}
                ref={(node) => {
                  cardRefs.current[i] = node;
                }}
                className="shrink-0 snap-center"
                style={{ width: cardWidth || "100%", height }}
              >
                {poster ? (
                  <button
                    type="button"
                    onClick={() => onPress(slide)}
                    className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border-0 p-0 text-left shadow-[0_10px_18px_rgba(14,27,51,0.12)]"
                    style={{ backgroundColor: posterBg }}
                    aria-label={formatHeroTitle(slide.title).replace(/\n/g, " ") || "Offer"}
                  >
                    <StoreImage
                      src={poster}
                      alt=""
                      width={1080}
                      height={1350}
                      fit="limit"
                      blend={false}
                      priority={i === 0}
                      className="block h-full w-full object-contain object-center"
                      style={{ objectFit: "contain", width: "100%", height: "100%" }}
                    />
                  </button>
                ) : (
                  <MobileHeroContentSlide slide={slide} index={i} onPress={() => onPress(slide)} />
                )}
              </div>
            );
          })}
        </div>
        {slides.length > 1 ? (
          <>
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => {
                pausedRef.current = true;
                scrollToIndex(index === 0 ? slides.length - 1 : index - 1);
              }}
              className="absolute left-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border-0 bg-white shadow-md"
              style={{ top: activeHeight / 2 - 18 }}
            >
              <ChevronLeft className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => {
                pausedRef.current = true;
                scrollToIndex((index + 1) % slides.length);
              }}
              className="absolute right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border-0 bg-white shadow-md"
              style={{ top: activeHeight / 2 - 18 }}
            >
              <ChevronRight className="h-[18px] w-[18px]" />
            </button>
          </>
        ) : null}
      </div>
      {slides.length > 1 ? (
        <div className="flex justify-center gap-1.5" aria-label={`Slide ${index + 1} of ${slides.length}`}>
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => {
                pausedRef.current = true;
                scrollToIndex(i);
              }}
              className="h-1.5 rounded-full border-0 bg-[#0a255d] p-0 transition-[width] duration-200"
              style={{ width: i === index ? 20 : 6, opacity: i === index ? 1 : 0.35 }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}