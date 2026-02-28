import { NextResponse } from 'next/server';
import { getTrackingFromBigship, isFinalStatus } from '@/lib/bigship';
import { upsertShipment, addScanHistory, getShipment } from '@/lib/database';

/**
 * Refresh tracking for a specific shipment
 * POST /api/bigship/tracking
 * Body: { orderNumber, awbNumber }
 */
export async function POST(request) {
  console.log('[API] /api/bigship/tracking - Request received');
  
  try {
    const { orderNumber, awbNumber } = await request.json();
    
    if (!orderNumber || !awbNumber) {
      return NextResponse.json(
        { error: 'Order number and AWB number are required' },
        { status: 400 }
      );
    }
    
    console.log('[API] /api/bigship/tracking - Refreshing tracking for:', { orderNumber, awbNumber });
    
    // Get existing shipment to check if we have Bigship master_awb
    const existingShipment = await getShipment(orderNumber, awbNumber);
    
    if (!existingShipment?.bigship_master_awb) {
      console.log('[API] /api/bigship/tracking - No Bigship master_awb found');
      return NextResponse.json({
        error: 'This shipment does not have a Bigship tracking ID',
        message: 'Only shipments created via Bigship can be tracked',
      }, { status: 400 });
    }
    
    // Fetch tracking from Bigship
    const trackingData = await getTrackingFromBigship('awb', existingShipment.bigship_master_awb);
    
    if (!trackingData || !trackingData.data?.order_detail) {
      return NextResponse.json({
        error: 'Failed to fetch tracking from Bigship',
        message: trackingData?.message || 'Unknown error',
      }, { status: 500 });
    }
    
    const orderDetail = trackingData.data.order_detail;
    const scanHistories = trackingData.data.scan_histories || [];
    
    // Update shipment record
    const finalStatus = isFinalStatus(orderDetail.current_tracking_status);
    const updatedShipment = await upsertShipment({
      order_number: orderNumber,
      awb_number: awbNumber,
      bigship_system_order_id: orderDetail.system_order_id || orderDetail.invoice_id || null,
      bigship_master_awb: orderDetail.master_awb || orderDetail.tracking_id || null,
      bigship_lr_number: orderDetail.lr_number || null,
      courier_name: orderDetail.courier_name,
      current_tracking_status: orderDetail.current_tracking_status,
      current_tracking_datetime: orderDetail.current_tracking_datetime,
      is_final_status: finalStatus,
    });
    
    if (!updatedShipment) {
      return NextResponse.json({
        error: 'Failed to update shipment record',
      }, { status: 500 });
    }

    if (!updatedShipment.id) {
      return NextResponse.json({
        error: 'Updated shipment ID missing',
      }, { status: 500 });
    }

    // Add scan histories (de-duplicated by database constraint)
    for (const scan of scanHistories) {
      await addScanHistory({
        shipment_id: updatedShipment.id,
        status: scan.scan_status,
        location: scan.scan_location || null,
        datetime: scan.scan_datetime,
        remarks: scan.scan_remarks || null,
      });
    }
    
    console.log('[API] /api/bigship/tracking - SUCCESS');
    
    return NextResponse.json({
      success: true,
      shipment: updatedShipment,
      scanHistoriesCount: scanHistories.length,
    });
  } catch (error) {
    console.error('[API] /api/bigship/tracking - EXCEPTION:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to refresh tracking' },
      { status: 500 }
    );
  }
}
