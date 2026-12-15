'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const slides = [
  { src: '/product-gifs/product-slide-1.gif', alt: 'Fimiku product video preview 1' },
  { src: '/product-gifs/pet-slow-feeder.gif', alt: 'Fimiku slow feeder product preview' },
  { src: '/product-gifs/foldable-baby-basket.gif', alt: 'Fimiku foldable basket product preview' },
  { src: '/product-gifs/silicone-bib.gif', alt: 'Fimiku silicone bib product preview' },
  { src: '/product-gifs/silicone-kitchen-mat.gif', alt: 'Fimiku kitchen mat product preview' },
  { src: '/product-gifs/star-teether-green.gif', alt: 'Fimiku green star-shaped teether product preview' },
  { src: '/product-gifs/star-teether-blue.gif', alt: 'Fimiku blue star-shaped teether product preview' },
];

export default function ProductGifSlider() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % slides.length);
    }, 4000);

    return () => window.clearInterval(timer);
  }, []);

  const previous = () => setActive((current) => (current - 1 + slides.length) % slides.length);
  const next = () => setActive((current) => (current + 1) % slides.length);

  return (
    <section className="mx-auto max-w-[1180px] px-3 py-9 sm:px-5 lg:px-8" aria-label="Fimiku product video highlights">
      <div className="mb-5 text-center">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[.18em] text-[#9274b8]">See the details</p>
        <h2 className="text-xl font-bold text-[#29263a] sm:text-2xl">Fimiku in Motion</h2>
        <p className="mt-1 text-[11px] text-[#8b8297]">A closer look at our products, one little moment at a time.</p>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-[#eee5f7] bg-[#faf7fc] shadow-[0_12px_35px_rgba(84,58,121,.08)]">
        <div className="relative aspect-[16/9] w-full sm:aspect-[2/1]">
          {slides.map((slide, index) => (
            <div
              key={slide.src}
              className={`absolute inset-0 transition-opacity duration-700 ${active === index ? 'z-10 opacity-100' : 'z-0 opacity-0'}`}
              aria-hidden={active !== index}
            >
              <img
                src={slide.src}
                alt={slide.alt}
                className="h-full w-full object-contain"
                loading={index === 0 ? 'eager' : 'lazy'}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={previous}
            aria-label="Previous product preview"
            className="absolute left-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-[#7650ad] shadow-md transition hover:scale-110 hover:bg-white"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next product preview"
            className="absolute right-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-[#7650ad] shadow-md transition hover:scale-110 hover:bg-white"
          >
            ›
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#eee5f7] bg-white px-4 py-3 sm:px-6">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#827a8e]">
            Product preview {active + 1} / {slides.length}
          </span>
          <div className="flex items-center gap-1.5" aria-label="Choose product preview">
            {slides.map((slide, index) => (
              <button
                key={slide.src}
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show product preview ${index + 1}`}
                aria-current={active === index ? 'true' : undefined}
                className={`h-2 rounded-full transition-all ${active === index ? 'w-6 bg-[#8b55f6]' : 'w-2 bg-[#d9cde8] hover:bg-[#a98bdb]'}`}
              />
            ))}
          </div>
          <Link href="/shop" className="shrink-0 text-[10px] font-bold text-[#8b55f6] transition hover:text-[#7441dc]">
            Shop Now →
          </Link>
        </div>
      </div>
    </section>
  );
}
