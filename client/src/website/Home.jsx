import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import ProductSection from "./ProductSection";

function resolveApiBase() {
  const raw = (
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    // "http://localhost:5000/api"||
    "https://mywellviva.com/api"
  )
    .trim()
    .replace(/\/+$/, "");

  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

const API_BASE = resolveApiBase();

const FALLBACK_SLIDES = [
  {
    title: "Healthy Living Starts Here",
    subtitle:
      "Discover premium herbal, organic and wellness products trusted by thousands.",
    image_desktop: "/main.png",
    cta_text: "Shop Now",
    cta_link: "/shop",
  },
  {
    title: "Pure. Natural. Effective.",
    subtitle:
      "Scientifically crafted Ayurvedic products for daily wellness.",
    image_desktop: "/banner2.jpeg",
    cta_text: "Shop Now",
    cta_link: "/shop",
  },
  {
    title: "Wellness for Every Family",
    subtitle:
      "Safe, certified, and powerful health solutions for all ages.",
    image_desktop: "/Main_banner.jpeg",
    cta_text: "Shop Now",
    cta_link: "/shop",
  },
];

const PRODUCT_IMAGE_FALLBACKS = {
  "herbal-tea": "/images/tea1.jpg",
  "organic-honey": "/images/honey1.jpg",
};

async function fetchJson(url) {
  const res = await fetch(url);
  const contentType = res.headers.get("content-type") || "";
  if (!res.ok || !contentType.includes("application/json")) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status} from ${url}: ${text.slice(0, 120)}`);
  }
  return res.json();
}

function normalizeImageUrl(url, slug) {
  const candidate = url || PRODUCT_IMAGE_FALLBACKS[slug] || "/main.png";
  if (/^https?:\/\//i.test(candidate)) return candidate;
  return candidate.startsWith("/") ? candidate : `/${candidate}`;
}

// Map backend DB fields -> the exact shape ProductSection & ProductCard expect
function mapProduct(p) {
  const primaryImage = normalizeImageUrl(p.primary_image, p.slug);
  const gallery = Array.isArray(p.images) && p.images.length
    ? p.images.map((img) => normalizeImageUrl(img, p.slug))
    : [primaryImage];

  return {
    id: p.id,
    slug: p.slug,
    name: p.title,
    price: Number(p.selling_price),
    mrp: Number(p.mrp),
    rating: Number(p.rating || 4.5),
    stock: typeof p.stock === "number" ? p.stock : undefined,
    is_featured: Boolean(p.is_featured),
    home_section: p.home_section || "none",
    primary_image: primaryImage,
    images: gallery,
    bv: Number(p.bv_points || 0),
    pv: Number(p.pv_points || 0),
    shortDescription: p.short_description || "",
  };
}

export default function Home() {
  const [index, setIndex] = useState(0);
  const [slides, setSlides] = useState(FALLBACK_SLIDES);
  const [trendingProducts, setTrendingProducts] = useState([]);
  const [newProducts, setNewProducts] = useState([]);
  const [mostPurchased, setMostPurchased] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      try {
        const [bannerRes, trendingRes, newRes, bestRes] = await Promise.allSettled([
          fetchJson(`${API_BASE}/banners?placement=home_hero`),
          fetchJson(`${API_BASE}/products?section=trending&limit=4`),
          fetchJson(`${API_BASE}/products?section=new&limit=4`),
          fetchJson(`${API_BASE}/products?section=most_purchased&limit=4`),
        ]);

        if (!active) return;

        if (
          bannerRes.status === "fulfilled" &&
          bannerRes.value?.success &&
          bannerRes.value.data?.length
        ) {
          setSlides(bannerRes.value.data);
          setIndex(0);
        }

        if (trendingRes.status === "fulfilled" && trendingRes.value?.success) {
          setTrendingProducts(trendingRes.value.data.map(mapProduct));
        }

        if (newRes.status === "fulfilled" && newRes.value?.success) {
          setNewProducts(newRes.value.data.map(mapProduct));
        }

        if (bestRes.status === "fulfilled" && bestRes.value?.success) {
          setMostPurchased(bestRes.value.data.map(mapProduct));
        }
      } catch (err) {
        console.error("Failed to load home data:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const slide = slides[index] || FALLBACK_SLIDES[0];

  return (
    <>
      {/* ================= HERO SLIDER ================= */}
      <section className="relative h-[320px] md:h-[650px] bg-black overflow-hidden">
        <picture>
          {slide.image_mobile && (
            <source media="(max-width: 767px)" srcSet={slide.image_mobile} />
          )}
          <img
            src={slide.image_desktop}
            alt={slide.title}
            className="absolute inset-0 h-full w-full object-contain md:object-cover object-center transition-opacity duration-700"
          />
        </picture>

        <div className="absolute inset-0 bg-black/40" />

        <div className="relative max-w-7xl mx-auto px-6 py-32 text-center text-white">
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight">
            {slide.title}
          </h1>

          <p className="mt-5 text-lg text-white/90 max-w-2xl mx-auto">
            {slide.subtitle}
          </p>

          <div className="mt-12 flex justify-center gap-6">
            <Link
              to={slide.cta_link || "/shop"}
              className="bg-white text-teal-700 px-10 py-4 rounded-full font-semibold shadow-xl hover:scale-105 transition"
            >
              {slide.cta_text || "Shop Now"}
            </Link>

            <Link
              to="/about"
              className="border border-white/70 px-10 py-4 rounded-full font-semibold hover:bg-white/10 transition"
            >
              Learn More
            </Link>
          </div>

          {slides.length > 1 && (
            <div className="mt-12 flex justify-center gap-3">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Show slide ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`w-3 h-3 rounded-full ${
                    index === i ? "bg-white" : "bg-white/40"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ================= TRUST BADGES ================= */}
      <section className="bg-white py-12 border-b">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <h3 className="text-2xl font-bold text-teal-700">10K+</h3>
            <p className="text-gray-600 text-sm">Happy Customers</p>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-teal-700">100%</h3>
            <p className="text-gray-600 text-sm">Natural Products</p>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-teal-700">ISO</h3>
            <p className="text-gray-600 text-sm">Certified Quality</p>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-teal-700">COD</h3>
            <p className="text-gray-600 text-sm">Cash on Delivery</p>
          </div>
        </div>
      </section>

      {/* ================= PRODUCT SECTIONS ================= */}
      {loading ? (
        <div className="max-w-7xl mx-auto px-6 py-16 text-center text-gray-500">
          Loading products...
        </div>
      ) : (
        <>
          <ProductSection title="Trending Products" products={trendingProducts} />
          <ProductSection title="New Products" products={newProducts} />
          <ProductSection title="Most Purchased" products={mostPurchased} />
        </>
      )}
    </>
  );
}