
import { useEffect, useState } from "react";
import {
  IndianRupee,
  ShoppingCart,
  Package,
  AlertTriangle,
  PackageX,
  RefreshCw,
  TrendingUp,
  CreditCard,
  User,
  CheckCircle,
} from "lucide-react";

import dashboardService from "../services/dashboardService";

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value || 0);
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-800">
            {value}
          </h3>
        </div>

        <div className={`rounded-lg p-3 ${color}`}>
          <Icon size={24} />
        </div>
      </div>
    </div>
  );
}

function InventoryAlerts({ alerts }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <AlertTriangle size={20} className="text-yellow-600" />

          <h3 className="text-lg font-semibold text-gray-800">
            Inventory Alerts
          </h3>
        </div>

        <span className="text-sm text-gray-500">
          {alerts.length} alert{alerts.length !== 1 ? "s" : ""}
        </span>
      </div>

      {alerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <CheckCircle size={36} className="mb-3 text-green-600" />

          <p className="font-medium text-gray-800">
            All products are sufficiently stocked.
          </p>

          <p className="mt-1 text-sm text-gray-500">
            No low-stock or out-of-stock products found.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="pb-3 pr-4">Product</th>
                  <th className="pb-3 pr-4">SKU</th>
                  <th className="pb-3 pr-4">Available Stock</th>
                  <th className="pb-3 pr-4">Reorder Level</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>

              <tbody>
                {alerts.map((alert) => {
                  const isOutOfStock =
                    alert.status === "out_of_stock";

                  return (
                    <tr
                      key={alert.product_id}
                      className="border-b last:border-0"
                    >
                      <td className="py-4 pr-4 font-medium text-gray-800">
                        {alert.product_name}
                      </td>

                      <td className="py-4 pr-4 text-gray-600">
                        {alert.sku}
                      </td>

                      <td className="py-4 pr-4 font-medium text-gray-800">
                        {alert.quantity}
                      </td>

                      <td className="py-4 pr-4 text-gray-600">
                        {alert.reorder_level}
                      </td>

                      <td className="py-4">
                        {isOutOfStock ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
                            <PackageX size={14} />
                            Out of Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-700">
                            <AlertTriangle size={14} />
                            Low Stock
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs text-gray-500">
            Showing up to 10 products requiring stock attention.
          </p>
        </>
      )}
    </section>
  );
}

function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    let isActive = true;

    async function fetchDashboard() {
      try {
        const response = await dashboardService.getOverview();

        if (isActive) {
          setData(response);
          setError("");
        }
      } catch (err) {
        if (isActive) {
          setError(
            err.response?.data?.detail ||
              "Unable to load dashboard data. Please try again."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    fetchDashboard();

    return () => {
      isActive = false;
    };
  }, [refreshCount]);

  function handleRefresh() {
    setLoading(true);
    setError("");
    setRefreshCount((count) => count + 1);
  }

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <p className="text-gray-600">Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-6 rounded-xl border border-red-200 bg-white p-6">
        <p className="mb-4 text-red-600">{error}</p>

        <button
          onClick={handleRefresh}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  const summary = data?.summary || {};
  const sales = data?.sales || {};
  const topProducts = data?.top_products || [];
  const recentSales = data?.recent_sales || [];
  const inventoryAlerts = data?.inventory_alerts || [];

  const salesPeriods = [
    { label: "Today", value: sales.today || 0 },
    { label: "This Week", value: sales.this_week || 0 },
    { label: "This Month", value: sales.this_month || 0 },
  ];

  const maxSales = Math.max(
    ...salesPeriods.map((period) => period.value),
    1
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            Dashboard Overview
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Overview of your shop's sales and inventory.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Sales"
          value={formatCurrency(summary.total_sales)}
          icon={IndianRupee}
          color="bg-green-100 text-green-700"
        />

        <StatCard
          title="Total Orders"
          value={summary.total_orders ?? 0}
          icon={ShoppingCart}
          color="bg-blue-100 text-blue-700"
        />

        <StatCard
          title="Total Products"
          value={summary.total_products ?? 0}
          icon={Package}
          color="bg-purple-100 text-purple-700"
        />

        <StatCard
          title="Low Stock"
          value={summary.low_stock_products ?? 0}
          icon={AlertTriangle}
          color="bg-yellow-100 text-yellow-700"
        />

        <StatCard
          title="Out of Stock"
          value={summary.out_of_stock_products ?? 0}
          icon={PackageX}
          color="bg-red-100 text-red-700"
        />
      </div>

      <InventoryAlerts alerts={inventoryAlerts} />

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-2">
          <TrendingUp size={20} className="text-blue-600" />

          <h3 className="text-lg font-semibold text-gray-800">
            Sales Overview
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {salesPeriods.map((period) => (
            <div key={period.label}>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm text-gray-500">
                  {period.label}
                </span>

                <span className="font-semibold text-gray-800">
                  {formatCurrency(period.value)}
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{
                    width: `${(period.value / maxSales) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="mb-5 text-lg font-semibold text-gray-800">
          Top Selling Products
        </h3>

        {topProducts.length === 0 ? (
          <p className="text-sm text-gray-500">
            No sales data available yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="pb-3 pr-4">Product</th>
                  <th className="pb-3 pr-4">SKU</th>
                  <th className="pb-3 pr-4">Quantity Sold</th>
                  <th className="pb-3">Revenue</th>
                </tr>
              </thead>

              <tbody>
                {topProducts.map((product) => (
                  <tr
                    key={product.product_id}
                    className="border-b last:border-0"
                  >
                    <td className="py-3 pr-4 font-medium text-gray-800">
                      {product.product_name}
                    </td>

                    <td className="py-3 pr-4 text-gray-600">
                      {product.sku}
                    </td>

                    <td className="py-3 pr-4 text-gray-600">
                      {product.quantity_sold}
                    </td>

                    <td className="py-3 font-medium text-gray-800">
                      {formatCurrency(product.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="mb-5 text-lg font-semibold text-gray-800">
          Recent Sales
        </h3>

        {recentSales.length === 0 ? (
          <p className="text-sm text-gray-500">
            No sales recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="pb-3 pr-4">Invoice</th>
                  <th className="pb-3 pr-4">Cashier</th>
                  <th className="pb-3 pr-4">Payment</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3">Amount</th>
                </tr>
              </thead>

              <tbody>
                {recentSales.map((sale) => (
                  <tr key={sale.id} className="border-b last:border-0">
                    <td className="py-3 pr-4 font-medium text-gray-800">
                      {sale.invoice_number}
                    </td>

                    <td className="py-3 pr-4 text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <User size={14} />
                        {sale.cashier_email}
                      </span>
                    </td>

                    <td className="py-3 pr-4 text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <CreditCard size={14} />
                        {sale.payment_method}
                      </span>
                    </td>

                    <td className="py-3 pr-4 text-gray-600">
                      {formatDate(sale.created_at)}
                    </td>

                    <td className="py-3 font-medium text-gray-800">
                      {formatCurrency(sale.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard;
