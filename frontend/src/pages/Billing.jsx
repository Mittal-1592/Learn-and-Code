
import { useCallback, useEffect, useMemo, useState } from "react";
import productService from "../services/productService";
import saleService from "../services/saleService";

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

  function addToCart(product) {
    setError("");
    setSuccess("");
    setCompletedSale(null);

    if (product.quantity <= 0) {
      setError("This product is out of stock.");
      return;
    }

    const existing = cart.find((item) => item.id === product.id);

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

      // Refresh stock in case another sale changed availability.
      await loadProducts();
    } finally {
      setSaving(false);
    }
  }

  function formatCurrency(amount) {
    return `₹${Number(amount).toFixed(2)}`;
  }

  function formatDate(date) {
    return new Date(date).toLocaleString("en-IN");
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          Billing & Sales
        </h1>
        <p className="text-gray-500">
          Search products, prepare a cart and complete a sale.
        </p>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-100 p-3 text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="mb-4 rounded-lg bg-green-100 p-3 text-green-700">
          {success}
        </p>
      )}

      {completedSale && (
        <div className="mb-6 rounded-lg border border-green-300 bg-white p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-green-700">
                Sale Completed
              </h2>
              <p className="text-sm text-gray-500">
                Invoice: {completedSale.invoice_number}
              </p>
            </div>

            <button
              onClick={() => window.print()}
              className="rounded-lg bg-gray-800 px-4 py-2 text-white hover:bg-gray-900"
            >
              Print Invoice
            </button>
          </div>

          <p className="text-sm text-gray-600">
            Date: {formatDate(completedSale.created_at)}
          </p>

          <p className="text-sm text-gray-600">
            Cashier: {completedSale.cashier_email}
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Quantity</th>
                  <th className="p-3">Total</th>
                </tr>
              </thead>

              <tbody>
                {completedSale.items.map((item, index) => (
                  <tr
                    key={`${item.product_id}-${index}`}
                    className="border-b"
                  >
                    <td className="p-3">{item.product_name}</td>
                    <td className="p-3">{item.sku}</td>
                    <td className="p-3">
                      {formatCurrency(item.selling_price)}
                    </td>
                    <td className="p-3">{item.quantity}</td>
                    <td className="p-3">
                      {formatCurrency(item.line_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 text-right">
            <p className="text-sm text-gray-600">
              Payment: {completedSale.payment_method.toUpperCase()}
            </p>
            <p className="mt-2 text-xl font-bold">
              Total: {formatCurrency(completedSale.total)}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-lg bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="mb-4 text-xl font-semibold">
            Available Products
          </h2>

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by product name or SKU..."
            className="mb-4 w-full rounded-lg border p-3"
          />

          {loading ? (
            <p className="py-6 text-center text-gray-500">
              Loading products...
            </p>
          ) : products.length === 0 ? (
            <p className="py-6 text-center text-gray-500">
              No products found.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="rounded-lg border p-4"
                >
                  <h3 className="font-semibold text-gray-800">
                    {product.name}
                  </h3>

                  <p className="text-sm text-gray-500">
                    SKU: {product.sku}
                  </p>

                  <p className="mt-2 font-medium">
                    {formatCurrency(product.selling_price)}
                  </p>

                  <p className="mb-3 text-sm text-gray-500">
                    Available stock: {product.quantity}
                  </p>

                  <button
                    onClick={() => addToCart(product)}
                    disabled={product.quantity <= 0}
                    className="w-full rounded-lg bg-blue-600 px-3 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
                  >
                    {product.quantity <= 0 ? "Out of Stock" : "Add to Cart"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="h-fit rounded-lg bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-xl font-semibold">
            Current Cart
          </h2>

          {cart.length === 0 ? (
            <p className="py-6 text-center text-gray-500">
              No products added yet.
            </p>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="border-b pb-4"
                >
                  <div className="flex justify-between gap-2">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-gray-500">
                        {formatCurrency(item.selling_price)} each
                      </p>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-sm text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                        className="rounded border px-3 py-1"
                      >
                        -
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        disabled={
                          item.quantity >=
                          (products.find((p) => p.id === item.id)?.quantity ?? 0)
                        }
                        className="rounded border px-3 py-1 disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>

                    <p className="font-medium">
                      {formatCurrency(
                        item.selling_price * item.quantity
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 border-t pt-4">
            <label className="mb-2 block font-medium">
              Payment Method
            </label>

            <select
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value)}
              className="w-full rounded-lg border p-3"
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
            </select>

            <div className="mt-5 flex justify-between text-lg font-bold">
              <span>Subtotal</span>
              <span>{formatCurrency(cartTotal)}</span>
            </div>

            <div className="mt-2 flex justify-between text-xl font-bold">
              <span>Total</span>
              <span>{formatCurrency(cartTotal)}</span>
            </div>

            <p className="mt-2 text-xs text-gray-500">
              Final total is calculated and verified by the server.
            </p>

            <button
              onClick={handleCreateSale}
              disabled={saving || cart.length === 0}
              className="mt-5 w-full rounded-lg bg-green-600 px-4 py-3 font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Processing Sale..." : "Complete Sale"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Billing;
