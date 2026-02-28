// Netlify Scheduled Function for daily reports
// This file should be placed in netlify/functions/ directory
// Netlify will automatically schedule it if configured in netlify.toml

export const handler = async (event, context) => {
  try {
    const baseUrl = process.env.URL || 'https://your-app.netlify.app';
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dateStr = yesterday.toISOString().split('T')[0];

    const response = await fetch(`${baseUrl}/api/send-daily-report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ date: dateStr }),
    });

    const data = await response.json();

    return {
      statusCode: response.ok ? 200 : 500,
      body: JSON.stringify(data),
    };
  } catch (error) {
    console.error('Error in daily report function:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message }),
    };
  }
};
