import { NextResponse } from 'next/server';
import { addTrackingToOrder } from '@/lib/shopify';

export async function POST(request) {
  console.log('[API] /api/shopify/tracking - Request received');
  
  try {
    const body = await request.json();
    const { orderId, trackingNumber, carrier } = body;
    
    console.log('[API] /api/shopify/tracking - Request body:', { orderId, trackingNumber, carrier });

    if (!orderId || !trackingNumber) {
      console.log('[API] /api/shopify/tracking - Missing required fields');
      return NextResponse.json(
        { error: 'Order ID and tracking number are required' },
        { status: 400 }
      );
    }

    console.log('[API] /api/shopify/tracking - Calling addTrackingToOrder...');
    const success = await addTrackingToOrder(orderId, trackingNumber, carrier);
    
    console.log('[API] /api/shopify/tracking - Result:', success);
    
    if (!success) {
      console.error('[API] /api/shopify/tracking - Failed to add tracking');
      return NextResponse.json(
        { error: 'Failed to add tracking number. Check server logs for details.' },
        { status: 500 }
      );
    }

    console.log('[API] /api/shopify/tracking - SUCCESS');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[API] /api/shopify/tracking - EXCEPTION:', error);
    console.error('[API] /api/shopify/tracking - Error stack:', error.stack);
    return NextResponse.json(
      { error: error.message || 'Failed to add tracking number' },
      { status: 500 }
    );
  }
}
