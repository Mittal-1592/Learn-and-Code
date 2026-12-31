
import { useEffect, useState } from "react";

import {
  loginUser,
  getCurrentUser,
  logoutUser,
  restoreAuthToken,
} from "./services/authService";

import Products from "./pages/Products";
import Categories from "./pages/Categories";
import Suppliers from "./pages/Suppliers";
import Billing from "./pages/Billing";
import SalesHistory from "./pages/SalesHistory";
import Dashboard from "./pages/Dashboard";
import Users from "./pages/Users";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [currentPage, setCurrentPage] = useState("dashboard");

  useEffect(() => {
    async function checkLogin() {
      const token = restoreAuthToken();

      if (!token) {
        setCheckingAuth(false);
        return;
      }

      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
      } catch {
        logoutUser();
      } finally {
        setCheckingAuth(false);
      }
    }

    checkLogin();
  }, []);

  async function handleLogin(event) {
    event.preventDefault();

    setError("");

    const trimmedEmail = email.trim();

    const emailPattern =
      /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

    if (!emailPattern.test(trimmedEmail)) {
      setError(
        "Please enter a valid email address, e.g. admin@example.com."
      );
      return;
    }

    if (!password) {
      setError("Password is required.");
      return;
    }

    setLoading(true);

    try {
      await loginUser(trimmedEmail, password);

      const currentUser = await getCurrentUser();

      setUser(currentUser);
      setCurrentPage("dashboard");
      setPassword("");
    } catch (error) {
      setError(
        error.code === "ECONNABORTED"
          ? "Request timed out. Please check whether the backend is running."
          : error.response?.data?.detail ||
              "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    logoutUser();

    setUser(null);
    setEmail("");
    setPassword("");
    setError("");
    setShowPassword(false);
    setCurrentPage("dashboard");
  }

  function navigationClass(page) {
    return `rounded-lg px-4 py-2 ${
      currentPage === page
        ? "bg-blue-600 text-white"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
    }`;
  }

  // Authentication loading screen
  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

          <p className="text-sm font-medium text-slate-600">
            Checking your login session...
          </p>
        </div>
      </div>
    );
  }

  // Main application after login
  if (user) {
    return (
      <div className="min-h-screen bg-gray-100">
        <header className="bg-white shadow">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-800">
              Inventory and Billing System
            </h1>

            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">
                {user.email} ({user.role})
              </span>

              <button
                onClick={handleLogout}
                className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        <nav className="border-b bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap gap-3 px-6 py-3">
            <button
              onClick={() => setCurrentPage("dashboard")}
              className={navigationClass("dashboard")}
            >
              Dashboard
            </button>

            <button
              onClick={() => setCurrentPage("billing")}
              className={navigationClass("billing")}
            >
              Billing
            </button>

            <button
              onClick={() => setCurrentPage("sales")}
              className={navigationClass("sales")}
            >
              Sales History
            </button>

            <button
              onClick={() => setCurrentPage("products")}
              className={navigationClass("products")}
            >
              Products
            </button>

            {user.role === "admin" && (
              <>
                <button
                  onClick={() => setCurrentPage("categories")}
                  className={navigationClass("categories")}
                >
                  Categories
                </button>

                <button
                  onClick={() => setCurrentPage("suppliers")}
                  className={navigationClass("suppliers")}
                >
                  Suppliers
                </button>

                <button
                  onClick={() => setCurrentPage("users")}
                  className={navigationClass("users")}
                >
                  User Management
                </button>
              </>
            )}
          </div>
        </nav>

        <main className="mx-auto max-w-7xl">
          {currentPage === "dashboard" && <Dashboard />}

          {currentPage === "billing" && <Billing />}

          {currentPage === "sales" && <SalesHistory />}

          {currentPage === "products" && <Products user={user} />}

          {currentPage === "categories" &&
            user.role === "admin" && <Categories user={user} />}

          {currentPage === "suppliers" &&
            user.role === "admin" && <Suppliers user={user} />}

          {currentPage === "users" &&
            user.role === "admin" && <Users user={user} />}
        </main>
      </div>
    );
  }

  // Professional login page
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">

      {/* Left branding section */}
      <section className="relative hidden overflow-hidden bg-[#102B4E] px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">

        {/* Decorative background elements */}
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500 shadow-lg shadow-blue-900/30">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-7 w-7"
              aria-hidden="true"
            >
              <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" />
              <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9M7.5 5.25l9 4.5" />
            </svg>
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Inventory & Billing
            </h1>
            <p className="text-xs text-blue-200">
              BUSINESS MANAGEMENT
            </p>
          </div>
        </div>

        {/* Main branding content */}
        <div className="relative z-10 my-12 max-w-xl">

          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-4 py-2 text-sm text-blue-100">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Your business, organized.
          </div>

          <h2 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            Everything your business needs,
            <span className="mt-2 block text-blue-300">
              all in one place.
            </span>
          </h2>

          <p className="mt-6 max-w-lg text-base leading-8 text-slate-300">
            Manage products, track inventory, generate customer bills
            and monitor sales through one simple business management
            platform.
          </p>

          {/* Feature cards */}
          <div className="mt-10 grid grid-cols-2 gap-4">

            <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-400/15 text-blue-300">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" />
                  <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
                </svg>
              </div>

              <h3 className="font-semibold">
                Inventory Control
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-300">
                Keep track of products, quantities and stock levels.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <rect x="4" y="3" width="16" height="18" rx="2" />
                  <path d="M8 7h8M8 11h2m4 0h2M8 15h2m4 0h2M8 18h8" />
                </svg>
              </div>

              <h3 className="font-semibold">
                Smart Billing
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-300">
                Create bills and keep sales transactions organized.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-violet-400/15 text-violet-300">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M4 19V5m0 14h17" />
                  <path d="m7 15 4-4 3 2 5-6" />
                  <path d="M16 7h3v3" />
                </svg>
              </div>

              <h3 className="font-semibold">
                Sales Insights
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-300">
                Review sales activity and understand your business.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </div>

              <h3 className="font-semibold">
                Access Control
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-300">
                Manage administrator and cashier access.
              </p>
            </div>

          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-sm text-slate-400">
          <span>Inventory & Billing Management</span>
          <span>Built for better business management</span>
        </div>
      </section>

      {/* Right login section */}
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">

        <div className="w-full max-w-md">

          {/* Mobile brand */}
          <div className="mb-10 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-6 w-6"
                aria-hidden="true"
              >
                <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" />
                <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
              </svg>
            </div>

            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Inventory & Billing
              </h1>
              <p className="text-xs text-slate-500">
                BUSINESS MANAGEMENT
              </p>
            </div>
          </div>

          {/* Login card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-10">

            <div className="mb-8">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <rect x="3" y="11" width="18" height="10" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  <path d="M12 15v2" />
                </svg>
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Welcome back
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Sign in to access your inventory and billing dashboard.
              </p>
            </div>

            <form onSubmit={handleLogin}>

              {/* Email */}
              <div className="mb-5">
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Email address
                </label>

                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="h-5 w-5"
                      aria-hidden="true"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                  </div>

                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="name@company.com"
                    required
                    maxLength={254}
                    pattern="[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+"
                    title="Please enter a valid email address, e.g. admin@example.com"
                    autoComplete="username"
                    className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="mb-5">
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Password
                  </label>
                </div>

                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="h-5 w-5"
                      aria-hidden="true"
                    >
                      <rect x="3" y="11" width="18" height="10" rx="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </div>

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 transition hover:text-slate-700"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className="h-5 w-5"
                        aria-hidden="true"
                      >
                        <path d="M3 3l18 18" />
                        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                        <path d="M9.9 5.2A11.4 11.4 0 0 1 12 5c5.5 0 9 7 9 7a16 16 0 0 1-3.1 3.8" />
                        <path d="M6.2 6.2C4.1 7.7 3 12 3 12s3.5 7 9 7c1 0 1.9-.2 2.8-.5" />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className="h-5 w-5"
                        aria-hidden="true"
                      >
                        <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Error message */}
              {error && (
                <div
                  className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  role="alert"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="mt-0.5 h-5 w-5 shrink-0"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v5m0 3h.01" />
                  </svg>

                  <span>{error}</span>
                </div>
              )}

              {/* Login button */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/25 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in to your account

                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <path d="M5 12h14m-7-7 7 7-7 7" />
                    </svg>
                  </>
                )}
              </button>

            </form>

            {/* Security note */}
            <div className="mt-7 flex items-center justify-center gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4 text-emerald-600"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>

              Secure access to your business account
            </div>

          </div>

          <p className="mt-7 text-center text-xs text-slate-400">
            Inventory & Billing Management System
          </p>

        </div>
      </section>
    </div>
  );
}

export default App;
