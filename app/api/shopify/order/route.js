import { NextResponse } from 'next/server';
import { getOrderByOrderNumber } from '@/lib/shopify';

export async function GET(request) {
  console.log('[API] /api/shopify/order - Request received');
  
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = searchParams.get('orderNumber');
    
    console.log('[API] /api/shopify/order - Order number:', orderNumber);

    if (!orderNumber) {
      console.log('[API] /api/shopify/order - ERROR: Order number missing');
      return NextResponse.json(
        { error: 'Order number is required' },
        { status: 400 }
      );
    }

    console.log('[API] /api/shopify/order - Fetching order from Shopify...');
    const order = await getOrderByOrderNumber(orderNumber);
    
    if (!order) {
      console.log('[API] /api/shopify/order - Order not found in Shopify');
      // Return more detailed error info
      return NextResponse.json(
        { 
          error: 'Order not found',
          details: 'The order might not exist, or there might be an API permission issue. Check server logs for details.',
          orderNumber: orderNumber
        },
        { status: 404 }
      );
    }
    
    console.log('[API] /api/shopify/order - SUCCESS, order found:', order.name);
    return NextResponse.json(order);
  } catch (error) {
    console.error('[API] /api/shopify/order - EXCEPTION:', error);
    console.error('[API] /api/shopify/order - Error stack:', error.stack);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch order' },
      { status: 500 }
    );
  }
}
