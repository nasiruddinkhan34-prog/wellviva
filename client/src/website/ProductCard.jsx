import { useCart } from "../context/CartContext";

function getBadgeLabel(product) {
  if (product.badge) return product.badge;
  if (product.home_section === "new") return "New";
  if (product.home_section === "most_purchased") return "Most Purchased";
  if (product.is_featured || product.home_section === "trending") return "Bestseller";
  return null;
}

export default function ProductCard({ product, onClick }) {
  const { addToCart } = useCart();

  const imageSrc =
    product.image ||
    product.primary_image ||
    (Array.isArray(product.images) && product.images[0]) ||
    "https://placehold.co/300x300?text=Product";

  const sellingPrice = Number(product.price ?? product.selling_price ?? 0);
  const mrp = Number(product.mrp ?? 0);
  const showMrp = mrp > sellingPrice;
  const discountPct = showMrp
    ? Math.round(((mrp - sellingPrice) / mrp) * 100)
    : 0;

  const bv = Number(product.bv ?? product.bv_points ?? 0);
  const pv = Number(product.pv ?? product.pv_points ?? 0);
  const outOfStock =
    typeof product.stock === "number" ? product.stock <= 0 : false;

  const badge = getBadgeLabel(product);

  return (
    <div
      onClick={onClick}
      className="group bg-white rounded-2xl shadow-sm hover:shadow-xl transition overflow-hidden cursor-pointer flex flex-col"
    >
      <div className="relative bg-gray-100 h-56 flex items-center justify-center overflow-hidden">
        {badge && (
          <span className="absolute top-3 left-3 z-10 bg-green-600 text-white text-xs font-medium px-3 py-1 rounded-full">
            {badge}
          </span>
        )}

        {discountPct > 0 && (
          <span className="absolute top-3 right-3 z-10 bg-teal-700 text-white text-xs font-medium px-2.5 py-1 rounded-full">
            {discountPct}% OFF
          </span>
        )}

        <img
          src={imageSrc}
          alt={product.name || product.title || "Product"}
          className="h-40 w-full object-contain px-4 group-hover:scale-110 transition duration-300"
        />
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-lg text-gray-800 line-clamp-1">
            {product.name || product.title}
          </h3>
          {product.rating ? (
            <span className="text-xs font-semibold text-amber-600 shrink-0">
              ★ {Number(product.rating).toFixed(1)}
            </span>
          ) : null}
        </div>

        {(bv > 0 || pv > 0) && (
          <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-medium text-teal-800">
            {bv > 0 && (
              <span className="bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-md">
                {bv} BV
              </span>
            )}
            {pv > 0 && (
              <span className="bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                {pv} PV
              </span>
            )}
          </div>
        )}

        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-xl font-bold text-teal-700">
            ₹{sellingPrice}
          </span>
          {showMrp ? (
            <span className="text-xs text-gray-500 line-through">
              ₹{mrp}
            </span>
          ) : (
            <span className="text-xs text-gray-500 line-through">
              ₹{sellingPrice + 200}
            </span>
          )}
        </div>

        {/* IMPORTANT: Stop click bubbling */}
        <button
          type="button"
          disabled={outOfStock}
          onClick={(e) => {
            e.stopPropagation();
            if (outOfStock) return;
            addToCart({
              ...product,
              price: sellingPrice,
              image: imageSrc,
            });
          }}
          className={`mt-auto pt-3 w-full py-3 rounded-xl font-semibold transition ${
            outOfStock
              ? "bg-gray-300 text-gray-600 cursor-not-allowed mt-5"
              : "bg-teal-600 text-white hover:bg-teal-700 mt-5"
          }`}
        >
          {outOfStock ? "Out of Stock" : "Add to Cart"}
        </button>
      </div>
    </div>
  );
}