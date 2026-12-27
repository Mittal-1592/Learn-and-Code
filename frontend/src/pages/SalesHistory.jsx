
import { Fragment, useCallback, useEffect, useState } from "react";
import ExcelJS from "exceljs";
import saleService from "../services/saleService";
import Invoice from "../components/Invoice";

function SalesHistory() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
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

  async function handleExportExcel() {
    try {
      setExporting(true);
      setError("");

      // Fetch complete sales history in batches of 100.
      const allSales = [];
      const batchSize = 100;
      let skip = 0;

      while (true) {
        const batch = await saleService.getSalesHistory(
          batchSize,
          skip
        );

        allSales.push(...batch);
        skip += batch.length;

        if (batch.length < batchSize) {
          break;
        }
      }

      if (allSales.length === 0) {
        setError("No sales available to export.");
        return;
      }

      const workbook = new ExcelJS.Workbook();

      workbook.creator = "Inventory and Billing System";
      workbook.created = new Date();

      // Worksheet 1: Sales Summary
      const summarySheet = workbook.addWorksheet("Sales Summary");

      summarySheet.columns = [
        { header: "Invoice Number", key: "invoice", width: 25 },
        { header: "Date & Time", key: "date", width: 23 },
        { header: "Cashier Email", key: "cashier", width: 30 },
        { header: "Payment Method", key: "payment", width: 18 },
        { header: "Subtotal (INR)", key: "subtotal", width: 18 },
        { header: "Total (INR)", key: "total", width: 18 },
      ];

      allSales.forEach((sale) => {
        summarySheet.addRow({
          invoice: sale.invoice_number,
          date: new Date(sale.created_at),
          cashier: sale.cashier_email,
          payment: sale.payment_method.toUpperCase(),
          subtotal: sale.subtotal,
          total: sale.total,
        });
      });

      // Worksheet 2: Individual Sale Items
      const itemsSheet = workbook.addWorksheet("Sale Items");

      itemsSheet.columns = [
        { header: "Invoice Number", key: "invoice", width: 25 },
        { header: "Date & Time", key: "date", width: 23 },
        { header: "Product Name", key: "product", width: 28 },
        { header: "SKU", key: "sku", width: 18 },
        { header: "Quantity", key: "quantity", width: 12 },
        { header: "Selling Price (INR)", key: "price", width: 20 },
        { header: "Line Total (INR)", key: "lineTotal", width: 20 },
        { header: "Payment Method", key: "payment", width: 18 },
      ];

      allSales.forEach((sale) => {
        sale.items.forEach((item) => {
          itemsSheet.addRow({
            invoice: sale.invoice_number,
            date: new Date(sale.created_at),
            product: item.product_name,
            sku: item.sku,
            quantity: item.quantity,
            price: item.selling_price,
            lineTotal: item.line_total,
            payment: sale.payment_method.toUpperCase(),
          });
        });
      });

      // Apply common formatting to both worksheets.
      [summarySheet, itemsSheet].forEach((sheet) => {
        sheet.getRow(1).height = 25;

        sheet.getRow(1).eachCell((cell) => {
          cell.font = {
            bold: true,
            color: { argb: "FFFFFFFF" },
          };

          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF1D4ED8" },
          };

          cell.alignment = {
            vertical: "middle",
            horizontal: "center",
          };
        });

        sheet.views = [{ state: "frozen", ySplit: 1 }];

        if (sheet.rowCount > 1) {
          sheet.autoFilter = {
            from: "A1",
            to: {
              row: sheet.rowCount,
              column: sheet.columnCount,
            },
          };
        }

        sheet.eachRow((row, rowNumber) => {
          if (rowNumber > 1) {
            row.alignment = {
              vertical: "middle",
            };
          }
        });
      });

      // Format dates and currency values.
      summarySheet.getColumn("date").numFmt = "dd-mmm-yyyy hh:mm";
      summarySheet.getColumn("subtotal").numFmt = '"₹"#,##0.00';
      summarySheet.getColumn("total").numFmt = '"₹"#,##0.00';

      itemsSheet.getColumn("date").numFmt = "dd-mmm-yyyy hh:mm";
      itemsSheet.getColumn("price").numFmt = '"₹"#,##0.00';
      itemsSheet.getColumn("lineTotal").numFmt = '"₹"#,##0.00';

      // Generate and download Excel file.
      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "Sales_Report.xlsx";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Sales Excel export failed:", err);
      setError(
        "Unable to export sales report. Please try again."
      );
    } finally {
      setExporting(false);
    }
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

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExportExcel}
            disabled={exporting || loading}
            className="rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50"
          >
            {exporting ? "Exporting..." : "Export Excel"}
          </button>

          <button
            onClick={loadSales}
            disabled={loading || exporting}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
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
                  <tr className="border-t hover:bg-gray-50">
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
                    <tr className="bg-gray-50">
                      <td colSpan="6" className="p-4">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold text-gray-700">
                            Invoice Details
                          </p>

                          <p className="text-sm text-gray-600">
                            {sale.items.length} product(s)
                          </p>
                        </div>

                        <Invoice sale={sale} />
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
