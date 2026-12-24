'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, Heart, Star, ShoppingBag } from 'lucide-react';
import { api } from '@/lib/api';
import { useCart, ProductType } from '@/context/CartContext';
import { getProductImage } from '@/lib/productImages';
import {
  CurrencySettings,
  getCurrencySettings,
  formatPrice,
} from '@/lib/currency';

const REMOVED_PRODUCT_SLUGS = new Set([
  'pastel-silicone-stacking-tower',
  'koala-textured-teething-ring',
  'silicone-foldable-tub',
]);

const REMOVED_PRODUCT_NAMES = new Set([
  'pastel geometric silicone stacking tower',
  'fimiku koala grip textured teething ring',
  'silicone foldable tub',
]);

const FALLBACK_PRODUCTS: ProductType[] = [
  {
    id: 16 as any,
    name: 'Baby Bath Tub',
    slug: 'silicon-foldable-basket',
    price: '2200.00',
    discount_price: '1089.34',
    final_price: '1089.34',
    category_name: 'Bath Toys',
    stock: 33,
    is_in_stock: true,
    description: 'A practical foldable silicone basket designed for convenient everyday use.',
    material: 'Silicone',
    target_age: 'Babies',
    features: ['Foldable design', 'Easy to store', 'Durable silicone'],
  } as ProductType,
  {
    id: 13 as any,
    name: '3 in 1 Pet slow feeder bowl',
    slug: '3-in-1-pet-slow-feeder-bowl',
    price: '1422.00',
    discount_price: '711.02',
    final_price: '711.02',
    image_url: '/products/02_pet_slow_feeder_bowl_3in1/image8.jpeg',
    category_name: 'Pet Toys',
    stock: 80,
    is_in_stock: true,
    description: 'Three-in-one slow feeder bowl for pets.',
    material: 'Silicone',
    target_age: 'Pets',
    features: ['Slow feeding', 'Easy to clean'],
  } as ProductType,
  {
    id: 14 as any,
    name: 'Dish Drying Mat',
    slug: 'silicone-kitchen-mat',
    price: '1544.00',
    discount_price: '772.38',
    final_price: '772.38',
    image_url: '/products/03_silicone_kitchen_mat/image14.jpeg',
    category_name: 'Kitchen Silicone',
    stock: 65,
    is_in_stock: true,
    description: 'Silicone dish drying mat.',
    material: 'Silicone',
    target_age: '',
    features: ['Reusable', 'Easy to clean'],
  } as ProductType,
  {
    id: 15 as any,
    name: 'Baby Feeding Set',
    slug: 'silicone-baby-feeding-set',
    price: '1723.00',
    discount_price: '861.50',
    final_price: '861.50',
    image_url: '/products/04_silicone_baby_feeding_set/image23.jpeg',
    category_name: 'Feeding Accessories',
    stock: 89,
    is_in_stock: true,
    description: 'Silicone feeding essentials for everyday mealtimes.',
    material: 'Silicone',
    target_age: '6 months+',
    features: ['Easy to clean', 'Reusable'],
  } as ProductType,
  {
    id: 22 as any,
    name: 'Pet Teether',
    slug: 'pet-teether',
    price: '549.00',
    image_url: '/products/pet-teether-yellow-blue.png',
    category_name: 'Pet Toys',
    stock: 0,
    is_in_stock: false,
    description: 'Star-shaped silicone pet teether available in yellow and blue.',
    material: 'Silicone',
    target_age: 'Pets',
    features: ['Star-shaped design', 'Available in yellow and blue', 'Textured chewing surface'],
  } as ProductType,
  {
    id: 23 as any,
    name: 'Baby Teether',
    slug: 'catalog-baby-teether',
    price: '549.00',
    image_url: '/products/baby-teether-main.jpg',
    category_name: 'Teething Toys',
    stock: 0,
    is_in_stock: false,
    description: 'Star-shaped baby teether.',
    material: 'Silicone',
    target_age: 'Babies',
    features: ['Star-shaped design', 'Textured surface'],
  } as ProductType,
];

