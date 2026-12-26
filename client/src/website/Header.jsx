import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { getSession, clearSession } from "../utils/auth";

export default function Header({ onCartClick }) {
  const { cart } = useCart();
  const count = cart.reduce((a, c) => a + c.qty, 0);
  const location = useLocation();
  const navigate = useNavigate();

  const [user, setUser] = useState(() => getSession()?.user || null);

  useEffect(() => {
    setUser(getSession()?.user || null);
  }, [location.pathname]);

  const handleLogout = () => {
    clearSession();
    setUser(null);
    navigate("/login");
  };

  return (
    <header className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
        <Link to="/" className="text-2xl font-bold text-teal-700">
          Wellviva
        </Link>

        <nav className="space-x-6 text-gray-700 font-medium">
          <Link to="/" className="hover:text-teal-600">Home</Link>
          <Link to="/shop" className="hover:text-teal-600">Shop</Link>
          <Link to="/about" className="hover:text-teal-600">About</Link>
          <Link to="/contact" className="hover:text-teal-600">Contact</Link>
        </nav>

        <div className="flex items-center gap-5">
          <button
            className="relative text-teal-700 hover:text-teal-800 font-medium"
            onClick={onCartClick}
          >
            Cart
            {count > 0 && (
              <span className="absolute -top-2 -right-3 bg-red-500 text-xs text-white rounded-full px-2">
                {count}
              </span>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-teal-700">
                {user.firstName || user.name || user.email}
              </span>
              <button
                onClick={handleLogout}
                className="text-sm border border-teal-600 text-teal-700 px-3 py-1.5 rounded-lg hover:bg-teal-50 transition"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="text-sm bg-teal-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-teal-700 transition"
            >
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}