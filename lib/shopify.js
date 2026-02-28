const SHOPIFY_STORE_URL = process.env.SHOPIFY_STORE_URL;
const SHOPIFY_ACCESS_TOKEN = process.env.SHOPIFY_ACCESS_TOKEN;
const SHOPIFY_API_VERSION = '2024-10'; // Latest stable API version

export async function getOrderByOrderNumber(orderNumber) {
  console.log('[SHOPIFY] getOrderByOrderNumber - START', { orderNumber });
  console.log('[SHOPIFY] Config check:', {
    storeUrl: SHOPIFY_STORE_URL ? '✓ Set' : '✗ Missing',
    accessToken: SHOPIFY_ACCESS_TOKEN ? '✓ Set' : '✗ Missing',
  });

  try {
    // Remove # if present, Shopify order names are like "4234" not "#4234"
    const cleanOrderNumber = orderNumber.replace(/^#/, '').trim();
    console.log('[SHOPIFY] Cleaned order number:', cleanOrderNumber);
    console.log('[SHOPIFY] Store URL:', SHOPIFY_STORE_URL);
    
    // Try multiple query methods since Shopify order lookup can be tricky
    // Method 1: Query by name with status=any (includes all statuses)
    let url = `https://${SHOPIFY_STORE_URL}/admin/api/${SHOPIFY_API_VERSION}/orders.json?name=${encodeURIComponent(cleanOrderNumber)}&status=any&limit=250`;
    console.log('[SHOPIFY] Method 1 - Fetching from URL:', url);

    const response = await fetch(url, {
      headers: {
        'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
        'Content-Type': 'application/json',
      },
    });

    console.log('[SHOPIFY] Response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[SHOPIFY] API error response:', errorText);
      // Don't throw - return null so we can handle gracefully
      console.log('[SHOPIFY] Order not found or API error');
      return null;
    }

    const data = await response.json();
    console.log('[SHOPIFY] Method 1 - Response data:', {
      ordersCount: data.orders?.length || 0,
      hasOrders: !!data.orders,
      firstOrderName: data.orders?.[0]?.name,
    });

    // Search through all returned orders to find matching name
    if (data.orders && data.orders.length > 0) {
      // Try exact match first
      let order = data.orders.find((o) => o.name === cleanOrderNumber || o.name === `#${cleanOrderNumber}`);
      
      // If no exact match, try partial match or use first order
      if (!order && data.orders.length > 0) {
        console.log('[SHOPIFY] No exact name match, checking all orders...');
        // Log all order names for debugging
        console.log('[SHOPIFY] Available order names:', data.orders.map((o) => o.name));
        // Try to find by number in name
        order = data.orders.find((o: any) => o.name.includes(cleanOrderNumber));
        if (!order) {
          order = data.orders[0]; // Use first order as fallback
        }
      }
      
      if (order) {
        console.log('[SHOPIFY] Found order:', {
          id: order.id,
          name: order.name,
          email: order.email,
          lineItemsCount: order.line_items?.length || 0,
        });
        
        const formattedOrder = {
          id: order.id.toString(),
          name: order.name,
          email: order.email || '',
          customer_first_name: order.customer?.first_name || order.billing_address?.first_name || '',
          customer_last_name: order.customer?.last_name || order.billing_address?.last_name || '',
          total_price: order.total_price,
          line_items: order.line_items.map((item) => ({
            sku: item.sku || '',
            quantity: item.quantity,
            title: item.title,
          })),
          fulfillment_status: order.fulfillment_status,
          tracking_numbers: order.fulfillments?.flatMap((f: any) => f.tracking_numbers || []) || [],
        };
        console.log('[SHOPIFY] getOrderByOrderNumber - SUCCESS:', formattedOrder.name);
        return formattedOrder;
      }
    }
    
    // Method 2: Try without status filter (only open orders)
    console.log('[SHOPIFY] Method 1 failed, trying Method 2 - without status filter...');
    const url2 = `https://${SHOPIFY_STORE_URL}/admin/api/${SHOPIFY_API_VERSION}/orders.json?name=${encodeURIComponent(cleanOrderNumber)}&limit=250`;
    console.log('[SHOPIFY] Method 2 - Fetching from URL:', url2);
    
    const response2 = await fetch(url2, {
      headers: {
        'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
        'Content-Type': 'application/json',
      },
    });

    if (response2.ok) {
      const data2 = await response2.json();
      console.log('[SHOPIFY] Method 2 - Response data:', {
        ordersCount: data2.orders?.length || 0,
        firstOrderName: data2.orders?.[0]?.name,
      });
      
      if (data2.orders && data2.orders.length > 0) {
        let order = data2.orders.find((o: any) => o.name === cleanOrderNumber || o.name === `#${cleanOrderNumber}`);
        if (!order) {
          order = data2.orders.find((o: any) => o.name.includes(cleanOrderNumber));
          if (!order) order = data2.orders[0];
        }
        
        if (order) {
          console.log('[SHOPIFY] Found order (Method 2):', order.name);
          return {
            id: order.id.toString(),
            name: order.name,
            email: order.email || '',
            customer_first_name: order.customer?.first_name || order.billing_address?.first_name || '',
            customer_last_name: order.customer?.last_name || order.billing_address?.last_name || '',
            total_price: order.total_price,
            line_items: order.line_items.map((item) => ({
              sku: item.sku || '',
              quantity: item.quantity,
              title: item.title,
            })),
            fulfillment_status: order.fulfillment_status,
            tracking_numbers: order.fulfillments?.flatMap((f: any) => f.tracking_numbers || []) || [],
          };
        }
      }
    }
    
    // Method 3: Fetch recent orders and search manually
    console.log('[SHOPIFY] Method 2 failed, trying Method 3 - fetch recent orders...');
    const url3 = `https://${SHOPIFY_STORE_URL}/admin/api/${SHOPIFY_API_VERSION}/orders.json?status=any&limit=250`;
    const response3 = await fetch(url3, {
      headers: {
        'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
        'Content-Type': 'application/json',
      },
    });

    if (response3.ok) {
      const data3 = await response3.json();
      console.log('[SHOPIFY] Method 3 - Fetched', data3.orders?.length || 0, 'orders');
      if (data3.orders && data3.orders.length > 0) {
        const order = data3.orders.find((o) => 
          o.name === cleanOrderNumber || 
          o.name === `#${cleanOrderNumber}` ||
          o.name.includes(cleanOrderNumber) ||
          o.order_number === cleanOrderNumber ||
          o.order_number === parseInt(cleanOrderNumber)
        );
        
        if (order) {
          console.log('[SHOPIFY] Found order (Method 3):', order.name);
          return {
            id: order.id.toString(),
            name: order.name,
            email: order.email || '',
            customer_first_name: order.customer?.first_name || order.billing_address?.first_name || '',
            customer_last_name: order.customer?.last_name || order.billing_address?.last_name || '',
            total_price: order.total_price,
            line_items: order.line_items.map((item) => ({
              sku: item.sku || '',
              quantity: item.quantity,
              title: item.title,
            })),
            fulfillment_status: order.fulfillment_status,
            tracking_numbers: order.fulfillments?.flatMap((f: any) => f.tracking_numbers || []) || [],
          };
        }
      }
    }
    
    console.log('[SHOPIFY] getOrderByOrderNumber - No orders found with any method');
    console.log('[SHOPIFY] Debug info - Please check:');
    console.log('[SHOPIFY] 1. Order name format in Shopify admin');
    console.log('[SHOPIFY] 2. API token has read_orders permission');
    console.log('[SHOPIFY] 3. Store URL is correct:', SHOPIFY_STORE_URL);
    return null;
  } catch (error) {
    console.error('[SHOPIFY] getOrderByOrderNumber - EXCEPTION:', error);
    if (error instanceof Error) {
      console.error('[SHOPIFY] Error message:', error.message);
      console.error('[SHOPIFY] Error stack:', error.stack);
    }
    return null;
  }
}

