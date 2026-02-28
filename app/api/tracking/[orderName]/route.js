import { NextResponse } from 'next/server';
import { getShipmentByOrderNumber, getScanHistories } from '@/lib/database';

/**
 * Get tracking information for an order
 * GET /api/tracking/[orderName]
 */
export async function GET(request, { params }) {
  console.log('[API] /api/tracking/[orderName] - Request received', params.orderName);
  
  try {
    const orderName = params.orderName.replace('#', ''); // Remove # if present
    
    const shipment = await getShipmentByOrderNumber(orderName);

    if (!shipment) {
      return NextResponse.json(
        { error: 'Shipment not found' },
        { status: 404 }
      );
    }

    if (!shipment.id) {
      return NextResponse.json(
        { error: 'Shipment ID missing' },
        { status: 500 }
      );
    }

    const scanHistories = await getScanHistories(shipment.id);
    
    return NextResponse.json({
      shipment,
      scanHistories,
    });
  } catch (error) {
    console.error('[API] /api/tracking/[orderName] - EXCEPTION:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch tracking' },
      { status: 500 }
    );
  }
}
