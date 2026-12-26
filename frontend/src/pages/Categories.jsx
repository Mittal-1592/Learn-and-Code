import { useEffect, useState } from "react";
import categoryService from "../services/categoryService";

function Categories({ user }) {
  const [categories, setCategories] = useState([]);
  const [categoryName, setCategoryName] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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

  function handleEdit(category) {
    setEditingId(category.id);
    setCategoryName(category.name);
    setError("");
    setSuccess("");
  }

  function resetForm() {
    setEditingId(null);
    setCategoryName("");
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

        setSuccess("Category updated successfully.");
      } else {
        await categoryService.createCategory({
          name: trimmedName,
        });

        setSuccess("Category created successfully.");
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
      setError("");
      setSuccess("");

      await categoryService.deleteCategory(category.id);

      setSuccess("Category deleted successfully.");

      if (editingId === category.id) {
        resetForm();
      }

      await loadCategories();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to delete category."
      );
    }
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "24px",
        }}
      >
        <div>
          <h2>Category Management</h2>
          <p>Manage product categories.</p>
        </div>
      </div>

      {error && (
        <p style={{ color: "red" }}>
          {error}
        </p>
      )}

      {success && (
        <p style={{ color: "green" }}>
          {success}
        </p>
      )}

      {isAdmin && (
        <form
          onSubmit={handleSubmit}
          style={{
            padding: "20px",
            border: "1px solid #ddd",
            borderRadius: "8px",
            marginBottom: "24px",
            maxWidth: "500px",
          }}
        >
          <h3>
            {editingId ? "Edit Category" : "Add New Category"}
          </h3>

          <label htmlFor="categoryName">
            Category Name
          </label>

          <input
            id="categoryName"
            type="text"
            value={categoryName}
            onChange={(event) => setCategoryName(event.target.value)}
            placeholder="Enter category name"
            required
            maxLength={50}
            style={{
              display: "block",
              width: "100%",
              padding: "10px",
              marginTop: "8px",
              marginBottom: "14px",
              boxSizing: "border-box",
            }}
          />

          <button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : editingId
                ? "Update Category"
                : "Add Category"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              style={{ marginLeft: "10px" }}
            >
              Cancel
            </button>
          )}
        </form>
      )}

      <h3>Categories ({categories.length})</h3>

      {loading ? (
        <p>Loading categories...</p>
      ) : categories.length === 0 ? (
        <p>No categories found. Create your first category.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
            }}
          >
            <thead>
              <tr>
                <th style={{ padding: "12px", borderBottom: "1px solid #ddd" }}>
                  Category Name
                </th>

                <th style={{ padding: "12px", borderBottom: "1px solid #ddd" }}>
                  Created At
                </th>

                {isAdmin && (
                  <th style={{ padding: "12px", borderBottom: "1px solid #ddd" }}>
                    Actions
                  </th>
                )}
              </tr>
            </thead>

            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <td style={{ padding: "12px", borderBottom: "1px solid #eee" }}>
                    {category.name}
                  </td>

                  <td style={{ padding: "12px", borderBottom: "1px solid #eee" }}>
                    {category.created_at
                      ? new Date(category.created_at).toLocaleDateString()
                      : "-"}
                  </td>

                  {isAdmin && (
                    <td style={{ padding: "12px", borderBottom: "1px solid #eee" }}>
                      <button onClick={() => handleEdit(category)}>
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(category)}
                        style={{ marginLeft: "8px" }}
                      >
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Categories;