export async function addTrackingToOrder(orderId: string, trackingNumber: string, carrier: string = 'Other'): Promise<boolean> {
  console.log('[SHOPIFY] addTrackingToOrder - START', { orderId, trackingNumber, carrier });
  
  try {
    // First, get the order to find fulfillments
    const orderUrl = `https://${SHOPIFY_STORE_URL}/admin/api/${SHOPIFY_API_VERSION}/orders/${orderId}.json`;
    console.log('[SHOPIFY] Fetching order:', orderUrl);
    
    const orderResponse = await fetch(orderUrl, {
      headers: {
        'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
        'Content-Type': 'application/json',
      },
    });

    console.log('[SHOPIFY] Order fetch status:', orderResponse.status, orderResponse.statusText);

    if (!orderResponse.ok) {
      const errorText = await orderResponse.text();
      console.error('[SHOPIFY] Failed to fetch order:', errorText);
      throw new Error(`Failed to fetch order: ${orderResponse.status} ${orderResponse.statusText}`);
    }

    const orderData = await orderResponse.json();
    const order = orderData.order;
    
    console.log('[SHOPIFY] Order details:', {
      id: order.id,
      name: order.name,
      fulfillmentsCount: order.fulfillments?.length || 0,
      existingTracking: order.fulfillments?.flatMap((f) => f.tracking_numbers || []) || [],
    });

    // Check if tracking already exists
    const existingTracking = order.fulfillments?.some((f: any) => 
      f.tracking_numbers?.includes(trackingNumber)
    );

    if (existingTracking) {
      console.log('[SHOPIFY] Tracking number already exists');
      return true; // Already has tracking
    }

    // Modern Shopify uses fulfillment orders - fetch them first
    console.log('[SHOPIFY] Fetching fulfillment orders for order:', orderId);
    const fulfillmentOrdersUrl = `https://${SHOPIFY_STORE_URL}/admin/api/${SHOPIFY_API_VERSION}/orders/${orderId}/fulfillment_orders.json`;
    
    const fulfillmentOrdersResponse = await fetch(fulfillmentOrdersUrl, {
      headers: {
        'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
        'Content-Type': 'application/json',
      },
    });

    console.log('[SHOPIFY] Fulfillment orders response status:', fulfillmentOrdersResponse.status);

    if (fulfillmentOrdersResponse.ok) {
      const fulfillmentOrdersData = await fulfillmentOrdersResponse.json();
      console.log('[SHOPIFY] Fulfillment orders data:', JSON.stringify(fulfillmentOrdersData, null, 2));
      
      const fulfillmentOrders = fulfillmentOrdersData.fulfillment_orders || [];
      console.log('[SHOPIFY] Found', fulfillmentOrders.length, 'fulfillment orders');
      
      if (fulfillmentOrders.length > 0) {
        console.log('[SHOPIFY] Fulfillment orders details:', JSON.stringify(fulfillmentOrders.map((fo) => ({
          id: fo.id,
          status: fo.status,
          assigned_location_id: fo.assigned_location_id,
          line_items_count: fo.line_items?.length || 0,
          fulfillable_items: fo.line_items?.filter((item: any) => item.fulfillable_quantity > 0).length || 0,
        })), null, 2));
      }
      
      // Find open fulfillment orders with fulfillable items
      const openFulfillmentOrders = fulfillmentOrders.filter((fo) => {
        const hasFulfillableItems = fo.line_items?.some((item) => item.fulfillable_quantity > 0);
        return fo.status === 'open' && hasFulfillableItems;
      });
      
      console.log('[SHOPIFY] Open fulfillment orders with fulfillable items:', openFulfillmentOrders.length);
      
      if (openFulfillmentOrders.length > 0) {
        // Use fulfillment order-based API
        const fulfillmentOrder = openFulfillmentOrders[0];
        console.log('[SHOPIFY] Using fulfillment order:', fulfillmentOrder.id);
        
        // Build line_items_by_fulfillment_order
        const lineItemsByFulfillmentOrder = openFulfillmentOrders.map((fo) => {
          const fulfillableLineItems = fo.line_items
            .filter((item: any) => item.fulfillable_quantity > 0)
            .map((item: any) => ({
              id: item.id,
              quantity: item.fulfillable_quantity,
            }));
          
          console.log('[SHOPIFY] Fulfillment order', fo.id, 'has', fulfillableLineItems.length, 'fulfillable items');
          
          return {
            fulfillment_order_id: fo.id,
            fulfillment_order_line_items: fulfillableLineItems,
          };
        });
        
        const createBody = {
          fulfillment: {
            notify_customer: true,
            tracking_info: {
              number: trackingNumber,
              company: carrier,
            },
            line_items_by_fulfillment_order: lineItemsByFulfillmentOrder,
          },
        };
        
        console.log('[SHOPIFY] Create fulfillment body (fulfillment order):', JSON.stringify(createBody, null, 2));
        
        const createUrl = `https://${SHOPIFY_STORE_URL}/admin/api/${SHOPIFY_API_VERSION}/fulfillments.json`;
        console.log('[SHOPIFY] Creating fulfillment via fulfillment orders API:', createUrl);
        
        const response = await fetch(createUrl, {
          method: 'POST',
          headers: {
            'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify(createBody),
        });

        const responseText = await response.text();
        console.log('[SHOPIFY] Create fulfillment response status:', response.status);
        console.log('[SHOPIFY] Create fulfillment response text:', responseText.substring(0, 1000));

        if (response.ok) {
          console.log('[SHOPIFY] ✓ Successfully created fulfillment using fulfillment orders API');
          return true;
        } else {
          console.error('[SHOPIFY] ✗ Failed to create fulfillment via fulfillment orders API');
          // Try to parse error
          try {
            const errorData = JSON.parse(responseText);
            console.error('[SHOPIFY] Error details:', JSON.stringify(errorData, null, 2));
          } catch (e) {
            console.error('[SHOPIFY] Error text:', responseText);
          }
          // Don't fall through - if fulfillment orders exist, we must use them
          // The legacy method won't work for modern shops
          return false;
        }
      } else {
        console.log('[SHOPIFY] No open fulfillment orders found, trying legacy method');
      }
    } else {
      const errorText = await fulfillmentOrdersResponse.text();
      console.log('[SHOPIFY] Could not fetch fulfillment orders:', errorText);
      console.log('[SHOPIFY] Falling back to legacy fulfillment method');
    }

    // Legacy method: Update existing fulfillment if it exists
    if (order.fulfillments && order.fulfillments.length > 0) {
      // Update existing fulfillment
      const fulfillmentId = order.fulfillments[0].id;
      const updateUrl = `https://${SHOPIFY_STORE_URL}/admin/api/${SHOPIFY_API_VERSION}/orders/${orderId}/fulfillments/${fulfillmentId}.json`;
      console.log('[SHOPIFY] Updating existing fulfillment (legacy):', updateUrl);
      
      const updateBody = {
        fulfillment: {
          tracking_number: trackingNumber,
          tracking_company: carrier,
          notify_customer: true,
        },
      };
      console.log('[SHOPIFY] Update body:', updateBody);
      
      const response = await fetch(updateUrl, {
        method: 'PUT',
        headers: {
          'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateBody),
      });

      const responseText = await response.text();
      console.log('[SHOPIFY] Update response:', response.status, responseText);

      if (response.ok) {
        console.log('[SHOPIFY] Successfully updated fulfillment');
        return true;
      }

      console.error('[SHOPIFY] Failed to update fulfillment:', responseText);
      return false;
    } else {
      // Legacy method: Create new fulfillment (this is what was failing)
      console.log('[SHOPIFY] Attempting legacy fulfillment creation (may fail for modern shops)...');
      // Create new fulfillment
      const createUrl = `https://${SHOPIFY_STORE_URL}/admin/api/${SHOPIFY_API_VERSION}/orders/${orderId}/fulfillments.json`;
      console.log('[SHOPIFY] Creating fulfillment:', createUrl);
      
      // Build line_items array - Shopify requires specific format
      // Try multiple formats to see which works
      const lineItemsFormat1 = order.line_items
        .filter((item) => {
          const fulfillableQty = item.fulfillable_quantity !== undefined ? item.fulfillable_quantity : item.quantity;
          return fulfillableQty > 0;
        })
        .map((item) => {
          return {
            id: item.id,
            quantity: item.fulfillable_quantity !== undefined ? item.fulfillable_quantity : item.quantity,
          };
        });
      
      // Alternative format with variant_id
      const lineItemsFormat2 = order.line_items
        .filter((item: any) => {
          const fulfillableQty = item.fulfillable_quantity !== undefined ? item.fulfillable_quantity : item.quantity;
          return fulfillableQty > 0;
        })
        .map((item) => {
          const lineItem = {
            id: item.id,
            quantity: item.fulfillable_quantity !== undefined ? item.fulfillable_quantity : item.quantity,
          };
          if (item.variant_id) {
            lineItem.variant_id = item.variant_id;
          }
          return lineItem;
        });
      
      console.log('[SHOPIFY] Line items format 1:', lineItemsFormat1);
      console.log('[SHOPIFY] Line items format 2:', lineItemsFormat2);
      
      let lineItems = lineItemsFormat1;
      
      // If no fulfillable items, can't create fulfillment
      if (lineItems.length === 0) {
        console.log('[SHOPIFY] No fulfillable items in order');
        return false;
      }
      
      // Check if order can be fulfilled
      if (order.fulfillment_status === 'fulfilled') {
        console.log('[SHOPIFY] Order is already fulfilled, trying to update tracking via FulfillmentService');
        // If already fulfilled, we might need to use a different approach
        // Try updating the existing fulfillment if any
        if (order.fulfillments && order.fulfillments.length > 0) {
          const fulfillmentId = order.fulfillments[0].id;
          const updateUrl = `https://${SHOPIFY_STORE_URL}/admin/api/${SHOPIFY_API_VERSION}/orders/${orderId}/fulfillments/${fulfillmentId}.json`;
          
          const updateBody = {
            fulfillment: {
              tracking_number: trackingNumber,
              tracking_company: carrier,
            },
          };
          
          const updateResponse = await fetch(updateUrl, {
            method: 'PUT',
            headers: {
              'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(updateBody),
          });
          
          const updateText = await updateResponse.text();
          console.log('[SHOPIFY] Update fulfillment response:', updateResponse.status, updateText);
          
          if (updateResponse.ok) {
            return true;
          }
        }
      }
      
      // Try creating fulfillment - Shopify might need location_id or different format
      const createBody: any = {
        fulfillment: {
          tracking_number: trackingNumber,
          tracking_company: carrier,
          notify_customer: true,
          line_items: lineItems,
        },
      };
      
      // Try adding location_id - REQUIRED for most stores
      // Get first available location if order doesn't have one
      if (!order.location_id) {
        console.log('[SHOPIFY] Order has no location_id, fetching locations...');
        try {
          const locationsUrl = `https://${SHOPIFY_STORE_URL}/admin/api/${SHOPIFY_API_VERSION}/locations.json`;
          console.log('[SHOPIFY] Fetching locations from:', locationsUrl);
          
          const locationsResponse = await fetch(locationsUrl, {
            headers: {
              'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
              'Content-Type': 'application/json',
            },
          });
          
          console.log('[SHOPIFY] Locations response status:', locationsResponse.status);
          
          if (locationsResponse.ok) {
            const locationsData = await locationsResponse.json();
            console.log('[SHOPIFY] Locations data:', JSON.stringify(locationsData, null, 2));
            
            if (locationsData.locations && locationsData.locations.length > 0) {
              createBody.fulfillment.location_id = locationsData.locations[0].id;
              console.log('[SHOPIFY] ✓ Using location_id:', createBody.fulfillment.location_id, '(', locationsData.locations[0].name, ')');
            } else {
              console.log('[SHOPIFY] ✗ No locations found in response');
            }
          } else {
            const errorText = await locationsResponse.text();
            console.log('[SHOPIFY] ✗ Failed to fetch locations:', errorText);
          }
        } catch (e) {
          console.log('[SHOPIFY] ✗ Exception fetching locations:', e.message);
        }
      } else {
        createBody.fulfillment.location_id = order.location_id;
        console.log('[SHOPIFY] Using order location_id:', order.location_id);
      }
      
      // If still no location_id, this might be the problem
      if (!createBody.fulfillment.location_id) {
        console.warn('[SHOPIFY] ⚠️ WARNING: No location_id available - fulfillment may fail');
      }
      
      console.log('[SHOPIFY] Create body:', JSON.stringify(createBody, null, 2));
      console.log('[SHOPIFY] Order financial_status:', order.financial_status);
      console.log('[SHOPIFY] Order fulfillment_status:', order.fulfillment_status);
      
      const response = await fetch(createUrl, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(createBody),
      });

      const responseText = await response.text();
      console.log('[SHOPIFY] Create response status:', response.status);
      console.log('[SHOPIFY] Create response text length:', responseText.length);
      console.log('[SHOPIFY] Create response text:', responseText.substring(0, 500)); // First 500 chars

      if (!response.ok) {
        console.error('[SHOPIFY] Failed to create fulfillment');
        
        // Try to parse error for better logging
        let errorDetails: any = {};
        try {
          if (responseText.trim()) {
            errorDetails = JSON.parse(responseText);
            console.error('[SHOPIFY] Error details:', JSON.stringify(errorDetails, null, 2));
          } else {
            console.error('[SHOPIFY] Empty error response - checking response headers');
            const headers = {};
            response.headers.forEach((value, key) => {
              headers[key] = value;
            });
            console.error('[SHOPIFY] Response headers:', headers);
          }
        } catch (e) {
          console.error('[SHOPIFY] Error text (not JSON):', responseText);
        }
        
        // 406 usually means order can't be fulfilled in current state
        // Common reasons: order not paid, already fulfilled, or wrong line_items format
        if (response.status === 406) {
          console.log('[SHOPIFY] 406 error - Order may not be ready for fulfillment');
          console.log('[SHOPIFY] Possible reasons:');
          console.log('[SHOPIFY] - Order financial_status:', order.financial_status);
          console.log('[SHOPIFY] - Order fulfillment_status:', order.fulfillment_status);
          console.log('[SHOPIFY] - Line items fulfillable quantities:', order.line_items?.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            fulfillable_quantity: item.fulfillable_quantity,
          })));
          
          // Retry with alternative line_items format (with variant_id)
          if (lineItemsFormat2.length > 0 && JSON.stringify(lineItemsFormat1) !== JSON.stringify(lineItemsFormat2)) {
            console.log('[SHOPIFY] Retrying with variant_id in line_items...');
            const retryBody: any = {
              fulfillment: {
                tracking_number: trackingNumber,
                tracking_company: carrier,
                notify_customer: true,
                line_items: lineItemsFormat2,
              },
            };
            
            // Include location_id if we have it
            if (createBody.fulfillment.location_id) {
              retryBody.fulfillment.location_id = createBody.fulfillment.location_id;
            }
            
            const retryResponse = await fetch(createUrl, {
              method: 'POST',
              headers: {
                'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(retryBody),
            });
            
            const retryText = await retryResponse.text();
            console.log('[SHOPIFY] Retry response status:', retryResponse.status);
            console.log('[SHOPIFY] Retry response text:', retryText.substring(0, 500));
            
            if (retryResponse.ok) {
              console.log('[SHOPIFY] Success with variant_id format!');
              return true;
            }
          }
          
          // Try without notify_customer
          console.log('[SHOPIFY] Retrying without notify_customer...');
          const retryBody2 = {
            fulfillment: {
              tracking_number: trackingNumber,
              tracking_company: carrier,
              line_items: lineItems,
            },
          };
          
          if (createBody.fulfillment.location_id) {
            retryBody2.fulfillment.location_id = createBody.fulfillment.location_id;
          }
          
          const retryResponse2 = await fetch(createUrl, {
            method: 'POST',
            headers: {
              'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(retryBody2),
          });
          
          const retryText2 = await retryResponse2.text();
          console.log('[SHOPIFY] Retry 2 response status:', retryResponse2.status);
          console.log('[SHOPIFY] Retry 2 response text:', retryText2.substring(0, 500));
          
          if (retryResponse2.ok) {
            console.log('[SHOPIFY] Success without notify_customer!');
            return true;
          }
          
          // If still failing, log for manual addition
          console.log('[SHOPIFY] Note: Tracking number needs to be added manually in Shopify');
          console.log('[SHOPIFY] Tracking number:', trackingNumber);
          console.log('[SHOPIFY] Order:', order.name);
          
          return false;
        }
        
        return false;
      }

      console.log('[SHOPIFY] Successfully created fulfillment');
      return true;
    }
  } catch (error) {
    console.error('[SHOPIFY] addTrackingToOrder - EXCEPTION:', error);
    if (error instanceof Error) {
      console.error('[SHOPIFY] Error message:', error.message);
      console.error('[SHOPIFY] Error stack:', error.stack);
    }
    return false;
  }
}
