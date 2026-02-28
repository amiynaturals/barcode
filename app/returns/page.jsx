'use client';

import { useState } from 'react';
import { parseBarcode, getProductBySku } from '@/lib/products';
import { getBarcodeStatus, markAsReturned, updateDailyLedger, logTransaction } from '@/lib/database';
import BarcodeScanner from '@/components/BarcodeScanner';

export default function ReturnsPage() {
  const [showScanner, setShowScanner] = useState(false);
  const [scannedBarcodes, setScannedBarcodes] = useState([]);
  const [manualBarcode, setManualBarcode] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const handleBarcodeScan = async (barcode) => {
    setShowScanner(false);
    setShowManualInput(false);

    const parsed = parseBarcode(barcode);
    if (!parsed) {
      setMessage({ type: 'error', text: `Invalid barcode: ${barcode}` });
      return;
    }

    const product = getProductBySku(parsed.sku);
    if (!product) {
      setMessage({ type: 'error', text: `Product not found: ${parsed.sku}` });
      return;
    }

    const barcodeStatus = await getBarcodeStatus(barcode);
    if (!barcodeStatus) {
      setMessage({ type: 'error', text: `Barcode not in system: ${barcode}` });
      return;
    }

    if (barcodeStatus.status === 'available') {
      setMessage({ type: 'error', text: `Already in inventory: ${barcode}` });
      return;
    }

    const scannedBarcode = {
      barcode: barcode,
      productName: product.displayName,
      orderNumber: barcodeStatus.order_number || 'Unknown',
      awbNumber: barcodeStatus.awb_number || 'Unknown',
    };

    setScannedBarcodes([...scannedBarcodes, scannedBarcode]);
    setMessage({
      type: 'success',
      text: `Added: ${barcode}`,
    });
  };

  const removeBarcode = (index) => {
    setScannedBarcodes(scannedBarcodes.filter((_, i) => i !== index));
  };

  const handleProcessReturns = async () => {
    if (scannedBarcodes.length === 0) {
      setMessage({ type: 'error', text: 'No barcodes to process' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const productCounts = {};

      for (const scanned of scannedBarcodes) {
        const parsed = parseBarcode(scanned.barcode);
        if (!parsed) continue;

        const success = await markAsReturned(
          scanned.barcode,
          scanned.orderNumber,
          scanned.awbNumber
        );

        if (success) {
          productCounts[parsed.sku] = (productCounts[parsed.sku] || 0) + 1;
        }
      }

      for (const [sku, count] of Object.entries(productCounts)) {
        await updateDailyLedger(sku, 0, 0, count);
      }

      for (const scanned of scannedBarcodes) {
        const parsed = parseBarcode(scanned.barcode);
        if (!parsed) continue;

        await logTransaction({
          type: 'return',
          product_sku: parsed.sku,
          quantity: 1,
          order_number: scanned.orderNumber,
          awb_number: scanned.awbNumber,
          barcodes: [scanned.barcode],
        });
      }

      setMessage({
        type: 'success',
        text: `Processed ${scannedBarcodes.length} return(s)!`,
      });

      setScannedBarcodes([]);
    } catch (error) {
      console.error('Error processing returns:', error);
      setMessage({
        type: 'error',
        text: 'Failed to process returns. Please try again.',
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

        <h1 className="text-4xl font-bold mb-8 text-gray-800">Process Returns</h1>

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
          <div className="flex gap-4 mb-6">
            <button
              onClick={() => setShowScanner(true)}
              className="flex-1 bg-blue-500 text-white text-xl font-bold py-4 px-6 rounded-lg hover:bg-blue-600"
            >
              📷 Scan Barcode
            </button>
            <button
              onClick={() => setShowManualInput(true)}
              className="flex-1 bg-gray-500 text-white text-xl font-bold py-4 px-6 rounded-lg hover:bg-gray-600"
            >
              ⌨️ Enter Manually
            </button>
          </div>

          {scannedBarcodes.length > 0 && (
            <>
              <div className="mb-4">
                <h2 className="text-xl font-semibold mb-3">
                  Scanned ({scannedBarcodes.length})
                </h2>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {scannedBarcodes.map((scanned, index) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{scanned.barcode}</p>
                        <p className="text-sm text-gray-600">
                          {scanned.productName}
                        </p>
                      </div>
                      <button
                        onClick={() => removeBarcode(index)}
                        className="text-red-500 hover:text-red-700 font-bold text-xl"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={handleProcessReturns}
                disabled={loading}
                className="w-full bg-green-500 text-white text-2xl font-bold py-6 px-8 rounded-lg hover:bg-green-600 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? 'Processing...' : `✓ Process ${scannedBarcodes.length} Return(s)`}
              </button>
            </>
          )}
        </div>
      </div>

      {showScanner && (
        <BarcodeScanner
          onScan={handleBarcodeScan}
          onClose={() => setShowScanner(false)}
        />
      )}

      {showManualInput && !showScanner && (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold mb-4">Enter Barcode</h2>
            <input
              type="text"
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && manualBarcode.trim()) {
                  handleBarcodeScan(manualBarcode.trim());
                  setManualBarcode('');
                }
              }}
              placeholder="Enter barcode"
              className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 text-lg mb-4"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  if (manualBarcode.trim()) {
                    handleBarcodeScan(manualBarcode.trim());
                    setManualBarcode('');
                  }
                }}
                className="flex-1 bg-blue-500 text-white py-3 px-4 rounded-lg hover:bg-blue-600 font-semibold"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setShowManualInput(false);
                  setManualBarcode('');
                }}
                className="flex-1 bg-gray-500 text-white py-3 px-4 rounded-lg hover:bg-gray-600 font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
