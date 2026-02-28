import { NextResponse } from 'next/server';
import { getTrackingFromBigship } from '@/lib/bigship';

/**
 * Get courier name from Bigship for an AWB number
 * POST /api/bigship/get-courier
 * Body: { awbNumber }
 */
export async function POST(request) {
  console.log('[API] /api/bigship/get-courier - Request received');
  
  try {
    const { awbNumber } = await request.json();
    
    if (!awbNumber) {
      console.log('[API] /api/bigship/get-courier - Missing AWB number');
      return NextResponse.json(
        { error: 'AWB number is required' },
        { status: 400 }
      );
    }
    
    console.log('[API] /api/bigship/get-courier - Fetching courier for AWB:', awbNumber);
    
    // Fetch tracking from Bigship using AWB as master_awb
    const trackingData = await getTrackingFromBigship('awb', awbNumber);
    
    console.log('[API] /api/bigship/get-courier - Bigship response:', {
      success: trackingData?.success,
      responseCode: trackingData?.responseCode,
      hasOrderDetail: !!trackingData?.data?.order_detail,
      courierName: trackingData?.data?.order_detail?.courier_name,
    });
    
    if (!trackingData || !trackingData.data?.order_detail) {
      console.log('[API] /api/bigship/get-courier - Failed to fetch from Bigship');
      return NextResponse.json({
        error: 'Failed to fetch tracking from Bigship',
        message: trackingData?.message || 'Unknown error',
      }, { status: 500 });
    }
    
    const courierName = trackingData.data.order_detail.courier_name;
    
    console.log('[API] /api/bigship/get-courier - SUCCESS, courier:', courierName);
    
    return NextResponse.json({
      success: true,
      courier_name: courierName,
      master_awb: trackingData.data.order_detail.master_awb || trackingData.data.order_detail.tracking_id,
      system_order_id: trackingData.data.order_detail.system_order_id || trackingData.data.order_detail.invoice_id,
    });
  } catch (error) {
    console.error('[API] /api/bigship/get-courier - EXCEPTION:', error);
    console.error('[API] /api/bigship/get-courier - Error stack:', error.stack);
    return NextResponse.json(
      { error: error.message || 'Failed to get courier name' },
      { status: 500 }
    );
  }
}
