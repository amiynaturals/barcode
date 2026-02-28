// Netlify scheduled function to refresh Bigship tracking
// Schedule: Daily at 2 AM UTC (or as configured in Netlify dashboard)

export const handler = async (event, context) => {
  console.log('[NETLIFY-CRON] refresh-tracking - START');
  
  try {
    const baseUrl = process.env.URL || process.env.DEPLOY_PRIME_URL || 'http://localhost:3000';
    const cronSecret = process.env.CRON_SECRET;
    
    const response = await fetch(`${baseUrl}/api/cron/refresh-tracking`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(cronSecret && { 'Authorization': `Bearer ${cronSecret}` }),
      },
    });
    
    const data = await response.json();
    
    console.log('[NETLIFY-CRON] refresh-tracking - Response:', data);
    
    return {
      statusCode: response.ok ? 200 : 500,
      body: JSON.stringify(data),
    };
  } catch (error) {
    console.error('[NETLIFY-CRON] refresh-tracking - ERROR:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message }),
    };
  }
};
