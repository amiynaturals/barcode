import { NextResponse } from 'next/server';

const SHOPIFY_STORE_URL = process.env.SHOPIFY_STORE_URL;
const SHOPIFY_ACCESS_TOKEN = process.env.SHOPIFY_ACCESS_TOKEN;

export async function GET() {
  try {
    // First, check if token is valid by calling access_scopes endpoint
    const scopesUrl = `https://${SHOPIFY_STORE_URL}/admin/api/2024-10/access_scopes.json`;
    console.log('[TOKEN-CHECK] Checking token validity...');
    
    const scopesResponse = await fetch(scopesUrl, {
      headers: {
        'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
        'Content-Type': 'application/json',
      },
    });

    const scopesText = await scopesResponse.text();
    console.log('[TOKEN-CHECK] Scopes response:', scopesResponse.status, scopesText);

    if (scopesResponse.status === 200) {
      const scopesData = JSON.parse(scopesText);
      return NextResponse.json({
        tokenValid: true,
        scopes: scopesData,
        message: 'Token is valid. The 403 error might be due to store restrictions or the token needs to be regenerated.',
      });
    } else if (scopesResponse.status === 401) {
      return NextResponse.json({
        tokenValid: false,
        error: 'Token is invalid or expired',
        status: 401,
        body: scopesText,
        fix: 'Reinstall the app in Shopify Admin to get a new token',
      });
    } else if (scopesResponse.status === 403) {
      return NextResponse.json({
        tokenValid: false,
        error: 'API Access has been disabled',
        status: 403,
        body: scopesText,
        possibleCauses: [
          '1. Store is frozen (check Settings > Billing)',
          '2. Token was revoked (reinstall the app)',
          '3. Store-level API restrictions',
          '4. App was uninstalled or disabled',
        ],
        fixSteps: [
          '1. Go to Shopify Admin > Apps > Develop apps',
          '2. Find your custom app',
          '3. Uninstall the app',
          '4. Reinstall the app',
          '5. Copy the new Admin API access token',
          '6. Update .env.local with the new token',
          '7. Restart your dev server',
        ],
      });
    }

    return NextResponse.json({
      tokenValid: false,
      status: scopesResponse.status,
      body: scopesText,
    });
  } catch (error) {
    console.error('[TOKEN-CHECK] Exception:', error);
    return NextResponse.json({
      error: error.message,
      stack: error.stack,
    }, { status: 500 });
  }
}
