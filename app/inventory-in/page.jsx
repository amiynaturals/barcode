'use client';

import { useState } from 'react';
import { PRODUCTS, generateBarcode } from '@/lib/products';
import { getNextSequenceNumber, addInventoryEntry, updateDailyLedger, logTransaction } from '@/lib/database';
import { generateBarcodeImage } from '@/lib/barcode';

export default function InventoryInPage() {
  const [quantities, setQuantities] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const updateQuantity = (productId, change) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: Math.max(0, (prev[productId] || 0) + change),
    }));
  };

  const handleSubmit = async () => {
    const totalQuantity = Object.values(quantities).reduce((sum, qty) => sum + qty, 0);
    if (totalQuantity === 0) {
      setMessage({ type: 'error', text: 'Please add at least one product' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      console.log('[INVENTORY-IN] Starting process for quantities:', quantities);
      
      for (const [productId, quantity] of Object.entries(quantities)) {
        if (quantity === 0) {
          console.log('[INVENTORY-IN] Skipping product (quantity 0):', productId);
          continue;
        }

        console.log('[INVENTORY-IN] Processing product:', { productId, quantity });

        const product = PRODUCTS.find((p) => p.id === productId);
        if (!product) {
          console.error('[INVENTORY-IN] Product not found:', productId);
          continue;
        }

        console.log('[INVENTORY-IN] Getting next sequence number for:', product.sku);
        const startSequence = await getNextSequenceNumber(product.sku);
        console.log('[INVENTORY-IN] Starting sequence:', startSequence);
        
        const barcodes = [];

        console.log('[INVENTORY-IN] Generating', quantity, 'barcodes...');
        for (let i = 0; i < quantity; i++) {
          const sequence = startSequence + i;
          const barcode = generateBarcode(product.sku, sequence);
          barcodes.push(barcode);
          
          console.log(`[INVENTORY-IN] Adding entry ${i + 1}/${quantity}:`, { barcode, sequence });
          const success = await addInventoryEntry(product.sku, barcode, sequence);
          if (!success) {
            console.error(`[INVENTORY-IN] Failed to add entry ${i + 1}`);
          }
        }

        console.log('[INVENTORY-IN] Updating daily ledger for:', product.sku);
        await updateDailyLedger(product.sku, quantity, 0, 0);
        
        console.log('[INVENTORY-IN] Logging transaction for:', product.sku);
        await logTransaction({
          type: 'in',
          product_sku: product.sku,
          quantity: quantity,
          barcodes: barcodes,
        });
        
        console.log('[INVENTORY-IN] Completed processing:', product.displayName);
      }
      
      console.log('[INVENTORY-IN] All products processed successfully');

      setMessage({
        type: 'success',
        text: `Successfully added products to inventory!`,
      });

      setQuantities({});
    } catch (error) {
      console.error('Error adding inventory:', error);
      setMessage({
        type: 'error',
        text: 'Failed to add inventory. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <a href="/" className="text-blue-600 hover:text-blue-800 text-lg">← Back</a>
        </div>

        <h1 className="text-4xl font-bold mb-8 text-gray-800">Add Products In</h1>

        {message && (
          <div
            className={`mb-6 p-4 rounded-lg text-lg ${
              message.type === 'success'
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PRODUCTS.map((product) => {
              const qty = quantities[product.id] || 0;
              return (
                <div
                  key={product.id}
                  className="border-2 border-gray-200 rounded-lg p-4 flex items-center justify-between"
                >
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{product.displayName}</h3>
                    <p className="text-sm text-gray-500">{product.sku}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateQuantity(product.id, -1)}
                      disabled={qty === 0}
                      className="w-10 h-10 bg-red-500 text-white rounded-lg font-bold text-xl disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-red-600"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={qty}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        setQuantities((prev) => ({ ...prev, [product.id]: val }));
                      }}
                      className="w-20 text-2xl font-bold text-center border-2 border-gray-300 rounded-lg px-2 py-1"
                    />
                    <button
                      onClick={() => updateQuantity(product.id, 1)}
                      className="w-10 h-10 bg-green-500 text-white rounded-lg font-bold text-xl hover:bg-green-600"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading || Object.values(quantities).every((q) => q === 0)}
          className="w-full bg-green-500 hover:bg-green-600 text-white text-2xl font-bold py-6 px-8 rounded-lg shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed transition-all"
        >
          {loading ? 'Adding...' : '✓ Add to Inventory'}
        </button>
      </div>
    </div>
  );
}
