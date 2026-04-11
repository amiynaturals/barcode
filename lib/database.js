import { supabase } from './supabase';

function todayLocalDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function localDayBoundsIso() {
  const d = new Date();
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
}

export async function getNextSequenceNumber(productSku) {
  const { data, error } = await supabase
    .from('inventory')
    .select('sequence_number')
    .eq('product_sku', productSku)
    .order('sequence_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return 1;
  return (data.sequence_number || 0) + 1;
}

export async function addInventoryEntry(productSku, barcode, sequence) {
  const { error } = await supabase.from('inventory').insert({
    product_sku: productSku,
    barcode,
    sequence_number: sequence,
    status: 'available',
  });
  return !error;
}

export async function updateDailyLedger(productSku, inventoryIn, inventoryOut, returns) {
  const date = todayLocalDate();
  const { data: existing } = await supabase
    .from('daily_ledger')
    .select('*')
    .eq('date', date)
    .eq('product_sku', productSku)
    .maybeSingle();

  const row = {
    date,
    product_sku: productSku,
    inventory_in: (existing?.inventory_in || 0) + inventoryIn,
    inventory_out: (existing?.inventory_out || 0) + inventoryOut,
    returns: (existing?.returns || 0) + returns,
  };

  const { error } = await supabase.from('daily_ledger').upsert(row, {
    onConflict: 'date,product_sku',
  });
  if (error) throw error;
}

export async function logTransaction({
  type,
  product_sku,
  quantity,
  order_number,
  awb_number,
  barcodes,
}) {
  const { error } = await supabase.from('transactions').insert({
    type,
    product_sku,
    quantity,
    order_number: order_number || null,
    awb_number: awb_number || null,
    barcodes: barcodes || null,
  });
  if (error) throw error;
}

export async function getDailyLedger(dateStr) {
  const { data, error } = await supabase
    .from('daily_ledger')
    .select('*')
    .eq('date', dateStr)
    .order('product_sku');

  if (error) throw error;
  return data || [];
}

export async function getBarcodeStatus(barcode) {
  const { data, error } = await supabase
    .from('inventory')
    .select('status, order_number, awb_number')
    .eq('barcode', barcode)
    .maybeSingle();

  if (error) return null;
  return data;
}

export async function markAsReturned(barcode, orderNumber, awbNumber) {
  const { error } = await supabase
    .from('inventory')
    .update({
      status: 'returned',
      returned_at: new Date().toISOString(),
      returned_from_order: orderNumber,
      returned_from_awb: awbNumber,
    })
    .eq('barcode', barcode);

  return !error;
}

export async function getAvailableInventory(productSku) {
  const { count, error } = await supabase
    .from('inventory')
    .select('*', { count: 'exact', head: true })
    .eq('product_sku', productSku)
    .eq('status', 'available');

  if (error) return 0;
  return count || 0;
}

export async function getAvailableInventoryItems(productSku, quantity) {
  const { data, error } = await supabase
    .from('inventory')
    .select('barcode')
    .eq('product_sku', productSku)
    .eq('status', 'available')
    .order('created_at', { ascending: true })
    .limit(quantity);

  if (error) return [];
  return data || [];
}

export async function markAsDispatched(barcodes, orderNumber, awbNumber) {
  const { error } = await supabase
    .from('inventory')
    .update({
      status: 'dispatched',
      order_number: orderNumber,
      awb_number: awbNumber,
      dispatched_at: new Date().toISOString(),
    })
    .in('barcode', barcodes);

  if (error) throw error;
}

export async function saveManifest({
  order_number,
  awb_number,
  buyer_name,
  order_value,
  barcodes,
  downloaded,
}) {
  const { error } = await supabase.from('manifests').insert({
    order_number,
    awb_number,
    buyer_name,
    order_value: String(order_value),
    barcodes,
    downloaded: downloaded ?? false,
  });

  if (error) throw error;
}

export async function getTodaysManifests() {
  const { start, end } = localDayBoundsIso();
  const { data, error } = await supabase
    .from('manifests')
    .select('*')
    .gte('created_at', start)
    .lte('created_at', end)
    .eq('downloaded', false)
    .order('created_at', { ascending: true });

  if (error) return [];
  return data || [];
}

export async function markManifestsAsDownloaded(manifestIds) {
  if (!manifestIds?.length) return;
  const { error } = await supabase
    .from('manifests')
    .update({ downloaded: true })
    .in('id', manifestIds);

  if (error) throw error;
}

export async function checkAWBInUse(awbNumber, currentOrderNumber) {
  const { data, error } = await supabase
    .from('shipments')
    .select('*')
    .eq('awb_number', awbNumber);

  if (error || !data?.length) return null;
  return data.find((r) => r.order_number !== currentOrderNumber) || null;
}

export async function getShipment(orderNumber, awbNumber) {
  const { data, error } = await supabase
    .from('shipments')
    .select('*')
    .eq('order_number', orderNumber)
    .eq('awb_number', awbNumber)
    .maybeSingle();

  if (error) return null;
  return data;
}

export async function getShipmentByOrderNumber(orderName) {
  const { data, error } = await supabase
    .from('shipments')
    .select('*')
    .eq('order_number', orderName)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return null;
  return data;
}

export async function getScanHistories(shipmentId) {
  const { data, error } = await supabase
    .from('scan_histories')
    .select('*')
    .eq('shipment_id', shipmentId)
    .order('datetime', { ascending: true });

  if (error) return [];
  return data || [];
}

export async function upsertShipment(patch) {
  const { order_number, awb_number, ...rest } = patch;
  if (!order_number || !awb_number) {
    throw new Error('upsertShipment requires order_number and awb_number');
  }

  const { data: existing, error: fetchError } = await supabase
    .from('shipments')
    .select('*')
    .eq('order_number', order_number)
    .eq('awb_number', awb_number)
    .maybeSingle();

  if (fetchError) throw fetchError;

  const merged = {
    ...(existing || {}),
    order_number,
    awb_number,
    ...Object.fromEntries(
      Object.entries(rest).filter(([, v]) => v !== undefined)
    ),
    updated_at: new Date().toISOString(),
  };

  delete merged.id;
  delete merged.created_at;

  if (existing?.id) {
    const { data, error } = await supabase
      .from('shipments')
      .update(merged)
      .eq('id', existing.id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from('shipments')
    .insert(merged)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function addScanHistory({
  shipment_id,
  status,
  location,
  datetime,
  remarks,
}) {
  const { error } = await supabase.from('scan_histories').insert(
    {
      shipment_id,
      status,
      location: location ?? null,
      datetime,
      remarks: remarks ?? null,
    },
    {
      onConflict: 'shipment_id,status,datetime,location',
      ignoreDuplicates: true,
    }
  );

  if (error && !String(error.message || '').includes('duplicate')) {
    throw error;
  }
}

export async function getShipmentsForTrackingRefresh() {
  const { data, error } = await supabase
    .from('shipments')
    .select('*')
    .eq('is_final_status', false)
    .not('bigship_master_awb', 'is', null);

  if (error) return [];
  return data || [];
}
