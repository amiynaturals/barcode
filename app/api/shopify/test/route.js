import { NextResponse } from 'next/server';

const SHOPIFY_STORE_URL = process.env.SHOPIFY_STORE_URL;
const SHOPIFY_ACCESS_TOKEN = process.env.SHOPIFY_ACCESS_TOKEN;
const SHOPIFY_API_VERSION = '2024-10';

export async function GET() {
  try {
    console.log('[API] /api/shopify/test - Testing Shopify connection');
    console.log('[API] Store URL:', SHOPIFY_STORE_URL);
    console.log('[API] Token exists:', !!SHOPIFY_ACCESS_TOKEN);
    console.log('[API] Token starts with:', SHOPIFY_ACCESS_TOKEN?.substring(0, 10));
    console.log('[API] Token length:', SHOPIFY_ACCESS_TOKEN?.length);

    // Test with different API versions and methods
    const apiVersions = ['2024-10', '2024-07', '2024-04', '2024-01'];
    
    for (const version of apiVersions) {
      const url = `https://${SHOPIFY_STORE_URL}/admin/api/${version}/orders.json?limit=5&status=any`;
      console.log(`[API] Trying API version ${version}:`, url);
      
      const response = await fetch(url, {
        headers: {
          'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
          'Content-Type': 'application/json',
        },
      });

      console.log(`[API] Version ${version} - Status:`, response.status, response.statusText);

      if (response.ok) {
        const data = await response.json();
        const orders = data.orders || [];
        
        console.log('[API] Found orders:', orders.length);
        if (orders.length > 0) {
          console.log('[API] Sample order names:', orders.map((o) => o.name));
        }

        return NextResponse.json({
          success: true,
          apiVersion: version,
          ordersCount: orders.length,
          sampleOrders: orders.slice(0, 5).map((o) => ({
            id: o.id,
            name: o.name,
            email: o.email,
            total_price: o.total_price,
            fulfillment_status: o.fulfillment_status,
          })),
          allOrderNames: orders.map((o) => o.name),
        });
      } else {
        const errorText = await response.text();
        console.log(`[API] Version ${version} failed:`, errorText);
        
        // If this is the last version, return the error
        if (version === apiVersions[apiVersions.length - 1]) {
          let errorMessage = 'Unknown error';
          if (response.status === 403) {
            errorMessage = 'API Access denied. Possible causes: 1) Token expired/invalid, 2) App needs reinstall after scope changes, 3) Store-level API restrictions, 4) Wrong API version';
          } else if (response.status === 401) {
            errorMessage = 'Invalid API token. Please verify your SHOPIFY_ACCESS_TOKEN';
          }
          
          return NextResponse.json({
            success: false,
            status: response.status,
            error: errorText,
            message: errorMessage,
            triedVersions: apiVersions,
            url: url.replace(SHOPIFY_ACCESS_TOKEN, '***'),
            suggestions: [
              '1. Verify the token is correct in Shopify Admin > Apps > Your App > API credentials',
              '2. Try uninstalling and reinstalling the app to refresh the token',
              '3. Check if the app scopes include read_orders',
              '4. Verify the store URL is correct (should be store.myshopify.com)',
              '5. Check Shopify store settings for any API restrictions'
            ],
          });
        }
      }
    }
    
    // Fallback - this shouldn't be reached
    return NextResponse.json({
      success: false,
      error: 'All API versions failed',
    });
  } catch (error) {
    console.error('[API] Exception:', error);
    return NextResponse.json({
      success: false,
      error: error.message,
      stack: error.stack,
    }, { status: 500 });
  }
}
