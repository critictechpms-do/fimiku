
'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

export interface ProductType {
  id: string | number;
  name: string;
  slug: string;
  price: string | number;
  discount_price?: string | number | null;
  final_price?: string | number;
  image_url: string;
  additional_images?: string[];
  category_name?: string;
  category_slug?: string;
  category?: { id: string | number; name: string; slug: string };
  target_age?: string;
  material?: string;
  description?: string;
  features?: string[];
  stock?: number;
  is_in_stock?: boolean;
  is_active?: boolean;
  is_featured?: boolean;
  reviews_count?: number;
  average_rating?: number;
  reviews?: Array<{ rating: number; comment?: string; created_at?: string }>;
}

export interface CartItemType {
  id: string | number;
  product: ProductType;
  quantity: number;
  subtotal: number;
}

type RocketDestination = 'cart' | 'bag';

interface RocketFlight {
  id: number;
  path: string;
  targetX: number;
  targetY: number;
  viewportWidth: number;
  viewportHeight: number;
}

interface RocketBlast {
  id: number;
  x: number;
  y: number;
}

interface CartContextType {
  cart: {
    items: CartItemType[];
    total: number;
    item_count: number;
  };
  wishlist: Array<string | number>;
  addToCart: (
    productOrId: string | number | ProductType,
    quantity?: number
  ) => Promise<boolean>;
  updateQuantity: (itemId: string | number, quantity: number) => Promise<void>;
  removeFromCart: (itemId: string | number) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productOrId: string | number | ProductType) => Promise<void>;
  isInWishlist: (productOrId: string | number | ProductType) => boolean;
  fetchCart: () => Promise<void>;
  fetchWishlist: () => Promise<void>;
  launchPaperRocket: (
    source: HTMLElement,
    destination: RocketDestination
  ) => void;
  loading: boolean;
  toast: string | null;
  showToast: (msg: string) => void;
}

const CartContext = createContext<CartContextType | null>(null);

