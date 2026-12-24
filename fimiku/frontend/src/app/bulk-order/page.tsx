
'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Package,
  Send,
  ShoppingBag,
  Search,
  X,
  Plus,
  Minus,
} from 'lucide-react';
import { api } from '@/lib/api';

type Category = {
  id: string;
  name: string;
  slug: string;
  image_url?: string;
};

type Product = {
  id: string;
  name: string;
  slug?: string;
  sku?: string;
  category_name: string;
  category_slug: string;
  image_url?: string;
  final_price?: string | number;
  stock: number;
  is_in_stock: boolean;
};

type SelectedProduct = {
  id: string;
  name: string;
  category: string;
  quantity: number;
};

type FormState = {
  company_name: string;
  contact_name: string;
  email: string;
  phone: string;
  message: string;
};

const initialForm: FormState = {
  company_name: '',
  contact_name: '',
  email: '',
  phone: '',
  message: '',
};

// Products excluded from the Shop page.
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

function isRemovedProduct(product: Product): boolean {
  const slug = String(product.slug || '').trim().toLowerCase();
  const name = String(product.name || '').trim().toLowerCase();

  return (
    REMOVED_PRODUCT_SLUGS.has(slug) ||
    REMOVED_PRODUCT_NAMES.has(name)
  );
}

// Same six fallback products used by the Shop page.
const FALLBACK_PRODUCTS: Product[] = [
  {
    id: '16',
    name: 'Baby Bath Tub',
    slug: 'silicon-foldable-basket',
    category_name: 'Bath Toys',
    category_slug: 'bath-toys',
    image_url: '',
    stock: 33,
    is_in_stock: true,
  },
  {
    id: '13',
    name: '3 in 1 Pet slow feeder bowl',
    slug: '3-in-1-pet-slow-feeder-bowl',
    category_name: 'Pet Toys',
    category_slug: 'pet-toys',
    image_url: '/products/02_pet_slow_feeder_bowl_3in1/image8.jpeg',
    stock: 80,
    is_in_stock: true,
  },
  {
    id: '14',
    name: 'Dish Drying Mat',
    slug: 'silicone-kitchen-mat',
    category_name: 'Kitchen Silicone',
    category_slug: 'kitchen-silicone',
    image_url: '/products/03_silicone_kitchen_mat/image14.jpeg',
    stock: 65,
    is_in_stock: true,
  },
  {
    id: '15',
    name: 'Baby Feeding Set',
    slug: 'silicone-baby-feeding-set',
    category_name: 'Feeding Accessories',
    category_slug: 'feeding-accessories',
    image_url: '/products/04_silicone_baby_feeding_set/image23.jpeg',
    stock: 89,
    is_in_stock: true,
  },
  {
    id: '22',
    name: 'Pet Teether',
    slug: 'pet-teether',
    category_name: 'Pet Toys',
    category_slug: 'pet-toys',
    image_url: '/products/pet-teether-yellow-blue.png',
    stock: 0,
    is_in_stock: false,
  },
  {
    id: '23',
    name: 'Baby Teether',
    slug: 'catalog-baby-teether',
    category_name: 'Feeding Accessories',
    category_slug: 'feeding-accessories',
    image_url: '/products/baby-teether-main.jpg',
    stock: 0,
    is_in_stock: false,
  },
];

// Merge fallback and live products without duplicates.
// Live API information takes priority.
function mergeAndDeduplicateProducts(
  fallbackProducts: Product[],
  liveProducts: Product[]
): Product[] {
  const combined = [...fallbackProducts, ...liveProducts];
  const uniqueProducts = new Map<string, Product>();

  combined.forEach((product) => {
    if (isRemovedProduct(product)) return;

    const key = [
      product.id,
      product.sku || '',
      product.slug || '',
      product.name.trim().toLowerCase(),
    ]
      .join('|')
      .toLowerCase();

    const existingEntry = Array.from(uniqueProducts.entries()).find(
      ([, existingProduct]) =>
        existingProduct.id === String(product.id) ||
        Boolean(
          product.sku &&
          existingProduct.sku &&
          existingProduct.sku === product.sku
        ) ||
        Boolean(
          product.slug &&
          existingProduct.slug &&
          existingProduct.slug === product.slug
        ) ||
        existingProduct.name.trim().toLowerCase() ===
          product.name.trim().toLowerCase()
    );

    if (existingEntry) {
      uniqueProducts.set(existingEntry[0], {
        ...existingEntry[1],
        ...product,
        id: String(product.id),
      });
    } else {
      uniqueProducts.set(key, {
        ...product,
        id: String(product.id),
      });
    }
  });

  return Array.from(uniqueProducts.values());
}

