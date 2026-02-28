import { NextResponse } from 'next/server';

export async function GET() {
  // Check environment variables
  const storeUrl = process.env.SHOPIFY_STORE_URL;
  const accessToken = process.env.SHOPIFY_ACCESS_TOKEN;
  
  const envCheck = {
    storeUrl: storeUrl || 'MISSING',
    accessToken: accessToken ? `${accessToken.substring(0, 10)}...` : 'MISSING',
    tokenLength: accessToken?.length || 0,
    tokenStartsWith: accessToken?.startsWith('shpat_') ? 'Yes' : 'No',
  };

  if (!storeUrl || !accessToken) {
    return NextResponse.json({
      error: 'Environment variables missing',
      envCheck,
    }, { status: 500 });
  }

  // Try a simple test with curl-like format
  const testUrl = `https://${storeUrl}/admin/api/2024-10/orders.json?limit=1`;
  
  try {
    console.log('[DEBUG] Making request to:', testUrl);
    console.log('[DEBUG] Token:', accessToken.substring(0, 15) + '...');
    
    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });

    const responseText = await response.text();
    const responseHeaders = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    console.log('[DEBUG] Response status:', response.status);
    console.log('[DEBUG] Response headers:', responseHeaders);
    console.log('[DEBUG] Response body:', responseText);

    return NextResponse.json({
      envCheck,
      request: {
        url: testUrl,
        method: 'GET',
        headers: {
          'X-Shopify-Access-Token': accessToken.substring(0, 15) + '...',
          'Content-Type': 'application/json',
        },
      },
      response: {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
        body: responseText,
      },
    }, { status: response.status });
  } catch (error) {
    console.error('[DEBUG] Exception:', error);
    return NextResponse.json({
      envCheck,
      error: error.message,
      stack: error.stack,
    }, { status: 500 });
  }
}
