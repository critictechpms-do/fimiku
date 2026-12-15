
'use client';

import { useEffect, useRef, useState } from 'react';

const slides = [
  '/product-gifs/product-slide-1.gif',
  '/product-gifs/pet-slow-feeder.gif',
  '/product-gifs/foldable-baby-basket.gif',
  '/product-gifs/silicone-bib.gif',
  '/product-gifs/silicone-kitchen-mat.gif',
  '/product-gifs/star-teether-green.gif',
  '/product-gifs/star-teether-blue.gif',
];

export default function ProductGifSlider() {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const maxIndex = slides.length - 2;

  const goTo = (index: number) => {
    const slider = sliderRef.current;
    if (!slider) return;

    const next = Math.max(0, Math.min(index, maxIndex));
    const card = slider.children[next] as HTMLElement;

    slider.scrollTo({
      left: card.offsetLeft - slider.offsetLeft,
      behavior: 'smooth',
    });

    setActive(next);
  };

  const next = () => goTo(active >= maxIndex ? 0 : active + 1);
  const previous = () => goTo(active <= 0 ? maxIndex : active - 1);

  useEffect(() => {
    const timer = setInterval(() => {
      setActive(current => {
        const index = current >= maxIndex ? 0 : current + 1;
        const slider = sliderRef.current;
        const card = slider?.children[index] as HTMLElement | undefined;

        if (slider && card) {
          slider.scrollTo({
            left: card.offsetLeft - slider.offsetLeft,
            behavior: 'smooth',
          });
        }

        return index;
      });
    }, 4000);

    return () => clearInterval(timer);
  }, [maxIndex]);

  return (
    <section className="w-full bg-white py-6">
      <div className="mx-auto max-w-[1600px] px-4 md:px-8">

        <div className="relative">
          <div
            ref={sliderRef}
            className="gif-track flex gap-5 overflow-x-auto snap-x snap-mandatory"
          >
            {slides.map((src, index) => (
              <div
                key={src}
                className="gif-card relative flex-none snap-start overflow-hidden rounded-2xl bg-gray-100"
              >
                <img
                  src={src}
                  alt={`FIMIKU product video ${index + 1}`}
                  loading={index < 3 ? 'eager' : 'lazy'}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>

          <button
            onClick={previous}
            aria-label="Previous"
            className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white p-3 shadow-lg"
          >
            ←
          </button>

          <button
            onClick={next}
            aria-label="Next"
            className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white p-3 shadow-lg"
          >
            →
          </button>
        </div>

        <div className="mt-5 flex justify-center gap-2">
          {Array.from({ length: maxIndex + 1 }).map((_, index) => (
            <button
              key={index}
              onClick={() => goTo(index)}
              aria-label={`Slide ${index + 1}`}
              className={`h-2 rounded-full transition-all ${
                active === index
                  ? 'w-7 bg-blue-600'
                  : 'w-2 bg-gray-300'
              }`}
            />
          ))}
        </div>
      </div>

      <style jsx>{`
        .gif-track {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }

        .gif-track::-webkit-scrollbar {
          display: none;
        }

        .gif-card {
          width: 42%;
          aspect-ratio: 2 / 1;
        }

        @media (max-width: 768px) {
          .gif-card {
            width: 85%;
          }
        }
      `}</style>
    </section>
  );
}
