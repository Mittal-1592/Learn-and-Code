
import { useEffect, useState } from "react";
import supplierService from "../services/supplierService";

const initialForm = {
  name: "",
  contact_person: "",
  phone: "",
  email: "",
  address: "",
};

// Validate supplier name.
// Allows letters, spaces, hyphens, &, apostrophes and dots.
function isValidSupplierName(name) {
  const trimmedName = name.trim();

  const nameRegex =
    /^[\p{L}\p{M}]+(?:[ .&'-][\p{L}\p{M}]+)*$/u;

  return (
    trimmedName.length >= 2 &&
    trimmedName.length <= 100 &&
    nameRegex.test(trimmedName)
  );
}

function Suppliers({ user }) {
  const [suppliers, setSuppliers] = useState([]);
  const [formData, setFormData] = useState(initialForm);

  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isAdmin = user?.role === "admin";

  async function loadSuppliers() {
    try {
      setLoading(true);
      setError("");

      const data = await supplierService.getSuppliers();
      setSuppliers(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load suppliers."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSuppliers();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  function handleFormChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    // Clear previous messages when the user edits the form.
    setError("");
    setSuccess("");
  }

  function resetForm() {
    setFormData(initialForm);
    setEditingId(null);
    setError("");
  }

  function handleEdit(supplier) {
    setEditingId(supplier.id);

    setFormData({
      name: supplier.name || "",
      contact_person: supplier.contact_person || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
    });

    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) {
      return;
    }

    setError("");
    setSuccess("");

    const supplierData = {
      name: formData.name.trim(),
      contact_person: formData.contact_person.trim() || null,
      phone: formData.phone.trim(),
      email: formData.email.trim() || null,
      address: formData.address.trim() || null,
    };

    // Validate supplier name.
    if (!isValidSupplierName(supplierData.name)) {
      setError(
        "Please enter a valid supplier name. Use 2-100 characters containing letters, spaces, hyphens, &, apostrophes or dots. Numbers-only and special-character-only names are not allowed."
      );
      return;
    }

    // Validate Indian mobile number.
    if (!/^[6-9][0-9]{9}$/.test(supplierData.phone)) {
      setError(
        "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9."
      );
      return;
    }

    // Validate email before sending the API request.
    if (
      supplierData.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supplierData.email)
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setSaving(true);

      if (editingId) {
        await supplierService.updateSupplier(
          editingId,
          supplierData
        );

        setSuccess("Supplier updated successfully.");
      } else {
        await supplierService.createSupplier(supplierData);

        setSuccess("Supplier created successfully.");
      }

      resetForm();
      await loadSuppliers();
    } catch (err) {
      const detail = err.response?.data?.detail;

      if (Array.isArray(detail)) {
        const errorMessages = detail.map((item) => {
          const field = item.loc?.[item.loc.length - 1];

          if (field === "name") {
            return "Please enter a valid supplier name.";
          }

          if (field === "email") {
            return "Please enter a valid email address.";
          }

          if (field === "phone") {
            return "Please enter a valid 10-digit Indian mobile number.";
          }

          return item.msg || "Invalid input.";
        });

        setError(errorMessages.join(", "));
      } else {
        setError(
          detail || "Unable to save supplier. Please try again."
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(supplier) {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${supplier.name}"?`
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await supplierService.deactivateSupplier(supplier.id);

      setSuccess("Supplier deactivated successfully.");

      if (editingId === supplier.id) {
        resetForm();
      }

      await loadSuppliers();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to deactivate supplier."
      );
    }
  }

  if (!isAdmin) {
    return (
      <div className="p-6">
        <p className="text-red-600">
          You are not authorized to manage suppliers.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          Supplier Management
        </h1>

        <p className="text-gray-500">
          Manage your shop suppliers and their contact information.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded bg-red-100 p-3 text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mb-4 rounded bg-green-100 p-3 text-green-700"
        >
          {success}
        </p>
      )}

      <div className="mb-6 rounded-lg border bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold">
          {editingId ? "Edit Supplier" : "Add New Supplier"}
        </h2>

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium">
                Supplier Name *
              </label>

              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleFormChange}
                minLength={2}
                maxLength={100}
                required
                placeholder="Enter supplier name"
                className="w-full rounded-lg border p-3"
              />

              <p className="mt-1 text-sm text-gray-500">
                Use letters, spaces, hyphens, &, apostrophes or dots.
              </p>
            </div>

            <div>
              <label className="mb-1 block font-medium">
                Contact Person
              </label>

              <input
                type="text"
                name="contact_person"
                value={formData.contact_person}
                onChange={handleFormChange}
                maxLength={100}
                placeholder="Enter contact person"
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium">
                Phone *
              </label>

              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleFormChange}
                minLength={10}
                maxLength={10}
                inputMode="numeric"
                required
                placeholder="Enter 10-digit mobile number"
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium">
                Email
              </label>

              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleFormChange}
                placeholder="Enter email address"
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block font-medium">
                Address
              </label>

              <textarea
                name="address"
                value={formData.address}
                onChange={handleFormChange}
                maxLength={250}
                rows={3}
                placeholder="Enter supplier address"
                className="w-full rounded-lg border p-3"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Supplier"
                  : "Add Supplier"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="rounded-lg bg-gray-200 px-5 py-2 text-gray-700 disabled:opacity-50"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="rounded-lg border bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold">
          Suppliers ({suppliers.length})
        </h2>

        {loading ? (
          <p>Loading suppliers...</p>
        ) : suppliers.length === 0 ? (
          <p className="text-gray-500">
            No suppliers found. Add your first supplier.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="p-3">Name</th>
                  <th className="p-3">Contact Person</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Address</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {suppliers.map((supplier) => (
                  <tr
                    key={supplier.id}
                    className="border-b hover:bg-gray-50"
                  >
                    <td className="p-3 font-medium">
                      {supplier.name}
                    </td>

                    <td className="p-3">
                      {supplier.contact_person || "-"}
                    </td>

                    <td className="p-3">
                      {supplier.phone}
                    </td>

                    <td className="p-3">
                      {supplier.email || "-"}
                    </td>

                    <td className="p-3">
                      {supplier.address || "-"}
                    </td>

                    <td className="p-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(supplier)}
                          className="rounded bg-blue-100 px-3 py-1 text-blue-700 hover:bg-blue-200"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeactivate(supplier)}
                          className="rounded bg-red-100 px-3 py-1 text-red-700 hover:bg-red-200"
                        >
                          Deactivate
                        </button>
                      </div>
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

export default Suppliers;