export const CartProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [cart, setCart] = useState<{
    items: CartItemType[];
    total: number;
    item_count: number;
  }>({
    items: [],
    total: 0,
    item_count: 0,
  });

  const [wishlist, setWishlist] = useState<Array<string | number>>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [toastKey, setToastKey] = useState(0);
  const [rocketFlight, setRocketFlight] = useState<RocketFlight | null>(null);
  const [rocketBlast, setRocketBlast] = useState<RocketBlast | null>(null);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rocketTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rocketId = useRef(0);

  const showToast = (msg: string) => {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }

    setToast(msg);
    setToastKey((prev) => prev + 1);

    toastTimer.current = setTimeout(() => {
      setToast(null);
    }, 3800);
  };

  // Smooth curved rocket flight from the clicked button to the cart or bag.
  const launchPaperRocket = (
    source: HTMLElement,
    destination: RocketDestination
  ) => {
    if (typeof window === 'undefined') return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const selector =
      destination === 'cart'
        ? '[data-fimiku-cart-target="true"]'
        : '[data-fimiku-bag-target="true"]';

    const target = document.querySelector<HTMLElement>(selector);

    if (!target || !source) return;

    const sourceRect = source.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();

    const startX = sourceRect.left + sourceRect.width / 2;
    const startY = sourceRect.top + sourceRect.height / 2;

    const targetX = targetRect.left + targetRect.width / 2;
    const targetY = targetRect.top + targetRect.height / 2;

    const deltaX = targetX - startX;
    const deltaY = targetY - startY;
    const distance = Math.hypot(deltaX, deltaY);

    // One flowing Bezier curve, rather than sharp zigzag movements.
    const normalX = -deltaY / (distance || 1);
    const normalY = deltaX / (distance || 1);
    const curve = Math.min(110, Math.max(45, distance * 0.16));

    const control1X = startX + deltaX * 0.28 + normalX * curve;
    const control1Y = startY + deltaY * 0.28 + normalY * curve;

    const control2X = startX + deltaX * 0.72 + normalX * curve;
    const control2Y = startY + deltaY * 0.72 + normalY * curve;

    const path =
      `M ${startX} ${startY} ` +
      `C ${control1X} ${control1Y}, ` +
      `${control2X} ${control2Y}, ` +
      `${targetX} ${targetY}`;

    if (rocketTimer.current) clearTimeout(rocketTimer.current);
    if (blastTimer.current) clearTimeout(blastTimer.current);

    rocketId.current += 1;
    const currentId = rocketId.current;

    setRocketBlast(null);

    setRocketFlight({
      id: currentId,
      path,
      targetX,
      targetY,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    });

    // Rocket reaches the destination at the end of its flight.
    rocketTimer.current = setTimeout(() => {
      setRocketFlight(null);

      setRocketBlast({
        id: currentId,
        x: targetX,
        y: targetY,
      });

      blastTimer.current = setTimeout(() => {
        setRocketBlast(null);
      }, 750);
    }, 850);
  };

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (rocketTimer.current) clearTimeout(rocketTimer.current);
      if (blastTimer.current) clearTimeout(blastTimer.current);
    };
  }, []);

  const fetchCart = async () => {
    try {
      const res = await api.get('/cart/');
      const data = res.data || {};

      setCart({
        items: Array.isArray(data.items) ? data.items : [],
        total: Number(data.total || 0),
        item_count: Number(data.item_count || 0),
      });
    } catch (err) {
      console.error('Error fetching cart:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchWishlist = async () => {
    try {
      const res = await api.get('/wishlist/');

      if (res.data?.products) {
        setWishlist(res.data.products.map((p: any) => p.id));
      }
    } catch (err) {
      console.error('Error fetching wishlist:', err);
    }
  };

  const addToCart = async (
    productOrId: string | number | ProductType,
    quantity: number = 1
  ): Promise<boolean> => {
    const productId =
      typeof productOrId === 'object'
        ? productOrId.id
        : productOrId;

    const safeQuantity = Number(quantity);

    const validProductId =
      (typeof productId === 'string' && productId.trim().length > 0) ||
      (typeof productId === 'number' &&
        Number.isFinite(productId) &&
        productId > 0);

    if (
      !validProductId ||
      !Number.isInteger(safeQuantity) ||
      safeQuantity < 1
    ) {
      showToast('⚠️ Please select a valid product quantity.');
      return false;
    }

    try {
      const res = await api.post('/cart/', {
        product_id: productId,
        quantity: safeQuantity,
      });

      const data = res.data || {};

      if (!Array.isArray(data.items)) {
        throw new Error('The server returned an invalid cart response.');
      }

      setCart({
        items: data.items,
        total: Number(data.total || 0),
        item_count: Number(data.item_count || 0),
      });

      showToast('Added to your cart');
      return true;
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.detail ||
        err.message ||
        'Could not add item to cart';

      showToast(`⚠️ ${errorMsg}`);
      return false;
    }
  };

  const updateQuantity = async (
    itemId: string | number,
    quantity: number
  ) => {
    try {
      const res = await api.put('/cart/', {
        item_id: itemId,
        quantity,
      });

      setCart({
        items: res.data.items || [],
        total: res.data.total || 0,
        item_count: res.data.item_count || 0,
      });
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        'Failed to update quantity';

      showToast(`⚠️ ${errorMsg}`);
    }
  };

  const removeFromCart = async (itemId: string | number) => {
    try {
      const res = await api.delete('/cart/', {
        data: { item_id: itemId },
      });

      setCart({
        items: res.data.items || [],
        total: res.data.total || 0,
        item_count: res.data.item_count || 0,
      });

      showToast('Item removed from your cart');
    } catch (err) {
      console.error('Failed to remove item:', err);
    }
  };

  const clearCart = async () => {
    try {
      await api.delete('/cart/');

      setCart({
        items: [],
        total: 0,
        item_count: 0,
      });

      showToast('Your cart is empty now');
    } catch (err) {
      console.error('Failed to clear cart:', err);
    }
  };

  const toggleWishlist = async (
    productOrId: string | number | ProductType
  ) => {
    const productId =
      typeof productOrId === 'object'
        ? productOrId.id
        : productOrId;

    try {
      const res = await api.post('/wishlist/', {
        product_id: productId,
      });

      if (res.data?.in_wishlist) {
        setWishlist((prev) =>
          prev.includes(productId)
            ? prev
            : [...prev, productId]
        );

        showToast('Saved to your wishlist');
      } else {
        setWishlist((prev) =>
          prev.filter((id) => id !== productId)
        );

        showToast('Removed from your wishlist');
      }
    } catch (err) {
      console.error('Failed to update wishlist:', err);
    }
  };

  const isInWishlist = (
    productOrId: string | number | ProductType
  ) => {
    const productId =
      typeof productOrId === 'object'
        ? productOrId.id
        : productOrId;

    return wishlist.includes(productId);
  };

  useEffect(() => {
    fetchCart();
    fetchWishlist();
  }, []);

  const isError = toast?.startsWith('⚠️');

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlist,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isInWishlist,
        fetchCart,
        fetchWishlist,
        launchPaperRocket,
        loading,
        toast,
        showToast,
      }}
    >
      {children}

      {/* Curved flying rocket overlay */}
      {rocketFlight && (
        <svg
          key={rocketFlight.id}
          className="fimiku-rocket-overlay"
          width={rocketFlight.viewportWidth}
          height={rocketFlight.viewportHeight}
          viewBox={`0 0 ${rocketFlight.viewportWidth} ${rocketFlight.viewportHeight}`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="rocketBodyGradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="35%" stopColor="#DCCBFF" />
              <stop offset="70%" stopColor="#9670D8" />
              <stop offset="100%" stopColor="#62409E" />
            </linearGradient>

            <linearGradient id="rocketFinGradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8F2FF" />
              <stop offset="100%" stopColor="#8760C5" />
            </linearGradient>

            <linearGradient id="rocketFlameGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FF5B24" />
              <stop offset="50%" stopColor="#FFB52E" />
              <stop offset="100%" stopColor="#FFF6B5" />
            </linearGradient>

            <radialGradient id="rocketWindowGradient" cx="35%" cy="30%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="35%" stopColor="#B9E7FF" />
              <stop offset="100%" stopColor="#5279B7" />
            </radialGradient>

            <filter id="rocketGlow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g>
            <animateMotion
              dur="850ms"
              path={rocketFlight.path}
              rotate="auto"
              fill="freeze"
              calcMode="paced"
            />

            {/* Rocket exhaust flame */}
            <g filter="url(#rocketGlow)">
              <path
                d="M-24 -5 Q-42 -1 -51 0 Q-40 5 -24 5Z"
                fill="url(#rocketFlameGradient)"
              >
                <animate
                  attributeName="d"
                  values="M-24 -5 Q-42 -1 -51 0 Q-40 5 -24 5Z;M-24 -5 Q-48 -1 -58 0 Q-43 5 -24 5Z;M-24 -5 Q-39 -1 -49 0 Q-39 5 -24 5Z"
                  dur="180ms"
                  repeatCount="indefinite"
                />
              </path>

              <path
                d="M-24 -2 Q-35 0 -42 0 Q-34 2 -24 2Z"
                fill="#FFF8D2"
              />
            </g>

            {/* Small exhaust smoke puffs */}
            <g fill="#CFC8DA" opacity=".8">
              <circle cx="-49" cy="-7" r="4">
                <animate attributeName="r" values="2;5;2" dur="500ms" repeatCount="indefinite" />
                <animate attributeName="opacity" values=".8;.25;0" dur="500ms" repeatCount="indefinite" />
              </circle>
              <circle cx="-58" cy="5" r="3">
                <animate attributeName="r" values="2;4;2" dur="600ms" repeatCount="indefinite" />
                <animate attributeName="opacity" values=".7;.2;0" dur="600ms" repeatCount="indefinite" />
              </circle>
              <circle cx="-43" cy="10" r="2.5">
                <animate attributeName="r" values="2;4;2" dur="450ms" repeatCount="indefinite" />
                <animate attributeName="opacity" values=".7;.2;0" dur="450ms" repeatCount="indefinite" />
              </circle>
            </g>

            {/* Rocket rear fins */}
            <path
              d="M-19 -7 L-31 -19 Q-35 -21 -34 -14 L-29 -3Z"
              fill="url(#rocketFinGradient)"
              stroke="#62409E"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />

            <path
              d="M-19 7 L-31 19 Q-35 21 -34 14 L-29 3Z"
              fill="url(#rocketFinGradient)"
              stroke="#62409E"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />

            {/* Main rocket body */}
            <path
              d="M-29 -8 Q-17 -15 8 -12 Q20 -9 30 0 Q20 9 8 12 Q-17 15 -29 8 Q-34 0 -29 -8Z"
              fill="url(#rocketBodyGradient)"
              stroke="#60418F"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />

            {/* Metallic highlight */}
            <path
              d="M-24 -6 Q-8 -12 8 -9 Q18 -7 25 -2"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity=".9"
            />

            {/* Rocket body side shadow */}
            <path
              d="M-23 7 Q-8 14 8 10 Q19 7 26 2"
              stroke="#51347F"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity=".6"
            />

            {/* Nose cone */}
            <path
              d="M8 -12 Q23 -9 30 0 Q23 9 8 12 Q14 0 8 -12Z"
              fill="#F8F4FF"
              stroke="#805AC7"
              strokeWidth="1.2"
            />

            {/* Cockpit glass */}
            <ellipse
              cx="-3"
              cy="-1"
              rx="6"
              ry="5.5"
              fill="url(#rocketWindowGradient)"
              stroke="#60418F"
              strokeWidth="1.5"
            />

            <path
              d="M-6 -3 Q-3 -6 0 -4"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinecap="round"
            />

            {/* Body panel details */}
            <path
              d="M-19 -7 L-19 7"
              stroke="#FFFFFF"
              strokeWidth="1"
              opacity=".7"
            />

            <circle cx="14" cy="-3" r="1.1" fill="#FFFFFF" />
            <circle cx="14" cy="3" r="1.1" fill="#FFFFFF" />
          </g>
        </svg>
      )}

      {/* BOOM impact at destination */}
      {rocketBlast && (
        <div
          key={rocketBlast.id}
          className="fimiku-rocket-blast"
          style={{
            left: rocketBlast.x,
            top: rocketBlast.y,
          }}
          aria-hidden="true"
        >
          <div className="fimiku-blast-flash" />
          <div className="fimiku-blast-ring" />
          <div className="fimiku-blast-cloud">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="fimiku-blast-text">BOOM!</div>
          <div className="fimiku-blast-particles">
            {Array.from({ length: 12 }, (_, index) => (
              <i
                key={index}
                style={{
                  '--particle-angle': `${index * 30}deg`,
                } as React.CSSProperties}
              />
            ))}
          </div>
        </div>
      )}

      {/* Existing confirmation toast */}
      {toast && (
        <div
          key={toastKey}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[9999] w-[calc(100%-2rem)] max-w-md"
        >
          <div
            className={`fimiku-toast relative overflow-hidden rounded-[26px] border px-4 py-4 shadow-2xl ${
              isError
                ? 'bg-white border-red-200'
                : 'bg-white border-[#e6dafa]'
            }`}
          >
            {!isError && (
              <>
                <div className="fimiku-sparkle sparkle-one">✦</div>
                <div className="fimiku-sparkle sparkle-two">✧</div>
                <div className="fimiku-sparkle sparkle-three">✦</div>
                <div className="absolute -right-8 -top-12 w-32 h-32 rounded-full bg-[#eee5ff] blur-2xl opacity-80" />
              </>
            )}

            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {!isError ? (
                  <div className="fimiku-cart-scene shrink-0">
                    <svg
                      viewBox="0 0 64 64"
                      className="fimiku-cart-icon"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M7 11H14L20 40H48L55 19H18"
                        stroke="#8C69CE"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M22 26H52L48 39H20"
                        fill="#B99AEF"
                        stroke="#8C69CE"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M25 30H46"
                        stroke="#EDE3FF"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <circle cx="25" cy="49" r="4" fill="#8C69CE" />
                      <circle cx="46" cy="49" r="4" fill="#8C69CE" />
                      <path
                        d="M29 17L34 22L43 12"
                        stroke="white"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>

                    <span className="fimiku-cart-glow" />
                  </div>
                ) : (
                  <div className="w-11 h-11 shrink-0 rounded-2xl bg-red-50 flex items-center justify-center text-red-500 text-xl">
                    !
                  </div>
                )}

                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#29213A]">
                    {isError
                      ? 'Oops! Something happened'
                      : toast}
                  </p>

                  <p className="text-xs text-[#837994] mt-1">
                    {isError
                      ? toast.replace('⚠️ ', '')
                      : `${cart.item_count} ${
                          cart.item_count === 1 ? 'item' : 'items'
                        } in your cart`}
                  </p>
                </div>
              </div>

              {!isError && (
                <Link
                  href="/cart"
                  className="fimiku-view-cart shrink-0 flex items-center gap-1 bg-[#9672D6] hover:bg-[#805AC7] text-white px-4 py-3 rounded-full text-xs font-bold shadow-lg shadow-purple-200 transition-colors"
                >
                  View Cart
                  <span className="fimiku-arrow">→</span>
                </Link>
              )}
            </div>

            {!isError && (
              <div className="relative mt-3 h-1 rounded-full bg-[#F0EAF9] overflow-hidden">
                <div className="fimiku-toast-progress h-full rounded-full bg-gradient-to-r from-[#C8A9FF] to-[#8E69D1]" />
              </div>
            )}
          </div>
        </div>
      )}

      <style jsx global>{`
        .fimiku-toast {
          animation: fimiku-toast-enter 650ms
            cubic-bezier(.18,1.4,.35,1) both;
          backdrop-filter: blur(14px);
        }

        .fimiku-cart-scene {
          position: relative;
          width: 54px;
          height: 54px;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: fimiku-cart-bounce 850ms
            cubic-bezier(.2,1.5,.4,1) both;
        }

        .fimiku-cart-icon {
          position: relative;
          z-index: 2;
          width: 49px;
          height: 49px;
          transform-origin: 50% 85%;
          animation: fimiku-cart-swing 900ms ease-in-out both;
          filter: drop-shadow(0 5px 5px rgba(137, 103, 197, .25));
        }

        .fimiku-cart-glow {
          position: absolute;
          bottom: 0;
          width: 35px;
          height: 7px;
          border-radius: 50%;
          background: rgba(151, 112, 216, .22);
          filter: blur(5px);
          animation: fimiku-shadow-pulse 850ms ease-in-out both;
        }

        .fimiku-sparkle {
          position: absolute;
          z-index: 2;
          color: #AC8BEA;
          font-size: 15px;
          pointer-events: none;
          animation: fimiku-sparkle-pop 900ms ease-out both;
        }

        .sparkle-one {
          top: 8px;
          left: 34%;
        }

        .sparkle-two {
          top: 12px;
          left: 65%;
          animation-delay: 100ms;
          font-size: 12px;
        }

        .sparkle-three {
          bottom: 13px;
          left: 49%;
          animation-delay: 180ms;
          font-size: 10px;
        }

        .fimiku-view-cart {
          animation: fimiku-button-pop 600ms 150ms
            cubic-bezier(.2,1.5,.4,1) both;
        }

        .fimiku-arrow {
          display: inline-block;
          transition: transform 200ms ease;
        }

        .fimiku-view-cart:hover .fimiku-arrow {
          transform: translateX(4px);
        }

        .fimiku-toast-progress {
          animation: fimiku-progress 3800ms linear forwards;
        }

        /* Full-screen rocket animation layer */
        .fimiku-rocket-overlay {
          position: fixed;
          inset: 0;
          z-index: 10001;
          width: 100vw;
          height: 100vh;
          overflow: visible;
          pointer-events: none;
        }

        /* Impact explosion */
        .fimiku-rocket-blast {
          position: fixed;
          z-index: 10002;
          width: 10px;
          height: 10px;
          pointer-events: none;
          transform: translate(-50%, -50%);
          animation: fimiku-boom-life 750ms ease-out both;
        }

        .fimiku-blast-flash {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: #FFFFFF;
          box-shadow:
            0 0 15px 8px rgba(255, 226, 143, .9),
            0 0 35px 18px rgba(255, 147, 62, .65);
          transform: translate(-50%, -50%);
          animation: fimiku-flash 300ms ease-out both;
        }

        .fimiku-blast-ring {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 20px;
          height: 20px;
          border: 4px solid #C49AFF;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          animation: fimiku-blast-ring 550ms ease-out both;
        }

        .fimiku-blast-cloud {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 80px;
          height: 65px;
          transform: translate(-50%, -50%);
          animation: fimiku-blast-cloud 550ms ease-out both;
        }

        .fimiku-blast-cloud span {
          position: absolute;
          display: block;
          border-radius: 50%;
          background: radial-gradient(
            circle at 35% 30%,
            #FFFFFF 0%,
            #E8D9FF 35%,
            #A77DE0 100%
          );
          box-shadow: 0 2px 8px rgba(104, 70, 159, .25);
        }

        .fimiku-blast-cloud span:nth-child(1) {
          width: 38px;
          height: 38px;
          left: 20px;
          top: 12px;
        }

        .fimiku-blast-cloud span:nth-child(2) {
          width: 29px;
          height: 29px;
          left: 3px;
          top: 22px;
        }

        .fimiku-blast-cloud span:nth-child(3) {
          width: 32px;
          height: 32px;
          right: 3px;
          top: 20px;
        }

        .fimiku-blast-cloud span:nth-child(4) {
          width: 25px;
          height: 25px;
          left: 17px;
          top: 1px;
        }

        .fimiku-blast-cloud span:nth-child(5) {
          width: 25px;
          height: 25px;
          right: 15px;
          top: 2px;
        }

        .fimiku-blast-cloud span:nth-child(6) {
          width: 27px;
          height: 27px;
          left: 26px;
          bottom: 0;
        }

        .fimiku-blast-text {
          position: absolute;
          left: 50%;
          top: 50%;
          white-space: nowrap;
          color: #7042B3;
          font-size: 19px;
          font-weight: 1000;
          letter-spacing: 1px;
          text-shadow:
            0 2px 0 white,
            0 4px 8px rgba(65, 38, 110, .3);
          transform: translate(-50%, -50%) rotate(-9deg);
          animation: fimiku-boom-text 650ms cubic-bezier(.2,1.5,.4,1) both;
        }

        .fimiku-blast-particles {
          position: absolute;
          inset: 0;
        }

        .fimiku-blast-particles i {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 7px;
          height: 7px;
          border-radius: 2px;
          background: #FFB95E;
          box-shadow: 0 0 5px rgba(255, 184, 93, .7);
          animation: fimiku-blast-particle 550ms ease-out both;
        }

        .fimiku-blast-particles i:nth-child(even) {
          background: #A77DE0;
        }

        @keyframes fimiku-boom-life {
          0% { opacity: 1; }
          75% { opacity: 1; }
          100% { opacity: 0; }
        }

        @keyframes fimiku-flash {
          0% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(.2);
          }
          35% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(2.3);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(3.5);
          }
        }

        @keyframes fimiku-blast-ring {
          0% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(.3);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(5);
          }
        }

        @keyframes fimiku-blast-cloud {
          0% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(.25);
          }
          45% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1.2);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(1.7);
          }
        }

        @keyframes fimiku-boom-text {
          0% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(.2) rotate(-20deg);
          }
          35% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1.35) rotate(-9deg);
          }
          75% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1) rotate(-9deg);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -75%) scale(.8) rotate(-9deg);
          }
        }

        @keyframes fimiku-blast-particle {
          0% {
            opacity: 1;
            transform:
              translate(-50%, -50%)
              rotate(var(--particle-angle))
              translateY(0)
              scale(1);
          }
          100% {
            opacity: 0;
            transform:
              translate(-50%, -50%)
              rotate(var(--particle-angle))
              translateY(-55px)
              scale(.2);
          }
        }

        @keyframes fimiku-toast-enter {
          0% {
            opacity: 0;
            transform: translateY(35px) scale(.82);
          }
          65% {
            opacity: 1;
            transform: translateY(-5px) scale(1.025);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes fimiku-cart-bounce {
          0% {
            transform: translateY(20px) scale(.45) rotate(-15deg);
          }
          55% {
            transform: translateY(-7px) scale(1.15) rotate(7deg);
          }
          75% {
            transform: translateY(3px) scale(.95) rotate(-3deg);
          }
          100% {
            transform: translateY(0) scale(1) rotate(0);
          }
        }

        @keyframes fimiku-cart-swing {
          0% { transform: rotate(-18deg); }
          35% { transform: rotate(13deg); }
          65% { transform: rotate(-8deg); }
          100% { transform: rotate(0); }
        }

        @keyframes fimiku-shadow-pulse {
          0%, 100% {
            transform: scale(.7);
            opacity: .4;
          }
          50% {
            transform: scale(1.2);
            opacity: 1;
          }
        }

        @keyframes fimiku-sparkle-pop {
          0% {
            opacity: 0;
            transform: scale(0) rotate(-45deg);
          }
          45% {
            opacity: 1;
            transform: scale(1.3) rotate(15deg);
          }
          100% {
            opacity: 0;
            transform: scale(.7) rotate(50deg);
          }
        }

        @keyframes fimiku-button-pop {
          0% { transform: scale(.75); opacity: 0; }
          65% { transform: scale(1.08); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }

        @keyframes fimiku-progress {
          from { width: 100%; }
          to { width: 0%; }
        }

        @media (prefers-reduced-motion: reduce) {
          .fimiku-toast,
          .fimiku-cart-scene,
          .fimiku-cart-icon,
          .fimiku-cart-glow,
          .fimiku-sparkle,
          .fimiku-view-cart,
          .fimiku-toast-progress,
          .fimiku-rocket-overlay,
          .fimiku-rocket-blast {
            animation: none !important;
          }
        }
      `}</style>
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      'useCart must be used within a CartProvider'
    );
  }

  return context;
};
