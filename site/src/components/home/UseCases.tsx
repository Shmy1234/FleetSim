"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ButtonLink, Nudge } from "@/components/ui/Button";

export type Slide = { id: string; title: string; outcome: string; meta: string; href: string; still: ReactNode };

export function UseCases({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const slide = slides[index]!;
  const go = (delta: number) => setIndex((current) => (current + delta + slides.length) % slides.length);
  return (
    <section data-reveal aria-roledescription="carousel" aria-labelledby="use-cases-title" className="mx-auto w-full max-w-6xl px-6 py-16">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 id="use-cases-title" className="font-display text-3xl font-semibold">
          Recorded scenarios
        </h2>
        <div className="flex gap-1">
          <button type="button" onClick={() => go(-1)} className="inline-flex size-11 items-center justify-center rounded-md border border-divider hover:bg-surface-2" aria-label="Previous scenario">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => go(1)} className="inline-flex size-11 items-center justify-center rounded-md border border-divider hover:bg-surface-2" aria-label="Next scenario">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div aria-live="polite" className="grid gap-8 border-t border-divider pt-8 md:grid-cols-[1.2fr_1fr]" role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${slides.length}: ${slide.title}`}>
        <div key={slide.id} className="slide-in lift overflow-hidden rounded-md border border-divider bg-surface">{slide.still}</div>
        <div key={`${slide.id}-copy`} className="slide-in flex flex-col gap-4">
          <h3 className="font-display text-2xl font-semibold">{slide.title}</h3>
          <p className="text-lg">{slide.outcome}</p>
          <p className="num text-sm text-text-2">{slide.meta}</p>
          <div>
            <ButtonLink href={slide.href} native variant="secondary">
              Open in demo
              <Nudge>
                <ChevronRight size={16} aria-hidden="true" />
              </Nudge>
            </ButtonLink>
          </div>
        </div>
      </div>
      <div className="mt-6 flex gap-2" role="tablist" aria-label="Choose a scenario">
        {slides.map((item, itemIndex) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={itemIndex === index}
            aria-label={item.title}
            onClick={() => setIndex(itemIndex)}
            className="flex h-11 items-center px-1"
          >
            <span className={`block h-1.5 rounded-full transition-all duration-300 ${itemIndex === index ? "w-12 bg-accent" : "w-8 bg-divider hover:bg-divider-strong"}`} />
          </button>
        ))}
      </div>
    </section>
  );
}