export default function BulkOrderPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
  const [form, setForm] = useState<FormState>(initialForm);

  const [search, setSearch] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadCatalog = async () => {
      setLoadingProducts(true);

      try {
        const [categoryResult, productResult] = await Promise.allSettled([
          api.get('/categories/'),
          api.get('/products/'),
        ]);

        if (!active) return;

        let categoryData: Category[] = [];
        let liveProducts: Product[] = [];

        if (categoryResult.status === 'fulfilled') {
          const data = categoryResult.value.data;

          categoryData = Array.isArray(data)
            ? data
            : data?.results || [];
        }

        if (productResult.status === 'fulfilled') {
          const data = productResult.value.data;

          liveProducts = (Array.isArray(data)
            ? data
            : data?.results || []
          ).map((product: Product) => ({
            ...product,
            id: String(product.id),
          }));
        }

        // Merge API products with the six Shop fallback products.
        const mergedProducts = mergeAndDeduplicateProducts(
          FALLBACK_PRODUCTS,
          liveProducts
        );

        // Add fallback categories only when they do not already exist.
        // Compare both names and slugs to prevent duplicates.
        const mergedCategories = [...categoryData];

        FALLBACK_PRODUCTS.forEach((product) => {
          const normalizedName = product.category_name.trim().toLowerCase();
          const normalizedSlug = product.category_slug.trim().toLowerCase();

          const exists = mergedCategories.some(
            (category) =>
              category.name.trim().toLowerCase() === normalizedName ||
              category.slug.trim().toLowerCase() === normalizedSlug
          );

          if (!exists) {
            mergedCategories.push({
              id: product.category_slug,
              name: product.category_name,
              slug: product.category_slug,
            });
          }
        });

        // Remove any remaining duplicate API categories.
        const uniqueCategories = mergedCategories.filter(
          (category, index, array) => {
            const name = category.name.trim().toLowerCase();
            const slug = category.slug.trim().toLowerCase();

            return (
              array.findIndex(
                (item) =>
                  item.name.trim().toLowerCase() === name ||
                  item.slug.trim().toLowerCase() === slug
              ) === index
            );
          }
        );

        // Match products to the actual category slugs from the API.
        const normalizedProducts = mergedProducts.map((product) => {
          const matchingCategory = uniqueCategories.find(
            (category) =>
              category.name.trim().toLowerCase() ===
              product.category_name.trim().toLowerCase()
          );

          const productWithCategory = matchingCategory
            ? { ...product, category_slug: matchingCategory.slug }
            : product;

          // Keep the existing product identity, but show its updated display name.
          if (
            String(productWithCategory.slug || '').trim().toLowerCase() ===
            'silicon-foldable-basket'
          ) {
            return {
              ...productWithCategory,
              name: 'Baby Bath Tub',
            };
          }

          return productWithCategory;
        });

        setCategories(uniqueCategories);
        setProducts(normalizedProducts);

        if (productResult.status === 'rejected') {
          console.warn(
            'Live products could not be loaded. Showing Shop fallback products.'
          );
        }
      } catch (err) {
        console.error('Failed to load Wholesale catalog:', err);

        if (active) {
          setCategories([]);
          setProducts(FALLBACK_PRODUCTS);
        }
      } finally {
        if (active) {
          setLoadingProducts(false);
        }
      }
    };

    loadCatalog();

    return () => {
      active = false;
    };
  }, []);

  const visibleProducts = useMemo(() => {
    return products.filter((product) => {
      const categoryMatch =
        selectedCategory === 'all' ||
        String(product.category_slug || '') === selectedCategory;

      const searchMatch = product.name
        .toLowerCase()
        .includes(search.toLowerCase());

      return categoryMatch && searchMatch;
    });
  }, [products, selectedCategory, search]);

  const totalQuantity = selectedProducts.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const isSelected = (id: string) =>
    selectedProducts.some((item) => item.id === id);

  const toggleProduct = (product: Product) => {
    setSelectedProducts((current) => {
      const existing = current.find((item) => item.id === product.id);

      if (existing) {
        return current.filter((item) => item.id !== product.id);
      }

      return [
        ...current,
        {
          id: product.id,
          name: product.name,
          category: product.category_name,
          quantity: 1,
        },
      ];
    });
  };

  const updateQuantity = (id: string, change: number) => {
    setSelectedProducts((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: Math.max(
                1,
                Math.min(1000000, item.quantity + change)
              ),
            }
          : item
      )
    );
  };

  const updateForm = (field: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (selectedProducts.length === 0) {
      setError('Please select at least one product.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.post('/bulk-enquiries/', {
        ...form,
        products: selectedProducts.map((item) => ({
          name: item.name,
          category: item.category,
          quantity: item.quantity,
        })),
      });

      setSuccess(true);
      setForm(initialForm);
      setSelectedProducts([]);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
        'We could not submit your enquiry. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-2xl border border-fimiku-lightBorder bg-fimiku-softLavender px-4 py-3 text-sm text-fimiku-darkText outline-none transition focus:border-fimiku-primary focus:ring-2 focus:ring-fimiku-primary/10';

  return (
    <main className="min-h-[70vh] bg-fimiku-softLavender px-4 py-10 pb-20 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">

        <section className="rounded-3xl border border-fimiku-lightBorder bg-white p-6 shadow-card sm:p-10">

          <div className="mb-8 flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-fimiku-softLavender text-fimiku-cta">
              <Package className="h-6 w-6" />
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-fimiku-cta">
                Fimiku for businesses
              </p>

              <h1 className="text-3xl font-bold text-fimiku-darkText sm:text-4xl">
                Bulk Orders & Wholesale
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-fimiku-secondaryText">
                Choose your preferred categories and products, select
                quantities, and send your wholesale enquiry to our team.
              </p>
            </div>
          </div>

          {success ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-7 text-center">
              <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-600" />

              <h2 className="text-lg font-bold text-emerald-900">
                Enquiry submitted successfully
              </h2>

              <p className="mt-2 text-sm text-emerald-800">
                Thank you for your interest. The Fimiku team will contact you.
              </p>

              <button
                type="button"
                onClick={() => setSuccess(false)}
                className="mt-5 rounded-full bg-fimiku-cta px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Submit another enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">

              {/* CATEGORY SELECTION */}
              <div>
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-fimiku-darkText">
                    1. Select a category
                  </h2>
                  <p className="mt-1 text-xs text-fimiku-secondaryText">
                    Click a category to view its products.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                      selectedCategory === 'all'
                        ? 'border-fimiku-cta bg-fimiku-cta text-white'
                        : 'border-fimiku-lightBorder bg-white text-fimiku-darkText hover:border-fimiku-cta'
                    }`}
                  >
                    All Products
                  </button>

                  {categories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setSelectedCategory(category.slug)}
                      className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                        selectedCategory === category.slug
                          ? 'border-fimiku-cta bg-fimiku-cta text-white'
                          : 'border-fimiku-lightBorder bg-white text-fimiku-darkText hover:border-fimiku-cta'
                      }`}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* PRODUCT SELECTION */}
              <div>
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-bold text-fimiku-darkText">
                      2. Choose your products
                    </h2>
                    <p className="mt-1 text-xs text-fimiku-secondaryText">
                      Select multiple products for your bulk enquiry.
                    </p>
                  </div>

                  <div className="relative w-full sm:max-w-xs">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fimiku-secondaryText" />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search products..."
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>

                {loadingProducts ? (
                  <div className="rounded-2xl border border-fimiku-lightBorder p-10 text-center text-sm text-fimiku-secondaryText">
                    Loading Fimiku products...
                  </div>
                ) : visibleProducts.length === 0 ? (
                  <div className="rounded-2xl border border-fimiku-lightBorder p-10 text-center text-sm text-fimiku-secondaryText">
                    No products found in this category.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {visibleProducts.map((product) => {
                      const selected = isSelected(product.id);

                      return (
                        <button
                          key={product.id}
                          type="button"
                          disabled={!product.is_in_stock}
                          onClick={() => toggleProduct(product)}
                          className={`overflow-hidden rounded-2xl border text-left transition hover:-translate-y-1 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 ${
                            selected
                              ? 'border-fimiku-cta bg-fimiku-softLavender ring-2 ring-fimiku-cta/20'
                              : 'border-fimiku-lightBorder bg-white'
                          }`}
                        >
                          <div className="relative aspect-square bg-fimiku-softLavender">
                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center">
                                <Package className="h-10 w-10 text-fimiku-cta/50" />
                              </div>
                            )}

                            {selected && (
                              <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-fimiku-cta text-white">
                                <CheckCircle2 className="h-5 w-5" />
                              </span>
                            )}
                          </div>

                          <div className="p-3">
                            <p className="line-clamp-2 min-h-10 text-sm font-semibold text-fimiku-darkText">
                              {product.name}
                            </p>

                            <p className="mt-1 text-[11px] text-fimiku-secondaryText">
                              {product.category_name}
                            </p>

                            <p className="mt-2 text-xs font-bold text-fimiku-cta">
                              {product.is_in_stock ? 'In Stock' : 'Out of Stock'}
                            </p>

                            <p
                              className={`mt-2 text-xs font-semibold ${
                                selected
                                  ? 'text-fimiku-cta'
                                  : 'text-fimiku-darkText'
                              }`}
                            >
                              {selected
                                ? 'Selected ✓'
                                : product.is_in_stock
                                  ? 'Click to select'
                                  : 'Unavailable'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* SELECTED PRODUCTS */}
              <div className="rounded-2xl border border-fimiku-lightBorder bg-fimiku-softLavender p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5 text-fimiku-cta" />
                    <h2 className="text-lg font-bold text-fimiku-darkText">
                      3. Your selected products
                    </h2>
                  </div>

                  <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-fimiku-cta">
                    {selectedProducts.length} selected
                  </span>
                </div>

                {selectedProducts.length === 0 ? (
                  <p className="rounded-xl bg-white p-4 text-center text-sm text-fimiku-secondaryText">
                    No products selected yet. Choose products above.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedProducts.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-fimiku-darkText">
                            {item.name}
                          </p>
                          <p className="text-xs text-fimiku-secondaryText">
                            {item.category}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${item.name}`}
                            onClick={() => updateQuantity(item.id, -1)}
                            disabled={item.quantity <= 1}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-fimiku-lightBorder disabled:opacity-40"
                          >
                            <Minus className="h-3 w-3" />
                          </button>

                          <span className="w-10 text-center text-sm font-bold text-fimiku-darkText">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            aria-label={`Increase quantity for ${item.name}`}
                            onClick={() => updateQuantity(item.id, 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-fimiku-lightBorder"
                          >
                            <Plus className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Remove ${item.name}`}
                            onClick={() =>
                              setSelectedProducts((current) =>
                                current.filter((p) => p.id !== item.id)
                              )
                            }
                            className="ml-1 flex h-8 w-8 items-center justify-center rounded-full text-red-500 hover:bg-red-50"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-fimiku-lightBorder pt-4">
                  <span className="text-sm font-semibold text-fimiku-darkText">
                    Total requested quantity
                  </span>
                  <span className="text-xl font-bold text-fimiku-cta">
                    {totalQuantity} units
                  </span>
                </div>
              </div>

              {/* CONTACT DETAILS */}
              <div>
                <h2 className="mb-4 text-lg font-bold text-fimiku-darkText">
                  4. Your contact details
                </h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-fimiku-darkText">
                      Company / Business name (optional)
                    </label>
                    <input
                      className={inputClass}
                      value={form.company_name}
                      onChange={(e) => updateForm('company_name', e.target.value)}
                      placeholder="Your business name"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-fimiku-darkText">
                      Contact person *
                    </label>
                    <input
                      required
                      maxLength={150}
                      className={inputClass}
                      value={form.contact_name}
                      onChange={(e) => updateForm('contact_name', e.target.value)}
                      placeholder="Your full name"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-fimiku-darkText">
                      Email address *
                    </label>
                    <input
                      required
                      type="email"
                      className={inputClass}
                      value={form.email}
                      onChange={(e) => updateForm('email', e.target.value)}
                      placeholder="name@business.com"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-fimiku-darkText">
                      Phone number *
                    </label>
                    <input
                      required
                      type="tel"
                      maxLength={25}
                      className={inputClass}
                      value={form.phone}
                      onChange={(e) => updateForm('phone', e.target.value)}
                      placeholder="Contact number"
                    />
                  </div>
                </div>
              </div>

              {/* MESSAGE */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-fimiku-darkText">
                  Additional requirements (optional)
                </label>
                <textarea
                  rows={4}
                  maxLength={3000}
                  className={inputClass}
                  value={form.message}
                  onChange={(e) => updateForm('message', e.target.value)}
                  placeholder="Tell us about your delivery location, preferred timeline, or other requirements."
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || loadingProducts || selectedProducts.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-fimiku-cta px-7 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Submitting...' : 'Send bulk enquiry'}
                <Send className="h-4 w-4" />
              </button>

              <p className="text-xs text-fimiku-secondaryText">
                Fields marked * are required. Submitting this form does not place or pay for an order.
              </p>

            </form>
          )}
        </section>
      </div>
    </main>
  );
}
