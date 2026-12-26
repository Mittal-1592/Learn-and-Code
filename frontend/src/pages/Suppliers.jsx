
import { useEffect, useState } from "react";
import supplierService from "../services/supplierService";

const initialForm = {
  name: "",
  contact_person: "",
  phone: "",
  email: "",
  address: "",
};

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
  }

  function resetForm() {
    setFormData(initialForm);
    setEditingId(null);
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

    setError("");
    setSuccess("");

    const supplierData = {
      name: formData.name.trim(),
      contact_person: formData.contact_person.trim() || null,
      phone: formData.phone.trim(),
      email: formData.email.trim() || null,
      address: formData.address.trim() || null,
    };

    if (supplierData.name.length < 2) {
      setError("Supplier name must contain at least 2 characters.");
      return;
    }

    if (
      supplierData.phone.length < 10 ||
      supplierData.phone.length > 15
    ) {
      setError("Phone number must contain 10 to 15 characters.");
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
      setError(
        err.response?.data?.detail || "Unable to save supplier."
      );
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
        <p className="mb-4 rounded bg-red-100 p-3 text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="mb-4 rounded bg-green-100 p-3 text-green-700">
          {success}
        </p>
      )}

      <div className="mb-6 rounded-lg border bg-white p-6 shadow-sm">

        <h2 className="mb-5 text-xl font-semibold">
          {editingId ? "Edit Supplier" : "Add New Supplier"}
        </h2>

        <form onSubmit={handleSubmit}>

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
                maxLength={15}
                required
                placeholder="Enter phone number"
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
              className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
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
                className="rounded-lg bg-gray-200 px-5 py-2 text-gray-700"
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
                          onClick={() => handleEdit(supplier)}
                          className="rounded bg-blue-100 px-3 py-1 text-blue-700 hover:bg-blue-200"
                        >
                          Edit
                        </button>

                        <button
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
