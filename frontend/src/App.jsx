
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
    setCurrentPage("dashboard");
  }

  function navigationClass(page) {
    return `rounded-lg px-4 py-2 ${
      currentPage === page
        ? "bg-blue-600 text-white"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
    }`;
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Checking login session...
      </div>
    );
  }

  if (user) {
    return (
      <div className="min-h-screen bg-gray-100">
        <header className="bg-white shadow">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
            <h1 className="text-xl font-bold text-gray-800">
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

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-center text-2xl font-bold">
          Inventory and Billing System
        </h1>

        <p className="mb-8 text-center text-gray-500">
          Login to continue
        </p>

        <form onSubmit={handleLogin}>
          <div className="mb-5">
            <label htmlFor="email" className="mb-2 block font-medium">
              Email
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
              maxLength={254}
              pattern="[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+"
              title="Please enter a valid email address, e.g. admin@example.com"
              autoComplete="username"
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="mb-5">
            <label htmlFor="password" className="mb-2 block font-medium">
              Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && (
            <p className="mb-4 text-sm text-red-600" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;
