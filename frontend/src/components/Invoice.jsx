function Invoice({ sale }) {
    function formatCurrency(amount) {
        return `₹${Number(amount ?? 0).toFixed(2)}`;
    }

    function formatDate(date) {
        if (!date) return "-";

        return new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    }

    const items = Array.isArray(sale.items) ? sale.items : [];

    return (
        <div className="invoice-print-area rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
                        Inventory & Billing System
                    </p>

                    <h2 className="mt-1 text-2xl font-bold text-gray-900">
                        INVOICE
                    </h2>

                    <p className="mt-2 text-sm text-gray-600">
                        Invoice No:{" "}
                        <span className="font-semibold text-gray-900">
                            {sale.invoice_number || "-"}
                        </span>
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => window.print()}
                    className="no-print rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-white hover:bg-gray-900"
                >
                    Print Invoice
                </button>
            </div>

            <div className="mb-5 grid grid-cols-1 gap-3 border-y border-gray-200 py-4 sm:grid-cols-2">
                <div>
                    <p className="text-xs text-gray-500">Date</p>
                    <p className="mt-1 text-sm font-medium text-gray-800">
                        {formatDate(sale.created_at)}
                    </p>
                </div>

                <div>
                    <p className="text-xs text-gray-500">Cashier</p>
                    <p className="mt-1 text-sm font-medium text-gray-800">
                        {sale.cashier_email || "-"}
                    </p>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="border-b border-gray-300 bg-gray-50">
                            <th className="px-3 py-3 font-semibold text-gray-700">
                                Product
                            </th>
                            <th className="px-3 py-3 font-semibold text-gray-700">
                                SKU
                            </th>
                            <th className="px-3 py-3 text-right font-semibold text-gray-700">
                                Price
                            </th>
                            <th className="px-3 py-3 text-right font-semibold text-gray-700">
                                Qty
                            </th>
                            <th className="px-3 py-3 text-right font-semibold text-gray-700">
                                Total
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {items.map((item, index) => (
                            <tr
                                key={`${item.product_id || item.sku || "item"}-${index}`}
                                className="border-b border-gray-200"
                            >
                                <td className="px-3 py-3 text-gray-800">
                                    {item.product_name || "-"}
                                </td>

                                <td className="px-3 py-3 text-gray-600">
                                    {item.sku || "-"}
                                </td>

                                <td className="px-3 py-3 text-right text-gray-800">
                                    {formatCurrency(item.selling_price)}
                                </td>

                                <td className="px-3 py-3 text-right text-gray-800">
                                    {item.quantity}
                                </td>

                                <td className="px-3 py-3 text-right font-medium text-gray-800">
                                    {formatCurrency(item.line_total)}
                                </td>
                            </tr>
                        ))}

                        {items.length === 0 && (
                            <tr>
                                <td
                                    colSpan="5"
                                    className="px-3 py-5 text-center text-gray-500"
                                >
                                    No item details available.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="mt-5 flex justify-end">
                <div className="w-full max-w-xs space-y-3">
                    <div className="flex justify-between text-sm text-gray-600">
                        <span>Subtotal</span>
                        <span>{formatCurrency(sale.subtotal)}</span>
                    </div>

                    <div className="flex justify-between border-t border-gray-300 pt-3 text-lg font-bold text-gray-900">
                        <span>Grand Total</span>
                        <span>{formatCurrency(sale.total)}</span>
                    </div>

                    <div className="flex justify-between text-sm text-gray-600">
                        <span>Payment Method</span>
                        <span className="font-medium text-gray-800">
                            {sale.payment_method
                                ? sale.payment_method.toUpperCase()
                                : "-"}
                        </span>
                    </div>
                </div>
            </div>

            <div className="mt-8 border-t border-gray-200 pt-5 text-center">
                <p className="font-semibold text-gray-800">
                    Thank you for your purchase!
                </p>
                <p className="mt-1 text-xs text-gray-500">
                    Please keep this invoice for your records.
                </p>
            </div>
        </div>
    );
}

export default Invoice;