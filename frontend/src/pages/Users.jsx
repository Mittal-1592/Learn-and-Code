
import { useEffect, useState } from "react";
import userService from "../services/userService";

const initialForm = {
  email: "",
  password: "",
};

function Users({ user }) {
  const [users, setUsers] = useState([]);
  const [formData, setFormData] = useState(initialForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState(null);
  const [activatingId, setActivatingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isAdmin = user?.role === "admin";

  async function loadUsers() {
    try {
      setLoading(true);
      setError("");

      const data = await userService.getUsers();
      setUsers(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setSaving(true);

      await userService.createCashier({
        email,
        password,
      });

      setFormData(initialForm);
      setSuccess("Cashier account created successfully.");

      await loadUsers();
    } catch (err) {
      const detail = err.response?.data?.detail;

      if (Array.isArray(detail)) {
        setError(
          detail.map((item) => item.msg).join(", ")
        );
      } else {
        setError(detail || "Unable to create cashier account.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(selectedUser) {
    if (selectedUser.role !== "cashier") {
      setError("Only cashier accounts can be deactivated.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to deactivate ${selectedUser.email}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      setDeactivatingId(selectedUser.id);

      await userService.deactivateUser(selectedUser.id);

      setSuccess("Cashier account deactivated successfully.");

      await loadUsers();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to deactivate cashier account."
      );
    } finally {
      setDeactivatingId(null);
    }
  }

  async function handleActivate(selectedUser) {
    if (selectedUser.role !== "cashier") {
      setError("Only cashier accounts can be activated.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to activate ${selectedUser.email}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      setActivatingId(selectedUser.id);

      await userService.activateUser(selectedUser.id);

      setSuccess("Cashier account activated successfully.");

      await loadUsers();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to activate cashier account."
      );
    } finally {
      setActivatingId(null);
    }
  }

  if (!isAdmin) {
    return (
      <div className="p-6">
        <p className="text-red-600">
          You are not authorized to manage users.
        </p>
      </div>
    );
  }

  const activeCount = users.filter(
    (item) => item.is_active
  ).length;

  const inactiveCount = users.length - activeCount;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          User Management
        </h1>

        <p className="text-gray-500">
          Create and manage cashier accounts.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-100 p-3 text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mb-4 rounded-lg bg-green-100 p-3 text-green-700"
        >
          {success}
        </p>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total Users</p>
          <p className="mt-2 text-2xl font-bold">{users.length}</p>
        </div>

        <div className="rounded-lg border bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Active Users</p>
          <p className="mt-2 text-2xl font-bold text-green-600">
            {activeCount}
          </p>
        </div>

        <div className="rounded-lg border bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Inactive Users</p>
          <p className="mt-2 text-2xl font-bold text-red-600">
            {inactiveCount}
          </p>
        </div>
      </div>

      <div className="mb-6 rounded-lg border bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold">
          Add New Cashier
        </h2>

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium">
                Email Address *
              </label>

              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="cashier@example.com"
                required
                className="w-full rounded-lg border border-gray-300 p-3"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium">
                Password *
              </label>

              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                minLength={8}
                required
                placeholder="Minimum 8 characters"
                className="w-full rounded-lg border border-gray-300 p-3"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-5 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Creating..." : "Add Cashier"}
          </button>
        </form>
      </div>

      <div className="rounded-lg border bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold">
            All User Accounts
          </h2>

          <button
            type="button"
            onClick={loadUsers}
            disabled={loading}
            className="rounded-lg bg-gray-100 px-4 py-2 text-sm hover:bg-gray-200 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="py-6 text-center text-gray-500">
            Loading users...
          </p>
        ) : users.length === 0 ? (
          <p className="py-6 text-center text-gray-500">
            No user accounts found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="p-3">Email</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>

              <tbody>
                {users.map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="p-3">{item.email}</td>

                    <td className="p-3 capitalize">
                      {item.role}
                    </td>

                    <td className="p-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          item.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {item.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="p-3">
                      {item.role === "cashier" &&
                        item.is_active && (
                          <button
                            type="button"
                            onClick={() => handleDeactivate(item)}
                            disabled={
                              deactivatingId === item.id ||
                              activatingId === item.id
                            }
                            className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            {deactivatingId === item.id
                              ? "Deactivating..."
                              : "Deactivate"}
                          </button>
                        )}

                      {item.role === "admin" && (
                        <span className="text-sm text-gray-400">
                          Protected
                        </span>
                      )}

                      {item.role === "cashier" &&
                        !item.is_active && (
                          <button
                            type="button"
                            onClick={() => handleActivate(item)}
                            disabled={
                              activatingId === item.id ||
                              deactivatingId === item.id
                            }
                            className="rounded-lg bg-green-600 px-3 py-1.5 text-sm text-white hover:bg-green-700 disabled:opacity-50"
                          >
                            {activatingId === item.id
                              ? "Activating..."
                              : "Activate"}
                          </button>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Users;
