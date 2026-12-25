
import { useEffect, useState } from "react";

import {
  loginUser,
  getCurrentUser,
  logoutUser,
  restoreAuthToken,
} from "./services/authService";


function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Restore existing login session when application loads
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
      } catch (error) {
        logoutUser();
      } finally {
        setCheckingAuth(false);
      }
    }

    checkLogin();
  }, []);

  // Handle login form submission
  async function handleLogin(event) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      await loginUser(email, password);

      const currentUser = await getCurrentUser();

      setUser(currentUser);
      setPassword("");
    } catch (error) {
      setError(
        error.response?.data?.detail || "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // Handle logout
  function handleLogout() {
    logoutUser();
    setUser(null);
    setEmail("");
    setPassword("");
    setError("");
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Checking login session...
      </div>
    );
  }

  // Show dashboard after successful login
  if (user) {
    return (
      <div className="min-h-screen bg-gray-100 p-8">
        <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-8">
          <h1 className="text-2xl font-bold mb-4">
            Inventory and Billing System
          </h1>

          <h2 className="text-xl mb-4">
            Welcome!
          </h2>

          <p className="mb-2">
            Email: {user.email}
          </p>

          <p className="mb-6">
            Role: {user.role}
          </p>

          {user.role === "admin" && (
            <p className="text-green-700 mb-4">
              You are logged in as Admin.
            </p>
          )}

          {user.role === "cashier" && (
            <p className="text-blue-700 mb-4">
              You are logged in as Cashier.
            </p>
          )}

          <button
            onClick={handleLogout}
            className="bg-red-600 text-white px-5 py-2 rounded-lg hover:bg-red-700"
          >
            Logout
          </button>
        </div>
      </div>
    );
  }

  // Show login form when user is not logged in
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
