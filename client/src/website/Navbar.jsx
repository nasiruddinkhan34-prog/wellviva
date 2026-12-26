import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { getSession, clearSession } from "../utils/auth";

export default function Navbar() {
  const { cart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const dropdownRef = useRef(null);

  const [user, setUser] = useState(() => getSession()?.user || null);
  const [open, setOpen] = useState(false);

  const cartCount = cart.reduce((a, c) => a + c.qty, 0);

  // Sync auth state on route changes (e.g., right after login redirect)
  useEffect(() => {
    setUser(getSession()?.user || null);
    setOpen(false);
  }, [location.pathname]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const logout = () => {
    clearSession();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setOpen(false);
    navigate("/login");
  };

  const goDashboard = () => {
    setOpen(false);
    if (!user) return navigate("/login");
    if (user.role === "admin") navigate("/admin");
    else if (user.role === "mlm_user" || user.role === "distributor") navigate("/mlm");
    else navigate("/profile");
  };

  const displayName = user?.firstName || user?.name || user?.email || "User";
  const avatarInitial = displayName.charAt(0).toUpperCase();

  return (
    <nav className="bg-white/90 backdrop-blur border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
        {/* LOGO */}
        <Link to="/" className="text-2xl font-extrabold text-teal-700">
          <img
            src="/main_logo.jpeg"
            alt="Wellviva Logo"
            className="h-14 md:h-16 w-auto"
          />
        </Link>

        {/* NAV LINKS */}
        <div className="hidden md:flex gap-8 font-medium text-gray-700">
          <Link className="hover:text-teal-600" to="/">Home</Link>
          <Link className="hover:text-teal-600" to="/shop">Shop</Link>
          <Link className="hover:text-teal-600" to="/about">About Us</Link>
          <Link className="hover:text-teal-600" to="/contact">Contact</Link>
        </div>

        {/* RIGHT SIDE */}
        <div className="flex items-center gap-5 relative">
          {/* CART BUTTON */}
          <button
            type="button"
            onClick={() => navigate("/cart")}
            className="relative text-xl hover:text-teal-600"
            aria-label="Cart"
          >
            🛒
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-teal-600 text-white text-xs px-2 rounded-full">
                {cartCount}
              </span>
            )}
          </button>

          {/* AUTH */}
          {!user ? (
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="px-4 py-2 text-sm font-semibold border border-teal-600 text-teal-600 rounded-full hover:bg-teal-50 transition"
            >
              Login
            </button>
          ) : (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="flex items-center gap-2 bg-teal-50 px-3 py-2 rounded-full hover:bg-teal-100 transition"
              >
                <div className="w-8 h-8 rounded-full bg-teal-600 text-white flex items-center justify-center font-bold">
                  {avatarInitial}
                </div>
                <span className="hidden md:block text-sm font-medium text-gray-800">
                  {displayName}
                </span>
              </button>

              {open && (
                <div className="absolute right-0 mt-3 w-48 bg-white rounded-xl shadow-xl border overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate("/profile");
                    }}
                    className="block w-full text-left px-4 py-3 text-sm hover:bg-gray-100"
                  >
                    My Profile
                  </button>

                  <button
                    type="button"
                    onClick={goDashboard}
                    className="block w-full text-left px-4 py-3 text-sm hover:bg-gray-100"
                  >
                    Dashboard
                  </button>

                  <button
                    type="button"
                    onClick={logout}
                    className="block w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}