const CATEGORIES: [string, string][] = [
  ['Teething Toys', 'teethers'],
  ['Bath Toys', 'bath'],
  ['Feeding Accessories', 'feeding'],
  ['Sensory Learning', 'sensory'],
  ['Baby Play', 'baby-play'],
  ['Kitchen Silicone', 'kitchen'],
];

function normalize(value: unknown): string {
  return String(value ?? '').trim().toLowerCase();
}

function normalizeName(value: unknown): string {
  return normalize(value).replace(/[^a-z0-9]/g, '');
}

function getDisplayProduct(product: ProductType): ProductType {
  if (normalize(product.slug) === 'silicon-foldable-basket') {
    return {
      ...product,
      name: 'Baby Bath Tub',
    };
  }

  return product;
}

function isRemovedProduct(product: any): boolean {
  const slug = normalize(product?.slug);
  const name = normalize(product?.name);

  return REMOVED_PRODUCT_SLUGS.has(slug) ||
    REMOVED_PRODUCT_NAMES.has(name);
}

function getProductKey(product: any): string {
  const sku = normalize(product?.sku);
  if (sku) return `sku:${sku}`;

  const slug = normalize(product?.slug);
  if (slug) return `slug:${slug}`;

  const name = normalizeName(product?.name);
  if (name) return `name:${name}`;

  return `id:${String(product?.id ?? '')}`;
}

