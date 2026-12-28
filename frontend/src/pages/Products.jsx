
import { useCallback, useEffect, useState } from "react";
import ExcelJS from "exceljs";
import productService from "../services/productService";
import categoryService from "../services/categoryService";
import supplierService from "../services/supplierService";

const initialForm = {
  name: "",
  category_id: "",
  supplier_id: "",
  sku: "",
  cost_price: "",
  selling_price: "",
  quantity: "",
  reorder_level: "5",
};

const initialEditForm = {
  name: "",
  category_id: "",
  supplier_id: "",
  sku: "",
  cost_price: "",
  selling_price: "",
  reorder_level: "5",
};

const initialStockForm = {
  change: "",
  reason: "",
};

// Both prices must be greater than 0 and less than 10,000.
// Maximum two decimal places are allowed.
function isValidPrice(value) {
  if (
    value === "" ||
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return false;
  }

  const number = Number(value);

  return (
    Number.isFinite(number) &&
    number > 0 &&
    number < 10000 &&
    /^\d+(\.\d{1,2})?$/.test(String(value))
  );
}

// Selling price must not be lower than cost price.
function validatePrices(costPrice, sellingPrice) {
  if (!isValidPrice(costPrice)) {
    return "Cost Price must be greater than ₹0 and less than ₹10,000, with a maximum of 2 decimal places.";
  }

  if (!isValidPrice(sellingPrice)) {
    return "Selling Price must be greater than ₹0 and less than ₹10,000, with a maximum of 2 decimal places.";
  }

  if (Number(sellingPrice) < Number(costPrice)) {
    return "Selling Price must be greater than or equal to Cost Price.";
  }

  return "";
}

// Quantity must be a whole number between 0 and 100.
function isValidQuantity(value) {
  if (
    value === "" ||
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return false;
  }

  const number = Number(value);

  return (
    Number.isSafeInteger(number) &&
    number >= 0 &&
    number <= 100
  );
}

// Reorder Level must be a whole number between 0 and 100.
function isValidReorderLevel(value) {
  if (
    value === "" ||
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return false;
  }

  const number = Number(value);

  return (
    Number.isSafeInteger(number) &&
    number >= 0 &&
    number <= 100
  );
}

