'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { getDailyLedger } from '@/lib/database';
import { PRODUCTS } from '@/lib/products';

export default function LedgerPage() {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [ledgerData, setLedgerData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadLedger();
  }, [selectedDate]);

  const loadLedger = async () => {
    setLoading(true);
    try {
      const data = await getDailyLedger(selectedDate);
      setLedgerData(data);
    } catch (error) {
      console.error('Error loading ledger:', error);
    } finally {
      setLoading(false);
    }
  };

  const getProductName = (sku) => {
    const product = PRODUCTS.find((p) => p.sku === sku);
    return product?.displayName || sku;
  };

  const totals = ledgerData.reduce(
    (acc, entry) => ({
      inventoryIn: acc.inventoryIn + entry.inventory_in,
      inventoryOut: acc.inventoryOut + entry.inventory_out,
      returns: acc.returns + entry.returns,
    }),
    { inventoryIn: 0, inventoryOut: 0, returns: 0 }
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/" className="text-blue-500 hover:text-blue-700">
            ← Back to Home
          </Link>
        </div>

        <h1 className="text-3xl font-bold mb-6">Daily Ledger</h1>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Date
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border border-gray-300 rounded px-4 py-2"
          />
        </div>

        {loading ? (
          <div className="text-center py-8">Loading...</div>
        ) : ledgerData.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-6 text-center text-gray-500">
            No ledger entries for this date
          </div>
        ) : (
          <>
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Inventory In
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Inventory Out
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Returns
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Net Change
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {ledgerData.map((entry) => {
                    const netChange = entry.inventory_in - entry.inventory_out + entry.returns;
                    return (
                      <tr key={entry.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {getProductName(entry.product_sku)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-500">
                          {entry.inventory_in}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-500">
                          {entry.inventory_out}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-500">
                          {entry.returns}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium">
                          <span
                            className={
                              netChange >= 0 ? 'text-green-600' : 'text-red-600'
                            }
                          >
                            {netChange >= 0 ? '+' : ''}
                            {netChange}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-gray-50">
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                      Total
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-gray-900">
                      {totals.inventoryIn}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-gray-900">
                      {totals.inventoryOut}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-gray-900">
                      {totals.returns}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold">
                      <span
                        className={
                          totals.inventoryIn - totals.inventoryOut + totals.returns >= 0
                            ? 'text-green-600'
                            : 'text-red-600'
                        }
                      >
                        {totals.inventoryIn - totals.inventoryOut + totals.returns >= 0 ? '+' : ''}
                        {totals.inventoryIn - totals.inventoryOut + totals.returns}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
