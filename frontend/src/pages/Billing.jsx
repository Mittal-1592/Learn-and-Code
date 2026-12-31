
import { useCallback, useEffect, useMemo, useState } from "react";
import productService from "../services/productService";
import saleService from "../services/saleService";
import Invoice from "../components/Invoice";

function Billing() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [completedSale, setCompletedSale] = useState(null);

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await productService.getProducts({
        search: search.trim() || undefined,
      });

      setProducts(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadProducts]);

  const cartTotal = useMemo(() => {
    return cart.reduce(
      (total, item) =>
        total + Number(item.selling_price) * item.quantity,
      0
    );
  }, [cart]);

  const totalQuantity = useMemo(() => {
    return cart.reduce(
      (total, item) => total + item.quantity,
      0
    );
  }, [cart]);

  function formatCurrency(amount) {
    return `₹${Number(amount).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function addToCart(product) {
    setError("");
    setSuccess("");
    setCompletedSale(null);

    if (product.quantity <= 0) {
      setError("This product is out of stock.");
      return;
    }

    const existing = cart.find(
      (item) => item.id === product.id
    );

    if (existing) {
      if (existing.quantity >= product.quantity) {
        setError("Cannot add more than available stock.");
        return;
      }

      setCart((previous) =>
        previous.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );

      return;
    }

    setCart((previous) => [
      ...previous,
      { ...product, quantity: 1 },
    ]);
  }

  function updateQuantity(productId, newQuantity) {
    setError("");
    setSuccess("");

    const product = products.find(
      (item) => item.id === productId
    );

    if (!product) {
      return;
    }

    if (newQuantity < 1) {
      removeFromCart(productId);
      return;
    }

    if (newQuantity > product.quantity) {
      setError(
        `Only ${product.quantity} units are available.`
      );
      return;
    }

    setCart((previous) =>
      previous.map((item) =>
        item.id === productId
          ? { ...item, quantity: newQuantity }
          : item
      )
    );
  }

  function removeFromCart(productId) {
    setCart((previous) =>
      previous.filter((item) => item.id !== productId)
    );
  }

  async function handleCreateSale() {
    if (cart.length === 0) {
      setError("Please add at least one product.");
      return;
    }

    setError("");
    setSuccess("");

    try {
      setSaving(true);

      const saleData = {
        items: cart.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
        })),
        payment_method: paymentMethod,
      };

      const sale = await saleService.createSale(saleData);

      setCompletedSale(sale);
      setSuccess("Sale completed successfully!");
      setCart([]);

      await loadProducts();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to complete sale."
      );

      await loadProducts();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 lg:p-8">

      {/* Page Header */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
            <span>Dashboard</span>
            <span>/</span>
            <span className="font-medium text-blue-600">
              Billing
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
            Billing & Sales
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Create customer bills and manage your sales transactions.
          </p>
        </div>

        <button
          type="button"
          onClick={loadProducts}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
        >
          <span>↻</span>
          Refresh Products
        </button>
      </div>

      {/* Summary Cards */}
      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">
              Products in Cart
            </p>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-xl text-blue-600">
              ▦
            </div>
          </div>

          <p className="mt-3 text-2xl font-bold text-gray-900">
            {cart.length}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            Unique products selected
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">
              Total Quantity
            </p>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 text-xl text-purple-600">
              ◫
            </div>
          </div>

          <p className="mt-3 text-2xl font-bold text-gray-900">
            {totalQuantity}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            Total units in current cart
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">
              Bill Amount
            </p>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-xl font-bold text-green-600">
              ₹
            </div>
          </div>

          <p className="mt-3 text-2xl font-bold text-gray-900">
            {formatCurrency(cartTotal)}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            Current cart total
          </p>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span className="font-bold">!</span>
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-5 flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          <span className="font-bold">✓</span>
          <p>{success}</p>
        </div>
      )}

      {/* Completed Invoice */}
      {completedSale && (
        <div className="mb-7 rounded-xl border border-green-200 bg-white p-5 shadow-sm md:p-6">
          <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-green-700">
                Sale Completed Successfully
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Your invoice is ready.
              </p>
            </div>

            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
              Completed
            </span>
          </div>

          <Invoice sale={completedSale} />
        </div>
      )}

      {/* Main Billing Layout */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">

        {/* Available Products */}
        <section className="rounded-xl border border-gray-200 bg-white shadow-sm xl:col-span-2">

          <div className="border-b border-gray-100 p-5 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Available Products
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Select products to add them to the current bill.
                </p>
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                {products.length} Products
              </span>
            </div>

            {/* Search */}
            <div className="relative mt-5">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                ⌕
              </span>

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by product name or SKU..."
                className="w-full rounded-lg border border-gray-300 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="p-5 md:p-6">

            {loading ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="mb-3 h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
                <p className="text-sm text-gray-500">
                  Loading products...
                </p>
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 py-14 text-center">
                <div className="mb-3 text-4xl text-gray-300">▦</div>
                <h3 className="font-semibold text-gray-700">
                  No products found
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Try searching with another product name or SKU.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                {products.map((product) => {
                  const cartItem = cart.find(
                    (item) => item.id === product.id
                  );

                  const isOutOfStock = product.quantity <= 0;

                  return (
                    <div
                      key={product.id}
                      className="rounded-xl border border-gray-200 p-4 transition hover:border-blue-300 hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-semibold text-gray-900">
                            {product.name}
                          </h3>

                          <p className="mt-1 text-xs text-gray-500">
                            SKU: {product.sku}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                            isOutOfStock
                              ? "bg-red-50 text-red-700"
                              : product.quantity <= 5
                                ? "bg-yellow-50 text-yellow-700"
                                : "bg-green-50 text-green-700"
                          }`}
                        >
                          {isOutOfStock
                            ? "Out of Stock"
                            : product.quantity <= 5
                              ? "Low Stock"
                              : "In Stock"}
                        </span>
                      </div>

                      <div className="mt-5 flex items-end justify-between gap-3">
                        <div>
                          <p className="text-xs text-gray-500">
                            Selling Price
                          </p>

                          <p className="mt-1 text-xl font-bold text-gray-900">
                            {formatCurrency(product.selling_price)}
                          </p>
                        </div>

                        <p className="text-right text-xs text-gray-500">
                          Available
                          <span className="mt-1 block text-sm font-semibold text-gray-800">
                            {product.quantity} units
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        disabled={
                          isOutOfStock ||
                          (cartItem &&
                            cartItem.quantity >= product.quantity)
                        }
                        className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
                      >
                        {isOutOfStock
                          ? "Out of Stock"
                          : cartItem &&
                              cartItem.quantity >= product.quantity
                            ? "Maximum Stock Added"
                            : cartItem
                              ? `Add More (${cartItem.quantity} in Cart)`
                              : "+ Add to Cart"}
                      </button>
                    </div>
                  );
                })}

              </div>
            )}
          </div>
        </section>

        {/* Current Cart */}
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

          <div className="border-b border-gray-100 p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Current Bill
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Review selected items.
                </p>
              </div>

              <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-blue-100 px-2 text-sm font-bold text-blue-700">
                {cart.length}
              </span>
            </div>
          </div>

          <div className="max-h-[420px] space-y-4 overflow-y-auto p-5">

            {cart.length === 0 ? (
              <div className="py-12 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-3xl text-gray-400">
                  ▦
                </div>

                <h3 className="font-semibold text-gray-700">
                  Your cart is empty
                </h3>

                <p className="mx-auto mt-2 max-w-52 text-sm text-gray-500">
                  Select products from the left panel to start a new bill.
                </p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="border-b border-gray-100 pb-4 last:border-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-gray-900">
                        {item.name}
                      </h3>

                      <p className="mt-1 text-xs text-gray-500">
                        {formatCurrency(item.selling_price)} per unit
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="shrink-0 text-xs font-medium text-red-600 hover:text-red-800"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 text-gray-700 transition hover:bg-gray-100"
                      >
                        −
                      </button>

                      <span className="min-w-5 text-center text-sm font-semibold text-gray-900">
                        {item.quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        disabled={
                          item.quantity >=
                          (products.find(
                            (product) => product.id === item.id
                          )?.quantity ?? 0)
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>

                    <p className="text-sm font-bold text-gray-900">
                      {formatCurrency(
                        item.selling_price * item.quantity
                      )}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Payment and Total */}
          <div className="border-t border-gray-200 bg-gray-50 p-5">

            <label
              htmlFor="paymentMethod"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              Payment Method
            </label>

            <select
              id="paymentMethod"
              value={paymentMethod}
              onChange={(event) =>
                setPaymentMethod(event.target.value)
              }
              className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
            </select>

            <div className="mt-5 space-y-3">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Total Items</span>
                <span className="font-medium text-gray-900">
                  {totalQuantity}
                </span>
              </div>

              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal</span>
                <span className="font-medium text-gray-900">
                  {formatCurrency(cartTotal)}
                </span>
              </div>

              <div className="border-t border-gray-200 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-900">
                    Total Amount
                  </span>

                  <span className="text-xl font-bold text-blue-700">
                    {formatCurrency(cartTotal)}
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs leading-5 text-gray-500">
              The final amount is calculated and verified by the server.
            </p>

            <button
              type="button"
              onClick={handleCreateSale}
              disabled={saving || cart.length === 0}
              className="mt-5 w-full rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              {saving ? "Processing Sale..." : "Complete Sale"}
            </button>

            <p className="mt-3 text-center text-xs text-gray-400">
              Please verify your bill before completing the sale.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Billing;
