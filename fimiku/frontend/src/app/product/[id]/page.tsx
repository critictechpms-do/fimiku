
'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Heart,
  Star,
  Check,
  ArrowLeft,
  Plus,
  Minus,
  ShoppingBag,
  Droplets,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import { api } from '@/lib/api';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { getProductGallery } from '@/lib/productImages';

declare global {
  interface Window {
    dataLayer: Array<Record<string, unknown>>;
  }
}


/* =========================================================
   PRODUCT VIDEO MAPPING
========================================================= */

const LOCAL_PRODUCT_VIDEOS: Array<{
  match: string[];
  src: string;
}> = [
  {
    match: [
      'baby basket',
      'silicone foldable basket',
      'foldable basket',
    ],
    src: '/product-videos/baby-basket.mp4',
  },
  {
    match: [
      'silicone baby feeding set',
      'baby feeding set',
      'feeding set',
    ],
    src: '/product-videos/blue-teether.mp4',
  },
  {
    match: [
      'pet slow feeder',
      'slow feeder',
    ],
    src: '/product-videos/pet-slow-feeder.mp4',
  },
  {
    match: [
      'silicone kitchen mat',
      'kitchen mat',
      'dish drying mat',
    ],
    src: '/product-videos/silicone-kitchen-mat.mp4',
  },
];

/* Normalize product identity */

function normalizeProductIdentity(value: unknown): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

/* Find the correct video for a product */

function getLocalProductVideo(product: any): string {
  if (!product) return '';

  const name = normalizeProductIdentity(product.name);
  const slug = normalizeProductIdentity(product.slug);
  const sku = String(product.sku || '').trim().toLowerCase();

  /* BABY TEETHER VIDEO */

  if (
    name === 'baby teether' ||
    slug === 'catalog baby teether' ||
    sku === 'bgt-01f'
  ) {
    return '/product-videos/star-shaped-teether.mp4';
  }

  /* PET TEETHER VIDEO */

  if (
    name === 'pet teether' ||
    slug === 'pet teether' ||
    sku === 'pgt-01e'
  ) {
    return '/product-videos/dog-using-star-teether.mp4';
  }

  /* OTHER PRODUCT VIDEOS */

  const identity = `${name} ${slug} ${sku}`;

  const match = LOCAL_PRODUCT_VIDEOS.find((entry) =>
    entry.match.some((term) =>
      identity.includes(normalizeProductIdentity(term))
    )
  );

  return match?.src || '';
}

/* =========================================================
   FALLBACK PRODUCT DETAILS
========================================================= */

const LOCAL_TEETHER_PRODUCTS: Record<string, any> = {
  '22': {
    id: 22,
    name: 'Pet Teether',
    slug: 'pet-teether',
    sku: 'PGT-01E',
    price: '549.00',
    discount_price: null,
    image_url: '/products/pet-teether-yellow-blue.png',
    description:
      'Star-shaped silicone pet teether available in yellow and blue.',
    material: 'Silicone',
    target_age: 'Pets',
    stock: 0,
    is_in_stock: false,
    category: { name: 'Pet Toys' },
    features: [
      'Star-shaped design',
      'Available in yellow and blue',
      'Textured chewing surface',
    ],
    reviews: [],
    reviews_count: 0,
    average_rating: 5,
  },

  '23': {
    id: 23,
    name: 'Baby Teether',
    slug: 'catalog-baby-teether',
    sku: 'BGT-01F',
    price: '549.00',
    discount_price: null,
    image_url: '/products/baby-teether-main.jpg',
    description: 'Star-shaped baby teether.',
    material: 'Silicone',
    target_age: 'Babies',
    stock: 0,
    is_in_stock: false,
    category: { name: 'Teething Toys' },
    features: [
      'Star-shaped design',
      'Textured surface',
    ],
    reviews: [],
    reviews_count: 0,
    average_rating: 5,
  },
};

/* =========================================================
   BABY FEEDING SET GALLERY
========================================================= */

const FEEDING_SET_IMAGES = [
  '/products/baby-feeding-set.webp',
  '/products/baby-feeding-set-beige.webp',
  '/products/baby-feeding-set-purple.webp',
];

