'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { format } from 'date-fns';

export default function TrackPage() {
  const params = useParams();
  const orderName = params?.orderName ? String(params.orderName) : '';

  const [shipment, setShipment] = useState(null);
  const [scanHistories, setScanHistories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadTrackingData = useCallback(async () => {
    if (!orderName) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/tracking/${encodeURIComponent(orderName)}`);
      if (!response.ok) {
        throw new Error('Shipment not found');
      }
      const data = await response.json();
      setShipment(data.shipment);
      setScanHistories(data.scanHistories || []);
    } catch (err) {
      setShipment(null);
      setScanHistories([]);
      setError(err?.message || 'Failed to load tracking information');
    } finally {
      setLoading(false);
    }
  }, [orderName]);

  useEffect(() => {
    if (!orderName) {
      setError('Order name not provided');
      setLoading(false);
      return;
    }
    loadTrackingData();
  }, [orderName, loadTrackingData]);

  const handleRefresh = async () => {
    if (!shipment?.order_number || !shipment?.awb_number) return;
    setRefreshing(true);
    setError(null);
    try {
      const response = await fetch('/api/bigship/tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: shipment.order_number,
          awbNumber: shipment.awb_number,
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || errorData.error || 'Failed to refresh tracking');
      }
      await loadTrackingData();
    } catch (err) {
      setError(err?.message || 'Failed to refresh tracking');
    } finally {
      setRefreshing(false);
    }
  };

  const getStatusColor = (status) => {
    if (!status) return 'bg-gray-500';
    const statusLower = String(status).toLowerCase();
    if (statusLower.includes('delivered')) return 'bg-green-500';
    if (statusLower.includes('out for delivery')) return 'bg-blue-500';
    if (statusLower.includes('in transit')) return 'bg-yellow-500';
    if (statusLower.includes('cancelled') || statusLower.includes('lost')) return 'bg-red-500';
    return 'bg-gray-500';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading tracking information...</p>
        </div>
      </div>
    );
  }

  if (error || !shipment) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Tracking Not Found</h1>
          <p className="text-gray-600 mb-6">{error || 'This order could not be found.'}</p>
          <a href="/" className="text-blue-600 hover:text-blue-800 underline">
            Return to Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-4">
          <a href="/" className="text-blue-600 hover:text-blue-800">
            ← Back
          </a>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex justify-between items-start mb-6 gap-4 flex-wrap">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Order Tracking</h1>
              <p className="text-gray-600">Order #{shipment.order_number}</p>
              <p className="text-sm text-gray-500">AWB: {shipment.awb_number}</p>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
            >
              {refreshing ? 'Refreshing…' : 'Refresh status'}
            </button>
          </div>

          <div className="mb-6">
            <div
              className={`inline-block px-4 py-2 rounded-lg text-white font-semibold ${getStatusColor(
                shipment.current_tracking_status
              )}`}
            >
              {shipment.current_tracking_status || 'Status Unknown'}
            </div>
            {shipment.current_tracking_datetime && (
              <p className="text-sm text-gray-600 mt-2">
                {format(new Date(shipment.current_tracking_datetime), 'PPpp')}
              </p>
            )}
          </div>
        </div>

        {scanHistories.length > 0 ? (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Tracking History</h2>
            <div className="space-y-4">
              {scanHistories.map((scan) => (
                <div key={scan.id} className="flex items-start border-l-4 border-blue-500 pl-4 py-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span
                        className={`px-3 py-1 rounded text-sm font-semibold text-white ${getStatusColor(
                          scan.status
                        )}`}
                      >
                        {scan.status}
                      </span>
                      <span className="text-sm text-gray-500">
                        {format(new Date(scan.datetime), 'PPpp')}
                      </span>
                    </div>
                    {scan.location && (
                      <p className="text-gray-700 font-medium">📍 {scan.location}</p>
                    )}
                    {scan.remarks && <p className="text-sm text-gray-600 mt-1">{scan.remarks}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg p-6 text-center">
            <p className="text-gray-600">No tracking history available yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
