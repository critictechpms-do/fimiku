
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const slides = [
  '/product-videos/baby-basket.mp4',
  '/product-videos/blue-teether.mp4',
  '/product-videos/dog-using-star-teether.mp4',
  '/product-videos/pet-slow-feeder.mp4',
  '/product-videos/silicone-kitchen-mat.mp4',
  '/product-videos/star-shaped-teether.mp4',
  '/product-videos/baby-basket.mp4',
];

export default function ProductGifSlider() {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const goTo = useCallback((index: number) => {
    const slider = sliderRef.current;
    if (!slider) return;

    const next = (index + slides.length) % slides.length;
    const card = slider.children[next] as HTMLElement | undefined;

    if (card) {
      slider.scrollTo({
        left: card.offsetLeft - slider.offsetLeft,
        behavior: 'smooth',
      });
      setActive(next);
    }
  }, []);

  useEffect(() => {
    if (paused) return;

    const timer = window.setInterval(() => {
      goTo(active + 1);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [active, paused, goTo]);

  return (
    <section className="w-full overflow-hidden bg-white py-7">
      <div className="relative mx-auto w-full max-w-[1600px]">

        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          className="relative"
        >
          <div
            ref={sliderRef}
            className="product-track flex gap-5 overflow-x-auto snap-x snap-mandatory px-7"
          >
            {slides.map((src, index) => (
              <div
                key={index}
                className="product-card relative flex-none snap-start overflow-hidden rounded-[20px] bg-gray-100"
              >
                <video
                  src={src}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload={index < 2 ? 'auto' : 'metadata'}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => goTo(active - 1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xl shadow-md transition hover:scale-110"
          >
            ←
          </button>

          <button
            type="button"
            onClick={() => goTo(active + 1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xl shadow-md transition hover:scale-110"
          >
            →
          </button>
        </div>

        <div className="mt-5 flex justify-center gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Go to slide ${index + 1}`}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                active === index
                  ? 'w-9 bg-blue-600'
                  : 'w-2.5 bg-gray-300'
              }`}
            />
          ))}
        </div>

      </div>

      <style jsx>{`
        .product-track {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }

        .product-track::-webkit-scrollbar {
          display: none;
        }

        .product-card {
          width: 44%;
          aspect-ratio: 16 / 9;
          height: auto;
          max-height: 390px;
        }

        @media (max-width: 768px) {
          .product-card {
            width: 88%;
            max-height: 280px;
          }
        }
      `}</style>
    </section>
  );
}
