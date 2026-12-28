
import { useEffect, useState } from "react";
import categoryService from "../services/categoryService";

function Categories({ user }) {
  const [categories, setCategories] = useState([]);
  const [categoryName, setCategoryName] = useState("");
  const [editingId, setEditingId] = useState(null);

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

    return new Date(date).toLocaleDateString("en-IN");
  }

  return (
    <div className="p-6">

      {/* Page heading */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Category Management
          </h1>

          <p className="text-gray-500">
            Manage your product categories.
          </p>
        </div>

        {isAdmin && !showForm && (
        <button
          onClick={handleAddCategory}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          + Add Category
        </button>
        )}
      </div>

      {/* Success message */}
      {success && (
        <p className="mb-4 rounded bg-green-100 p-3 text-green-700">
          {success}
        </p>
      )}

      {/* Error message */}
      {error && (
        <p className="mb-4 rounded bg-red-100 p-3 text-red-700">
          {error}
        </p>
      )}

      {/* Add / Edit Category Form */}
      {showForm && isAdmin && (
        <div className="mb-6 rounded-lg border bg-white p-6 shadow-sm">

          <h2 className="mb-5 text-xl font-semibold">
            {editingId ? "Edit Category" : "Add New Category"}
          </h2>

          <form onSubmit={handleSubmit}>

            <div className="mb-5">
              <label
                htmlFor="categoryName"
                className="mb-1 block font-medium"
              >
                Category Name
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
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div className="flex gap-3">

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Add Category"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg bg-gray-200 px-5 py-2 text-gray-700 hover:bg-gray-300"
              >
                Cancel
              </button>

            </div>

          </form>
        </div>
      )}

      {/* Categories table */}
      <div className="mb-4">
        <h2 className="text-xl font-semibold text-gray-800">
          Categories ({categories.length})
        </h2>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading categories...</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white">

          <table className="w-full text-left">

            <thead className="bg-gray-100">
              <tr>
                <th className="p-3">Category Name</th>
                <th className="p-3">Created At</th>

                {isAdmin && (
                  <th className="p-3">Actions</th>
                )}
              </tr>
            </thead>

            <tbody>
              {categories.map((category) => (
                <tr key={category.id} className="border-t">

                  <td className="p-3">
                    {category.name}
                  </td>

                  <td className="p-3">
                    {formatDate(category.created_at)}
                  </td>

                  {isAdmin && (
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">

                        <button
                          onClick={() => handleEdit(category)}
                          className="rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleDelete(category)}
                          disabled={deletingId === category.id}
                          className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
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

              {categories.length === 0 && (
                <tr>
                  <td
                    colSpan={isAdmin ? 3 : 2}
                    className="p-6 text-center text-gray-500"
                  >
                    No categories found.
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>
      )}

    </div>
  );
}

export default Categories;
