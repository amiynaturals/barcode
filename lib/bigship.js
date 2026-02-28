// Bigship API Integration
// Based on Bigship Domestic Outbound API Documentation

const BIGSHIP_API_BASE = 'https://api.bigship.in/api';
const BIGSHIP_USER_NAME = process.env.BIGSHIP_USER_NAME;
const BIGSHIP_PASSWORD = process.env.BIGSHIP_PASSWORD;
const BIGSHIP_ACCESS_KEY = process.env.BIGSHIP_ACCESS_KEY;

// Validate that all Bigship credentials are set
function validateBigshipCredentials() {
  if (!BIGSHIP_USER_NAME || !BIGSHIP_PASSWORD || !BIGSHIP_ACCESS_KEY) {
    const missing = [];
    if (!BIGSHIP_USER_NAME) missing.push('BIGSHIP_USER_NAME');
    if (!BIGSHIP_PASSWORD) missing.push('BIGSHIP_PASSWORD');
    if (!BIGSHIP_ACCESS_KEY) missing.push('BIGSHIP_ACCESS_KEY');
    
    throw new Error(
      `Bigship API credentials are missing. Please set the following environment variables: ${missing.join(', ')}`
    );
  }
}

// Token cache (in production, store in database/Redis)
let cachedToken = null;

/**
 * Login to Bigship API and get token
 * Token is valid for 12 hours (43200 seconds)
 */
export async function loginToBigship() {
  console.log('[BIGSHIP] Login - START');
  
  // Validate credentials before making API call
  try {
    validateBigshipCredentials();
  } catch (error) {
    console.error('[BIGSHIP] Login - Credentials validation failed:', error.message);
    return null;
  }
  
  try {
    const response = await fetch(`${BIGSHIP_API_BASE}/login/user`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        user_name: BIGSHIP_USER_NAME,
        password: BIGSHIP_PASSWORD,
        access_key: BIGSHIP_ACCESS_KEY,
      }),
    });

    const data = await response.json();
    
    console.log('[BIGSHIP] Login response status:', response.status);
    console.log('[BIGSHIP] Login response data:', JSON.stringify(data, null, 2));
    
    // Check if login was successful - use success flag and responseCode
    const isSuccess =
      response.ok &&
      data?.success === true &&
      data?.responseCode === 200 &&
      !!data?.data?.token;
    
    if (!isSuccess) {
      console.error('[BIGSHIP] Login - FAILED', {
        http: response.status,
        success: data?.success,
        responseCode: data?.responseCode,
        message: data?.message,
        hasToken: !!data?.data?.token,
      });
      return null;
    }
    
    // Token validity is 12h per doc; since expires_in not provided, cache ~11h
    const expiresAt = Date.now() + (11 * 60 * 60 * 1000);
    
    cachedToken = {
      token: data.data.token,
      expiresAt,
    };
    
    console.log('[BIGSHIP] Login - SUCCESS, token expires at:', new Date(expiresAt).toISOString());
    return cachedToken.token;
  } catch (error) {
    console.error('[BIGSHIP] Login - EXCEPTION:', error.message);
    return null;
  }
}

/**
 * Get valid Bigship token (from cache or login)
 */
export async function getBigshipToken() {
  // Check if cached token is still valid (with 1 hour buffer)
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    console.log('[BIGSHIP] Using cached token');
    return cachedToken.token;
  }
  
  console.log('[BIGSHIP] Token expired or missing, logging in...');
  return await loginToBigship();
}

/**
 * Get tracking information from Bigship
 * @param trackingType - 'awb' or 'lrn'
 * @param trackingId - master_awb or lr_number
 */
export async function getTrackingFromBigship(trackingType, trackingId) {
  console.log('[BIGSHIP] getTrackingFromBigship - START', { trackingType, trackingId });
  
  // Validate credentials before making API call
  try {
    validateBigshipCredentials();
    console.log('[BIGSHIP] Credentials validation - PASSED');
  } catch (error) {
    console.error('[BIGSHIP] getTrackingFromBigship - Credentials validation failed:', error.message);
    return null;
  }
  
  console.log('[BIGSHIP] Getting token...');
  const token = await getBigshipToken();
  if (!token) {
    console.error('[BIGSHIP] No valid token available');
    return null;
  }
  console.log('[BIGSHIP] Token obtained, length:', token.length);
  
  try {
    const url = `${BIGSHIP_API_BASE}/tracking?tracking_type=${trackingType}&tracking_id=${encodeURIComponent(trackingId)}`;
    console.log('[BIGSHIP] Fetching tracking from:', url);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    
    console.log('[BIGSHIP] Tracking response status:', response.status, response.statusText);
    
    if (response.status === 401) {
      // Token expired, try to refresh
      console.log('[BIGSHIP] Token expired, refreshing...');
      const newToken = await loginToBigship();
      if (newToken) {
        // Retry with new token
        const retryResponse = await fetch(url, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${newToken}`,
            'Content-Type': 'application/json',
          },
        });
        
        if (retryResponse.ok) {
          const retryData = await retryResponse.json();
          const hasOrderDetail = !!retryData?.data?.order_detail;
          if (hasOrderDetail) {
            console.log('[BIGSHIP] getTrackingFromBigship - SUCCESS (retry)');
            return retryData;
          }
        }
      }
    }
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('[BIGSHIP] Tracking API error:', response.status, errorText);
      return null;
    }
    
    const responseText = await response.text();
    console.log('[BIGSHIP] Response text length:', responseText.length);
    console.log('[BIGSHIP] Response text (first 500 chars):', responseText.substring(0, 500));
    
    const data = JSON.parse(responseText);
    
    console.log('[BIGSHIP] Parsed response:', {
      success: data?.success,
      responseCode: data?.responseCode,
      message: data?.message,
      hasOrderDetail: !!data?.data?.order_detail,
    });
    
    // Treat as usable if order_detail exists, even if success=false (no history case)
    const hasOrderDetail = !!data?.data?.order_detail;
    
    if (!hasOrderDetail) {
      console.error('[BIGSHIP] Tracking API returned no data', {
        http: response.status,
        success: data?.success,
        responseCode: data?.responseCode,
        message: data?.message,
      });
      return null;
    }
    
    console.log('[BIGSHIP] getTrackingFromBigship - SUCCESS');
    if (data.data) {
      console.log('[BIGSHIP] Current status:', data.data.order_detail.current_tracking_status);
      console.log('[BIGSHIP] Courier name:', data.data.order_detail.courier_name);
      console.log('[BIGSHIP] Scan histories:', data.data.scan_histories?.length || 0);
    }
    
    return data;
  } catch (error) {
    console.error('[BIGSHIP] getTrackingFromBigship - EXCEPTION:', error.message);
    return null;
  }
}

/**
 * Check if a status is final (no more updates expected)
 */
export function isFinalStatus(status) {
  const finalStatuses = [
    'Delivered',
    'RTO Delivered',
    'Lost',
    'Cancelled',
    'DELIVERED',
    'RTO DELIVERED',
    'LOST',
    'CANCELLED',
  ];
  
  return finalStatuses.some(final => 
    status.toLowerCase().includes(final.toLowerCase())
  );
}
