
import { Fragment, useCallback, useEffect, useState } from "react";
import saleService from "../services/saleService";

function SalesHistory() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedSale, setExpandedSale] = useState(null);

  const loadSales = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await saleService.getSalesHistory(50, 0);
      setSales(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load sales history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
        loadSales();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadSales]);

  function formatCurrency(amount) {
    return `₹${Number(amount).toFixed(2)}`;
  }

  function formatDate(date) {
    return new Date(date).toLocaleString("en-IN");
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Sales History
          </h1>
          <p className="text-gray-500">
            View completed sales and invoice details.
          </p>
        </div>

        <button
          onClick={loadSales}
          disabled={loading}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-100 p-3 text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <div className="rounded-lg bg-white p-8 text-center text-gray-500 shadow-sm">
          Loading sales history...
        </div>
      ) : sales.length === 0 ? (
        <div className="rounded-lg bg-white p-8 text-center text-gray-500 shadow-sm">
          No sales found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-4">Invoice</th>
                <th className="p-4">Date</th>
                <th className="p-4">Cashier</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Total</th>
                <th className="p-4">Details</th>
              </tr>
            </thead>

            <tbody>
              {sales.map((sale) => (
                <Fragment key={sale.id}>
                  <tr key={sale.id} className="border-t hover:bg-gray-50">
                    <td className="p-4 font-medium">
                      {sale.invoice_number}
                    </td>

                    <td className="p-4">
                      {formatDate(sale.created_at)}
                    </td>

                    <td className="p-4">
                      {sale.cashier_email}
                    </td>

                    <td className="p-4">
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
                        {sale.payment_method.toUpperCase()}
                      </span>
                    </td>

                    <td className="p-4 font-semibold">
                      {formatCurrency(sale.total)}
                    </td>

                    <td className="p-4">
                      <button
                        onClick={() =>
                          setExpandedSale(
                            expandedSale === sale.id ? null : sale.id
                          )
                        }
                        className="text-blue-600 hover:underline"
                      >
                        {expandedSale === sale.id ? "Hide" : "View"}
                      </button>
                    </td>
                  </tr>

                  {expandedSale === sale.id && (
                    <tr key={`${sale.id}-details`} className="bg-gray-50">
                      <td colSpan="6" className="p-4">
                        <div className="mb-3 flex flex-wrap justify-between gap-2">
                          <p className="font-semibold">
                            Invoice: {sale.invoice_number}
                          </p>

                          <p className="text-sm text-gray-600">
                            {sale.items.length} product(s)
                          </p>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead>
                              <tr className="border-b text-gray-500">
                                <th className="p-2">Product</th>
                                <th className="p-2">SKU</th>
                                <th className="p-2">Price</th>
                                <th className="p-2">Quantity</th>
                                <th className="p-2">Line Total</th>
                              </tr>
                            </thead>

                            <tbody>
                              {sale.items.map((item, index) => (
                                <tr
                                  key={`${item.product_id}-${index}`}
                                  className="border-b"
                                >
                                  <td className="p-2">
                                    {item.product_name}
                                  </td>
                                  <td className="p-2">{item.sku}</td>
                                  <td className="p-2">
                                    {formatCurrency(item.selling_price)}
                                  </td>
                                  <td className="p-2">{item.quantity}</td>
                                  <td className="p-2">
                                    {formatCurrency(item.line_total)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="mt-3 text-right">
                          <p className="text-sm text-gray-600">
                            Subtotal: {formatCurrency(sale.subtotal)}
                          </p>
                          <p className="text-lg font-bold">
                            Total: {formatCurrency(sale.total)}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3 text-sm text-gray-500">
        Showing the latest 50 sales.
      </p>
    </div>
  );
}

export default SalesHistory;
