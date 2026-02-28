import React from 'react';

export default function OutsideShopifyConfirmDialog({
  orderNumber,
  normalizedNumber,
  message,
  onConfirmOutside,
  onRetry,
  isOpen,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6 space-y-4">
        <h2 className="text-xl font-bold text-gray-800">Order Number Confirmation</h2>
        
        <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-4">
          <p className="text-gray-700 mb-3">{message}</p>
          <div className="bg-white rounded p-2 text-sm text-gray-600">
            <p className="font-mono font-bold text-gray-900">{orderNumber}</p>
          </div>
        </div>

        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
          <p className="text-sm font-semibold text-gray-700 mb-2">Is this order outside Shopify?</p>
          <p className="text-sm text-gray-600">
            If you click <strong>Yes</strong>, we won't search Shopify and won't update order details.
          </p>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            onClick={onRetry}
            className="flex-1 bg-gray-500 text-white py-3 px-4 rounded-lg hover:bg-gray-600 font-semibold transition-colors"
          >
            No, Let Me Retry
          </button>
          <button
            onClick={onConfirmOutside}
            className="flex-1 bg-orange-500 text-white py-3 px-4 rounded-lg hover:bg-orange-600 font-semibold transition-colors"
          >
            Yes, Outside Shopify
          </button>
        </div>
      </div>
    </div>
  );
}
