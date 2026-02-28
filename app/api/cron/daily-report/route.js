import { NextResponse } from 'next/server';
import { format, subDays } from 'date-fns';

// This endpoint can be called by a cron job (e.g., Netlify Scheduled Functions)
// to send daily reports automatically
export async function GET(request) {
  // Verify the request is from a trusted source (e.g., Netlify cron)
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Get yesterday's date (report for previous day)
    const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');

    // Call the send-daily-report endpoint
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.url.split('/api')[0];
    const response = await fetch(`${baseUrl}/api/send-daily-report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ date: yesterday }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to send report');
    }

    return NextResponse.json({
      success: true,
      message: `Daily report sent for ${yesterday}`,
    });
  } catch (error) {
    console.error('Error in daily report cron:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
