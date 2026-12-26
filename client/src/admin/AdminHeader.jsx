import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getSession, clearSession } from "../utils/auth";

export default function AdminHeader({
  title = "Admin Dashboard",
  search = "",
  onSearchChange,
  alertCount = 12,
  onNotificationsClick,
}) {
  const navigate = useNavigate();
  const session = getSession();
  const [localSearch, setLocalSearch] = useState("");

  const searchValue = onSearchChange ? search : localSearch;
  const handleSearch = (e) => {
    const val = e.target.value;
    if (onSearchChange) onSearchChange(val);
    else setLocalSearch(val);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const logout = () => {
    clearSession();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const adminName =
    session?.user?.firstName || session?.user?.name || "Admin";
  const adminRole =
    session?.user?.role === "super_admin" ? "Super Admin" : "Super Admin";
  const initial = adminName.charAt(0).toUpperCase() || "A";

  return (
    <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <h1 className="text-lg md:text-xl font-bold text-slate-800 whitespace-nowrap">
          {title}
        </h1>

        <div className="hidden sm:block flex-1 max-w-md relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
            🔍
          </span>
          <input
            type="text"
            value={searchValue}
            onChange={handleSearch}
            placeholder="Search by User ID, Name, Mobile, Order ID, Product..."
            className="w-full bg-slate-100 border border-slate-200 rounded-full pl-10 pr-4 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-4 shrink-0">
        <button
          type="button"
          onClick={onNotificationsClick}
          className="relative p-2 rounded-full hover:bg-slate-100 text-slate-600 transition"
          aria-label="Notifications"
        >
          🔔
          {alertCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 bg-rose-500 text-white text-[10px] font-bold px-1.5 rounded-full">
              {alertCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="p-2 rounded-full hover:bg-slate-100 text-slate-600 text-sm transition"
          aria-label="Toggle fullscreen"
        >
          ⛶
        </button>

        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
          <div className="w-9 h-9 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center">
            {initial}
          </div>
          <div className="hidden md:block leading-tight">
            <div className="text-sm font-bold text-slate-800">{adminName}</div>
            <div className="text-[11px] text-slate-500">{adminRole}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="bg-rose-500 hover:bg-rose-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
        >
          Logout
        </button>
      </div>
    </header>
  );
}