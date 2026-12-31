
import { useEffect, useState } from "react";
import categoryService from "../services/categoryService";

function Categories({ user }) {
  const [categories, setCategories] = useState([]);
  const [categoryName, setCategoryName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isAdmin = user?.role === "admin";

  async function loadCategories() {
    try {
      setLoading(true);
      setError("");

      const data = await categoryService.getCategories();
      setCategories(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load categories."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCategories();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(search.toLowerCase().trim())
  );

  function resetForm() {
    setEditingId(null);
    setCategoryName("");
    setShowForm(false);
  }

  function handleAddCategory() {
    setEditingId(null);
    setCategoryName("");
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function handleEdit(category) {
    setEditingId(category.id);
    setCategoryName(category.name);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedName = categoryName.trim();

    if (!trimmedName) {
      setError("Category name is required.");
      return;
    }

    if (trimmedName.length < 2 || trimmedName.length > 50) {
      setError("Category name must contain 2 to 50 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingId) {
        await categoryService.updateCategory(editingId, {
          name: trimmedName,
        });

        setSuccess("Category updated successfully!");
      } else {
        await categoryService.createCategory({
          name: trimmedName,
        });

        setSuccess("Category created successfully!");
      }

      resetForm();
      await loadCategories();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to save category."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(category.id);
      setError("");
      setSuccess("");

      await categoryService.deleteCategory(category.id);

      setSuccess("Category deleted successfully!");

      if (editingId === category.id) {
        resetForm();
      }

      await loadCategories();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to delete category."
      );
    } finally {
      setDeletingId(null);
    }
  }

  function formatDate(date) {
    if (!date) {
      return "-";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "-";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">

      <div className="mx-auto max-w-7xl">

        {/* Page Heading */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-blue-600">
              <span>Inventory Management</span>
              <span className="text-slate-400">/</span>
              <span>Categories</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Category Management
            </h1>

            <p className="mt-2 text-sm text-slate-500 sm:text-base">
              Organize and manage the categories used in your shop inventory.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={loadCategories}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>↻</span>
              Refresh
            </button>

            {isAdmin && !showForm && (
              <button
                onClick={handleAddCategory}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <span className="text-lg">+</span>
                Add Category
              </button>
            )}
          </div>
        </div>

        {/* Statistics */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total Categories
                </p>

                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {categories.length}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Categories in your inventory
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl text-blue-600">
                ▦
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Search Results
                </p>

                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {filteredCategories.length}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Categories matching your search
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-2xl text-purple-600">
                ⌕
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Account Access
                </p>

                <p className="mt-2 text-xl font-bold text-slate-900">
                  {isAdmin ? "Administrator" : "Standard User"}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {isAdmin
                    ? "You can manage categories."
                    : "You have read-only access."}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-2xl text-emerald-600">
                ✓
              </div>
            </div>
          </div>

        </div>

        {/* Success Message */}
        {success && (
          <div
            role="status"
            className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700"
          >
            <span className="text-lg">✓</span>
            {success}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
          >
            <span className="text-lg">!</span>
            {error}
          </div>
        )}

        {/* Add / Edit Form */}
        {showForm && isAdmin && (
          <div className="mb-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 px-6 py-5">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingId ? "Edit Category" : "Create New Category"}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {editingId
                  ? "Update the details of this category."
                  : "Add a new category to organize your shop products."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-6">

              <div className="max-w-xl">
                <label
                  htmlFor="categoryName"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Category Name
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <input
                  id="categoryName"
                  type="text"
                  value={categoryName}
                  onChange={(event) =>
                    setCategoryName(event.target.value)
                  }
                  placeholder="Example: Grocery"
                  minLength={2}
                  maxLength={50}
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Enter a category name between 2 and 50 characters.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Category"}
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

              </div>

            </form>
          </div>
        )}

        {/* Category List */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* Table Header */}
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                All Categories
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View and manage your product categories.
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-slate-400">
                ⌕
              </span>

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search categories..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </div>

          </div>

          {/* Loading State */}
          {loading ? (
            <div className="flex flex-col items-center justify-center px-6 py-16">
              <div className="mb-4 h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

              <p className="text-sm font-medium text-slate-600">
                Loading categories...
              </p>
            </div>
          ) : filteredCategories.length === 0 ? (
            /* Empty State */
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">

              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-3xl text-slate-400">
                ▦
              </div>

              <h3 className="text-lg font-semibold text-slate-800">
                {search
                  ? "No matching categories found"
                  : "No categories available"}
              </h3>

              <p className="mt-2 max-w-sm text-sm text-slate-500">
                {search
                  ? "Try searching with another category name."
                  : "Start organizing your inventory by creating your first category."}
              </p>

              {isAdmin && !search && (
                <button
                  onClick={handleAddCategory}
                  className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  + Create First Category
                </button>
              )}

            </div>
          ) : (
            /* Categories Table */
            <div className="overflow-x-auto">

              <table className="w-full min-w-[650px] text-left">

                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Category
                    </th>

                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Created At
                    </th>

                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </th>

                    {isAdmin && (
                      <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {filteredCategories.map((category, index) => (
                    <tr
                      key={category.id}
                      className="transition hover:bg-slate-50"
                    >

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">

                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-semibold text-blue-600">
                            {category.name.charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              {category.name}
                            </p>

                            <p className="mt-0.5 text-xs text-slate-400">
                              Category #{index + 1}
                            </p>
                          </div>

                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {formatDate(category.created_at)}
                      </td>

                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      </td>

                      {isAdmin && (
                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-2">

                            <button
                              onClick={() => handleEdit(category)}
                              className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() => handleDelete(category)}
                              disabled={deletingId === category.id}
                              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingId === category.id
                                ? "Deleting..."
                                : "Delete"}
                            </button>

                          </div>
                        </td>
                      )}

                    </tr>
                  ))}

                </tbody>
              </table>

            </div>
          )}

          {/* Table Footer */}
          {!loading && filteredCategories.length > 0 && (
            <div className="border-t border-slate-100 bg-slate-50 px-6 py-4">
              <p className="text-xs text-slate-500">
                Showing {filteredCategories.length} of {categories.length} categories
              </p>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}

export default Categories;
