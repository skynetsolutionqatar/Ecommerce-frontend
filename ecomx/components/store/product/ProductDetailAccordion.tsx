"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { Product } from "@/lib/types";

function descriptionParagraphs(description: string): string[] {
  return description
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

interface ProductDetailAccordionProps {
  product: Product;
  productSpecs: { label: string; value: string }[];
  productHighlights: string[];
}

export default function ProductDetailAccordion({
  product,
  productSpecs,
  productHighlights,
}: ProductDetailAccordionProps) {
  const paragraphs = descriptionParagraphs(product.description);
  const sections: { id: string; title: string; body: ReactNode }[] = [];

  if (productHighlights.length > 0) {
    sections.push({
      id: "highlights",
      title: "Product highlights",
      body: (
        <ul className="flex flex-col gap-1.5 ps-1">
          {productHighlights.map((line) => (
            <li key={line} className="flex gap-2.5 text-sm leading-5 text-gray-600">
              <span className="text-gray-500">•</span>
              <span className="flex-1">{line}</span>
            </li>
          ))}
        </ul>
      ),
    });
  }

  if (paragraphs.length > 0 || productSpecs.length > 0) {
    sections.push({
      id: "details",
      title: "All details",
      body: (
        <div className="flex flex-col gap-3">
          {paragraphs.map((p, i) => (
            <p key={`${i}-${p.slice(0, 24)}`} className="text-sm leading-5 text-gray-600">
              {p}
            </p>
          ))}
          {productSpecs.length > 0 ? (
            <div className="overflow-hidden rounded-lg border border-gray-200">
              {productSpecs.map((row, i) => (
                <div
                  key={row.label}
                  className={`flex gap-3 px-3 py-2.5 ${i > 0 ? "border-t border-gray-200" : ""}`}
                >
                  <span className="w-24 shrink-0 text-[13px] text-gray-500">{row.label}</span>
                  <span className="flex-1 text-[13px] font-semibold text-gray-900">{row.value}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ),
    });
  }

  if (sections.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm md:hidden">
      <AccordionSections sections={sections} />
    </div>
  );
}

function AccordionSections({
  sections,
}: {
  sections: { id: string; title: string; body: ReactNode }[];
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({});

  return (
    <>
      {sections.map((section, index) => {
        const expanded = Boolean(open[section.id]);
        return (
          <div key={section.id} className={index > 0 ? "mx-4 border-t border-gray-200" : ""}>
            <button
              type="button"
              onClick={() => setOpen((prev) => ({ ...prev, [section.id]: !prev[section.id] }))}
              className="flex w-full items-center justify-between border-0 bg-transparent px-4 py-4 text-left"
              aria-expanded={expanded}
            >
              <span className="text-[15px] font-extrabold text-gray-900">{section.title}</span>
              <ChevronDown
                className={`h-[18px] w-[18px] text-gray-900 transition-transform ${expanded ? "rotate-180" : ""}`}
                strokeWidth={2}
                aria-hidden
              />
            </button>
            {expanded ? <div className="px-4 pb-4">{section.body}</div> : null}
          </div>
        );
      })}
    </>
  );
}