import { useState, useEffect } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function ProductDetails() {
  const params = useParams();
  const slug = params.slug || params.id; // works whether App.jsx uses :slug or :id
  const location = useLocation();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(location.state?.product || null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    async function fetchProduct() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`${API_BASE}/products/${slug}`);
        const json = await res.json();

        if (!active) return;

        if (!res.ok || !json.success) {
          setError(json.message || "Product not found");
          setProduct(null);
          return;
        }

        const p = json.data;
        const images = Array.isArray(p.images)
          ? p.images.map((img) => (typeof img === "string" ? img : img.image_url))
          : [];

        const normalized = {
          id: p.id,
          slug: p.slug,
          name: p.title,
          price: Number(p.selling_price),
          mrp: Number(p.mrp),
          bv: Number(p.bv_points || 0),
          pv: Number(p.pv_points || 0),
          stock: Number(p.stock ?? 0),
          rating: Number(p.rating || 4.5),
          shortDescription: p.short_description || "",
          description: p.description || "",
          specifications:
            typeof p.specifications === "string"
              ? JSON.parse(p.specifications || "{}")
              : p.specifications || {},
          images,
          image: images[0] || p.primary_image || "https://placehold.co/400x400?text=Product",
        };

        setProduct(normalized);
        setSelectedImage(normalized.image);
      } catch (err) {
        if (!active) return;
        console.error("ProductDetails error:", err);
        setError("Failed to load product details");
      } finally {
        if (active) setLoading(false);
      }
    }

    if (slug) fetchProduct();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading && !product) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 text-center text-gray-500">
        Loading product...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 text-center">
        <p className="text-xl text-gray-700 mb-6">{error || "Product not found"}</p>
        <button
          onClick={() => navigate("/")}
          className="bg-teal-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-teal-700 transition"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const gallery = product.images?.length ? product.images : [product.image];
  const activeImg = selectedImage || gallery[0];
  const showMrp = product.mrp > product.price;
  const specs = Object.entries(product.specifications || {});

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <button
        onClick={() => navigate(-1)}
        className="text-sm text-teal-700 hover:underline mb-6 inline-block"
      >
        ← Back
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 bg-white rounded-2xl shadow-sm p-6 md:p-10">
        {/* Image Gallery */}
        <div>
          <div className="bg-gray-100 rounded-2xl h-96 flex items-center justify-center overflow-hidden">
            <img
              src={activeImg}
              alt={product.name}
              className="h-full w-full object-contain p-4"
            />
          </div>
          {gallery.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto">
              {gallery.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-20 rounded-xl border-2 overflow-hidden shrink-0 ${
                    activeImg === img ? "border-teal-600" : "border-gray-200"
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>

          <div className="mt-3 flex items-center gap-3">
            <span className="text-amber-600 font-semibold">
              ★ {product.rating.toFixed(1)}
            </span>
            <span className="text-gray-400">|</span>
            <span className={product.stock > 0 ? "text-green-600 text-sm" : "text-red-600 text-sm"}>
              {product.stock > 0 ? `In Stock (${product.stock})` : "Out of Stock"}
            </span>
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-teal-700">₹{product.price}</span>
            {showMrp && (
              <span className="text-lg text-gray-400 line-through">₹{product.mrp}</span>
            )}
          </div>

          {(product.bv > 0 || product.pv > 0) && (
            <div className="mt-3 flex gap-2">
              {product.bv > 0 && (
                <span className="bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium px-3 py-1 rounded-full">
                  {product.bv} BV
                </span>
              )}
              {product.pv > 0 && (
                <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium px-3 py-1 rounded-full">
                  {product.pv} PV
                </span>
              )}
            </div>
          )}

          {product.shortDescription && (
            <p className="mt-5 text-gray-600">{product.shortDescription}</p>
          )}

          <button
            disabled={product.stock <= 0}
            onClick={() => addToCart(product)}
            className={`mt-8 w-full md:w-auto px-10 py-4 rounded-xl font-semibold transition ${
              product.stock <= 0
                ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                : "bg-teal-600 text-white hover:bg-teal-700"
            }`}
          >
            {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
          </button>

          {product.description && (
            <div className="mt-8 border-t pt-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-2">Description</h2>
              <p className="text-gray-600 leading-relaxed">{product.description}</p>
            </div>
          )}

          {specs.length > 0 && (
            <div className="mt-6 border-t pt-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-3">Specifications</h2>
              <dl className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
                {specs.map(([key, value]) => (
                  <div key={key} className="contents">
                    <dt className="text-gray-500 font-medium">{key}</dt>
                    <dd className="text-gray-800">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}