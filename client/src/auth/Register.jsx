import { useState, useEffect, useRef } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";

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

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTimerRef = useRef(null);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    uplineReferralCode: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    const refFromUrl =
      searchParams.get("ref") || searchParams.get("referral") || "";
    if (refFromUrl) {
      setForm((prev) => ({
        ...prev,
        uplineReferralCode: prev.uplineReferralCode || refFromUrl.trim(),
      }));
    }
  }, [searchParams]);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMsg("");

    const payload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      uplineReferralCode: form.uplineReferralCode.trim() || undefined,
    };

    if (payload.password.length < 6) {
      setError("Password must be at least 6 characters.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await res.json()
        : { message: await res.text() };

      if (!res.ok) {
        throw new Error(
          data.message || data.error || `Registration failed (${res.status})`
        );
      }

      const refNotice = data.referralCode
        ? ` Your referral code: ${data.referralCode}.`
        : "";
      setSuccessMsg(`Registration successful.${refNotice} Redirecting to login...`);

      redirectTimerRef.current = setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <form
        onSubmit={submit}
        className="bg-white p-8 rounded-xl shadow max-w-md w-full"
      >
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">
          Create Account
        </h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {successMsg}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mb-4">
          <input
            name="firstName"
            placeholder="First Name"
            required
            autoComplete="given-name"
            value={form.firstName}
            className="border px-4 py-3 rounded focus:outline-none focus:ring-2 focus:ring-teal-500"
            onChange={handleChange}
          />
          <input
            name="lastName"
            placeholder="Last Name"
            required
            autoComplete="family-name"
            value={form.lastName}
            className="border px-4 py-3 rounded focus:outline-none focus:ring-2 focus:ring-teal-500"
            onChange={handleChange}
          />
        </div>

        <input
          name="email"
          type="email"
          placeholder="Email"
          required
          autoComplete="email"
          value={form.email}
          className="border px-4 py-3 rounded w-full mb-4 focus:outline-none focus:ring-2 focus:ring-teal-500"
          onChange={handleChange}
        />

        <input
          name="password"
          type="password"
          placeholder="Password (min 6 characters)"
          required
          minLength={6}
          autoComplete="new-password"
          value={form.password}
          className="border px-4 py-3 rounded w-full mb-4 focus:outline-none focus:ring-2 focus:ring-teal-500"
          onChange={handleChange}
        />

        <input
          name="uplineReferralCode"
          placeholder="Referral Code (optional)"
          value={form.uplineReferralCode}
          className="border px-4 py-3 rounded w-full mb-4 focus:outline-none focus:ring-2 focus:ring-teal-500"
          onChange={handleChange}
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-teal-600 text-white py-3 rounded-lg font-semibold hover:bg-teal-700 transition disabled:opacity-60"
        >
          {loading ? "Creating..." : "Sign Up"}
        </button>

        <p className="text-center text-sm mt-4 text-gray-600">
          Already have an account?{" "}
          <Link to="/login" className="text-teal-600 font-semibold hover:underline">
            Login
          </Link>
        </p>
      </form>
    </div>
  );
}