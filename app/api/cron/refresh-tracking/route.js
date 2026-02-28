import { NextResponse } from 'next/server';
import { getShipmentsForTrackingRefresh } from '@/lib/database';
import { getTrackingFromBigship, isFinalStatus } from '@/lib/bigship';
import { upsertShipment, addScanHistory } from '@/lib/database';

/**
 * Daily cron job to refresh tracking statuses from Bigship
 * Should be called via Netlify scheduled function or external cron
 * 
 * Rate limit: 100 requests/minute - we'll process 60-80 per minute to be safe
 */
export async function POST(request) {
  console.log('[CRON] /api/cron/refresh-tracking - START');
  
  // Optional: Add secret check for security
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  try {
    // Get all shipments that need tracking refresh
    const shipments = await getShipmentsForTrackingRefresh();
    
    console.log('[CRON] Found', shipments.length, 'shipments to refresh');
    
    if (shipments.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No shipments to refresh',
        processed: 0,
      });
    }
    
    let processed = 0;
    let errors = 0;
    const batchSize = 60; // Process 60 per minute to stay under 100/min limit
    const delayMs = 1000; // 1 second delay between requests
    
    for (let i = 0; i < shipments.length; i++) {
      const shipment = shipments[i];
      
      // Rate limiting: wait between batches
      if (i > 0 && i % batchSize === 0) {
        console.log('[CRON] Rate limit pause - waiting 60 seconds...');
        await new Promise(resolve => setTimeout(resolve, 60000));
      }
      
      try {
        if (!shipment.bigship_master_awb) {
          console.log('[CRON] Skipping shipment without master_awb:', shipment.order_number);
          continue;
        }
        
        console.log('[CRON] Processing shipment:', shipment.order_number, shipment.awb_number);
        
        // Fetch tracking from Bigship
        const trackingData = await getTrackingFromBigship('awb', shipment.bigship_master_awb);
        
        if (!trackingData || !trackingData.data?.order_detail) {
          console.error('[CRON] Failed to fetch tracking for:', shipment.order_number);
          errors++;
          continue;
        }
        
        const orderDetail = trackingData.data.order_detail;
        const scanHistories = trackingData.data.scan_histories || [];
        
        // Update shipment record
        const finalStatus = isFinalStatus(orderDetail.current_tracking_status);
        const updatedShipment = await upsertShipment({
          order_number: shipment.order_number,
          awb_number: shipment.awb_number,
          bigship_system_order_id: orderDetail.system_order_id || orderDetail.invoice_id || null,
          bigship_master_awb: orderDetail.master_awb || orderDetail.tracking_id || null,
          bigship_lr_number: orderDetail.lr_number || null,
          courier_name: orderDetail.courier_name,
          current_tracking_status: orderDetail.current_tracking_status,
          current_tracking_datetime: orderDetail.current_tracking_datetime,
          is_final_status: finalStatus,
        });
        
        if (!updatedShipment) {
          console.error('[CRON] Failed to update shipment:', shipment.order_number);
          errors++;
          continue;
        }
        
        // Add scan histories
        for (const scan of scanHistories) {
          await addScanHistory({
            shipment_id: updatedShipment.id,
            status: scan.scan_status,
            location: scan.scan_location || null,
            datetime: scan.scan_datetime,
            remarks: scan.scan_remarks || null,
          });
        }
        
        processed++;
        
        // Small delay between requests to avoid rate limiting
        if (i < shipments.length - 1) {
          await new Promise(resolve => setTimeout(resolve, delayMs));
        }
      } catch (error) {
        console.error('[CRON] Error processing shipment:', shipment.order_number, error.message);
        errors++;
      }
    }
    
    console.log('[CRON] /api/cron/refresh-tracking - COMPLETE', { processed, errors, total: shipments.length });
    
    return NextResponse.json({
      success: true,
      processed,
      errors,
      total: shipments.length,
    });
  } catch (error) {
    console.error('[CRON] /api/cron/refresh-tracking - EXCEPTION:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to refresh tracking' },
      { status: 500 }
    );
  }
}