function Products({ user }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(initialForm);

  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState(initialEditForm);

  const [stockProduct, setStockProduct] = useState(null);
  const [stockForm, setStockForm] = useState(initialStockForm);

  const isAdmin = user?.role === "admin";

  // Load products from backend
  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await productService.getProducts({
        search: search || undefined,
        category_id: categoryId || undefined,
      });

      setProducts(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }, [search, categoryId]);

  // Load categories from backend
  const loadCategories = async () => {
    try {
      const data = await categoryService.getCategories();
      setCategories(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load categories."
      );
    }
  };

  // Load suppliers from backend
  const loadSuppliers = async () => {
    try {
      const data = await supplierService.getSuppliers();
      setSuppliers(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load suppliers."
      );
    }
  };

  // Initial categories loading
  useEffect(() => {
    const timer = setTimeout(() => {
      loadCategories();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // Initial suppliers loading
  useEffect(() => {
    const timer = setTimeout(() => {
      loadSuppliers();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // Load products whenever search or category filter changes
  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadProducts]);

  // Update Add Product form fields
  function handleFormChange(event) {
    const { name, value } = event.target;

    // Do not allow Reorder Level to exceed 100.
    if (name === "reorder_level" && value !== "") {
      const number = Number(value);

      if (number > 100) {
        return;
      }
    }

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Create product
  async function handleCreateProduct(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.category_id) {
      setError("Please select a category.");
      return;
    }

    const priceError = validatePrices(
      formData.cost_price,
      formData.selling_price
    );

    if (priceError) {
      setError(priceError);
      return;
    }

    if (!isValidQuantity(formData.quantity)) {
      setError("Quantity must be a whole number between 0 and 100.");
      return;
    }

    if (!isValidReorderLevel(formData.reorder_level)) {
      setError("Reorder Level must be a whole number between 0 and 100.");
      return;
    }

    try {
      setSaving(true);

      const productData = {
        name: formData.name.trim(),
        category_id: formData.category_id,
        supplier_id: formData.supplier_id || null,
        sku: formData.sku.trim(),
        cost_price: Number(formData.cost_price),
        selling_price: Number(formData.selling_price),
        quantity: Number(formData.quantity),
        reorder_level: Number(formData.reorder_level),
      };

      await productService.createProduct(productData);

      setSuccess("Product created successfully!");
      setFormData(initialForm);
      setShowForm(false);

      await loadProducts();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to create product."
      );
    } finally {
      setSaving(false);
    }
  }

  // Open Edit Product form
  function handleEditProduct(product) {
    setEditingProduct(product);

    setEditForm({
      name: product.name,
      category_id: product.category_id,
      supplier_id: product.supplier_id || "",
      sku: product.sku,
      cost_price: String(product.cost_price),
      selling_price: String(product.selling_price),
      reorder_level: String(product.reorder_level),
    });

    setShowForm(false);
    setStockProduct(null);
    setError("");
    setSuccess("");
  }

  // Update Edit Product form fields
  function handleEditFormChange(event) {
    const { name, value } = event.target;

    // Do not allow Reorder Level to exceed 100.
    if (name === "reorder_level" && value !== "") {
      const number = Number(value);

      if (number > 100) {
        return;
      }
    }

    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Save edited product
  async function handleUpdateProduct(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!editForm.category_id) {
      setError("Please select a category.");
      return;
    }

    const priceError = validatePrices(
      editForm.cost_price,
      editForm.selling_price
    );

    if (priceError) {
      setError(priceError);
      return;
    }

    if (!isValidReorderLevel(editForm.reorder_level)) {
      setError("Reorder Level must be a whole number between 0 and 100.");
      return;
    }

    try {
      setSaving(true);

      const productData = {
        name: editForm.name.trim(),
        category_id: editForm.category_id,
        supplier_id: editForm.supplier_id || null,
        sku: editForm.sku.trim(),
        cost_price: Number(editForm.cost_price),
        selling_price: Number(editForm.selling_price),
        reorder_level: Number(editForm.reorder_level),
      };

      await productService.updateProduct(
        editingProduct.id,
        productData
      );

      setSuccess("Product updated successfully!");
      setEditingProduct(null);
      setEditForm(initialEditForm);

      await loadProducts();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to update product."
      );
    } finally {
      setSaving(false);
    }
  }

  // Open Stock Adjustment form
  function handleOpenStockAdjustment(product) {
    setStockProduct(product);
    setStockForm(initialStockForm);

    setEditingProduct(null);
    setShowForm(false);
    setError("");
    setSuccess("");
  }

  // Update Stock Adjustment form fields
  function handleStockFormChange(event) {
    const { name, value } = event.target;

    setStockForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Submit Stock Adjustment
  async function handleStockAdjustment(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const change = Number(stockForm.change);
    const reason = stockForm.reason.trim();

    if (!Number.isSafeInteger(change) || change === 0) {
      setError("Enter a non-zero whole number for stock change.");
      return;
    }

    if (reason.length < 3) {
      setError("Please enter a reason with at least 3 characters.");
      return;
    }

    const updatedQuantity = stockProduct.quantity + change;

    if (updatedQuantity < 0 || updatedQuantity > 100) {
      setError(
        "Final stock quantity must be between 0 and 100."
      );
      return;
    }

    try {
      setSaving(true);

      await productService.adjustStock(stockProduct.id, {
        change,
        reason,
      });

      setSuccess("Stock adjusted successfully!");

      setStockProduct(null);
      setStockForm(initialStockForm);

      await loadProducts();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to adjust stock."
      );
    } finally {
      setSaving(false);
    }
  }

  // Find supplier name using supplier ID
  function getSupplierName(supplierId) {
    if (!supplierId) {
      return "-";
    }

    return (
      suppliers.find((supplier) => supplier.id === supplierId)?.name ||
      "-"
    );
  }

  // Export current inventory to Excel
  async function handleExportExcel() {
    try {
      setExporting(true);
      setError("");

      if (products.length === 0) {
        setError("No products available to export.");
        return;
      }

      const workbook = new ExcelJS.Workbook();

      workbook.creator = "Inventory and Billing System";
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet("Inventory");

      const columns = [
        { header: "Product Name", key: "name", width: 28 },
        { header: "SKU", key: "sku", width: 18 },
        { header: "Category", key: "category", width: 22 },
      ];

      // Admin-only columns
      if (isAdmin) {
        columns.push(
          { header: "Supplier", key: "supplier", width: 24 },
          { header: "Cost Price (INR)", key: "costPrice", width: 18 }
        );
      }

      columns.push(
        { header: "Selling Price (INR)", key: "sellingPrice", width: 20 },
        { header: "Quantity", key: "quantity", width: 14 }
      );

      if (isAdmin) {
        columns.push(
          { header: "Reorder Level", key: "reorderLevel", width: 16 },
          { header: "Stock Status", key: "stockStatus", width: 18 }
        );
      }

      worksheet.columns = columns;

      // Add product data
      products.forEach((product) => {
        const row = {
          name: product.name,
          sku: product.sku,
          category: product.category_name,
          sellingPrice: product.selling_price,
          quantity: product.quantity,
        };

        if (isAdmin) {
          row.supplier = getSupplierName(product.supplier_id);
          row.costPrice = product.cost_price;
          row.reorderLevel = product.reorder_level;
          row.stockStatus =
            product.quantity <= product.reorder_level
              ? "Low Stock"
              : "In Stock";
        }

        worksheet.addRow(row);
      });

      // Style the header row
      const headerRow = worksheet.getRow(1);

      headerRow.height = 24;

      headerRow.eachCell((cell) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF2563EB" },
        };

        cell.font = {
          bold: true,
          color: { argb: "FFFFFFFF" },
        };

        cell.alignment = {
          vertical: "middle",
          horizontal: "center",
        };
      });

      // Freeze the header row
      worksheet.views = [{ state: "frozen", ySplit: 1 }];

      // Enable column filters
      worksheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: {
          row: 1,
          column: columns.length,
        },
      };

      // Format currency columns
      worksheet.getColumn("sellingPrice").numFmt = '"₹"#,##0.00';

      if (isAdmin) {
        worksheet.getColumn("costPrice").numFmt = '"₹"#,##0.00';
      }

      // Align data rows
      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
          row.alignment = {
            vertical: "middle",
          };
        }
      });

      // Generate Excel file
      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "Inventory_Report.xlsx";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Inventory Excel export failed:", err);
      setError("Unable to export inventory report. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="p-6">

      {/* Page heading */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Product Management
          </h1>

          <p className="text-gray-500">
            Manage and monitor your shop inventory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportExcel}
            disabled={exporting || loading}
            className="rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting ? "Exporting..." : "Export Excel"}
          </button>

          {isAdmin && (
            <button
              onClick={() => {
                setShowForm(!showForm);
                setEditingProduct(null);
                setStockProduct(null);
                setError("");
                setSuccess("");
              }}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              {showForm ? "Cancel" : "+ Add Product"}
            </button>
          )}
        </div>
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

      {/* Add Product Form */}
      {showForm && isAdmin && (
        <div className="mb-6 rounded-lg border bg-white p-6 shadow-sm">

          <h2 className="mb-5 text-xl font-semibold">
            Add New Product
          </h2>

          <form onSubmit={handleCreateProduct}>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

              <div>
                <label className="mb-1 block font-medium">
                  Product Name
                </label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  placeholder="Example: Maggi Noodles"
                  minLength={2}
                  maxLength={100}
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  SKU
                </label>

                <input
                  type="text"
                  name="sku"
                  value={formData.sku}
                  onChange={handleFormChange}
                  placeholder="Example: MAGGI-001"
                  maxLength={50}
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  Category
                </label>

                <select
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleFormChange}
                  required
                  className="w-full rounded-lg border p-3"
                >
                  <option value="">Select Category</option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  Supplier (Optional)
                </label>

                <select
                  name="supplier_id"
                  value={formData.supplier_id}
                  onChange={handleFormChange}
                  className="w-full rounded-lg border p-3"
                >
                  <option value="">No Supplier</option>

                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  Cost Price (₹)
                </label>

                <input
                  type="number"
                  name="cost_price"
                  value={formData.cost_price}
                  onChange={handleFormChange}
                  min="0.01"
                  max="9999.99"
                  step="0.01"
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  Selling Price (₹)
                </label>

                <input
                  type="number"
                  name="selling_price"
                  value={formData.selling_price}
                  onChange={handleFormChange}
                  min={formData.cost_price || "0.01"}
                  max="9999.99"
                  step="0.01"
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  Quantity
                </label>

                <input
                  type="number"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleFormChange}
                  min="0"
                  max="100"
                  step="1"
                  required
                  className="w-full rounded-lg border p-3"
                />

                <p className="mt-1 text-sm text-gray-500">
                  Quantity must be between 0 and 100.
                </p>
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  Reorder Level
                </label>

                <input
                  type="number"
                  name="reorder_level"
                  value={formData.reorder_level}
                  onChange={handleFormChange}
                  min="0"
                  max="100"
                  step="1"
                  required
                  className="w-full rounded-lg border p-3"
                />

                <p className="mt-1 text-sm text-gray-500">
                  Reorder Level must be a whole number between 0 and 100.
                </p>
              </div>

            </div>

            <div className="mt-6 flex gap-3">

              <button
                type="submit"
                disabled={saving || categories.length === 0}
                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Product"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setFormData(initialForm);
                }}
                className="rounded-lg bg-gray-200 px-5 py-2 text-gray-700"
              >
                Cancel
              </button>

            </div>

            {categories.length === 0 && (
              <p className="mt-3 text-sm text-red-600">
                No categories available. Create a category first.
              </p>
            )}

          </form>
        </div>
      )}

      {/* Edit Product Form */}
      {editingProduct && isAdmin && (
        <div className="mb-6 rounded-lg border bg-white p-6 shadow-sm">

          <h2 className="mb-2 text-xl font-semibold">
            Edit Product
          </h2>

          <p className="mb-5 text-sm text-gray-500">
            Product: {editingProduct.name}. Quantity can only be changed
            through Stock Adjustment.
          </p>

          <form onSubmit={handleUpdateProduct}>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

              <div>
                <label className="mb-1 block font-medium">
                  Product Name
                </label>

                <input
                  type="text"
                  name="name"
                  value={editForm.name}
                  onChange={handleEditFormChange}
                  minLength={2}
                  maxLength={100}
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  SKU
                </label>

                <input
                  type="text"
                  name="sku"
                  value={editForm.sku}
                  onChange={handleEditFormChange}
                  maxLength={50}
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  Category
                </label>

                <select
                  name="category_id"
                  value={editForm.category_id}
                  onChange={handleEditFormChange}
                  required
                  className="w-full rounded-lg border p-3"
                >
                  <option value="">Select Category</option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  Supplier (Optional)
                </label>

                <select
                  name="supplier_id"
                  value={editForm.supplier_id}
                  onChange={handleEditFormChange}
                  className="w-full rounded-lg border p-3"
                >
                  <option value="">No Supplier</option>

                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  Cost Price (₹)
                </label>

                <input
                  type="number"
                  name="cost_price"
                  value={editForm.cost_price}
                  onChange={handleEditFormChange}
                  min="0.01"
                  max="9999.99"
                  step="0.01"
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  Selling Price (₹)
                </label>

                <input
                  type="number"
                  name="selling_price"
                  value={editForm.selling_price}
                  onChange={handleEditFormChange}
                  min={editForm.cost_price || "0.01"}
                  max="9999.99"
                  step="0.01"
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium">
                  Reorder Level
                </label>

                <input
                  type="number"
                  name="reorder_level"
                  value={editForm.reorder_level}
                  onChange={handleEditFormChange}
                  min="0"
                  max="100"
                  step="1"
                  required
                  className="w-full rounded-lg border p-3"
                />

                <p className="mt-1 text-sm text-gray-500">
                  Reorder Level must be a whole number between 0 and 100.
                </p>
              </div>

            </div>

            <div className="mt-6 flex gap-3">

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Updating..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setEditForm(initialEditForm);
                }}
                className="rounded-lg bg-gray-200 px-5 py-2 text-gray-700"
              >
                Cancel
              </button>

            </div>

          </form>
        </div>
      )}

      {/* Stock Adjustment Form */}
      {stockProduct && isAdmin && (
        <div className="mb-6 rounded-lg border bg-white p-6 shadow-sm">

          <h2 className="mb-2 text-xl font-semibold">
            Stock Adjustment
          </h2>

          <p className="mb-5 text-gray-600">
            Product: <strong>{stockProduct.name}</strong>
            <br />
            Current Quantity: <strong>{stockProduct.quantity}</strong>
            <br />
            Maximum Quantity: <strong>100</strong>
          </p>

          <form onSubmit={handleStockAdjustment}>

            <div className="mb-4">
              <label className="mb-1 block font-medium">
                Stock Change
              </label>

              <input
                type="number"
                name="change"
                value={stockForm.change}
                onChange={handleStockFormChange}
                step="1"
                required
                placeholder="Example: 10 or -5"
                className="w-full rounded-lg border p-3"
              />

              <p className="mt-1 text-sm text-gray-500">
                Positive number increases stock. Negative number decreases stock.
                Final quantity must remain between 0 and 100.
              </p>
            </div>

            <div className="mb-5">
              <label className="mb-1 block font-medium">
                Reason
              </label>

              <textarea
                name="reason"
                value={stockForm.reason}
                onChange={handleStockFormChange}
                minLength={3}
                maxLength={250}
                required
                placeholder="Example: New stock received from supplier"
                className="w-full rounded-lg border p-3"
                rows={3}
              />
            </div>

            <div className="flex gap-3">

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Adjusting..." : "Adjust Stock"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStockProduct(null);
                  setStockForm(initialStockForm);
                }}
                className="rounded-lg bg-gray-200 px-5 py-2 text-gray-700"
              >
                Cancel
              </button>

            </div>

          </form>
        </div>
      )}

      {/* Search and category filter */}
      <div className="mb-5 flex flex-wrap gap-3">

        <input
          type="text"
          placeholder="Search by product name or SKU"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="min-w-64 flex-1 rounded-lg border p-3"
        />

        <select
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          className="rounded-lg border p-3"
        >
          <option value="">All Categories</option>

          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

      </div>

      {/* Product table */}
      {loading ? (
        <p>Loading products...</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white">

          <table className="w-full text-left">

            <thead className="bg-gray-100">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">SKU</th>
                <th className="p-3">Category</th>
                <th className="p-3">Supplier</th>

                {isAdmin && (
                  <th className="p-3">Cost Price</th>
                )}

                <th className="p-3">Selling Price</th>
                <th className="p-3">Quantity</th>

                {isAdmin && (
                  <>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </>
                )}
              </tr>
            </thead>

            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-t">

                  <td className="p-3">{product.name}</td>
                  <td className="p-3">{product.sku}</td>
                  <td className="p-3">{product.category_name}</td>
                  <td className="p-3">
                    {getSupplierName(product.supplier_id)}
                  </td>

                  {isAdmin && (
                    <td className="p-3">
                      ₹{product.cost_price}
                    </td>
                  )}

                  <td className="p-3">
                    ₹{product.selling_price}
                  </td>

                  <td className="p-3">
                    {product.quantity}
                  </td>

                  {isAdmin && (
                    <>
                      <td className="p-3">
                        {product.quantity <= product.reorder_level ? (
                          <span className="text-red-600">
                            Low Stock
                          </span>
                        ) : (
                          <span className="text-green-600">
                            In Stock
                          </span>
                        )}
                      </td>

                      <td className="p-3">
                        <div className="flex flex-wrap gap-2">

                          <button
                            onClick={() => handleEditProduct(product)}
                            className="rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleOpenStockAdjustment(product)}
                            className="rounded bg-green-600 px-3 py-1 text-white hover:bg-green-700"
                          >
                            Adjust Stock
                          </button>

                        </div>
                      </td>
                    </>
                  )}

                </tr>
              ))}

              {products.length === 0 && (
                <tr>
                  <td
                    colSpan={isAdmin ? 9 : 6}
                    className="p-6 text-center text-gray-500"
                  >
                    No products found.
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

export default Products;