/* =========================================================
   PET TEETHER GALLERY
========================================================= */

const PET_TEETHER_IMAGES = [
  '/products/pet-teether-yellow-blue.png',
  '/products/pet-teether-dog.png',
];

/* Video poster frames extracted from the actual product videos. */

function getProductVideoPoster(videoUrl: string): string {
  return videoUrl.replace(/\.mp4$/i, '-poster.jpg');
}

/* =========================================================
   DISPLAY-ONLY PRODUCT NAME OVERRIDE
   Changes only the displayed name for the existing basket product.
   Product ID, SKU, slug, category, price, stock, images, description,
   features, reviews and all other API fields remain unchanged.
========================================================= */

function getDisplayProduct<T extends Record<string, any>>(product: T): T {
  if (!product) return product;

  const normalizedName = normalizeProductIdentity(product.name);
  const normalizedSlug = normalizeProductIdentity(product.slug);
  const normalizedSku = String(product.sku || '').trim().toLowerCase();
  const productId = String(product.id ?? '');

  const isExistingBasket =
    normalizedName === 'silicon foldable basket' ||
    normalizedSlug === 'silicon foldable basket' ||
    normalizedSlug === 'silicon foldable basket' ||
    normalizedSku === 'fim-basket-01' ||
    productId === '6ac5671a83b0c547ea8350ea';

  return isExistingBasket
    ? ({ ...product, name: 'Baby Bath Tub' } as T)
    : product;
}

/* =========================================================
   PRODUCT DETAIL PAGE
========================================================= */

