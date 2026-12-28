
import { useCallback, useEffect, useMemo, useState } from "react";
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

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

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

  return Number.isSafeInteger(number) && number >= 0 && number <= 100;
}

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

  return Number.isSafeInteger(number) && number >= 0 && number <= 100;
}

function getStockStatus(product) {
  if (product.quantity === 0) {
    return "Out of Stock";
  }

  if (product.quantity <= product.reorder_level) {
    return "Low Stock";
  }

  return "In Stock";
}

function StatusBadge({ product }) {
  const status = getStockStatus(product);

  const styles = {
    "In Stock": "bg-green-50 text-green-700 ring-green-200",
    "Low Stock": "bg-amber-50 text-amber-700 ring-amber-200",
    "Out of Stock": "bg-red-50 text-red-700 ring-red-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${styles[status]}`}
    >
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function StatCard({ title, value, description, icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${colors[color]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function FormField({ label, children, hint }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>}
    </div>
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

  const statistics = useMemo(() => {
    return {
      total: products.length,
      inStock: products.filter(
        (product) => getStockStatus(product) === "In Stock"
      ).length,
      lowStock: products.filter(
        (product) => getStockStatus(product) === "Low Stock"
      ).length,
      outOfStock: products.filter(
        (product) => getStockStatus(product) === "Out of Stock"
      ).length,
    };
  }, [products]);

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

  // Load categories and suppliers when the page is mounted.
  // Fetching is asynchronous, and state is updated after the API responds.
  useEffect(() => {
    let isMounted = true;

    async function fetchCategories() {
      try {
        const data = await categoryService.getCategories();

        if (isMounted) {
          setCategories(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.detail || "Unable to load categories."
          );
        }
      }
    }

    async function fetchSuppliers() {
      try {
        const data = await supplierService.getSuppliers();

        if (isMounted) {
          setSuppliers(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.detail || "Unable to load suppliers."
          );
        }
      }
    }

    fetchCategories();
    fetchSuppliers();

    return () => {
      isMounted = false;
    };
  }, []);

  // Load products whenever search or category filter changes.
  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadProducts]);

  function handleFormChange(event) {
    const { name, value } = event.target;

    if (name === "reorder_level" && value !== "") {
      if (Number(value) > 100) return;
    }

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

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

  function handleEditFormChange(event) {
    const { name, value } = event.target;

    if (name === "reorder_level" && value !== "") {
      if (Number(value) > 100) return;
    }

    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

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

  function handleOpenStockAdjustment(product) {
    setStockProduct(product);
    setStockForm(initialStockForm);

    setEditingProduct(null);
    setShowForm(false);
    setError("");
    setSuccess("");
  }

  function handleStockFormChange(event) {
    const { name, value } = event.target;

    setStockForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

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

    const updatedQuantity = Number(stockProduct.quantity) + change;

    if (updatedQuantity < 0 || updatedQuantity > 100) {
      setError("Final stock quantity must be between 0 and 100.");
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

  function getSupplierName(supplierId) {
    if (!supplierId) return "-";

    return (
      suppliers.find((supplier) => supplier.id === supplierId)?.name ||
      "-"
    );
  }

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
          row.stockStatus = getStockStatus(product);
        }

        worksheet.addRow(row);
      });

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

      worksheet.views = [{ state: "frozen", ySplit: 1 }];

      worksheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: columns.length },
      };

      worksheet.getColumn("sellingPrice").numFmt = '"₹"#,##0.00';

      if (isAdmin) {
        worksheet.getColumn("costPrice").numFmt = '"₹"#,##0.00';
      }

      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
          row.alignment = { vertical: "middle" };
        }
      });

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

  function closeAllForms() {
    setShowForm(false);
    setEditingProduct(null);
    setStockProduct(null);
    setFormData(initialForm);
    setEditForm(initialEditForm);
    setStockForm(initialStockForm);
    setError("");
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        {/* Page heading */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-1 text-sm font-medium text-blue-600">
              INVENTORY MANAGEMENT
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Products
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Manage your products, monitor stock and maintain inventory.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleExportExcel}
              disabled={exporting || loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>↓</span>
              {exporting ? "Exporting..." : "Export Excel"}
            </button>

            <button
              onClick={() => {
                setShowForm(!showForm);
                setEditingProduct(null);
                setStockProduct(null);
                setError("");
                setSuccess("");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
            >
              <span className="text-lg leading-none">+</span>
              {showForm ? "Cancel" : "Add Product"}
            </button>
          </div>
        </div>

        {/* Statistics */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Products"
            value={statistics.total}
            description="Products in current list"
            icon="▣"
            color="blue"
          />

          <StatCard
            title="In Stock"
            value={statistics.inStock}
            description="Products with sufficient stock"
            icon="✓"
            color="green"
          />

          <StatCard
            title="Low Stock"
            value={statistics.lowStock}
            description="Products requiring attention"
            icon="⚠"
            color="amber"
          />

          <StatCard
            title="Out of Stock"
            value={statistics.outOfStock}
            description="Products with zero quantity"
            icon="!"
            color="red"
          />
        </div>

        {/* Notifications */}
        {success && (
          <div
            className="mb-5 flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
            role="status"
          >
            <span className="font-bold">✓</span>
            {success}
          </div>
        )}

        {error && (
          <div
            className="mb-5 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            role="alert"
          >
            <span className="font-bold">!</span>
            {error}
          </div>
        )}

        {/* Add Product Form */}
        {showForm && isAdmin && (
          <section className="mb-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 px-5 py-4 sm:px-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Add New Product
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Enter the product details to add it to your inventory.
              </p>
            </div>

            <form onSubmit={handleCreateProduct} className="p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <FormField label="Product Name">
                  <input
                    className={inputClass}
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleFormChange}
                    placeholder="Example: Maggi Noodles"
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </FormField>

                <FormField label="SKU">
                  <input
                    className={inputClass}
                    type="text"
                    name="sku"
                    value={formData.sku}
                    onChange={handleFormChange}
                    placeholder="Example: MAGGI-001"
                    maxLength={50}
                    required
                  />
                </FormField>

                <FormField label="Category">
                  <select
                    className={inputClass}
                    name="category_id"
                    value={formData.category_id}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Supplier (Optional)">
                  <select
                    className={inputClass}
                    name="supplier_id"
                    value={formData.supplier_id}
                    onChange={handleFormChange}
                  >
                    <option value="">No Supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Cost Price (₹)" hint="Maximum ₹9,999.99">
                  <input
                    className={inputClass}
                    type="number"
                    name="cost_price"
                    value={formData.cost_price}
                    onChange={handleFormChange}
                    min="0.01"
                    max="9999.99"
                    step="0.01"
                    required
                  />
                </FormField>

                <FormField
                  label="Selling Price (₹)"
                  hint="Must be greater than or equal to cost price."
                >
                  <input
                    className={inputClass}
                    type="number"
                    name="selling_price"
                    value={formData.selling_price}
                    onChange={handleFormChange}
                    min={formData.cost_price || "0.01"}
                    max="9999.99"
                    step="0.01"
                    required
                  />
                </FormField>

                <FormField
                  label="Initial Quantity"
                  hint="Enter a whole number between 0 and 100."
                >
                  <input
                    className={inputClass}
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleFormChange}
                    min="0"
                    max="100"
                    step="1"
                    required
                  />
                </FormField>

                <FormField
                  label="Reorder Level"
                  hint="Enter a whole number between 0 and 100."
                >
                  <input
                    className={inputClass}
                    type="number"
                    name="reorder_level"
                    value={formData.reorder_level}
                    onChange={handleFormChange}
                    min="0"
                    max="100"
                    step="1"
                    required
                  />
                </FormField>
              </div>

              <div className="mt-7 flex flex-wrap gap-3 border-t border-gray-100 pt-5">
                <button
                  type="submit"
                  disabled={saving || categories.length === 0}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving Product..." : "Save Product"}
                </button>

                <button
                  type="button"
                  onClick={closeAllForms}
                  className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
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
          </section>
        )}

        {/* Edit Product Form */}
        {editingProduct && isAdmin && (
          <section className="mb-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 px-5 py-4 sm:px-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Edit Product
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Update details for {editingProduct.name}. Quantity can only
                be changed through Stock Adjustment.
              </p>
            </div>

            <form onSubmit={handleUpdateProduct} className="p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <FormField label="Product Name">
                  <input
                    className={inputClass}
                    type="text"
                    name="name"
                    value={editForm.name}
                    onChange={handleEditFormChange}
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </FormField>

                <FormField label="SKU">
                  <input
                    className={inputClass}
                    type="text"
                    name="sku"
                    value={editForm.sku}
                    onChange={handleEditFormChange}
                    maxLength={50}
                    required
                  />
                </FormField>

                <FormField label="Category">
                  <select
                    className={inputClass}
                    name="category_id"
                    value={editForm.category_id}
                    onChange={handleEditFormChange}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Supplier (Optional)">
                  <select
                    className={inputClass}
                    name="supplier_id"
                    value={editForm.supplier_id}
                    onChange={handleEditFormChange}
                  >
                    <option value="">No Supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Cost Price (₹)">
                  <input
                    className={inputClass}
                    type="number"
                    name="cost_price"
                    value={editForm.cost_price}
                    onChange={handleEditFormChange}
                    min="0.01"
                    max="9999.99"
                    step="0.01"
                    required
                  />
                </FormField>

                <FormField label="Selling Price (₹)">
                  <input
                    className={inputClass}
                    type="number"
                    name="selling_price"
                    value={editForm.selling_price}
                    onChange={handleEditFormChange}
                    min={editForm.cost_price || "0.01"}
                    max="9999.99"
                    step="0.01"
                    required
                  />
                </FormField>

                <FormField
                  label="Reorder Level"
                  hint="Enter a whole number between 0 and 100."
                >
                  <input
                    className={inputClass}
                    type="number"
                    name="reorder_level"
                    value={editForm.reorder_level}
                    onChange={handleEditFormChange}
                    min="0"
                    max="100"
                    step="1"
                    required
                  />
                </FormField>
              </div>

              <div className="mt-7 flex flex-wrap gap-3 border-t border-gray-100 pt-5">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Updating..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  onClick={closeAllForms}
                  className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Stock Adjustment Form */}
        {stockProduct && isAdmin && (
          <section className="mb-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 px-5 py-4 sm:px-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Stock Adjustment
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Record incoming or outgoing stock for {stockProduct.name}.
              </p>
            </div>

            <form onSubmit={handleStockAdjustment} className="p-5 sm:p-6">
              <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg bg-gray-50 p-4">
                  <p className="text-xs font-medium text-gray-500">
                    Product
                  </p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {stockProduct.name}
                  </p>
                </div>

                <div className="rounded-lg bg-blue-50 p-4">
                  <p className="text-xs font-medium text-blue-700">
                    Current Quantity
                  </p>
                  <p className="mt-1 text-xl font-bold text-blue-900">
                    {stockProduct.quantity}
                  </p>
                </div>

                <div className="rounded-lg bg-amber-50 p-4">
                  <p className="text-xs font-medium text-amber-700">
                    Maximum Quantity
                  </p>
                  <p className="mt-1 text-xl font-bold text-amber-900">
                    100
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <FormField
                  label="Stock Change"
                  hint="Positive number increases stock. Negative number decreases stock."
                >
                  <input
                    className={inputClass}
                    type="number"
                    name="change"
                    value={stockForm.change}
                    onChange={handleStockFormChange}
                    step="1"
                    required
                    placeholder="Example: 10 or -5"
                  />
                </FormField>

                <FormField
                  label="Reason"
                  hint="Enter at least 3 characters."
                >
                  <textarea
                    className={inputClass}
                    name="reason"
                    value={stockForm.reason}
                    onChange={handleStockFormChange}
                    minLength={3}
                    maxLength={250}
                    required
                    rows={3}
                    placeholder="Example: New stock received from supplier"
                  />
                </FormField>
              </div>

              <div className="mt-7 flex flex-wrap gap-3 border-t border-gray-100 pt-5">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Adjusting Stock..." : "Confirm Adjustment"}
                </button>

                <button
                  type="button"
                  onClick={closeAllForms}
                  className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Product list */}
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-5 py-5 sm:px-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Product Inventory
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  View and manage the products in your shop.
                </p>
              </div>

              <span className="w-fit rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                {products.length} products
              </span>
            </div>

            {/* Search and filters */}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  ⌕
                </span>

                <input
                  type="text"
                  placeholder="Search by product name or SKU..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className={`${inputClass} pl-9`}
                />
              </div>

              <select
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className={`${inputClass} sm:w-56`}
              >
                <option value="">All Categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>

              <button
                onClick={loadProducts}
                disabled={loading}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                {loading ? "Loading..." : "Refresh"}
              </button>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="flex flex-col items-center justify-center px-6 py-16">
              <div className="mb-3 h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
              <p className="text-sm text-gray-500">
                Loading product inventory...
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="bg-gray-50">
                  <tr className="border-y border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                    <th className="px-5 py-4 font-semibold">Product</th>
                    <th className="px-4 py-4 font-semibold">SKU</th>
                    <th className="px-4 py-4 font-semibold">Category</th>
                    <th className="px-4 py-4 font-semibold">Supplier</th>

                    {isAdmin && (
                      <th className="px-4 py-4 font-semibold">
                        Cost Price
                      </th>
                    )}

                    <th className="px-4 py-4 font-semibold">
                      Selling Price
                    </th>
                    <th className="px-4 py-4 font-semibold">Quantity</th>

                    {isAdmin && (
                      <>
                        <th className="px-4 py-4 font-semibold">Status</th>
                        <th className="px-5 py-4 text-right font-semibold">
                          Actions
                        </th>
                      </>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {products.map((product) => (
                    <tr
                      key={product.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-900">
                          {product.name}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-600">
                        {product.sku}
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-600">
                        {product.category_name}
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-600">
                        {getSupplierName(product.supplier_id)}
                      </td>

                      {isAdmin && (
                        <td className="px-4 py-4 text-sm text-gray-700">
                          ₹{Number(product.cost_price).toFixed(2)}
                        </td>
                      )}

                      <td className="px-4 py-4 text-sm font-medium text-gray-900">
                        ₹{Number(product.selling_price).toFixed(2)}
                      </td>

                      <td className="px-4 py-4 text-sm font-semibold text-gray-800">
                        {product.quantity}
                      </td>

                      {isAdmin && (
                        <>
                          <td className="px-4 py-4">
                            <StatusBadge product={product} />
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => handleEditProduct(product)}
                                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                              >
                                Edit
                              </button>

                              <button
                                onClick={() =>
                                  handleOpenStockAdjustment(product)
                                }
                                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:border-green-300 hover:bg-green-50 hover:text-green-700"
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
                        className="px-6 py-16 text-center"
                      >
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-500">
                          ▣
                        </div>

                        <p className="mt-3 font-medium text-gray-800">
                          No products found
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                          Try changing your search or category filter.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500 sm:px-6">
            Showing {products.length} product(s) in the current inventory list.
          </div>
        </section>
      </div>
    </div>
  );
}

export default Products;