function mergeAndDeduplicateProducts(
  fallbackProducts: ProductType[],
  liveProducts: ProductType[]
): ProductType[] {
  const result: ProductType[] = [];

  const matchesExisting = (candidate: any, existing: any): boolean => {
    if (
      candidate?.id != null &&
      existing?.id != null &&
      String(candidate.id) === String(existing.id)
    ) {
      return true;
    }

    const candidateSku = normalize(candidate?.sku);
    const existingSku = normalize(existing?.sku);

    if (candidateSku && existingSku && candidateSku === existingSku) {
      return true;
    }

    const candidateSlug = normalize(candidate?.slug);
    const existingSlug = normalize(existing?.slug);

    if (candidateSlug && existingSlug && candidateSlug === existingSlug) {
      return true;
    }

    const candidateName = normalizeName(candidate?.name);
    const existingName = normalizeName(existing?.name);

    return Boolean(
      candidateName &&
      existingName &&
      candidateName === existingName
    );
  };

  const fallbacks = fallbackProducts.filter(
    product => !isRemovedProduct(product)
  );

  const live = liveProducts.filter(
    product => !isRemovedProduct(product)
  );

  for (const product of fallbacks) {
    const index = result.findIndex(
      existing => matchesExisting(product, existing)
    );

    if (index === -1) result.push(product);
  }

  for (const product of live) {
    const index = result.findIndex(
      existing => matchesExisting(product, existing)
    );

    if (index === -1) {
      result.push(product);
    } else {
      result[index] = product;
    }
  }

  const seen = new Set<string>();

  return result.filter(product => {
    if (isRemovedProduct(product)) return false;

    const key = getProductKey(product);

    if (!key || key === 'id:' || seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}

function match(
  product: any,
  category: string,
  query: string
): boolean {
  const name = normalize(product?.name);
  const categoryName = normalize(
    product?.category_name ?? product?.category?.name
  );
  const categorySlug = normalize(
    product?.category_slug ?? product?.category?.slug
  );
  const slug = normalize(product?.slug);
  const sku = normalize(product?.sku);

  if (query.trim()) {
    const searchable = `${name} ${categoryName} ${categorySlug} ${slug} ${sku}`;

    if (!searchable.includes(normalize(query))) return false;
  }

  if (!category) return true;

  const aliases: Record<string, string[]> = {
    teethers: ['teether', 'teething'],
    bath: ['bath', 'foldable', 'basket', 'tub'],
    feeding: ['feeding'],
    sensory: ['sensory', 'stacking'],
    'baby-play': ['baby play', 'play', 'baby'],
    kitchen: ['kitchen', 'mat'],
  };

  const searchable = `${name} ${categoryName} ${categorySlug} ${slug}`;

  return (aliases[category] ?? [category]).some(
    alias => searchable.includes(alias)
  );
}

function sortProducts(
  items: ProductType[],
  sort: string
): ProductType[] {
  const result = [...items];

  const getPrice = (product: any) =>
    Number(
      product?.final_price ??
      product?.discount_price ??
      product?.price ??
      0
    );

  if (sort === 'price_low') {
    result.sort((a, b) => getPrice(a) - getPrice(b));
  } else if (sort === 'price_high') {
    result.sort((a, b) => getPrice(b) - getPrice(a));
  }

  return result;
}

function ShopContent() {
  const sp = useSearchParams();

  const [products, setProducts] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(true);

  const [cat, setCat] = useState(sp.get('category') || '');
  const [search, setSearch] = useState(sp.get('search') || '');
  const [sort, setSort] = useState('');

  const [currencySettings, setCurrencySettings] =
    useState<CurrencySettings | null>(null);

  const {
    addToCart,
    launchPaperRocket,
    toggleWishlist,
    isInWishlist,
  } = useCart();

  useEffect(() => {
    let active = true;

    async function loadCurrency() {
      try {
        const settings = await getCurrencySettings();

        if (active) {
          setCurrencySettings(settings);
        }
      } catch (error) {
        console.error('Failed to load currency settings:', error);
      }
    }

    void loadCurrency();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setCat(sp.get('category') || '');
    setSearch(sp.get('search') || '');
  }, [sp]);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      setLoading(true);

      try {
        const response = await api.get('/products/');
        const raw = response.data?.results ?? response.data;

        const live: ProductType[] = Array.isArray(raw) ? raw : [];

        const merged = mergeAndDeduplicateProducts(
          FALLBACK_PRODUCTS,
          live
        );

        const filtered = merged.filter(
          product => match(product, cat, search)
        );

        if (!cancelled) {
          setProducts(sortProducts(filtered, sort));
        }
      } catch (error) {
        console.error('Failed to load products:', error);

        const fallback = mergeAndDeduplicateProducts(
          FALLBACK_PRODUCTS,
          []
        ).filter(product => match(product, cat, search));

        if (!cancelled) {
          setProducts(sortProducts(fallback, sort));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadProducts();

    return () => {
      cancelled = true;
    };
  }, [cat, search, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 pb-20 bg-fimiku-softLavender">

      <div className="bg-white rounded-3xl p-6 border border-fimiku-lightBorder shadow-sm space-y-4">

        <div className="flex flex-col md:flex-row justify-between gap-4">

          <div>
            <span className="text-xs uppercase tracking-wider text-fimiku-cta font-bold">
              100% Food-Grade Silicone
            </span>

            <h1 className="text-3xl font-bold text-fimiku-darkText mt-1">
              Baby &amp; Child Essentials
            </h1>

            <p className="text-sm text-fimiku-secondaryText">
              Safe toys, feeding essentials and sensory play.
            </p>
          </div>

          <div className="flex gap-3">

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-fimiku-grayText" />

              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Search products..."
                className="pl-9 pr-4 py-2.5 rounded-full border text-xs"
              />
            </div>

            <select
              value={sort}
              onChange={event => setSort(event.target.value)}
              className="px-4 rounded-full border text-xs"
            >
              <option value="">Featured</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
            </select>

          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto">

          <button
            onClick={() => setCat('')}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap ${
              !cat
                ? 'bg-fimiku-cta text-white'
                : 'bg-fimiku-softLavender border'
            }`}
          >
            All Toys ({products.length})
          </button>

          {CATEGORIES.map(([name, slug]) => (
            <button
              key={slug}
              onClick={() => setCat(slug)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap ${
                cat === slug
                  ? 'bg-fimiku-cta text-white'
                  : 'bg-fimiku-softLavender border'
              }`}
            >
              {name}
            </button>
          ))}

        </div>
      </div>

      {loading ? (

        <div className="py-20 text-center">
          Loading products...
        </div>

      ) : products.length === 0 ? (

        <div className="py-16 text-center bg-white rounded-3xl">

          <p className="font-bold">
            No products found
          </p>

          <button
            onClick={() => {
              setCat('');
              setSearch('');
            }}
            className="mt-4 px-6 py-2.5 bg-fimiku-cta text-white rounded-full text-xs"
          >
            Show All Products
          </button>

        </div>

      ) : (

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">

          {products.map(originalProduct => {
            const product = getDisplayProduct(originalProduct);

            const price =
              (product as any).final_price ??
              product.discount_price ??
              product.price ??
              0;

            const originalPrice = Number(product.price ?? 0);
            const discountPrice = Number(price);

            return (
              <div
                key={getProductKey(product)}
                className="group relative bg-white rounded-3xl p-4 border border-fimiku-lightBorder shadow-[0_8px_22px_rgba(91,62,145,0.08)] transition-all duration-300 ease-out hover:-translate-y-2 hover:border-fimiku-lightPurple hover:shadow-[0_18px_38px_rgba(91,62,145,0.18)] [transform-style:preserve-3d]"
              >

                <Link href={`/product/${product.id}`}>

                  <div className="relative aspect-square rounded-2xl bg-fimiku-softLavender overflow-hidden [transform:translateZ(0)]">

                    <img
                      src={getProductImage(product)}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110 group-hover:rotate-[1deg]"
                    />

                  </div>

                  <h3 className="font-bold text-sm mt-3 text-fimiku-darkText transition-colors duration-300 group-hover:text-fimiku-cta">
                    {product.name}
                  </h3>

                </Link>

                <div className="flex items-center gap-1 text-amber-400 mt-2">

                  {[0, 1, 2, 3, 4].map(index => (
                    <Star
                      key={index}
                      className="w-3 h-3 fill-current"
                    />
                  ))}

                  <span className="text-[10px] text-gray-400">
                    5.0
                  </span>

                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t">

                  <div>

                    <b>
                      {formatPrice(
                        price,
                        currencySettings ?? undefined
                      )}
                    </b>

                    {product.discount_price &&
                      originalPrice > discountPrice && (
                        <div className="text-[11px] line-through text-gray-400">
                          {formatPrice(
                            originalPrice,
                            currencySettings ?? undefined
                          )}
                        </div>
                      )}

                  </div>

                  <button
                    onClick={async event => {
                      const sourceButton = event.currentTarget;

                      await addToCart(product, 1);

                      launchPaperRocket(sourceButton, 'cart');
                    }}
                    className="group/bag relative overflow-hidden p-2.5 rounded-2xl bg-fimiku-veryLightLavender text-fimiku-cta border border-fimiku-lightPurple/40 shadow-[0_4px_0_rgba(190,170,225,0.65)] transition-all duration-200 hover:-translate-y-1 hover:bg-fimiku-cta hover:text-white hover:shadow-[0_6px_0_rgba(76,48,125,0.45)] active:translate-y-1 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fimiku-primary focus-visible:ring-offset-2"
                    aria-label={`Add ${product.name} to cart`}
                  >
                    <ShoppingBag className="w-4 h-4 transition-transform duration-300 group-hover/bag:-rotate-12 group-hover/bag:scale-125" />
                  </button>

                  <button
                    onClick={() => toggleWishlist(product)}
                    className="group/heart p-2 rounded-xl transition-all duration-200 hover:bg-pink-50 hover:-translate-y-0.5 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300"
                    aria-label={`Add ${product.name} to wishlist`}
                  >
                    <Heart
                      className={`w-4 h-4 transition-all duration-300 group-hover/heart:scale-125 group-hover/heart:-rotate-6 ${
                        isInWishlist(product.id)
                          ? 'text-red-500 fill-current scale-110'
                          : 'text-fimiku-grayText'
                      }`}
                    />
                  </button>

                </div>
              </div>
            );
          })}

        </div>
      )}

    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center">
          Loading Fimiku Catalog...
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