export default function ProductDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [showProductVideo, setShowProductVideo] = useState(false);
  const [failedGalleryImages, setFailedGalleryImages] =
    useState<string[]>([]);

  const {
    addToCart,
    launchPaperRocket,
    toggleWishlist,
    isInWishlist,
    showToast,
  } = useCart();

  const { isAuthenticated } = useAuth();

  /* =======================================================
     FETCH PRODUCT
  ======================================================= */

  useEffect(() => {
    let mounted = true;

    const fetchProduct = async () => {
      try {
        const res = await api.get(`/products/${params.id}/`);

        if (mounted) {
          setProduct(getDisplayProduct(res.data));
        }
      } catch (error) {
        console.error(
          'Failed to load product detail:',
          error
        );

        if (
          mounted &&
          LOCAL_TEETHER_PRODUCTS[params.id]
        ) {
          setProduct(LOCAL_TEETHER_PRODUCTS[params.id]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchProduct();

    return () => {
      mounted = false;
    };
  }, [params.id]);

  /* =======================================================
     GA4 - VIEW ITEM TRACKING
     Sends one view_item event after a product has loaded.
     GTM listens for the custom event name: view_item.
  ======================================================= */

  const trackedViewItemId = useRef<string | null>(null);

  useEffect(() => {
    if (!product || product.id === undefined || product.id === null) {
      return;
    }

    const productId = String(product.id);

    // Avoid duplicate events caused by re-renders or React Strict Mode.
    if (trackedViewItemId.current === productId) {
      return;
    }

    const rawPrice = product.discount_price ?? product.price;
    const numericPrice = Number(rawPrice);
    const price = Number.isFinite(numericPrice) ? numericPrice : 0;

    const item = {
      item_id: String(product.sku || product.id),
      item_name: String(product.name || 'Unnamed product'),
      item_brand: 'Fimiku',
      ...(product.category?.name
        ? { item_category: String(product.category.name) }
        : {}),
      ...(product.sku ? { item_variant: String(product.sku) } : {}),
      price,
      quantity: 1,
    };

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({
      event: 'view_item',
      ecommerce: {
        currency: 'INR',
        value: price,
        items: [item],
      },
    });

    trackedViewItemId.current = productId;
  }, [product]);

  /* =======================================================
     PRODUCT IDENTIFICATION
  ======================================================= */

  const productName = normalizeProductIdentity(product?.name);
  const productSlug = normalizeProductIdentity(product?.slug);
  const productSku = String(product?.sku || '').trim().toLowerCase();

  const isPetTeether =
    productName === 'pet teether' ||
    productSlug === 'pet teether' ||
    productSku === 'pgt-01e';

  const isBabyTeether =
    productName === 'baby teether' ||
    productSlug === 'catalog baby teether' ||
    productSku === 'bgt-01f';

  const isFeedingSet =
    (
      productName.includes('baby') &&
      productName.includes('feeding') &&
      productName.includes('set')
    ) ||
    productSlug === 'silicone baby feeding set';

  /* =======================================================
     CORRECT VIDEO ASSIGNMENT
  ======================================================= */

  const productVideo = getLocalProductVideo(product);

  /* =======================================================
     PRODUCT GALLERY
  ======================================================= */

  const galleryImages: string[] = isPetTeether
    ? PET_TEETHER_IMAGES
    : isFeedingSet
      ? FEEDING_SET_IMAGES
      : (getProductGallery(product) || []).filter(
          (image: unknown): image is string =>
            typeof image === 'string' &&
            image.trim().length > 0
        );

  const safeGallery = galleryImages.filter(
    (image) => !failedGalleryImages.includes(image)
  );

  /* Reset gallery when product changes */

  useEffect(() => {
    setActiveImage(0);
    setShowProductVideo(false);
    setFailedGalleryImages([]);
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (activeImage >= safeGallery.length) {
      setActiveImage(0);
    }
  }, [activeImage, safeGallery.length]);

  const handleGalleryImageError = (imageUrl: string) => {
    setFailedGalleryImages((current) =>
      current.includes(imageUrl)
        ? current
        : [...current, imageUrl]
    );

    setActiveImage(0);
  };

  /* =======================================================
     GALLERY NAVIGATION
  ======================================================= */

  const totalGallerySlides =
    safeGallery.length + (productVideo ? 1 : 0);

  const activeSlideIndex = showProductVideo
    ? safeGallery.length
    : activeImage;

  const selectGallerySlide = (index: number) => {
    if (
      productVideo &&
      index === safeGallery.length
    ) {
      setShowProductVideo(true);
      return;
    }

    setShowProductVideo(false);
    setActiveImage(index);
  };

  const showPreviousImage = () => {
    if (totalGallerySlides < 2) return;

    selectGallerySlide(
      (
        activeSlideIndex -
        1 +
        totalGallerySlides
      ) % totalGallerySlides
    );
  };

  const showNextImage = () => {
    if (totalGallerySlides < 2) return;

    selectGallerySlide(
      (activeSlideIndex + 1) %
        totalGallerySlides
    );
  };

  /* =======================================================
     ADD TO CART - PAPER ROCKET ANIMATION
  ======================================================= */

  const handleAddToCart = async (
    sourceButton: HTMLButtonElement
  ) => {
    if (!product) return;

    const added = await addToCart(product, quantity);

    if (!added) return;

    // Launch the existing paper rocket towards the cart icon.
    launchPaperRocket(sourceButton, 'cart');
  };

  /* =======================================================
     BUY NOW - PAPER ROCKET ANIMATION
  ======================================================= */

  const handleBuyNow = (
    sourceButton: HTMLButtonElement
  ) => {
    if (!product) return;

    // Launch the existing paper rocket towards the bag icon.
    launchPaperRocket(sourceButton, 'bag');

    sessionStorage.setItem(
      'fimiku_buy_now',
      JSON.stringify({
        product,
        quantity,
      })
    );

    // Allow the existing rocket animation to play before checkout.
    window.setTimeout(() => {
      router.push('/checkout?mode=buy-now');
    }, 850);
  };

  /* =======================================================
     SUBMIT REVIEW
  ======================================================= */

  const handleReviewSubmit = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    if (!reviewComment.trim()) return;

    if (!isAuthenticated) {
      showToast(
        '⚠️ Please sign in to write a product review.'
      );
      return;
    }

    setSubmittingReview(true);

    try {
      await api.post('/reviews/', {
        product_id: product.id,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });

      showToast('⭐ Thank you for your review!');

      setReviewComment('');

      const res = await api.get(
        `/products/${params.id}/`
      );

      setProduct(getDisplayProduct(res.data));
    } catch {
      showToast(
        '⚠️ Could not submit review. Please try again.'
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  /* =======================================================
     LOADING STATE
  ======================================================= */

  if (loading) {
    return (
      <div className="py-32 text-center text-xs text-fimiku-grayText">
        Loading product details...
      </div>
    );
  }

  /* =======================================================
     PRODUCT NOT FOUND
  ======================================================= */

  if (!product) {
    return (
      <div className="max-w-xl mx-auto py-24 text-center space-y-4">
        <h2 className="text-2xl font-bold text-fimiku-darkText">
          Product Not Found
        </h2>

        <p className="text-xs text-fimiku-secondaryText">
          The product you are looking for might have moved.
        </p>

        <Link
          href="/shop"
          className="inline-block px-6 py-2.5 bg-fimiku-cta text-white text-xs font-semibold rounded-full"
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  const currentImage = safeGallery[activeImage] || '';

  /* =======================================================
     MAIN PAGE
  ======================================================= */

  return (
    <div className="max-w-7xl 2xl:max-w-[1720px] 3xl:max-w-[1840px] mx-auto px-4 sm:px-6 2xl:px-10 py-8 space-y-12 pb-36 md:pb-24 bg-fimiku-softLavender">

      {/* BACK TO CATALOG */}

      <Link
        href="/shop"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-fimiku-secondaryText hover:text-fimiku-primary transition"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Catalog
      </Link>

      <div className="grid md:grid-cols-2 gap-10 items-start">

        {/* PRODUCT GALLERY */}

        <div className="flex items-start gap-3 sm:gap-4">

          {/* THUMBNAILS */}

          <div className="flex w-[64px] sm:w-[76px] shrink-0 flex-col gap-2.5 max-h-[620px] overflow-y-auto pr-1">

            {safeGallery.map((image, index) => (
              <button
                key={image}
                type="button"
                onClick={() =>
                  selectGallerySlide(index)
                }
                aria-label={`Select product image ${index + 1}`}
                aria-pressed={
                  !showProductVideo &&
                  activeImage === index
                }
                className={`aspect-square w-full rounded-xl bg-white overflow-hidden border transition ${
                  !showProductVideo &&
                  activeImage === index
                    ? 'border-fimiku-cta ring-1 ring-fimiku-cta'
                    : 'border-fimiku-lightBorder hover:border-fimiku-primary'
                }`}
              >
                <img
                  src={image}
                  alt={`${product.name} thumbnail ${index + 1}`}
                  className="h-full w-full object-contain p-1"
                  onError={() =>
                    handleGalleryImageError(image)
                  }
                />
              </button>
            ))}

            {/* VIDEO THUMBNAIL */}

            {productVideo && (
              <button
                type="button"
                onClick={() =>
                  selectGallerySlide(safeGallery.length)
                }
                aria-label="Open product video slide"
                aria-pressed={showProductVideo}
                className={`relative aspect-square w-full overflow-hidden rounded-xl border bg-gray-900 text-white transition ${
                  showProductVideo
                    ? 'border-fimiku-cta ring-1 ring-fimiku-cta'
                    : 'border-fimiku-lightBorder hover:border-fimiku-primary'
                }`}
              >
                <img
                  src={getProductVideoPoster(productVideo)}
                  alt={`${product.name} video preview`}
                  className="absolute inset-0 h-full w-full object-cover"
                />

                <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/20">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-gray-900 text-sm shadow">
                    ▶
                  </span>

                  <span className="text-[9px] font-semibold tracking-wide text-white drop-shadow">
                    VIDEO
                  </span>
                </span>
              </button>
            )}

          </div>

          {/* MAIN GALLERY DISPLAY */}

          <div className="relative min-w-0 flex-1 aspect-square rounded-3xl bg-white overflow-hidden border border-fimiku-lightBorder shadow-sm">

            {showProductVideo && productVideo ? (

              <video
                key={productVideo}
                src={productVideo}
                poster={getProductVideoPoster(productVideo)}
                controls
                controlsList="nodownload noplaybackrate"
                disablePictureInPicture
                playsInline
                preload="metadata"
                onContextMenu={(event) => event.preventDefault()}
                className="h-full w-full bg-black object-contain"
              >
                Your browser does not support the product video.
              </video>

            ) : currentImage ? (

              <img
                key={currentImage}
                src={currentImage}
                alt={`${product.name} image ${activeImage + 1}`}
                className="h-full w-full object-contain p-4 sm:p-6 transition-opacity duration-300"
                onError={() =>
                  handleGalleryImageError(currentImage)
                }
              />

            ) : (

              <div
                className="flex h-full w-full items-center justify-center p-8 text-center text-sm text-fimiku-grayText"
                role="status"
              >
                Product image unavailable
              </div>

            )}

            {/* PREVIOUS BUTTON */}

            <button
              type="button"
              onClick={showPreviousImage}
              aria-label="Previous gallery slide"
              disabled={totalGallerySlides < 2}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow-md disabled:opacity-30"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            {/* NEXT BUTTON */}

            <button
              type="button"
              onClick={showNextImage}
              aria-label="Next gallery slide"
              disabled={totalGallerySlides < 2}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow-md disabled:opacity-30"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            {/* WISHLIST */}

            <button
              type="button"
              onClick={() =>
                toggleWishlist(product)
              }
              aria-label="Toggle wishlist"
              className="absolute top-3 right-3 p-2.5 rounded-full bg-white/90 hover:bg-white text-fimiku-darkText shadow-md transition"
            >
              <Heart
                className={`w-5 h-5 ${
                  isInWishlist(product.id)
                    ? 'fill-red-500 text-red-500'
                    : 'text-fimiku-grayText'
                }`}
              />
            </button>

            {/* SLIDE COUNTER */}

            <span className="absolute bottom-3 left-3 bg-white/90 text-fimiku-darkText text-[10px] font-bold px-3 py-1.5 rounded-full shadow-sm border border-fimiku-lightBorder">
              {totalGallerySlides
                ? `${activeSlideIndex + 1} / ${totalGallerySlides}${
                    showProductVideo
                      ? ' · VIDEO'
                      : ''
                  }`
                : 'No images'}
            </span>

          </div>
        </div>

        {/* PRODUCT DETAILS */}

        <div className="space-y-6">

          {/* PRODUCT NAME */}

          <div className="space-y-2">

            <span className="text-xs font-bold text-fimiku-cta uppercase tracking-wider">
              {product.category?.name ||
                '100% Food-Grade Silicone'}
            </span>

            <h1 className="text-2xl sm:text-3xl font-bold text-fimiku-darkText">
              {product.name}
            </h1>

            {/* RATINGS */}

            <div className="flex items-center gap-2 pt-1">

              <div className="flex text-amber-400">
                {[...Array(5)].map((_, index) => (
                  <Star
                    key={index}
                    className={`w-4 h-4 ${
                      index <
                      Math.round(
                        product.average_rating || 5
                      )
                        ? 'fill-amber-400'
                        : 'text-gray-200'
                    }`}
                  />
                ))}
              </div>

              <span className="text-xs font-semibold text-fimiku-darkText">
                {product.average_rating || 5.0}
              </span>

              <span className="text-xs text-fimiku-grayText">
                ({product.reviews_count ||
                  product.reviews?.length ||
                  1} parent reviews)
              </span>

            </div>
          </div>

          {/* PRICE */}

          <div className="flex items-baseline gap-3 p-4 bg-white rounded-2xl border border-fimiku-lightBorder shadow-sm">

            <span className="text-2xl sm:text-3xl font-bold text-fimiku-darkText">
              ₹{product.discount_price || product.price}
            </span>

            {product.discount_price && (
              <>
                <span className="text-sm text-fimiku-grayText line-through">
                  ₹{product.price}
                </span>

                <span className="text-xs bg-fimiku-veryLightLavender text-fimiku-cta border border-fimiku-lightPurple/40 font-bold px-2.5 py-0.5 rounded-full">
                  Save ₹
                  {Number(product.price) -
                    Number(product.discount_price)}
                </span>
              </>
            )}

          </div>

          {/* DESCRIPTION */}

          <p className="text-xs sm:text-sm text-fimiku-secondaryText leading-relaxed">
            {product.description}
          </p>

          {/* PRODUCT HIGHLIGHTS */}

          <div className="space-y-3 bg-white p-5 rounded-2xl border border-fimiku-lightBorder shadow-sm">

            <h3 className="text-xs font-bold text-fimiku-darkText uppercase tracking-wide">
              Product Highlights
            </h3>

            <p className="text-xs text-fimiku-secondaryText font-medium">
              🌿 <strong>Material:</strong>{' '}
              {product.material ||
                '100% Food-Grade Platinum Silicone'}
            </p>

            {product.features &&
              product.features.length > 0 && (
                <ul className="space-y-1.5 pt-1">

                  {product.features.map(
                    (feature: string, index: number) => (
                      <li
                        key={index}
                        className="flex items-center gap-2 text-xs text-fimiku-secondaryText"
                      >
                        <Check className="w-3.5 h-3.5 text-fimiku-cta flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    )
                  )}

                </ul>
              )}

          </div>

          {/* QUANTITY */}

          <div className="space-y-4 pt-2">

            <div className="flex items-center gap-4">

              <span className="text-xs font-semibold text-fimiku-darkText">
                Quantity:
              </span>

              <div className="flex items-center border border-fimiku-lightBorder rounded-full bg-white px-2 py-1">

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) =>
                      Math.max(1, current - 1)
                    )
                  }
                  aria-label="Decrease quantity"
                  className="p-1 text-fimiku-grayText hover:text-fimiku-darkText"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>

                <span className="px-4 text-xs font-bold text-fimiku-darkText">
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) =>
                      Math.min(
                        product.stock || 99,
                        current + 1
                      )
                    )
                  }
                  aria-label="Increase quantity"
                  className="p-1 text-fimiku-grayText hover:text-fimiku-darkText"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>

              </div>

              <span className="text-[11px] text-fimiku-grayText">
                {product.stock > 0
                  ? `(${product.stock} in stock)`
                  : 'Available'}
              </span>

            </div>

            {/* PURCHASE BUTTONS */}

            <div className="grid grid-cols-2 gap-3 pt-2">

              {/* DESKTOP ADD TO BAG */}

              <button
                type="button"
                onClick={(event) =>
                  void handleAddToCart(event.currentTarget)
                }
                className="py-3.5 px-4 bg-white border border-fimiku-lightBorder text-fimiku-darkText font-semibold text-xs sm:text-sm rounded-full hover:bg-fimiku-veryLightLavender transition shadow-sm flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4 text-fimiku-cta" />
                Add to Bag
              </button>

              {/* BUY NOW */}

              <button
                type="button"
                onClick={(event) =>
                  handleBuyNow(event.currentTarget)
                }
                className="py-3.5 px-4 bg-fimiku-cta hover:bg-fimiku-primary text-white font-semibold text-xs sm:text-sm rounded-full transition shadow-md"
              >
                Buy Now
              </button>

            </div>
          </div>

          {/* TRUST INDICATORS */}

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-fimiku-lightBorder text-[11px] text-fimiku-secondaryText">

            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-fimiku-cta" />
              <span>
                100% Certified Platinum Silicone
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Droplets className="w-4 h-4 text-fimiku-primary" />
              <span>
                Dishwasher &amp; Sterilizer Safe
              </span>
            </div>

          </div>

        </div>
      </div>

      {/* REVIEWS */}

      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-fimiku-lightBorder shadow-sm space-y-8">

        <div className="space-y-1">

          <h2 className="text-xl sm:text-2xl font-bold text-fimiku-darkText">
            Parent Reviews &amp; Feedback
          </h2>

          <p className="text-xs text-fimiku-secondaryText">
            Real experiences from parents using Fimiku essentials
          </p>

        </div>

        {/* EXISTING REVIEWS */}

        <div className="space-y-4 divide-y divide-fimiku-lightBorder">

          {product.reviews &&
          product.reviews.length > 0 ? (

            product.reviews.map((review: any) => (

              <div
                key={review.id}
                className="pt-4 first:pt-0 space-y-1.5"
              >

                <div className="flex items-center justify-between">

                  <span className="font-bold text-xs text-fimiku-darkText">
                    {review.user_name ||
                      'Verified Parent'}
                  </span>

                  <div className="flex text-amber-400">
                    {[...Array(review.rating || 5)].map(
                      (_, index) => (
                        <Star
                          key={index}
                          className="w-3 h-3 fill-current"
                        />
                      )
                    )}
                  </div>

                </div>

                <p className="text-xs text-fimiku-secondaryText leading-relaxed">
                  {review.comment}
                </p>

              </div>

            ))

          ) : (

            <p className="text-xs text-fimiku-grayText py-2">
              No reviews yet for this product. Be the first to review!
            </p>

          )}

        </div>

        {/* REVIEW FORM */}

        <form
          onSubmit={handleReviewSubmit}
          className="pt-6 border-t border-fimiku-lightBorder space-y-4"
        >

          <h3 className="font-bold text-xs uppercase tracking-wider text-fimiku-darkText">
            Leave a Review
          </h3>

          {/* STAR RATING */}

          <div className="flex items-center gap-3">

            <span className="text-xs text-fimiku-secondaryText">
              Rating:
            </span>

            <div className="flex gap-1">

              {[1, 2, 3, 4, 5].map((star) => (

                <button
                  key={star}
                  type="button"
                  onClick={() =>
                    setReviewRating(star)
                  }
                  aria-label={`Rate ${star} stars`}
                  className={`p-1 ${
                    star <= reviewRating
                      ? 'text-amber-400'
                      : 'text-gray-300'
                  }`}
                >
                  <Star className="w-4 h-4 fill-current" />
                </button>

              ))}

            </div>
          </div>

          {/* REVIEW TEXT */}

          <textarea
            rows={3}
            value={reviewComment}
            onChange={(event) =>
              setReviewComment(event.target.value)
            }
            placeholder="Share how this product helped your little one..."
            className="w-full p-3.5 text-xs bg-fimiku-softLavender border border-fimiku-lightBorder rounded-2xl focus:outline-none focus:border-fimiku-primary text-fimiku-darkText resize-none"
          />

          <button
            type="submit"
            disabled={
              submittingReview ||
              !reviewComment.trim()
            }
            className="px-5 py-2.5 rounded-full bg-fimiku-cta text-white text-xs font-semibold disabled:opacity-50"
          >
            {submittingReview
              ? 'Submitting...'
              : 'Submit Review'}
          </button>

        </form>

      </div>

      {/* MOBILE BOTTOM PURCHASE BAR */}

      <div className="md:hidden fixed bottom-14 left-0 right-0 z-30 bg-white/95 backdrop-blur-lg border-t border-fimiku-lightBorder p-3 px-4 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] flex items-center justify-between gap-3 animate-fade-in">

        <div>

          <div className="text-sm font-bold text-fimiku-darkText">
            ₹{product.discount_price || product.price}
          </div>

          <span className="text-[10px] text-fimiku-cta font-semibold">
            Free Express Delivery
          </span>

        </div>

        <div className="flex items-center gap-2">

          {/* MOBILE WISHLIST */}

          <button
            type="button"
            onClick={() =>
              toggleWishlist(product)
            }
            aria-label="Toggle wishlist"
            className="p-2.5 rounded-full border border-fimiku-lightBorder bg-white text-fimiku-darkText shadow-sm"
          >
            <Heart
              className={`w-4 h-4 ${
                isInWishlist(product.id)
                  ? 'fill-red-500 text-red-500'
                  : 'text-fimiku-grayText'
              }`}
            />
          </button>

          {/* MOBILE ADD TO BAG */}

          <button
            type="button"
            onClick={(event) =>
              void handleAddToCart(event.currentTarget)
            }
            className="py-2.5 px-5 bg-fimiku-cta hover:bg-fimiku-primary text-white font-bold text-xs rounded-full transition shadow-md flex items-center justify-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Add to Bag</span>
          </button>

        </div>
      </div>

    </div>
  );
}
