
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
  ArrowUpRight,
  CalendarDays,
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

function StatCard({ title, value, icon: Icon, color, description }) {
  return (
    <div className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500">
            {title}
          </p>

          <h3 className="mt-3 break-words text-2xl font-bold tracking-tight text-gray-900">
            {value}
          </h3>

          <p className="mt-2 text-xs text-gray-400">
            {description}
          </p>
        </div>

        <div
          className={`shrink-0 rounded-xl p-3 ${color}`}
        >
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ title, subtitle, icon: Icon }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      {Icon && (
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
          <Icon size={20} />
        </div>
      )}

      <div>
        <h3 className="text-lg font-semibold text-gray-800">
          {title}
        </h3>

        {subtitle && (
          <p className="mt-0.5 text-sm text-gray-500">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

function InventoryAlerts({ alerts }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <SectionHeader
          title="Inventory Alerts"
          subtitle="Products that need your attention"
          icon={AlertTriangle}
        />

        <span className="rounded-full bg-yellow-50 px-3 py-1.5 text-xs font-semibold text-yellow-700">
          {alerts.length} Alert{alerts.length !== 1 ? "s" : ""}
        </span>
      </div>

      {alerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl bg-green-50 px-4 py-10 text-center">
          <div className="mb-3 rounded-full bg-green-100 p-3">
            <CheckCircle size={30} className="text-green-600" />
          </div>

          <p className="font-semibold text-gray-800">
            All products are sufficiently stocked.
          </p>

          <p className="mt-1 text-sm text-gray-500">
            No low-stock or out-of-stock products found.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-3 py-3 font-semibold">Product</th>
                  <th className="px-3 py-3 font-semibold">SKU</th>
                  <th className="px-3 py-3 font-semibold">Available Stock</th>
                  <th className="px-3 py-3 font-semibold">Reorder Level</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody>
                {alerts.map((alert) => {
                  const isOutOfStock =
                    alert.status === "out_of_stock";

                  return (
                    <tr
                      key={alert.product_id}
                      className="border-b border-gray-50 transition-colors last:border-0 hover:bg-gray-50"
                    >
                      <td className="px-3 py-4 font-medium text-gray-800">
                        {alert.product_name}
                      </td>

                      <td className="px-3 py-4 text-gray-500">
                        {alert.sku}
                      </td>

                      <td className="px-3 py-4 font-semibold text-gray-800">
                        {alert.quantity}
                      </td>

                      <td className="px-3 py-4 text-gray-600">
                        {alert.reorder_level}
                      </td>

                      <td className="px-3 py-4">
                        {isOutOfStock ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
                            <PackageX size={14} />
                            Out of Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-50 px-3 py-1.5 text-xs font-semibold text-yellow-700">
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

          <p className="mt-4 text-xs text-gray-400">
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
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

        <p className="text-sm font-medium text-gray-500">
          Loading dashboard...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[400px] items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
            <AlertTriangle size={26} className="text-red-600" />
          </div>

          <h3 className="text-lg font-semibold text-gray-800">
            Unable to load dashboard
          </h3>

          <p className="mt-2 text-sm text-red-600">
            {error}
          </p>

          <button
            onClick={handleRefresh}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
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
    <div className="min-h-screen space-y-6 bg-gray-50/70 p-4 sm:p-6 lg:p-8">
      {/* Dashboard Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-gray-900">
              Dashboard Overview
            </h2>
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Monitor your shop's sales and inventory performance.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 hover:shadow"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Statistics Cards */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
            Business Summary
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            title="Total Sales"
            value={formatCurrency(summary.total_sales)}
            description="Overall sales revenue"
            icon={IndianRupee}
            color="bg-green-50 text-green-600"
          />

          <StatCard
            title="Total Orders"
            value={summary.total_orders ?? 0}
            description="Completed transactions"
            icon={ShoppingCart}
            color="bg-blue-50 text-blue-600"
          />

          <StatCard
            title="Total Products"
            value={summary.total_products ?? 0}
            description="Products in inventory"
            icon={Package}
            color="bg-purple-50 text-purple-600"
          />

          <StatCard
            title="Low Stock"
            value={summary.low_stock_products ?? 0}
            description="Products below reorder level"
            icon={AlertTriangle}
            color="bg-yellow-50 text-yellow-600"
          />

          <StatCard
            title="Out of Stock"
            value={summary.out_of_stock_products ?? 0}
            description="Products unavailable"
            icon={PackageX}
            color="bg-red-50 text-red-600"
          />
        </div>
      </section>

      {/* Inventory Alerts */}
      <InventoryAlerts alerts={inventoryAlerts} />

      {/* Sales Overview */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeader
          title="Sales Overview"
          subtitle="Compare your sales across different periods"
          icon={TrendingUp}
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {salesPeriods.map((period) => {
            const percentage = (period.value / maxSales) * 100;

            return (
              <div
                key={period.label}
                className="rounded-xl bg-gray-50 p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-gray-500">
                    {period.label}
                  </span>

                  <CalendarDays
                    size={17}
                    className="text-gray-400"
                  />
                </div>

                <p className="text-xl font-bold text-gray-900">
                  {formatCurrency(period.value)}
                </p>

                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-500"
                    style={{
                      width: `${percentage}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top Selling Products */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeader
          title="Top Selling Products"
          subtitle="Products generating the most sales"
          icon={ArrowUpRight}
        />

        {topProducts.length === 0 ? (
          <div className="rounded-xl bg-gray-50 py-10 text-center">
            <Package
              size={32}
              className="mx-auto mb-3 text-gray-400"
            />

            <p className="text-sm text-gray-500">
              No sales data available yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                  <th className="pb-3 pr-4 font-semibold">Product</th>
                  <th className="pb-3 pr-4 font-semibold">SKU</th>
                  <th className="pb-3 pr-4 font-semibold">Quantity Sold</th>
                  <th className="pb-3 font-semibold">Revenue</th>
                </tr>
              </thead>

              <tbody>
                {topProducts.map((product) => (
                  <tr
                    key={product.product_id}
                    className="border-b border-gray-50 transition-colors last:border-0 hover:bg-gray-50"
                  >
                    <td className="py-4 pr-4 font-medium text-gray-800">
                      {product.product_name}
                    </td>

                    <td className="py-4 pr-4 text-gray-500">
                      {product.sku}
                    </td>

                    <td className="py-4 pr-4 text-gray-600">
                      {product.quantity_sold}
                    </td>

                    <td className="py-4 font-semibold text-gray-800">
                      {formatCurrency(product.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Sales */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeader
          title="Recent Sales"
          subtitle="Latest completed transactions"
          icon={CreditCard}
        />

        {recentSales.length === 0 ? (
          <div className="rounded-xl bg-gray-50 py-10 text-center">
            <ShoppingCart
              size={32}
              className="mx-auto mb-3 text-gray-400"
            />

            <p className="text-sm text-gray-500">
              No sales recorded yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                  <th className="pb-3 pr-4 font-semibold">Invoice</th>
                  <th className="pb-3 pr-4 font-semibold">Cashier</th>
                  <th className="pb-3 pr-4 font-semibold">Payment</th>
                  <th className="pb-3 pr-4 font-semibold">Date</th>
                  <th className="pb-3 font-semibold">Amount</th>
                </tr>
              </thead>

              <tbody>
                {recentSales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="border-b border-gray-50 transition-colors last:border-0 hover:bg-gray-50"
                  >
                    <td className="py-4 pr-4 font-semibold text-gray-800">
                      {sale.invoice_number}
                    </td>

                    <td className="py-4 pr-4 text-gray-600">
                      <span className="inline-flex items-center gap-2">
                        <User size={15} className="text-gray-400" />
                        {sale.cashier_email}
                      </span>
                    </td>

                    <td className="py-4 pr-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold uppercase text-blue-700">
                        <CreditCard size={13} />
                        {sale.payment_method}
                      </span>
                    </td>

                    <td className="py-4 pr-4 text-gray-500">
                      {formatDate(sale.created_at)}
                    </td>

                    <td className="py-4 font-semibold text-gray-900">
                      {formatCurrency(sale.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="pb-2 text-center text-xs text-gray-400">
        Inventory and Billing System
      </p>
    </div>
  );
}

export default Dashboard;
