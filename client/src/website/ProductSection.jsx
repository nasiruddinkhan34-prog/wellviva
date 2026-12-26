import { useNavigate } from "react-router-dom";
import ProductCard from "./ProductCard";

export default function ProductSection({ title, products = [], viewAllPath = "/shop" }) {
  const navigate = useNavigate();

  const handleProductClick = (product) => {
    const identifier = product.slug || product.id;
    if (!identifier) return;

    navigate(`/product/${identifier}`, {
      state: { product },
    });
  };

  if (!products.length) return null;

  return (
    <section className="bg-gray-50">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex justify-between items-end mb-8">
          <h2 className="text-3xl font-bold text-gray-800">{title}</h2>
          <button
            type="button"
            onClick={() => navigate(viewAllPath)}
            className="text-sm font-medium text-teal-700 hover:underline cursor-pointer"
          >
            View all →
          </button>
        </div>

        <div className="grid gap-8 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard
              key={p.id || p.slug}
              product={p}
              onClick={() => handleProductClick(p)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}