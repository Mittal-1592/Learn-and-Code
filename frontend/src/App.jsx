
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

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [currentPage, setCurrentPage] = useState("dashboard");

  // Restore existing login session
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

  // Login
  async function handleLogin(event) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      await loginUser(email, password);

      const currentUser = await getCurrentUser();

      setUser(currentUser);
      setCurrentPage("dashboard");
      setPassword("");
    } catch (error) {
      setError(
        error.response?.data?.detail ||
        "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // Logout
  function handleLogout() {
    logoutUser();

    setUser(null);
    setEmail("");
    setPassword("");
    setError("");
    setCurrentPage("dashboard");
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Checking login session...
      </div>
    );
  }

  // Dashboard after login
  if (user) {
    return (
      <div className="min-h-screen bg-gray-100">

        <header className="bg-white shadow">
          <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap justify-between items-center gap-4">

            <h1 className="text-xl font-bold text-gray-800">
              Inventory and Billing System
            </h1>

            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">
                {user.email} ({user.role})
              </span>

              <button
                onClick={handleLogout}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
              >
                Logout
              </button>
            </div>

          </div>
        </header>

        <nav className="bg-white border-b">
          <div className="max-w-7xl mx-auto px-6 py-3 flex gap-3">

            <button
              onClick={() => setCurrentPage("dashboard")}
              className={`px-4 py-2 rounded-lg ${
                currentPage === "dashboard"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              Dashboard
            </button>

            <button
              onClick={() => setCurrentPage("products")}
              className={`px-4 py-2 rounded-lg ${
                currentPage === "products"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              Products
            </button>

            {user.role === "admin" && (
              <button
                onClick={() => setCurrentPage("categories")}
                className={`px-4 py-2 rounded-lg ${
                  currentPage === "categories"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                Categories
              </button>
            )}

            {user.role === "admin" && (
              <button
                onClick={() => setCurrentPage("suppliers")}
                className={`px-4 py-2 rounded-lg ${
                  currentPage === "suppliers"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                Suppliers
              </button>
            )}

          </div>
        </nav>

        <main className="max-w-7xl mx-auto">

          {currentPage === "dashboard" && (
            <div className="p-6">
              <div className="bg-white rounded-xl shadow p-8">

                <h2 className="text-2xl font-bold mb-4">
                  Welcome!
                </h2>

                <p className="mb-2">
                  Email: {user.email}
                </p>

                <p className="mb-4">
                  Role: {user.role}
                </p>

                {user.role === "admin" && (
                  <p className="text-green-700">
                    You are logged in as Admin.
                  </p>
                )}

                {user.role === "cashier" && (
                  <p className="text-blue-700">
                    You are logged in as Cashier.
                  </p>
                )}

                <p className="mt-6 text-gray-500">
                  Use the Products tab to view and manage shop inventory.
                </p>

              </div>
            </div>
          )}

          {currentPage === "products" && (
            <Products user={user} />
          )}

          {currentPage === "categories" && user.role === "admin" && (
            <Categories user={user} />
          )}

          {currentPage === "suppliers" && user.role === "admin" && (
            <Suppliers user={user} />
          )}

        </main>

      </div>
    );
  }

  // Login form
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8">

        <h1 className="text-2xl font-bold text-center mb-2">
          Inventory and Billing System
        </h1>

        <p className="text-gray-500 text-center mb-8">
          Login to continue
        </p>

        <form onSubmit={handleLogin}>

          <div className="mb-5">
            <label className="block mb-2 font-medium">
              Email
            </label>

            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="mb-5">
            <label className="block mb-2 font-medium">
              Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && (
            <p className="text-red-600 text-sm mb-4">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

      </div>
    </div>
  );
}

export default App;
