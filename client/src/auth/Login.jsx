import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";

function resolveApiBase() {
  const raw = (
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api"
  )
    .trim()
    .replace(/\/+$/, "");

  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

const API_BASE = resolveApiBase();
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const payload = {
        email: form.email.trim().toLowerCase(),
        password: form.password,
      };

      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await res.json()
        : { message: await res.text() };

      if (!res.ok) {
        throw new Error(data.message || `Login failed (${res.status})`);
      }

      if (!data?.token || !data?.user) {
        throw new Error("Invalid login response from server");
      }

      // Clear any stale localStorage copy and use sessionStorage so closing the tab logs out
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      const now = Date.now();
      const expiresAt = data.expiresAt || now + TWO_HOURS_MS;
      sessionStorage.setItem("token", data.token);
      sessionStorage.setItem("user", JSON.stringify(data.user));
      sessionStorage.setItem("expiresAt", String(expiresAt));
      sessionStorage.setItem("lastActivity", String(now));

      const role = String(data.user.role || "").toLowerCase();
      const from = location.state?.from;

      if (role === "admin" || role === "super_admin") {
        navigate("/admin", { replace: true });
      } else if (role === "mlm_user" || role === "distributor") {
        navigate(from && from !== "/admin" ? from : "/mlm", { replace: true });
      } else {
        navigate(from && from !== "/admin" ? from : "/", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-700 to-emerald-600 px-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-teal-700">
            Welcome Back
          </h1>
          <p className="text-gray-500 mt-2">
            Login to continue to Wellviva
          </p>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              autoComplete="email"
              className="mt-1 w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-teal-500 focus:outline-none"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              autoComplete="current-password"
              className="mt-1 w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-teal-500 focus:outline-none"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          Don’t have an account?{" "}
          <Link
            to="/register"
            className="text-teal-600 font-medium hover:underline"
          >
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}