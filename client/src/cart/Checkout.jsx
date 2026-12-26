import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { getSession, clearSession } from "../utils/auth";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "");

export default function Checkout() {
  const { cart } = useCart();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    company: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    phone: "",
    email: "",
    notes: "",
  });

  useEffect(() => {
    const session = getSession();
    if (!session?.token || !session?.user) {
      navigate("/login", { replace: true });
      return;
    }

    setToken(session.token);
    setUser(session.user);
    setForm((prev) => ({
      ...prev,
      firstName: prev.firstName || session.user.firstName || "",
      lastName: prev.lastName || session.user.lastName || "",
      email: prev.email || session.user.email || "",
    }));
  }, [navigate]);

  const handleFieldChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError("");
  };

  const subtotal = cart.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);
  const shipping = cart.length ? 0 : 0;
  const total = subtotal + shipping;

  const placeOrder = async () => {
    setError("");

    if (!cart.length) {
      setError("Your cart is empty.");
      return;
    }

    const session = getSession();
    const activeToken = session?.token || token;
    const activeUser = session?.user || user;

    if (!activeToken || !activeUser?.id) {
      clearSession();
      navigate("/login", { replace: true });
      return;
    }

    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.pincode.trim() ||
      !form.phone.trim() ||
      !form.email.trim()
    ) {
      setError("Please fill in all required billing fields.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/payment/initiate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({
          amount: total,
          firstname: form.firstName.trim(),
          lastname: form.lastName.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
          notes: form.notes.trim(),
          userId: activeUser.id,
          productinfo: "Wellviva Order",
          items: cart.map((item) => ({
            id: item.id,
            qty: item.qty,
            price: item.price,
          })),
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await res.json()
        : { message: await res.text() };

      if (res.status === 401) {
        clearSession();
        navigate("/login", { replace: true });
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || `Payment initiation failed (${res.status})`);
      }

      const formEl = document.createElement("form");
      formEl.method = "POST";
      formEl.action = data.payuUrl;

      Object.entries(data.params || {}).forEach(([key, value]) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = value ?? "";
        formEl.appendChild(input);
      });

      document.body.appendChild(formEl);
      formEl.submit();
    } catch (err) {
      setError(err.message || "Failed to initiate payment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-50 py-12 px-4 min-h-screen">
      <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-10">
        {/* LEFT – BILLING */}
        <div className="md:col-span-2 bg-white p-8 border rounded">
          <h2 className="text-lg font-semibold mb-6 border-b pb-3">
            Billing Details
          </h2>

          {error && (
            <div className="mb-5 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <input
              placeholder="First Name *"
              className="input"
              value={form.firstName}
              onChange={handleFieldChange("firstName")}
              required
            />
            <input
              placeholder="Last Name *"
              className="input"
              value={form.lastName}
              onChange={handleFieldChange("lastName")}
              required
            />
          </div>

          <input
            placeholder="Company Name (optional)"
            className="input mt-4"
            value={form.company}
            onChange={handleFieldChange("company")}
          />

          <input value="India" disabled className="input mt-4 bg-gray-100" />

          <input
            placeholder="Street Address *"
            className="input mt-4"
            value={form.address}
            onChange={handleFieldChange("address")}
            required
          />

          <input
            placeholder="Town / City *"
            className="input mt-4"
            value={form.city}
            onChange={handleFieldChange("city")}
            required
          />

          <div className="grid grid-cols-2 gap-4 mt-4">
            <input
              placeholder="State *"
              className="input"
              value={form.state}
              onChange={handleFieldChange("state")}
              required
            />
            <input
              placeholder="PIN Code *"
              className="input"
              value={form.pincode}
              onChange={handleFieldChange("pincode")}
              required
            />
          </div>

          <input
            placeholder="Phone *"
            className="input mt-4"
            value={form.phone}
            onChange={handleFieldChange("phone")}
            required
          />

          <input
            type="email"
            placeholder="Email Address *"
            className="input mt-4"
            value={form.email}
            onChange={handleFieldChange("email")}
            required
          />

          <textarea
            placeholder="Order Notes (optional)"
            className="input mt-6 h-24"
            value={form.notes}
            onChange={handleFieldChange("notes")}
          />
        </div>

        {/* RIGHT – ORDER SUMMARY */}
        <div className="bg-white p-6 border rounded h-fit">
          <h3 className="font-semibold border-b pb-3 mb-4">Your Order</h3>

          {cart.map((item) => (
            <div key={item.id} className="flex justify-between text-sm mb-2">
              <span>
                {item.name} × {item.qty}
              </span>
              <span>₹{Number(item.price) * Number(item.qty)}</span>
            </div>
          ))}

          <div className="flex justify-between border-t pt-3 mt-3 text-sm">
            <span>Subtotal</span>
            <span>₹{subtotal}</span>
          </div>

          <div className="flex justify-between text-sm mt-2">
            <span>Shipping</span>
            <span>₹{shipping}</span>
          </div>

          <div className="flex justify-between font-bold text-lg mt-4 border-t pt-4">
            <span>Total</span>
            <span>₹{total}</span>
          </div>

          <div className="mt-6 text-sm text-gray-600">
            <strong>PayU</strong> – Secure payment via Cards, UPI &amp; NetBanking
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={placeOrder}
            className="w-full mt-6 bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-full font-semibold disabled:opacity-50"
          >
            {loading ? "Redirecting..." : "Place Order"}
          </button>
        </div>
      </div>

      {/* INPUT STYLE */}
      <style>{`
        .input {
          width: 100%;
          border: 1px solid #e5e7eb;
          padding: 10px 12px;
          border-radius: 4px;
          font-size: 14px;
        }
      `}</style>
    </div>
  );
}