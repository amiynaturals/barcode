'use client';

import { useState, useEffect } from 'react';
import { PRODUCTS, getProductById } from '@/lib/products';
import { getAvailableInventory, getAvailableInventoryItems, markAsDispatched, updateDailyLedger, saveManifest, getTodaysManifests, markManifestsAsDownloaded, logTransaction, upsertShipment, checkAWBInUse } from '@/lib/database';
import { formatCustomerName } from '@/lib/utils';
import { downloadBatchManifests } from '@/lib/pdf';
import BarcodeScanner from '@/components/BarcodeScanner';
import { normalizeOrderNumber } from '@/lib/orderNumberUtils';
import OutsideShopifyConfirmDialog from '@/components/OutsideShopifyConfirmDialog';

export default function InventoryOutPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [awbNumber, setAwbNumber] = useState('');
  const [showAWBScanner, setShowAWBScanner] = useState(false);
  const [showOrderScanner, setShowOrderScanner] = useState(false);
  const [quantities, setQuantities] = useState({});
  const [availableQuantities, setAvailableQuantities] = useState({});
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [message, setMessage] = useState(null);
  const [pendingManifests, setPendingManifests] = useState(0);
  const [showOutsideShopifyDialog, setShowOutsideShopifyDialog] = useState(false);
  const [outsideShopifyData, setOutsideShopifyData] = useState(null);
  const [isOutsideShopify, setIsOutsideShopify] = useState(false);

  useEffect(() => {
    loadPendingManifests();
  }, []);

  const loadPendingManifests = async () => {
    const manifests = await getTodaysManifests();
    setPendingManifests(manifests.length);
  };

  const handleOrderNumberChange = async (value) => {
    setOrderNumber(value);
    setIsOutsideShopify(false);

    if (value.length < 4) {
      setOrderData(null);
      setQuantities({});
      return;
    }

    // Normalize the order number
    const validation = normalizeOrderNumber(value);

    // If invalid format (outside Shopify), show confirmation dialog
    if (!validation.isValid && validation.isOutsideShopify) {
      setOutsideShopifyData({
        originalInput: value,
        normalizedNumber: validation.normalizedNumber || '',
        message: validation.reason || 'This order number format is unexpected.',
      });
      setShowOutsideShopifyDialog(true);
      setOrderData(null);
      setQuantities({});
      return;
    }

    // Use normalized number for Shopify search
    const normalizedNumber = validation.normalizedNumber || value;

    setLoadingOrder(true);
    try {
      console.log('[INVENTORY-OUT] Fetching order with normalized number:', normalizedNumber);
      const response = await fetch(`/api/shopify/order?orderNumber=${normalizedNumber}`);
      console.log('[INVENTORY-OUT] Response status:', response.status, response.statusText);

      if (response.ok) {
        const order = await response.json() as ShopifyOrder | null;

        if (!order || !order.name) {
          console.error('[INVENTORY-OUT] Invalid order data received');
          setOrderData(null);
          setQuantities({});
          return;
        }

        console.log('[INVENTORY-OUT] Order received:', order.name);
        // Update the display with normalized number
        setOrderNumber(normalizedNumber);
        setOrderData(order);

        // Load available quantities for all products
        const qtyMap = {};
        const prefillQuantities = {};

        // Load quantities for all products (not just order items)
        for (const product of PRODUCTS) {
          const available = await getAvailableInventory(product.sku);
          qtyMap[product.id] = available;
        }

        // Pre-fill quantities for products that match order items
        const lineItems = Array.isArray(order.line_items) ? order.line_items : [];
        for (const item of lineItems) {
          if (!item.sku) continue;
          const product = PRODUCTS.find((p) => p.sku === item.sku);
          if (product) {
            prefillQuantities[product.id] = Math.min(item.quantity || 0, qtyMap[product.id] || 0);
          }
        }

        setAvailableQuantities(qtyMap);
        setQuantities(prefillQuantities);
      } else {
        const errorText = await response.text();
        console.error('[INVENTORY-OUT] API error:', response.status, errorText);
        setOrderData(null);
        setQuantities({});
      }
    } catch (error) {
      console.error('[INVENTORY-OUT] Exception fetching order:', error);
      if (error instanceof Error) {
        console.error('[INVENTORY-OUT] Error details:', error.message, error.stack);
      }
      setOrderData(null);
      setQuantities({});
    } finally {
      setLoadingOrder(false);
    }
  };

  const updateQuantity = (productId, change) => {
    const current = quantities[productId] || 0;
    const available = availableQuantities[productId] || 0;
    const newQty = Math.max(0, Math.min(available, current + change));
    setQuantities((prev) => ({ ...prev, [productId]: newQty }));
  };

  const handleSubmit = async () => {
    if (!orderNumber) {
      setMessage({ type: 'error', text: 'Please enter order number' });
      return;
    }

    if (!awbNumber) {
      setMessage({ type: 'error', text: 'Please enter or scan AWB number' });
      return;
    }

    // Check if AWB is already attached to a different order
    const existingShipment = await checkAWBInUse(awbNumber, orderNumber);
    if (existingShipment && existingShipment.order_number !== orderNumber) {
      setMessage({
        type: 'error',
        text: `AWB ${awbNumber} is already attached to order ${existingShipment.order_number}. Please use a different AWB number.`
      });
      return;
    }

    const totalQuantity = Object.values(quantities).reduce((sum, qty) => sum + qty, 0);
    if (totalQuantity === 0) {
      setMessage({ type: 'error', text: 'Please select at least one product' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      let order = orderData;

      // If this is not marked as outside Shopify, try to fetch from Shopify
      if (!isOutsideShopify) {
        if (!order) {
          const response = await fetch(`/api/shopify/order?orderNumber=${orderNumber}`);
          if (!response.ok) {
            throw new Error('Order not found in Shopify');
          }
          order = await response.json();
        }

        if (!order) {
          throw new Error('Unable to load order data');
        }
      }

      const allBarcodes: string[] = [];
      const productBarcodeMap: Record<string, string[]> = {};

      for (const [productId, quantity] of Object.entries(quantities)) {
        if (quantity === 0) continue;

        const product = getProductById(productId);
        if (!product) continue;

        const inventoryItems = await getAvailableInventoryItems(product.sku, quantity);
        if (!inventoryItems || inventoryItems.length < quantity) {
          throw new Error(`Not enough inventory for ${product.displayName}`);
        }

        const barcodes = inventoryItems.map((item) => item.barcode);
        productBarcodeMap[product.sku] = barcodes;
        allBarcodes.push(...barcodes);
      }

      await markAsDispatched(allBarcodes, orderNumber, awbNumber);

      for (const [productId, quantity] of Object.entries(quantities)) {
        if (quantity === 0) continue;
        const product = getProductById(productId);
        if (product) {
          await updateDailyLedger(product.sku, 0, quantity, 0);
        }
      }

      // Format customer name properly
      let customerName = 'Outside Shopify Order';
      let orderValue = 0;

      if (order) {
        customerName = formatCustomerName(
          order.customer_first_name ?? '',
          order.customer_last_name ?? ''
        );
        orderValue = parseFloat(order.total_price || '0');
      }

      await saveManifest({
        order_number: orderNumber,
        awb_number: awbNumber,
        buyer_name: customerName,
        order_value: orderValue,
        barcodes: allBarcodes,
        downloaded: false,
      });

      // Create shipment record for Bigship tracking
      // Note: If AWB is from Bigship, it will be stored as bigship_master_awb
      // You can update this later if you have Bigship system_order_id
      try {
        await upsertShipment({
          order_number: orderNumber,
          awb_number: awbNumber,
          bigship_master_awb: awbNumber, // Assuming AWB is from Bigship - update if needed
          is_final_status: false,
        });
      } catch (error: any) {
        // If AWB is already attached, throw error to show user
        if (error.message && error.message.includes('already attached')) {
          throw error;
        }
        // Other errors are non-critical, log and continue
        console.warn('[INVENTORY-OUT] Failed to create shipment record:', error);
      }

      // Fetch courier name from Bigship and add tracking to Shopify
      let courierName = 'Other'; // Default fallback
      let trackingUrl = '';

      // Only update Shopify if this is a Shopify order
      if (!isOutsideShopify && order) {
        const trackingNumbers = Array.isArray(order.tracking_numbers) ? order.tracking_numbers : [];
        if (!trackingNumbers.includes(awbNumber)) {
          console.log('[INVENTORY-OUT] Fetching courier name from Bigship for AWB:', awbNumber);
          try {
            // Call Bigship API directly to get courier name
            // We'll use the AWB as master_awb since it's from Bigship
            const bigshipResponse = await fetch('/api/bigship/get-courier', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                awbNumber: awbNumber,
              }),
            });

            console.log('[INVENTORY-OUT] Bigship response status:', bigshipResponse.status);

            if (bigshipResponse.ok) {
              const bigshipData = await bigshipResponse.json();
              console.log('[INVENTORY-OUT] Bigship response data:', bigshipData);

              if (bigshipData.courier_name) {
                courierName = bigshipData.courier_name;
                console.log('[INVENTORY-OUT] ✓ Got courier name from Bigship:', courierName);
              } else {
                console.log('[INVENTORY-OUT] No courier_name in Bigship response, using default');
              }
            } else {
              const errorData = await bigshipResponse.json().catch(() => ({}));
              console.log('[INVENTORY-OUT] ✗ Could not fetch courier from Bigship:', bigshipResponse.status, errorData);
              console.log('[INVENTORY-OUT] Using default courier name: Other');
            }
          } catch (error: any) {
            console.warn('[INVENTORY-OUT] ✗ Error fetching Bigship tracking (non-critical):', error.message);
            console.warn('[INVENTORY-OUT] Stack:', error.stack);
          }

          // Add tracking to Shopify with courier name
          if (order.id) {
            try {
              const trackingResponse = await fetch('/api/shopify/tracking', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  orderId: order.id,
                  trackingNumber: awbNumber,
                  carrier: courierName,
                }),
              });

              if (!trackingResponse.ok) {
                console.warn('[INVENTORY-OUT] Failed to add tracking to Shopify, but shipment was created');
                // Don't fail the whole operation - manifest is still created
              }
            } catch (error) {
              console.warn('[INVENTORY-OUT] Error adding tracking (non-critical):', error);
              // Continue - shipment is still created
            }
          } else {
            console.warn('[INVENTORY-OUT] Order ID missing, skipping tracking update');
          }
        }
      }

      // Generate tracking URL
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      trackingUrl = `${baseUrl}/track/${orderNumber.replace('#', '')}`;

      for (const [productId, quantity] of Object.entries(quantities)) {
        if (quantity === 0) continue;
        const product = getProductById(productId);
        if (product) {
          await logTransaction({
            type: 'out',
            product_sku: product.sku,
            quantity: quantity,
            order_number: orderNumber,
            awb_number: awbNumber,
            barcodes: productBarcodeMap[product.sku] || [],
          });
        }
      }

      setMessage({
        type: 'success',
        text: `Shipment created! Manifest added to queue.${trackingUrl ? ` Track order: ${trackingUrl}` : ''}`,
      });

      setOrderNumber('');
      setAwbNumber('');
      setOrderData(null);
      setQuantities({});
      await loadPendingManifests();
    } catch (error: any) {
      console.error('Error creating shipment:', error);
      setMessage({
        type: 'error',
        text: error.message || 'Failed to create shipment. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadManifests = async () => {
    try {
      const manifests = await getTodaysManifests();
      if (manifests.length === 0) {
        setMessage({ type: 'error', text: 'No manifests to download' });
        return;
      }

      const manifestData = manifests.map((m) => ({
        orderNumber: m.order_number,
        awbNumber: m.awb_number,
        buyerName: m.buyer_name,
        orderValue: m.order_value,
        barcodes: m.barcodes,
      }));

      await downloadBatchManifests(manifestData);
      const manifestIds = manifests
        .filter((m) => Boolean(m.id))
        .map((m) => m.id);
      if (manifestIds.length > 0) {
        await markManifestsAsDownloaded(manifestIds);
      }

      setMessage({
        type: 'success',
        text: `Downloaded ${manifests.length} manifest(s)`,
      });

      await loadPendingManifests();
    } catch (error) {
      console.error('Error downloading manifests:', error);
      setMessage({ type: 'error', text: 'Failed to download manifests' });
    }
  };

  const handleAWBScan = (barcode) => {
    setAwbNumber(barcode);
    setShowAWBScanner(false);
  };

  const handleOrderNumberScan = (barcode: string) => {
    handleOrderNumberChange(barcode);
    setShowOrderScanner(false);
  };

  const handleConfirmOutsideShopify = async () => {
    // User confirmed this is outside Shopify
    // Set the order number and mark as outside Shopify
    if (outsideShopifyData) {
      setOrderNumber(outsideShopifyData.originalInput);
      setIsOutsideShopify(true);
      setOrderData(null);

      // Load available quantities for all products
      const qtyMap = {};
      for (const product of PRODUCTS) {
        const available = await getAvailableInventory(product.sku);
        qtyMap[product.id] = available;
      }
      setAvailableQuantities(qtyMap);
      setQuantities({});

      setMessage({
        type: 'success',
        text: `Order marked as outside Shopify. You can proceed with "${outsideShopifyData.originalInput}" without Shopify lookup.`,
      });
    }
    setShowOutsideShopifyDialog(false);
    setOutsideShopifyData(null);
  };

  const handleRetryOrderNumber = () => {
    // User wants to retry - clear and show dialog for input
    setOrderNumber('');
    setOrderData(null);
    setQuantities({});
    setShowOutsideShopifyDialog(false);
    setOutsideShopifyData(null);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex justify-between items-center">
          <a href="/" className="text-blue-600 hover:text-blue-800 text-lg">← Back</a>
          {pendingManifests > 0 && (
            <button
              onClick={handleDownloadManifests}
              className="bg-green-500 text-white py-2 px-4 rounded-lg hover:bg-green-600 font-semibold"
            >
              📥 Download {pendingManifests} Manifest(s)
            </button>
          )}
        </div>

        <h1 className="text-4xl font-bold mb-8 text-gray-800">Ship Products Out</h1>

            {message && (
              <div
                className={`mb-6 p-4 rounded-lg text-lg ${
                  message.type === 'success'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {message.type === 'success' && message.text.includes('Track order:') ? (
                  <>
                    <div>{message.text.split(' Track order:')[0]}</div>
                    <div className="mt-2">
                      <a
                        href={message.text.split('Track order: ')[1]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 underline font-semibold"
                      >
                        📦 Open Tracking Page →
                      </a>
                    </div>
                  </>
                ) : (
                  <div>{message.text}</div>
                )}
              </div>
            )}

        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="mb-6">
            <label className="block text-lg font-semibold mb-2">Order Number</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={orderNumber}
                onChange={(e) => handleOrderNumberChange(e.target.value)}
                placeholder="Enter order number (e.g., 4023)"
                className="flex-1 border-2 border-gray-300 rounded-lg px-4 py-3 text-lg"
              />
              <button
                onClick={() => setShowOrderScanner(true)}
                className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 font-semibold"
              >
                📷 Scan
              </button>
            </div>
            {loadingOrder && <p className="text-sm text-gray-500 mt-2">Loading order...</p>}
            {isOutsideShopify && (
              <div className="mt-3 p-3 bg-orange-50 rounded-lg border-2 border-orange-200">
                <p className="font-semibold text-orange-800">⚠️ Outside Shopify</p>
                <p className="text-sm text-orange-700">This order will not be looked up in Shopify or updated there.</p>
              </div>
            )}
            {orderData && (
              <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                <p className="font-semibold">Order: {orderData.name}</p>
                <p className="text-sm">Customer: {orderData.email}</p>
                <p className="text-sm">Total: ₹{orderData.total_price}</p>
              </div>
            )}
          </div>

          <div className="mb-6">
            <label className="block text-lg font-semibold mb-2">AWB Number</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={awbNumber}
                onChange={(e) => setAwbNumber(e.target.value)}
                placeholder="Scan or enter AWB barcode"
                className="flex-1 border-2 border-gray-300 rounded-lg px-4 py-3 text-lg"
              />
              <button
                onClick={() => setShowAWBScanner(true)}
                className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 font-semibold"
              >
                📷 Scan
              </button>
            </div>
          </div>

          {(orderData || isOutsideShopify) && (
            <div className="mb-6">
              <label className="block text-lg font-semibold mb-4">Products to Ship</label>

              {/* Show products from order if SKUs match and it's a Shopify order */}
              {orderData && orderData.line_items.length > 0 && orderData.line_items.some(item => PRODUCTS.find(p => p.sku === item.sku)) ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {orderData.line_items.map((item) => {
                    const product = PRODUCTS.find((p) => p.sku === item.sku);
                    if (!product) return null;

                    const qty = quantities[product.id] || 0;
                    const available = availableQuantities[product.id] || 0;

                    return (
                      <div
                        key={product.id}
                        className="border-2 border-gray-200 rounded-lg p-4 flex items-center justify-between"
                      >
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{product.displayName}</h3>
                          <p className="text-sm text-gray-500">
                            Available: {available} | Order: {item.quantity}
                          </p>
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
                            max={available}
                            value={qty}
                            onChange={(e) => {
                              const val = Math.max(0, Math.min(available, parseInt(e.target.value) || 0));
                              setQuantities((prev) => ({ ...prev, [product.id]: val }));
                            }}
                            className="w-20 text-2xl font-bold text-center border-2 border-gray-300 rounded-lg px-2 py-1"
                          />
                          <button
                            onClick={() => updateQuantity(product.id, 1)}
                            disabled={qty >= available}
                            className="w-10 h-10 bg-green-500 text-white rounded-lg font-bold text-xl disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-green-600"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Show all products if order SKUs don't match or it's an outside Shopify order */
                <div>
                  {!orderData && isOutsideShopify && (
                    <p className="text-sm text-gray-600 mb-4">
                      Select products to ship with this outside-Shopify order:
                    </p>
                  )}
                  {orderData && !orderData.line_items.some(item => PRODUCTS.find(p => p.sku === item.sku)) && (
                    <p className="text-sm text-gray-600 mb-4">
                      Order products don't match your inventory SKUs. Select products manually:
                    </p>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {PRODUCTS.map((product) => {
                      const qty = quantities[product.id] || 0;
                      const available = availableQuantities[product.id] || 0;

                      return (
                        <div
                          key={product.id}
                          className="border-2 border-gray-200 rounded-lg p-4 flex items-center justify-between"
                        >
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg">{product.displayName}</h3>
                            <p className="text-sm text-gray-500">
                              Available: {available}
                            </p>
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
                              max={available}
                              value={qty}
                              onChange={(e) => {
                                const val = Math.max(0, Math.min(available, parseInt(e.target.value) || 0));
                                setQuantities((prev) => ({ ...prev, [product.id]: val }));
                              }}
                              className="w-20 text-2xl font-bold text-center border-2 border-gray-300 rounded-lg px-2 py-1"
                            />
                            <button
                              onClick={() => updateQuantity(product.id, 1)}
                              disabled={qty >= available}
                              className="w-10 h-10 bg-green-500 text-white rounded-lg font-bold text-xl disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-green-600"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading || !orderNumber || !awbNumber || Object.values(quantities).every((q) => q === 0)}
          className="w-full bg-red-500 hover:bg-red-600 text-white text-2xl font-bold py-6 px-8 rounded-lg shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed transition-all"
        >
          {loading ? 'Processing...' : '✓ Create Shipment'}
        </button>
      </div>

      {showAWBScanner && (
        <BarcodeScanner
          onScan={handleAWBScan}
          onClose={() => setShowAWBScanner(false)}
        />
      )}

      {showOrderScanner && (
        <BarcodeScanner
          onScan={handleOrderNumberScan}
          onClose={() => setShowOrderScanner(false)}
        />
      )}

      {outsideShopifyData && (
        <OutsideShopifyConfirmDialog
          isOpen={showOutsideShopifyDialog}
          orderNumber={outsideShopifyData.originalInput}
          normalizedNumber={outsideShopifyData.normalizedNumber}
          message={outsideShopifyData.message}
          onConfirmOutside={handleConfirmOutsideShopify}
          onRetry={handleRetryOrderNumber}
        />
      )}
    </div>
  );
}
